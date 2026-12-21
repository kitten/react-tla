import { isDeepStrictEqual } from 'node:util';
import { release } from '../../harness/adapter/load-react.mjs';
import { fixtures as queue } from '../../tree/l0/update-queue/drive.mjs';
import { fixtures as scheduler } from '../../tree/l0/scheduler/drive.mjs';
import { scheduleEvidence } from './schedule-evidence.mjs';
import { strictModeEvidence } from './strict-mode-evidence.mjs';

const traceOnly = new Set(['lanes', 'context', 'render-phase', 'commit-phase', 'effects', 'refs']);

// The five suite summaries have the same prefix. Keep each receipt bound
// to its own positive cases and negative control.
const domSummaries = new Map([
  ['listeners', '21 registrations and duplicate control'],
  ['plugins', '7 plugin deliveries and reversed extraction control'],
  ['dispatch', '15 dispatch traces and reversed portal control'],
  ['priority', 'four priority and flush traces and early-flush control'],
  ['hydration', 'four hydration traces and stale replay control'],
]);

// These fixed main fixtures have one mount commit without a queue render.
// Silent commits and discarded attempts change the two totals separately.
const silentCommit = new Set([
  'eager-after-discard', 'silent-sync-commit', 'silent-transition-commit',
  'eager-without-yield', 'yield-after-silent-commit',
]);
const extraRender = new Set([
  'interrupt', 'discard-render-adjustment', 'eager-after-yield',
  'eager-after-unchanged-yield', 'eager-with-base-identity', 'separate-deferred-classes',
]);

function queueObservations(row, fixture) {
  if (row.source === 'release') return row.observations === undefined;
  const commits = fixture.expected.length + Number(silentCommit.has(fixture.id));
  const renders = commits - 1 + Number(extraRender.has(fixture.id)) - Number(fixture.id === 'eager-without-yield');
  return isDeepStrictEqual(row.observations, {
    renders, commits, roots: commits, profilerCommits: row.mode === 'development' ? commits : 0,
  });
}

function validEvidence(row, versions) {
  const [area, id] = row.id.split('/');
  if (row.level !== 'MUST' || row.status === 'INFO') return false;
  if (area === 'update-queue' && id === 'retain-render-adjustments') {
    return isDeepStrictEqual(row.publications, queue.find(f => f.id === 'isolated-adjustment-retention').expected);
  }
  if (row.status !== 'PASS' || id === 'generated') return true;
  if (row.finding !== undefined || row.counterexamples !== undefined) return false;
  if (traceOnly.has(area)) return true;
  switch (area) {
    case 'empty-root':
      return typeof row.version === 'string' && row.version.length > 0 &&
        (row.source !== 'release' || row.version === release.react);
    case 'update-queue': {
      const fixture = queue.find(f => f.id === id);
      return queueObservations(row, fixture) && row.version === versions.get(row.id.split('/').slice(2).join('/')) &&
        row.sourceTag === fixture.sourceTag && isDeepStrictEqual(row.publications, fixture.expected);
    }
    case 'scheduler': return isDeepStrictEqual(row.log, scheduler.find(f => f.id === id).expected);
    case 'root-schedule': return scheduleEvidence(row, id);
    case 'dom-events': return domSummaries.has(id) &&
      row.observed === `PASS ${row.source}/${row.mode}: ${domSummaries.get(id)}`;
    case 'strict-mode': return strictModeEvidence(row, id);
    default: return row.observed !== null && typeof row.observed === 'object' && Object.keys(row.observed).length > 0;
  }
}

export function checkStrictEvidence(checks) {
  const versions = new Map(checks.filter(row => row.id.startsWith('empty-root/'))
    .map(row => [row.id.slice('empty-root/'.length), row.version]));
  for (const row of checks) {
    if (!validEvidence(row, versions)) throw new Error(`Invalid strict evidence: ${row.id}`);
  }
}
