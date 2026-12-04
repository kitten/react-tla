import { setImmediate } from 'node:timers/promises';

export function makeReconcilerFixture({ react, scheduler, reconciler }, host, root, emit) {
  const h = react.createElement;
  const context = react.createContext(0);
  let step = 0, set, generation = 0, version = 0, wake;
  let blocked;
  const subscriptions = new Set();
  const live = new Set();
  const report = (op, data) => emit('reconciler', { step, op, data: JSON.stringify(data) });
  const subscribe = fn => { subscriptions.add(fn); return () => subscriptions.delete(fn); };
  const getSnapshot = () => version;
  const attach = value => {
    if (live.has(value)) throw new Error('Ref attached twice');
    live.add(value);
    report('attach', value);
    return () => {
      if (!live.delete(value)) throw new Error('Ref cleanup without an attachment');
      report('detach', value);
    };
  };

  function useEvents(node, deps) {
    react.useLayoutEffect(() => {
      report('effect', { node, slot: 1, kind: 'layout-setup' });
      return () => report('effect', { node, slot: 1, kind: 'layout-clean' });
    }, deps);
    react.useEffect(() => {
      report('effect', { node, slot: 1, kind: 'passive-setup' });
      return () => report('effect', { node, slot: 1, kind: 'passive-clean' });
    }, deps);
  }
  function BranchChild() { useEvents(6, []); return null; }
  function Branch() { useEvents(5, []); return h(BranchChild); }

  function Item({ name, kind }) {
    const [identity] = react.useState(() => ++generation);
    react.useImperativeHandle(attach, () => identity, [identity]);
    return h('item', { name, kind, identity }, name === 'a' && kind === 'item' ? h(Branch) : null);
  }
  function Replacement(props) { return h(Item, props); }

  function Reader({ node, children }) {
    const value = react.useContext(context);
    const snapshot = react.useSyncExternalStore(subscribe, getSnapshot);
    if (node === 3) scheduler.log('reader');
    report('read', { node, value, snapshot });
    useEvents(node, [value]);
    return [h('reader', { key: 'read', node, value, snapshot }), children];
  }

  function Content({ data }) {
    if (data.wait && blocked) {
      report('suspend', data.id);
      throw blocked;
    }
    const children = data.children.map(([name, kind]) =>
      h(kind === 'item' ? Item : Replacement, { key: name, name, kind }));
    return h(context.Provider, { value: data.context },
      h('summary', { ids: data.ids, value: data.context }),
      h('group', null, children),
      h(Reader, { node: 3 }, h(Reader, { node: 4 })));
  }
  function App({ initial }) {
    const [data, update] = react.useState({ ...initial, ids: [initial.id] });
    set = update;
    return h(react.Suspense, { fallback: h('fallback') }, h(Content, { data }));
  }

  function snapshot() {
    const [summary, group, one, two] = host.container.children;
    if (!summary) return null;
    if ([summary.type, one?.type, two?.type, group?.type].join() !== 'summary,reader,reader,group' ||
        host.container.children.length !== 4 ||
        [summary, one, two, group, ...group.children].some(node => node.hidden)) {
      throw new Error('Expected one complete visible tree');
    }
    return {
      applied: summary.props.ids, context: summary.props.value,
      contextReads: [one.props.value, two.props.value],
      storeReads: [one.props.snapshot, two.props.snapshot],
      children: group.children.map(({ props }) => [[props.name, props.kind], props.identity]),
    };
  }

  host.setCommitObserver(op => {
    if (op === 'publish') report('publish', { frame: snapshot(), attached: [...live].sort((a, b) => a - b) });
  });
  const sync = fn => reconciler.flushSyncFromReconciler(fn);
  const update = input => set(old => ({ ...input, ids: [...old.ids, input.id] }));
  return {
    async step(input) {
      step++;
      scheduler.unstable_clearLog();
      report('start', input.op);
      switch (input.op) {
        case 'mount':
          sync(() => reconciler.updateContainer(h(App, { initial: input }), root, null, null));
          break;
        case 'defer':
          if (input.wait) {
            wake = Promise.withResolvers();
            blocked = { rtlaSuspense: 'root', then: (...args) => wake.promise.then(...args) };
          }
          react.startTransition(() => update(input));
          break;
        case 'urgent':
          sync(() => {
            if (input.notify) {
              version++;
              for (const notify of [...subscriptions]) notify();
            }
            update(input);
          });
          break;
        case 'slice': scheduler.unstable_flushNumberOfYields(1); break;
        case 'drain': scheduler.unstable_flushAllWithoutAsserting(); break;
        case 'ping':
          blocked = null;
          wake.resolve();
          await setImmediate();
          break;
        default: throw new Error('Unknown reconciler fixture input');
      }
      host.drainMicrotasks();
      report('end', { frame: snapshot(), attached: [...live].sort((a, b) => a - b) });
    },
  };
}
