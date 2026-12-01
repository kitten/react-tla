import { readFileSync } from 'node:fs';

export const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'));

const fresh = () => ({
  phase: 'idle',
  commits: 0,
  layouts: 0,
  owed: 0,
  passive: false,
  count: 0,
  n0: 'none',
  n1: 'none',
  n2: 'none',
  finished: true,
  ran: false,
  flushes: 0,
  snapCount: 0,
  snap0: 'none',
  snap1: 'none',
  snap2: 'none',
});

const treeOk = (size, a, b, c) =>
  (size === 0 && a === 'none' && b === 'none' && c === 'none') ||
  (size === 1 && a !== 'none' && b === 'none' && c === 'none') ||
  (size === 2 && a !== 'none' && b !== 'none' && c === 'none' && a !== b) ||
  (size === 3 && a !== 'none' && b !== 'none' && c !== 'none' && a !== b && a !== c && b !== c);

function begin(state, step) {
  if (state.phase !== 'idle' || state.commits !== state.layouts || state.commits >= 2 || state.owed !== 0) return;
  if (!treeOk(step.size, step.a, step.b, step.c)) return;
  state.phase = 'before-mutation';
  state.commits += 1;
  state.finished = false;
  state.ran = false;
  state.passive = step.passive;
  state.owed = step.passive ? 1 : 0;
  state.count = step.size;
  state.n0 = step.a;
  state.n1 = step.b;
  state.n2 = step.c;
  state.snapCount = step.size;
  state.snap0 = step.a;
  state.snap1 = step.b;
  state.snap2 = step.c;
}

function apply(state, step) {
  if (step.op === 'begin') begin(state, step);
  else if (step.op === 'mutate') {
    if (state.phase !== 'before-mutation') return;
    state.phase = 'mutation';
    state.ran = false;
  } else if (step.op === 'layout') {
    if (state.phase !== 'mutation') return;
    state.phase = 'idle';
    state.layouts = state.commits;
    state.finished = true;
  } else if (step.op === 'flush') {
    if (state.phase !== 'idle' || state.commits !== state.layouts || state.owed !== 1) return;
    state.owed = 0;
    state.ran = true;
    state.flushes += 1;
  } else {
    throw new Error(`Unknown commit fixture step: ${step.op}`);
  }
}

export function replay(fixture) {
  const state = fresh();
  for (const step of fixture.steps) apply(state, step);
  return {
    phase: state.phase,
    commits: state.commits,
    layouts: state.layouts,
    owed: state.owed,
    passive: state.passive,
    count: state.count,
    n0: state.n0,
    n1: state.n1,
    n2: state.n2,
    finished: state.finished,
    ran: state.ran,
    flushes: state.flushes,
  };
}
