import { readFileSync } from 'node:fs';

export const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url)));

export const requiredIds = [
  'happy-path',
  'yield-then-resume',
  'yield-then-restart',
  'unwind-before-complete',
];

const fields = ['op', 'flag', 'className', 'size', 'phase', 'begun', 'done', 'recorded', 'renderClass', 'attempt'];

const blank = {
  op: 'begin',
  flag: false,
  className: 'none',
  size: 1,
  phase: 'idle',
  begun: 0,
  done: 0,
  recorded: 0,
  renderClass: 'none',
  attempt: 0,
};

function tla(value) {
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
  if (typeof value === 'string') return JSON.stringify(value);
  throw new Error(`Unexpected fixture value: ${value}`);
}

export function normalize(step) {
  const record = { ...blank, ...step };
  return Object.fromEntries(fields.map((name) => [name, record[name]]));
}

export function traceSteps(list = fixtures) {
  const steps = [];
  for (const [index, fixture] of list.entries()) {
    if (index > 0) steps.push({ op: 'reset' });
    for (const step of fixture.steps) steps.push(step);
  }
  return steps.map(normalize);
}

function record(step) {
  return `[${fields.map((name) => `${name} |-> ${tla(step[name])}`).join(', ')}]`;
}

export function observation(list = fixtures) {
  const steps = traceSteps(list);
  return [
    '---- MODULE RenderObservation ----',
    'EXTENDS Sequences',
    `Steps == <<${steps.map(record).join(',\n  ')}>>`,
    'Goal == Len(Steps)',
    '====',
    '',
  ].join('\n');
}

const chainLog = (log) => log === '' || /^(3,2,1)(,3,2,1)*$/.test(log);

export function acceptRender(views) {
  let dropped = false;
  return views.every((view) => {
    if (dropped) return true;
    if (view.op === 'unwind') {
      dropped = view.fallback === 1;
      return dropped;
    }
    if (view.op === 'yield') {
      const finished = view.log === '3,2,1' || view.log === '3,2,1,3,2,1';
      return view.pending === 1 && !finished;
    }
    if (view.op === 'begin' || view.op === 'restart') {
      return view.pending === 0 && view.leaf === 1 && chainLog(view.log);
    }
    if (view.op === 'complete') return view.pending === 0;
    return false;
  });
}

export function makeRenderFixture({ react, scheduler, reconciler, constants }, host, _root, emit) {
  const quiet = () => {};
  const root = reconciler.createContainer(
    host.container, constants.ConcurrentRoot, null, false, null, '',
    quiet, quiet, quiet, () => {}, null,
  );
  let log = [];
  let setLabel;
  let depth = 3;
  let failAt = 0;
  function Chain({ level, label }) {
    log.push(level);
    scheduler.log(String(level));
    if (failAt !== 0 && level === failAt) throw new Error('unwind');
    if (level <= 1) return react.createElement('render-leaf', { label: String(label) });
    return react.createElement(Chain, { level: level - 1, label });
  }
  class Boundary extends react.Component {
    constructor(props) {
      super(props);
      this.state = { failed: false };
    }
    static getDerivedStateFromError() { return { failed: true }; }
    render() {
      if (this.state.failed) return react.createElement('render-fallback');
      return this.props.children;
    }
  }
  function Screen() {
    const [label, set] = react.useState(0);
    setLabel = set;
    return react.createElement(Boundary, null, react.createElement(Chain, { level: depth, label }));
  }
  const mount = () => {
    log = [];
    reconciler.updateContainer(react.createElement(Screen), root, null, null);
    host.drainMicrotasks();
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
    log = [];
    scheduler.unstable_clearLog();
  };
  mount();
  const withPriority = (priority, run) => {
    const previous = host.config.getCurrentUpdatePriority();
    host.config.setCurrentUpdatePriority(priority);
    try { run(); } finally { host.config.setCurrentUpdatePriority(previous); }
  };
  const report = (op) => {
    emit('render-view', {
      op,
      log: log.join(','),
      pending: scheduler.unstable_hasPendingWork() ? 1 : 0,
      leaf: host.container.children.length,
      fallback: host.container.children[0]?.type === 'render-fallback' ? 1 : 0,
    });
  };
  return {
    step({ op }) {
      if (op === 'drain') {
        host.drainMicrotasks();
        scheduler.unstable_flushAllWithoutAsserting();
        host.drainMicrotasks();
        log = [];
        return;
      }
      if (op === 'begin') {
        log = [];
        failAt = 0;
        withPriority(constants.DiscreteEventPriority, () => setLabel((value) => value + 1));
        host.drainMicrotasks();
        scheduler.unstable_flushAllWithoutAsserting();
        host.drainMicrotasks();
        report(op);
        return;
      }
      if (op === 'yield') {
        log = [];
        scheduler.unstable_clearLog();
        react.startTransition(() => setLabel((value) => value + 1));
        host.drainMicrotasks();
        scheduler.unstable_flushNumberOfYields(1);
        report(op);
        return;
      }
      if (op === 'restart') {
        log = [];
        withPriority(constants.DiscreteEventPriority, () => setLabel((value) => value + 1));
        host.drainMicrotasks();
        scheduler.unstable_flushAllWithoutAsserting();
        host.drainMicrotasks();
        report(op);
        return;
      }
      if (op === 'unwind') {
        log = [];
        failAt = 1;
        try {
          withPriority(constants.DiscreteEventPriority, () => setLabel((value) => value + 1));
          host.drainMicrotasks();
          scheduler.unstable_flushAllWithoutAsserting();
          host.drainMicrotasks();
        } catch {
          log.push('caught');
        }
        report(op);
        failAt = 0;
        return;
      }
      if (op === 'complete') {
        scheduler.unstable_flushAllWithoutAsserting();
        host.drainMicrotasks();
        report(op);
        return;
      }
      throw new Error(`Unknown render fixture step: ${op}`);
    },
  };
}
