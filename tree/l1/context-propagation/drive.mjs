export function makeContextPropagationFixture({ react, scheduler, reconciler }, host, root, emit) {
  const h = react.createElement;
  const outer = react.createContext(0);
  const other = react.createContext(0);
  const setters = {};
  let step, serial = 0;
  const report = (op, data) => emit('context-propagation', { step, op, data: JSON.stringify(data) });

  const Reader = react.memo(function Reader({ id, context }) {
    const version = react.useContext(context);
    report('read', { id, version });
    scheduler.log(id);
    return h('context-reader', { id, version });
  });

  function Provider({ id, context, children }) {
    const [version, set] = react.useState(0);
    setters[id] = set;
    return h(context.Provider, { value: version }, h('context-provider', { id, version }), children);
  }

  function tree(shadow) {
    const reader = id => h(Reader, { id, context: outer });
    // This entire element, including both readers, stays referentially stable on outer updates.
    const inner = h(Provider, { id: 2, context: shadow ? outer : other }, reader(3), reader(4));
    return h(Provider, { id: 1, context: outer }, reader(1), reader(2), inner);
  }

  function snapshot() {
    const providers = [], readings = [];
    for (const { type, props, hidden } of host.container.children) {
      const target = type === 'context-provider' ? providers : readings;
      if (hidden || !['context-provider', 'context-reader'].includes(type) || props.id - 1 in target) {
        throw new Error('Invalid context host node');
      }
      target[props.id - 1] = props.version;
    }
    return { providers, readings };
  }

  host.setCommitObserver(op => {
    if (op === 'publish') report('publish', snapshot());
  });

  const sync = callback => reconciler.flushSyncFromReconciler(callback);
  return {
    step({ op, topology, provider, version }) {
      step = ++serial;
      scheduler.unstable_clearLog();
      report('start', op);
      if (op === 'mount') sync(() => reconciler.updateContainer(tree(topology === 'shadow'), root, null, null));
      if (op === 'defer') react.startTransition(() => setters[provider](version));
      if (op === 'sync') sync(() => setters[provider](version));
      host.drainMicrotasks();
      if (op === 'slice') scheduler.unstable_flushNumberOfYields(1);
      if (op === 'drain') scheduler.unstable_flushAllWithoutAsserting();
      host.drainMicrotasks();
      report('view', { snapshot: snapshot(), pending: scheduler.unstable_hasPendingWork() });
    },
  };
}
