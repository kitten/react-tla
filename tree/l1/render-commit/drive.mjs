export const fixtures = [
  { id: 'live-update', steps: [
    { op: 'sync', values: [0, 0] }, { op: 'sync', values: [1, 1] },
  ] },
  { id: 'equal-dependencies', steps: [
    { op: 'sync', values: [0, 0] }, { op: 'sync', values: [0, 0] },
  ] },
  { id: 'delete-subtree', steps: [
    { op: 'sync', values: [0, 0] }, { op: 'sync', values: [] },
  ] },
  { id: 'delete-child-update-parent', steps: [
    { op: 'sync', values: [0, 0] }, { op: 'sync', values: [1] },
  ] },
  { id: 'passive-before-next-commit', steps: [
    { op: 'paint', values: [0, 0] }, { op: 'paint', values: [1, 1] }, { op: 'drain' },
  ] },
  { id: 'insertion-window', steps: [{ op: 'sync', values: [0, 0], insertion: true }] },
  { id: 'resume-completed-tree', steps: [
    { op: 'sync', values: [0, 0] }, { op: 'slice', values: [1, 1] }, { op: 'paint' }, { op: 'drain' },
  ] },
  { id: 'discard-partial-tree', steps: [
    { op: 'sync', values: [0, 0] }, { op: 'slice', values: [7, 7] }, { op: 'sync', values: [1, 1] },
  ] },
];

export function makeCycleFixture({ react, scheduler, reconciler }, host, root, emit) {
  const h = react.createElement;
  let log = [];
  const snapshot = () => {
    const parent = host.container.children[0];
    if (!parent) return [];
    const child = parent.children[0];
    return child ? [parent.props.value, child.props.value] : [parent.props.value];
  };
  host.setCommitObserver((type) => log.push({ type, screen: snapshot() }));

  function effect(kind, node, value) {
    const setup = () => {
      log.push({ type: kind + '-setup', node, value, screen: snapshot() });
      return () => log.push({ type: kind + '-clean', node, value, screen: snapshot() });
    };
    if (kind === 'layout') react.useLayoutEffect(setup, [value]);
    else react.useEffect(setup, [value]);
  }

  function Child({ value }) {
    log.push({ type: 'render', node: 2, value });
    scheduler.log('child');
    effect('layout', 2, value);
    effect('passive', 2, value);
    return h('cycle-child', { value });
  }

  function Parent({ values, insertion }) {
    const value = values[0];
    log.push({ type: 'render', node: 1, value });
    scheduler.log('parent');
    react.useInsertionEffect(() => {
      if (insertion) log.push({ type: 'insertion', node: 1 });
    }, [insertion]);
    effect('layout', 1, value);
    effect('passive', 1, value);
    return h('cycle-parent', { value }, values.length > 1 ? h(Child, { value: values[1] }) : null);
  }

  return {
    step({ op, values, insertion = false }) {
      log = [];
      const before = snapshot();
      scheduler.unstable_clearLog();
      if (values) {
        const element = values.length ? h(Parent, { values, insertion }) : null;
        const update = () => reconciler.updateContainer(element, root, null, null);
        if (op === 'sync') reconciler.flushSyncFromReconciler(update);
        else react.startTransition(update);
        host.drainMicrotasks();
      }
      if (op === 'slice') scheduler.unstable_flushNumberOfYields(1);
      else if (op === 'paint') scheduler.unstable_flushUntilNextPaint();
      else scheduler.unstable_flushAllWithoutAsserting();
      emit('cycle-window', { data: JSON.stringify({
        op, before, log, after: snapshot(), pending: scheduler.unstable_hasPendingWork(),
      }) });
    },
  };
}
