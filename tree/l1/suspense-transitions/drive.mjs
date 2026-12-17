import { flushWithMicrotasks } from '../../../harness/adapter/drive.mjs';
import { setImmediate } from 'node:timers/promises';

export function makeSuspenseTransitionsFixture({ react, scheduler, reconciler }, host, root, emit) {
  const h = react.createElement;
  let controls, step, serial = 0;
  const report = (op, payload) => emit('suspense', { step, op, payload: JSON.stringify(payload) });
  const waits = Object.fromEntries(['a', 'b', 'one', 'two'].map(id => [id, Promise.withResolvers()]));
  const resources = Object.fromEntries(['a', 'b'].map(id => [id, {
    rtlaSuspense: id, ready: false,
    then(resolve, reject) { return waits[id].promise.then(resolve, reject); },
  }]));

  function Primary({ value, pending, input, base, optimistic, actionPending }) {
    const [identity] = react.useState(() => ++serial);
    const waiting = value ? ['a', 'b'].find(id => !resources[id].ready) : undefined;
    if (waiting) {
      report('throw', waiting);
      throw resources[waiting];
    }
    return h('primary', { identity, value, pending, input, base, optimistic, actionPending });
  }

  function App({ kind, initial }) {
    const [value, set] = react.useState(initial);
    const [pending, start] = react.useTransition();
    const [base, rebase] = react.useState(10);
    const [optimistic, add] = react.useOptimistic(base, (n, delta) => n + delta);
    const deferred = react.useDeferredValue(value);
    const [result, dispatch, actionPending] = react.useActionState(async (previous, id) => {
      report('action', [previous, id]);
      await waits[id].promise;
      return previous + 1;
    }, 0);
    controls = { set, start, rebase, add, dispatch };
    return h(Primary, { value: kind === 'deferred' ? deferred : kind === 'action' ? result : value,
      pending, input: kind === 'deferred' ? value : 0, base, optimistic, actionPending });
  }

  function PreviewApp() {
    const [identity] = react.useState(() => ++serial);
    const [value, set] = react.useState(0);
    const [input, setInput] = react.useState(0);
    const [pending, start] = react.useTransition();
    controls = { set, setInput, start };
    const blocker = value === 1 ? 'a' : 'b';
    if (value && !resources[blocker].ready) {
      report('throw', blocker);
      throw resources[blocker];
    }
    return h('primary', { identity, value, input, pending, base: 10, optimistic: 10, actionPending: false });
  }

  function snapshot() {
    return host.container.children.map(({ type, props, hidden }) => {
      const { children, ...fields } = props;
      return { type, hidden: Boolean(hidden), ...fields };
    });
  }
  host.setCommitObserver(phase => {
    if (phase === 'publish') report('publish', snapshot());
  });
  const sync = callback => reconciler.flushSyncFromReconciler(callback);
  const flush = () => {
    flushWithMicrotasks(host, scheduler);
  };
  function mount(kind, initial) {
    reconciler.updateContainer(h(react.Suspense, { fallback: h('fallback') },
      kind === 'urgent-over-preview' ? h(PreviewApp) : h(App, { kind, initial })), root, null, null);
  }
  function start(fn, hook = true) {
    const begin = hook ? controls.start : react.startTransition;
    const result = begin(() => {
      report('callback', true);
      return fn();
    });
    report('returned', result === undefined);
  }
  return {
    async step({ op, kind }) {
      step = op;
      emit.setSuspenseStep(op);
      switch (op) {
        case 'mount': sync(() => mount(kind, 0)); break;
        case 'first': start(() => mount(kind, 1), false); break;
        case 'urgent': sync(() => controls.set(1)); break;
        case 'transition': start(() => controls.set(1)); break;
        case 'preview':
          sync(() => { controls.setInput(1); start(() => controls.set(1)); });
          break;
        case 'interrupt':
          sync(() => { controls.setInput(3); controls.set(3); });
          break;
        case 'deferred': sync(() => controls.set(1)); break;
        case 'optimistic':
          start(() => { controls.add(5); controls.set(1); }); break;
        case 'async':
          start(() => { controls.set(1); return waits.one.promise; });
          start(() => waits.two.promise);
          break;
        case 'action':
          start(() => { controls.dispatch('one'); controls.dispatch('two'); }, false);
          break;
        case 'rebase': sync(() => controls.rebase(20)); break;
        case 'a': case 'b': case 'one': case 'two':
          scheduler.unstable_advanceTime(1000);
          if (resources[op]) resources[op].ready = true;
          report('settle', op);
          waits[op].resolve();
          report('after-notify', snapshot());
          await setImmediate();
          break;
        default: throw new Error('Unknown composition step ' + op);
      }
      flush();
      report('view', snapshot());
    },
  };
}
