import { queuePublications } from '../replay/explore.mjs';
import { fixtureSteps } from './proof.mjs';
import { matchesDOMEventReceipt } from '../../tree/l3/dom/events/conformance.mjs';
import { isDeepStrictEqual } from 'node:util';
import { release } from '../../harness/adapter/load-react.mjs';
import { fixtures as queue } from '../../tree/l0/update-queue/drive.mjs';
import { fixtures as scheduler } from '../../tree/l0/scheduler/drive.mjs';
import { scheduleEvidence } from './schedule-evidence.mjs';
import { strictModeEvidence } from './strict-mode-evidence.mjs';

const traceOnly = new Set(['lanes', 'context', 'render-phase', 'commit-phase', 'effects', 'refs']);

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

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length > 0;
const populated = value => Array.isArray(value) && value.length > 0;
const stepFields = new Map([
  ['concurrent-updates', ['op', 'before', 'after', 'more', 'publications', 'reads']],
  ['effects-refs', ['log']], ['render-commit', ['op', 'before', 'after', 'log', 'pending']],
  ['activity', ['step', 'view', 'publications', 'layout', 'passive', 'rendered']],
  ['child-reconcile', ['before', 'requested', 'visible', 'began', 'ended']],
  ['error-boundaries', ['step', 'view', 'notification']],
]);
const receiptFields = new Map([
  ['suspense', ['views', 'layouts', 'publications']], ['transitions', ['views', 'publications', 'calls']],
  ['suspense-transitions', ['steps']], ['context-propagation', ['steps']], ['external-stores', ['steps']],
  ['lanes-scheduler-work-loop', ['steps', 'publications', 'renders']], ['reconciler', ['publications']],
  ['noop', ['calls', 'timeline', 'endpoints']], ['fizz', ['word', 'milestones']],
  ['external-store', ['reads', 'publications', 'listeners', 'writes']],
  ...['dom-singletons', 'dom-host', 'dom-resources', 'hydration', 'test-renderer', 'fizz-hydration']
    .map(area => [area, ['snapshots']]),
]);

function receiptItem(area, field, item) {
  switch (field) {
    case 'word': return record(item) && typeof item.kind === 'string' && Array.isArray(item.regions);
    case 'steps': return record(item) && typeof (item.op ?? item.kind) === 'string';
    case 'snapshots':
      if (area === 'dom-host') return typeof item === 'string';
      if (area === 'test-renderer') return record(item) || Array.isArray(item);
      if (area === 'dom-resources') return typeof item?.body === 'string' && Array.isArray(item.head);
      return record(item) && typeof item.label === 'string';
    case 'timeline':
    case 'milestones': return typeof item === 'string';
    case 'calls': return area === 'noop' ? typeof item === 'string' : Array.isArray(item);
    case 'publications': return area === 'reconciler' ? record(item) && Number.isInteger(item.step) :
      Array.isArray(item);
    default: return Array.isArray(item);
  }
}

function driverEvidence(area, id, observed) {
  const fields = stepFields.get(area);
  if (fields) {
    const steps = fixtureSteps(area, id);
    return populated(observed) && observed.length === steps.length && observed.every((item, index) => {
      const step = steps[index];
      return record(item) && fields.every(field => {
        if (field === 'op' || field === 'step') return item[field] === step.op;
        if (field === 'requested') return isDeepStrictEqual(item.requested, step.requested);
        if (field === 'pending' || field === 'more') return typeof item[field] === 'boolean';
        if (area === 'activity' && field === 'view') return record(item.view) && typeof item.view.shown === 'boolean';
        return Array.isArray(item[field]);
      });
    });
  }
  const required = receiptFields.get(area);
  if (required) return record(observed) && required.every(field => {
    const items = observed[field];
    if (!Array.isArray(items) || (field === required[0] && !items.length)) return false;
    return items.every((item, i) => receiptItem(area, field, item) ||
      (area === 'test-renderer' && item === null && i > 0 && i === items.length - 1));
  });
  if (area !== 'core-api') return false;
  if (id === 'children') return ['traversal', 'mapping'].every(key =>
    populated(observed?.[key]) && observed[key].every(item => typeof item?.name === 'string'));
  if (record(observed)) return Number.isSafeInteger(observed.cells) && observed.cells > 0;
  return populated(observed) && observed.every(item => record(item) && Object.values(item).some(value => value != null));
}

