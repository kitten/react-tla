export const fixtures = [
  { id: 'entangled-deferred-lanes', steps: [
    { op: 'defer', ids: [1] }, { op: 'defer', ids: [2] }, { op: 'slice' }, { op: 'drain' },
  ] },
  { id: 'uninterrupted', steps: [{ op: 'defer', ids: [1] }, { op: 'drain' }] },
  { id: 'resume-after-hook-drain', steps: [{ op: 'defer', ids: [1] }, { op: 'slice' }, { op: 'drain' }] },
  { id: 'sync-overtakes-unread-transition', steps: [
    { op: 'defer', ids: [1] }, { op: 'sync', ids: [2] }, { op: 'drain' },
  ] },
  { id: 'restart-after-hook-drain', steps: [
    { op: 'defer', ids: [1, 2] }, { op: 'slice' }, { op: 'sync', ids: [3] }, { op: 'drain' },
  ] },
];

function ring(last) {
  if (!last) return [];
  const lanes = [];
  let item = last.next;
  do {
    lanes.push({ lane: item.lane, id: item.action });
    item = item.next;
  } while (item !== last.next);
  return lanes;
}

export function makeConcurrentFixture({ react, reconciler, scheduler }, host, root, emit, grey) {
  const h = react.createElement;
  let dispatch;
  let reads = [];
  let publications = [];
  const screen = () => host.container.children[0]?.props.value ?? [];
  function Hook() {
    const [value, set] = react.useReducer((prior, id) => [...prior, id], []);
    dispatch = set;
    reads.push(value);
    scheduler.log('hook');
    return h('concurrent-value', { value });
  }
  function Parent() { return h(Hook); }
  host.setCommitObserver((type) => {
    if (type === 'publish') publications.push(screen());
  });
  reconciler.flushSyncFromReconciler(() => reconciler.updateContainer(h(Parent), root, null, null));
  host.drainMicrotasks();
  emit('concurrent-mounted');
  const view = () => {
    const parent = root.current.child;
    const hook = parent.child;
    return {
      root: root.pendingLanes, parent: parent.childLanes, hook: hook.lanes,
      pending: ring(hook.memoizedState.queue.pending), base: ring(hook.memoizedState.baseQueue),
      edges: root.entanglements.flatMap((mask, bit) => mask ? [[2 ** bit, mask]] : []),
    };
  };
  return {
    step({ op, ids = [] }) {
      reads = [];
      publications = [];
      scheduler.unstable_clearLog();
      const before = screen();
      const prior = grey ? view() : undefined;
      if (op === 'defer') react.startTransition(() => ids.forEach(dispatch));
      else if (op === 'sync') reconciler.flushSyncFromReconciler(() => ids.forEach(dispatch));
      host.drainMicrotasks();
      if (op === 'slice') scheduler.unstable_flushNumberOfYields(1);
      else if (op === 'drain') scheduler.unstable_flushAllWithoutAsserting();
      emit('concurrent-window', { data: JSON.stringify({
        op, before, after: screen(), reads, publications, more: scheduler.unstable_hasPendingWork(),
        ...(grey ? { prior, lanes: view() } : {}),
      }) });
    },
  };
}
