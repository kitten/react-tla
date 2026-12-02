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

export function makeRenderFixture({ react, scheduler, reconciler, constants }, host, _root, emit) {
  const quiet = () => {};
  const root = reconciler.createContainer(
    host.container, constants.ConcurrentRoot, null, false, null, '',
    quiet, quiet, quiet, () => {}, null,
  );
  let log = [];
  let label = 0;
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
  const update = () => reconciler.updateContainer(
    react.createElement(Boundary, null, react.createElement(Chain, { level: 3, label: ++label })),
    root, null, null,
  );
  const mount = () => {
    log = [];
    update();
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
  let slicing = false;
  const publication = () => String(host.container.children[0]?.props?.label ?? '');
  const observe = (input, run) => {
    log = [];
    const before = publication();
    run();
    emit('render-view', {
      input,
      log: log.join(','),
      pending: scheduler.unstable_hasPendingWork() ? 1 : 0,
      published: publication() !== before ? 1 : 0,
      fallback: host.container.children[0]?.type === 'render-fallback' ? 1 : 0,
    });
  };
  const flush = () => {
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
  };
  const sync = () => {
    withPriority(constants.DiscreteEventPriority, update);
    host.drainMicrotasks();
  };
  return {
    step({ op }) {
      switch (op) {
        case 'drain':
        case 'complete':
          slicing = false;
          observe('flush', flush);
          return;
        case 'begin':
        case 'restart':
          slicing = false;
          observe('sync', sync);
          observe('flush', flush);
          return;
        case 'yield':
          observe('slice', () => {
            scheduler.unstable_clearLog();
            if (!slicing) react.startTransition(update);
            host.drainMicrotasks();
            scheduler.unstable_flushNumberOfYields(1);
            slicing = scheduler.unstable_hasPendingWork();
          });
          return;
        case 'unwind':
          slicing = false;
          failAt = 1;
          try {
            observe('throw', () => { sync(); flush(); });
          } finally {
            failAt = 0;
          }
          return;
        default: throw new Error(`Unknown render fixture step: ${op}`);
      }
    },
  };
}