// Recheck the fixed class programs at the report boundary. Only the pin
// exposes committed lanes. The public updates and callbacks are identical.
function classEvidence(row, id) {
  if (id === 'pure-comparison') {
    const profiles = ['equal', 'nan', 'zeros', 'shared', 'copied', 'missing', 'extra', 'changed'];
    return isDeepStrictEqual(row.observed, profiles.map(profile => {
      const changed = !['equal', 'nan', 'shared'].includes(profile);
      return { profile, propsRendered: changed, stateRendered: changed };
    }));
  }
  if (id === 'queue-and-composition') {
    const programs = [
      ['rebase', [{x: 0, y: 1}, {x: 1, y: 1}]], ['interrupt', [{x: 0, y: 0}, {x: 1, y: 0}]],
      ['replace', [{x: 2}]], ['replace-function', [{x: 21}]],
      ['same-scan-submission', [{x: 1, y: 1}]], ['nullish', [{x: 1, y: 0}]],
    ];
    return isDeepStrictEqual(row.observed, programs.map(([name, publications]) => ({
      name, publications, callbacks: publications.length === 2 ? [2, 1] : [1, 2],
      lanes: row.source === 'main' ? publications.length === 2 ? [2, 256] : [2] : [],
    })));
  }
  const mount = (derived = 1) => [['constructor', [1]], ['render', [0, derived]],
    ['publish', [0, derived]], ['did-mount', [0, derived]]];
  const update = (snapshot, value, callback = true) => [
    ['render', value], ['snapshot', snapshot], ['publish', value], ['did-update', [...snapshot, ...value]],
    ...(callback ? [['callback', value]] : []),
  ];
  const first = [1, 0, 1, 0, 1];
  const programs = [
    ['derived-bailout-force-snapshot', [mount(), update(first, [2, 2]), [['callback', [1, 2]]],
      update([2, 1, 2, 2, 2], [1, 2]), [['will-unmount', [1, 2]], ['publish', []]]]],
    ['legacy-order', [
      [['constructor', [1]], ['will-mount', []], ['render', [0, 0]], ['publish', [0, 0]], ['did-mount', [0, 0]]],
      [['will-receive', [2]], ['will-update', [0, 0]], ['render', [0, 0]], ['publish', [0, 0]], ['did-update', [0, 0]]],
    ]],
    ['new-lifecycles-suppress-legacy', [mount()]],
    ['context-despite-veto', [mount(), update(first, [0, 1], false)]],
    ['callback-queues-later-publication', [mount(), update(first, [1, 1]), update([1, 1, 1, 1, 1], [4, 1])]],
    ['render-queues-later-publication', [mount(0), update([1, 0, 0, 0, 0], [4, 0])]],
  ];
  return id === 'lifecycle' && isDeepStrictEqual(row.observed, programs.map(([name, observations]) =>
    ({ name, observations })));
}

function liveDiagnostics(row, area, id) {
  if ('wallMs' in row && (area !== 'update-queue' || id !== 'generated' ||
    !Number.isFinite(row.wallMs) || row.wallMs < 0)) return false;
  if (!('expectedDrained' in row || 'observedDrained' in row || 'drainedMatched' in row)) return true;
  const fixture = area === 'update-queue' && queue.find(f => f.id === id);
  if (!fixture || !Array.isArray(row.publications)) return false;
  const expected = fixture.expected.at(-1) ?? null;
  const observed = row.publications.at(-1) ?? null;
  return row.expectedDrained === expected && row.observedDrained === observed &&
    row.drainedMatched === (expected !== null && observed !== null && expected === observed);
}

export function matchesRetentionFailure(row) {
  const fixture = queue.find(f => f.id === 'isolated-adjustment-retention');
  return row.status === 'FAIL' && row.ruling === 'R-002' &&
    row.finding === 'A published adjustment disappears in a later publication' &&
    isDeepStrictEqual(row.publications, fixture.expected) && row.observations === undefined &&
    row.mismatches === undefined && row.counterexamples === undefined && row.counterexample === undefined &&
    liveDiagnostics(row, 'update-queue', 'retain-render-adjustments');
}

