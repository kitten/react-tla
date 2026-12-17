import { flushWithMicrotasks } from '../../../harness/adapter/drive.mjs';
const ordinary = [
  ['strict-both', true, true, true],
  ['strict-layout', true, true, false],
  ['strict-passive', true, false, true],
  ['ordinary-both', false, true, true],
].map(([id, strict, layout, passive]) => ({
  id, strict, layout, passive,
  steps: ['mount', 'update', 'same-deps', 'unmount', 'remount']
    .map(op => ({ op, strict, layout, passive })),
}));

export const fixtures = [
  ...ordinary,
  ...['effect', 'store'].map(reader => ({
    id: 'window-' + reader, reader, strict: true,
    steps: [{ op: 'mount', strict: true, reader }],
  })),
];

export function makeStrictModeFixture({ react, scheduler, reconciler }, host, root, emit) {
  let step, dispatch;
  const initial = 7;
  const log = (op, value) => emit('strict-mode', { step, op, payload: JSON.stringify(value) });
  const value = () => host.container.children[0]?.props.value ?? 0;
  const effect = (kind, n) => {
    log('setup', [kind, n]);
    return () => log('cleanup', [kind, n]);
  };

  function useProbe() {
    const [n, set] = react.useState(initial);
    dispatch = set;
    log('render', n);
    return n;
  }

  const view = (n, tick) => react.createElement('child', { value: n, tick });
  const useLayout = n => react.useLayoutEffect(() => effect('layout', n), [n]);
  const usePassive = n => react.useEffect(() => effect('passive', n), [n]);

  function Both({ tick }) {
    const n = useProbe();
    useLayout(n);
    usePassive(n);
    return view(n, tick);
  }

  function Layout({ tick }) {
    const n = useProbe();
    useLayout(n);
    return view(n, tick);
  }

  function Passive({ tick }) {
    const n = useProbe();
    usePassive(n);
    return view(n, tick);
  }

  let snapshot = initial;
  const listeners = new Set();
  const getSnapshot = () => snapshot;
  function subscribe(listener) {
    log('setup', 'sub');
    listeners.add(listener);
    return () => {
      log('cleanup', 'sub');
      listeners.delete(listener);
    };
  }

  function useWriter() {
    react.useEffect(() => {
      log('setup', 'writer');
      return () => {
        log('cleanup', 'writer');
        snapshot = 8;
        log('write', [snapshot, listeners.size]);
        for (const listener of listeners) listener();
      };
    }, []);
  }

  function EffectReader() {
    const [n, set] = react.useState(getSnapshot);
    react.useEffect(() => subscribe(() => set(getSnapshot())), []);
    useWriter();
    log('render', n);
    return view(n, 0);
  }

  function StoreReader() {
    const n = react.useSyncExternalStore(subscribe, getSnapshot);
    useWriter();
    log('render', n);
    return view(n, 0);
  }

  host.setCommitObserver(phase => {
    if (phase === 'publish') log('publish', value());
  });

  return {
    step({ op, strict, layout, passive, reader }) {
      step = op;
      log('begin', value());
      reconciler.flushSyncFromReconciler(() => {
        if (op === 'update') dispatch(8);
        else {
          const Component = reader === 'store' ? StoreReader : reader === 'effect' ? EffectReader :
            layout ? (passive ? Both : Layout) : Passive;
          const child = react.createElement(Component, { tick: op === 'same-deps' ? 1 : 0 });
          const element = strict ? react.createElement(react.StrictMode, null, child) : child;
          reconciler.updateContainer(op === 'unmount' ? null : element, root, null, null);
        }
      });
      flushWithMicrotasks(host, scheduler);
      log('end', value());
    },
  };
}
