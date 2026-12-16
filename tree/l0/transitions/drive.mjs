import { flushWithMicrotasks } from '../../../harness/adapter/drive.mjs';
import { setImmediate } from 'node:timers/promises';

export const fixtures = Object.entries({
  scope: ['global', 'drain', 'start-await', 'settle-scope', 'drain'],
  entanglement: ['start-a', 'start-b', 'settle-a', 'settle-b'],
  optimistic: ['optimistic', 'rebase', 'settle-optimistic'],
  deferred: ['initial', 'drain', 'urgent-one', 'urgent-two', 'drain', 'deferred-three'],
  actions: ['actions', 'settle-first', 'settle-second'],
  'action-failure': ['actions', 'reject-first'],
}).map(([id, ops]) => ({ id, steps: ['mount', ...ops].map(op => ({ op, id })) }));

export function makeTransitionsFixture({ react, scheduler, reconciler }, host, root, emit) {
  const h = react.createElement;
  let controls, step, fixture, firstStart;
  const waits = new Map();
  const report = (op, data) => emit('transitions', { step, op, payload: JSON.stringify(data) });
  const wait = id => {
    const deferred = Promise.withResolvers();
    waits.set(id, deferred);
    return deferred.promise;
  };
  function App() {
    const [value, set] = react.useState(0);
    const [base, setBase] = react.useState(10);
    const [optimistic, add] = react.useOptimistic(base, (state, delta) => state + delta);
    const [input, setInput] = react.useState(1);
    const deferred = react.useDeferredValue(input, fixture === 'deferred' ? 0 : undefined);
    const [pendingA, startA] = react.useTransition();
    const [pendingB, startB] = react.useTransition();
    const [state, dispatch, actionPending] = react.useActionState(async (previous, id) => {
      report('action', { previous, id });
      await wait(id);
      return previous * 10 + id;
    }, 0);
    firstStart ??= startA;
    controls = { set, setBase, add, setInput, startA, startB, dispatch };
    return h('view', { value, base, optimistic, input, deferred, pendingA, pendingB,
      state, actionPending, stable: firstStart === startA });
  }
  class Boundary extends react.Component {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    render() { return this.state.failed ? h('error') : this.props.children; }
  }
  const view = () => {
    const node = host.container.children[0];
    if (!node || node.hidden) return null;
    if (node.type === 'error') return { error: true };
    const { children, ...props } = node.props;
    return props;
  };
  host.setCommitObserver(phase => {
    if (phase === 'publish') report('publish', view());
  });
  const sync = callback => reconciler.flushSyncFromReconciler(callback);
  function drain() {
    flushWithMicrotasks(host, scheduler);
  }
  async function settle(id, reject = false, flush = true) {
    const deferred = waits.get(id);
    if (!deferred) throw new Error(`No action waiting for ${id}`);
    report('settle', id);
    if (reject) deferred.reject(new Error('action failed'));
    else deferred.resolve();
    await setImmediate();
    if (flush) drain();
  }
  return {
    async step({ op, id }) {
      step = op;
      emit.setTransitionsStep(op);
      fixture = id;
      switch (op) {
        case 'mount':
          sync(() => reconciler.updateContainer(h(Boundary, null, h(App)), root, null, null));
          if (id !== 'deferred') drain();
          break;
        case 'initial': break;
        case 'drain': drain(); break;
        case 'global':
          sync(() => {
            const result = react.startTransition(() => {
              report('callback', 'global');
              controls.set(n => n + 10);
            });
            report('returned', { undefined: result === undefined });
            controls.set(n => n + 1);
          });
          break;
        case 'start-await':
          react.startTransition(async () => {
            report('callback', 'async');
            await wait('scope');
            sync(() => {
              controls.set(n => n + 1);
              react.startTransition(() => controls.set(n => n + 10));
            });
          });
          drain();
          break;
        case 'settle-scope': await settle('scope', false, false); break;
        case 'start-a': controls.startA(() => wait('a')); drain(); break;
        case 'start-b': controls.startB(() => wait('b')); drain(); break;
        case 'settle-a': await settle('a'); break;
        case 'settle-b': await settle('b'); break;
        case 'optimistic':
          controls.startA(() => { controls.add(5); return wait('optimistic'); });
          drain();
          break;
        case 'rebase': sync(() => controls.setBase(20)); break;
        case 'settle-optimistic': await settle('optimistic'); break;
        case 'urgent-one': sync(() => controls.setInput(2)); break;
        case 'urgent-two': sync(() => controls.setInput(3)); break;
        case 'deferred-three': react.startTransition(() => controls.setInput(4)); drain(); break;
        case 'actions':
          react.startTransition(() => { controls.dispatch(1); controls.dispatch(2); });
          drain();
          break;
        case 'settle-first': await settle(1); break;
        case 'settle-second': await settle(2); break;
        case 'reject-first': await settle(1, true); break;
        default: throw new Error(`Unknown transitions step ${op}`);
      }
      report('view', view());
    },
  };
}
