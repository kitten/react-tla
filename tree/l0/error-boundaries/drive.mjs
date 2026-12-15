import { flushWithMicrotasks } from '../../../harness/adapter/drive.mjs';
const scenarios = {
  'nearest-and-reset': ['mount', 'increment', 'fail', 'repair-input', 'replace-key'],
  'fallback-throws': ['mount', 'fail'],
  'uncaught-and-remount': ['mount', 'fail', 'replace-key'],
  'retry-recovers': ['mount', 'transient'],
};

export const fixtures = Object.entries(scenarios).map(([id, ops]) => ({
  id, steps: ops.map(op => ({ id, op })),
}));

export function makeErrorBoundariesFixture({ react, scheduler, reconciler }, host, root, emit) {
  const h = react.createElement;
  const childError = new Error('child');
  const fallbackError = new Error('fallback');
  let step, dispatch, remaining, key = 0;
  const log = (op, value) => emit('error-boundaries', { step, op, payload: JSON.stringify(value) });
  const snapshot = () => host.container.children.map(({ type, props, hidden }) =>
    [type, props.value, Boolean(hidden)]);

  class Boundary extends react.Component {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidCatch(error) { log('caught-by', [this.props.position, error.message]); }
    render() {
      if (!this.state.failed) return this.props.children;
      if (this.props.brokenFallback) throw fallbackError;
      return h('fallback', { value: this.props.position });
    }
  }
  class PassThrough extends react.Component {
    render() { return this.props.children; }
  }
  function Child() {
    const [value, set] = react.useState(7);
    dispatch = set;
    if (remaining !== 0) {
      if (remaining > 0) remaining--;
      log('throw', 'child');
      throw childError;
    }
    return h('child', { value });
  }

  host.setCommitObserver(phase => {
    if (phase === 'publish') log('publish', snapshot());
  });
  const sync = callback => reconciler.flushSyncFromReconciler(callback);
  return {
    error(channel, error, info) {
      log('report', { channel, message: error.message, cause: error.cause?.message ?? null,
        stack: typeof info?.componentStack === 'string' });
    },
    step({ id, op }) {
      step = op;
      log('begin', op);
      remaining = op === 'fail' ? -1 : op === 'transient' ? 1 : 0;
      if (op === 'replace-key') key++;
      let element = h(Child);
      if (id !== 'uncaught-and-remount') {
        element = h(Boundary, { key, position: 3 },
          h(Boundary, { position: 2, brokenFallback: id === 'fallback-throws' },
            h(PassThrough, null, element)));
      }
      const update = () => reconciler.updateContainer(element, root, null, null);
      if (op === 'increment') sync(() => dispatch(9));
      else if (op === 'transient' || op === 'fail') update();
      else sync(update);
      flushWithMicrotasks(host, scheduler);
      log('view', snapshot());
    },
  };
}
