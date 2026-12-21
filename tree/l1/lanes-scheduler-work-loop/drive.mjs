export function makeStarvationFixture({ react, scheduler, reconciler, constants }, host, root, emit, grey) {
  const h = react.createElement;
  const setters = {};
  const listeners = new Set();
  let resolved = false, step = 0;
  const wakeable = { then(resolve) { listeners.add(resolve); } };
  const report = (op, data) => emit('starvation', { step, op, data: JSON.stringify(data) });
  const snapshot = () => host.container.children.map(node => [node.type, node.props.value, Boolean(node.hidden)]);

  function Counter({ id }) {
    const [value, set] = react.useState(0);
    setters[id] = set;
    scheduler.log(id);
    if (id === 'blocked' && value && !resolved) throw wakeable;
    return h(id, { value });
  }

  function App({ blocked }) {
    return h(react.Fragment, null, h(Counter, { id: 'urgent' }), h(Counter, { id: 'deferred' }),
      blocked && h(react.Suspense, { fallback: h('fallback', { value: 0 }) }, h(Counter, { id: 'blocked' })));
  }

  host.setCommitObserver(op => { if (op === 'publish') report('publish', snapshot()); });
  const sync = callback => reconciler.flushSyncFromReconciler(callback);
  return {
    step({ op, kind, ms }) {
      step++;
      scheduler.unstable_clearLog();
      report('start', op);
      if (op === 'mount') sync(() => reconciler.updateContainer(h(App, { blocked: kind === 'blocked' }), root, null, null));
      if (op === 'offer') {
        if (kind === 'idle') {
          host.config.setCurrentUpdatePriority(constants.IdleEventPriority);
          try { setters.deferred(1); } finally { host.config.setCurrentUpdatePriority(constants.NoEventPriority); }
        }
        else react.startTransition(() => setters[kind === 'blocked' ? 'blocked' : 'deferred'](1));
      }
      if (op === 'advance') {
        const before = scheduler.unstable_now();
        scheduler.unstable_advanceTime(ms);
        if (scheduler.unstable_now() - before !== ms) throw new Error('Unexpected Scheduler clock advance');
      }
      if (op === 'boost') {
        host.config.setCurrentUpdatePriority(constants.ContinuousEventPriority);
        try { setters.urgent(v => v + 1); } finally { host.config.setCurrentUpdatePriority(constants.NoEventPriority); }
      }
      if (op === 'preempt') sync(() => setters.urgent(v => v + 1));
      if (op === 'resolve') {
        resolved = true;
        for (const resolve of listeners) resolve();
      }
      host.drainMicrotasks();
      if (op === 'slice') scheduler.unstable_flushNumberOfYields(1);
      if (op === 'paint') scheduler.unstable_flushUntilNextPaint();
      if (op === 'drain') scheduler.unstable_flushAllWithoutAsserting();
      host.drainMicrotasks();
      report('view', { screen: snapshot(), renders: scheduler.unstable_clearLog(),
        ...(grey ? { pending: root.pendingLanes, expired: root.expiredLanes, suspended: root.suspendedLanes } : {}) });
    },
  };
}
