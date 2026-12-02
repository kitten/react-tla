import { readFileSync } from 'node:fs';
import { check } from 'tla-ts';

const assets = new URL('./', import.meta.url);
const commitModel = readFileSync(new URL('CommitPhase.tla', assets), 'utf8');
const hostCommit = readFileSync(new URL('HostCommit.tla', assets), 'utf8');
const hostConfig = [
  'INIT HostInit',
  'NEXT HostNext',
  'CHECK_DEADLOCK FALSE',
  'INVARIANTS WellTyped NeverAccepted',
  '',
].join('\n');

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

export async function checkCommitTrace(phases) {
  const key = phases.join(',');
  if (cache.has(key)) return cache.get(key);
  const result = await checkCommitPhases(phases);
  cache.set(key, result);
  return result;
}

async function checkCommitPhases(phases) {
  if (!phases.length) return { accepted: true };
  const prepares = phases.filter((phase) => phase === 'prepare').length;
  if (prepares > 2) return { accepted: false, outside: true };
  const result = await check({
    source: hostCommit,
    config: hostConfig,
    workers: 1,
    loadModule: (name) => ({ CommitPhase: commitModel, CommitObservation: observation(phases) })[name],
  });
  const accepted = result.status === 'invariant-violation' && result.violation?.name === 'NeverAccepted';
  if (!accepted && result.status !== 'success') {
    throw new Error(`Commit trace checker ${result.status}: ${result.failure?.message ?? result.violation?.name}`);
  }
  return { accepted };
}