// Match the fields counted by the summary. Replays can corroborate a
// witness but cannot contribute another failure or ruling.
export function validFailureDiagnostics(row) {
  const [area, id] = row.id.split('/');
  if (row.counterexample !== undefined || !liveDiagnostics(row, area, id) ||
      (row.ruling !== undefined && !Object.hasOwn(row, 'ruling'))) return false;
  if (area !== 'update-queue' || id !== 'generated') {
    return row.counterexamples === undefined && row.mismatches === undefined;
  }
  if (row.ruling !== undefined || row.finding !== undefined || !Object.hasOwn(row, 'counterexamples') ||
      !Array.isArray(row.counterexamples) || !row.counterexamples.length) return false;
  for (const [index, witness] of row.counterexamples.entries()) {
    if (!Object.hasOwn(row.counterexamples, index) || !record(witness) ||
        (witness.ruling !== undefined && !Object.hasOwn(witness, 'ruling')) ||
        witness.counterexample !== undefined || witness.counterexamples !== undefined) return false;
    if (witness.replays === undefined) continue;
    if (!Array.isArray(witness.replays)) return false;
    for (const replay of witness.replays) {
      if (!record(replay) || replay.ruling !== undefined || replay.counterexample !== undefined ||
          replay.counterexamples !== undefined) return false;
    }
  }
  return true;
}

export function validPassDiagnostics(row) {
  const [area, id] = row.id.split('/');
  const expectedRuling = area === 'external-store' && id === 'silent-between-readers-r001' ? 'R-001' : undefined;
  return row.failedRule === undefined && row.capability === undefined && row.reason === undefined &&
    row.finding === undefined && row.ruling === expectedRuling && row.counterexample === undefined &&
    (id === 'generated' ? row.mismatches === 0 && Array.isArray(row.counterexamples) && !row.counterexamples.length
      : row.mismatches === undefined && row.counterexamples === undefined) &&
    liveDiagnostics(row, area, id);
}

export function checkQueuePass(row, projection) {
  const [, id] = row.id.split('/');
  const { publications } = row;
  const retained = id === 'retain-render-adjustments';
  const fixture = queue.find(f => f.id === (retained ? 'isolated-adjustment-retention' : id));
  if (!fixture || !queuePublications(publications) || !validPassDiagnostics(row) ||
      (retained ? row.observations !== undefined : !queueObservations(row, fixture))) {
    throw new Error('Invalid queue pass: ' + row.id);
  }
  if (retained) {
    const adjustment = String(fixture.steps.find(step => step.op === 'adjust').id);
    const first = publications.findIndex(value => value.includes(adjustment));
    if (projection || first < 0 || publications.slice(first).some(value => !value.includes(adjustment))) {
      throw new Error('Invalid queue retention: ' + row.id);
    }
  } else if (projection === 'drained' ? publications.at(-1) !== fixture.expected.at(-1)
    : !isDeepStrictEqual(publications, fixture.expected)) {
    throw new Error('Invalid queue publications: ' + row.id);
  }
}

function validEvidence(row, versions) {
  const [area, id] = row.id.split('/');
  if (row.status === 'PASS' ? !validPassDiagnostics(row) : !liveDiagnostics(row, area, id)) return false;
  if (row.level !== 'MUST' || row.status === 'INFO') return false;
  if (id !== 'generated' && (row.mismatches !== undefined || row.counterexamples !== undefined)) return false;
  if (area === 'update-queue' && id === 'retain-render-adjustments') {
    return matchesRetentionFailure(row);
  }
  if (row.status !== 'PASS' || id === 'generated') return true;
  if (traceOnly.has(area)) return true;
  switch (area) {
    case 'class-components': return classEvidence(row, id);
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
    case 'dom-events': return matchesDOMEventReceipt(id, row);
    case 'strict-mode': return strictModeEvidence(row, id);
    default: return driverEvidence(area, id, row.observed);
  }
}

export function checkStrictEvidence(checks) {
  const versions = new Map(checks.filter(row => row.id.startsWith('empty-root/'))
    .map(row => [row.id.slice('empty-root/'.length), row.version]));
  for (const row of checks) {
    if (!validEvidence(row, versions)) throw new Error(`Invalid strict evidence: ${row.id}`);
  }
}
