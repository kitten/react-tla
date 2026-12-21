import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import { readFileSync } from 'node:fs';
import { hostTraceAccepted, hostTraceConfig } from '../../../kit/host-replay.mjs';
import { check } from '../../../src/models/engine/model-check.mjs';

const assets = new URL('./', import.meta.url);
const commitModel = readFileSync(new URL('CommitPhase.tla', assets), 'utf8');
const hostCommit = readFileSync(new URL('HostCommit.tla', assets), 'utf8');

export const commitOutsideBound = Object.freeze({ constant: 'MaxCommits', value: 2 });

function observation(steps, endAt) {
  const body = steps.map((step) => JSON.stringify(step)).join(', ');
  return [
    '---- MODULE CommitObservation ----',
    `Steps == <<${body}>>`,
    `MaxCommits == ${commitOutsideBound.value}`,
    `EndAt == ${JSON.stringify(endAt)}`,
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

export async function checkCommitTrace(phases, { endAt = 'passive' } = {}) {
  if (!['mutation', 'reset', 'layout', 'passive'].includes(endAt)) {
    throw new Error(`Unknown commit observation endpoint: ${endAt}`);
  }
  const key = JSON.stringify([endAt, phases]);
  if (cache.has(key)) return cache.get(key);
  const result = await checkCommitPhases(phases, endAt);
  cache.set(key, result);
  return result;
}

async function checkCommitPhases(phases, endAt) {
  const prepares = phases.filter((phase) => phase === 'prepare').length;
  if (prepares > commitOutsideBound.value) {
    return { accepted: false, outside: true, outsideBound: commitOutsideBound };
  }
  const result = await check({
    source: hostCommit,
    config: hostTraceConfig,
    workers: 1,
    loadModule: (name) => ({ CommitPhase: commitModel, CommitObservation: observation(phases, endAt) })[name],
  });
  if (result.violation?.name === 'WellTyped') return { accepted: false };
  const accepted = hostTraceAccepted(result, 'Commit trace');
  if (accepted) checkTraceCursor(result, { rows: phases.length, start: 0 });
  return { accepted };
}

const throughLayout = ['prepare', 'snapshot', 'mutation', 'reset', 'layout'];
const complete = [...throughLayout, 'passive'];

function expectedSteps(steps) {
  let pending = false;
  let owed = false;
  return steps.map(({ op, lane }) => {
    const phases = [];
    if (op === 'begin' && lane === 'concurrent') pending = true;
    else if (op === 'begin' || op === 'again' || op === 'discrete') {
      if (owed) phases.push('passive');
      phases.push(...complete);
      owed = false;
    } else if (op === 'layout' || op === 'pause') {
      if (owed) phases.push('passive');
      if (pending) phases.push(...throughLayout);
      owed = pending;
      pending = false;
    } else if (op !== 'flush') {
      throw new Error(`Unsupported commit script step: ${op}`);
    }
    if (op === 'again' || op === 'flush') {
      if (owed) phases.push('passive');
      if (pending) phases.push(...complete);
      pending = owed = false;
    }
    return phases;
  });
}

export function expectedCommits(steps) {
  return expectedSteps(steps).flat().filter(phase => phase === 'prepare').length;
}

export async function checkCommitScript(steps, trace) {
  if (!steps.length) return { accepted: false };
  const expected = expectedSteps(steps);
  const script = expected.flat();
  let index = 0;
  let phases = [];
  const ready = trace.findIndex((event) => event.event === 'host:commit-phase' && event.phase === 'ready');
  if (ready < 0 || trace.slice(0, ready).some(event => event.event === 'host:commit-view')) {
    return { accepted: false };
  }
  for (const event of trace.slice(ready + 1)) {
    if (event.event === 'host:commit-phase') phases.push(event.phase);
    if (event.event === 'host:commit-view') {
      if (event.op === 'pause' && event.pending !== 1) return { accepted: false };
      const observed = expected[index];
      if (!observed || event.op !== steps[index].op || observed.length !== phases.length ||
          !observed.every((phase, i) => phase === phases[i])) return { accepted: false };
      index += 1;
      phases = [];
    }
  }
  if (index !== steps.length || phases.length) return { accepted: false };
  if (!script.length) return { accepted: false, stutter: true };
  return checkCommitTrace(script, { endAt: script.at(-1) });
}
