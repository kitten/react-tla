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

export const owedPassiveFixture = {
  id: 'passive-owed-before-next-commit',
  steps: [
    { op: 'begin', lane: 'concurrent' },
    { op: 'pause' },
    { op: 'discrete' },
  ],
};

export function makeCommitFixture({ react, scheduler, reconciler, constants }, host, root, emit) {
  let setValue;
  const log = [];
  class Snap extends react.Component {
    getSnapshotBeforeUpdate() {
      emit('commit-phase', { phase: 'snapshot' });
      return null;
    }
    componentDidUpdate() {}
    render() { return this.props.children; }
  }
  function Screen() {
    const [value, set] = react.useState(0);
    setValue = set;
    react.useLayoutEffect(() => {
      log.push('layout');
      emit('commit-phase', { phase: 'layout' });
      scheduler.log('layout');
    });
    react.useEffect(() => {
      log.push('passive');
      emit('commit-phase', { phase: 'passive' });
    });
    return react.createElement(Snap, null, react.createElement('commit-mark', { value: String(value) }));
  }
  reconciler.updateContainer(react.createElement(Screen), root, null, null);
  host.drainMicrotasks();
  scheduler.unstable_flushAllWithoutAsserting();
  host.drainMicrotasks();
  log.length = 0;
  emit('commit-phase', { phase: 'ready' });
  const withPriority = (priority, run) => {
    const previous = host.config.getCurrentUpdatePriority();
    host.config.setCurrentUpdatePriority(priority);
    try { run(); } finally { host.config.setCurrentUpdatePriority(previous); }
  };
  const report = (op, fields = {}) => emit('commit-view', { op, log: log.join(','), ...fields });
  return {
    step({ op, lane = 'sync' }) {
      if (op === 'drain') {
        host.drainMicrotasks();
        scheduler.unstable_flushAllWithoutAsserting();
        host.drainMicrotasks();
        log.length = 0;
        return;
      }
      if (op === 'begin') {
        log.length = 0;
        if (lane === 'sync') withPriority(constants.DiscreteEventPriority, () => setValue((value) => value + 1));
        else react.startTransition(() => setValue((value) => value + 1));
        host.drainMicrotasks();
        report(op);
        return;
      }
      if (op === 'layout') {
        scheduler.unstable_flushNumberOfYields(1);
        host.drainMicrotasks();
        report(op);
        return;
      }
      if (op === 'pause') {
        // The mount already logged a yield. Clear it so this flush stops on the layout effect's scheduler.log, before the passive task.
        scheduler.unstable_clearLog();
        scheduler.unstable_flushNumberOfYields(1);
        const pending = scheduler.unstable_hasPendingWork() ? 1 : 0;
        if (log.join(',') !== 'layout' || pending !== 1) {
          throw new Error('Passive task was not left pending after layout');
        }
        report(op, { pending });
        return;
      }
      if (op === 'discrete') {
        withPriority(constants.DiscreteEventPriority, () => setValue((value) => value + 1));
        host.drainMicrotasks();
        report(op);
        return;
      }
      if (op === 'flush') {
        scheduler.unstable_flushAllWithoutAsserting();
        host.drainMicrotasks();
        report(op);
        return;
      }
      if (op === 'again') {
        withPriority(constants.DiscreteEventPriority, () => setValue((value) => value + 1));
        host.drainMicrotasks();
        scheduler.unstable_flushAllWithoutAsserting();
        host.drainMicrotasks();
        report(op);
        return;
      }
      throw new Error(`Unknown commit host step: ${op}`);
    },
  };
}
