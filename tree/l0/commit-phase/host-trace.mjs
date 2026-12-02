import { mkdtempSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkModule } from '../../../scripts/checker.mjs';

const assets = new URL('./', import.meta.url);

function observation(steps) {
  const body = steps.map((step) => JSON.stringify(step)).join(', ');
  return [
    '---- MODULE CommitObservation ----',
    `Steps == <<${body}>>`,
    '====',
    '',
  ].join('\n');
}

export function commitPhases(trace) {
  const events = trace.filter((event) => event.event === 'host:commit-phase');
  const ready = events.findLastIndex((event) => event.phase === 'ready');
  return events.slice(ready + 1).map((event) => event.phase).filter((phase) => phase !== 'ready');
}

const cache = new Map();

export function checkCommitTrace(phases) {
  const key = phases.join(',');
  if (cache.has(key)) return cache.get(key);
  const result = checkCommitPhases(phases);
  cache.set(key, result);
  return result;
}

function checkCommitPhases(phases) {
  if (!phases.length) return { accepted: true };
  const prepares = phases.filter((phase) => phase === 'prepare').length;
  if (prepares > 2) return { accepted: false, outside: true };
  const scratch = mkdtempSync(join(tmpdir(), 'react-tla-commit-'));
  try {
    cpSync(new URL('CommitPhase.tla', assets), join(scratch, 'CommitPhase.tla'));
    cpSync(new URL('HostCommit.tla', assets), join(scratch, 'HostCommit.tla'));
    writeFileSync(join(scratch, 'CommitObservation.tla'), observation(phases));
    const config = [
      'INIT HostInit',
      'NEXT HostNext',
      'CHECK_DEADLOCK FALSE',
      'INVARIANTS WellTyped NeverAccepted',
      '',
    ].join('\n');
    writeFileSync(join(scratch, 'Host.cfg'), config);
    const { status, output } = checkModule('HostCommit.tla', 'Host.cfg', scratch);
    const accepted = status !== 0 && /Invariant NeverAccepted is violated/.test(output);
    return { accepted, output };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
