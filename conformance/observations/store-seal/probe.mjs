import { classHost } from '../../../harness/adapter/class-host.mjs';

const slots = ['left', 'right'];

export async function runSchedule(source, resource, schedule) {
  const trace = [];
  const record = (event, fields = {}) => trace.push({event, ...fields});
  const previousProbe = globalThis.__rtlaProbe;
  function probe(event, fields) {
    if (event === 'store-consistency-sample') record('review', fields);
    if (event === 'render-start' || event === 'commit') record(event, {lanes: fields.lanes});
    if (event === 'suspense-ping') record(event, {ticket: fields.id});
  }
  if (source === 'main') globalThis.__rtlaProbe = probe;
  try {
    const {react, reconciler, scheduler, host, root, sync, flush} = classHost({
      source, mode: 'development', hostMode: 'mutation',
    });
    const h = react.createElement;
    let live = 'v0';
    let armed = false;
    let deferredWrite = false;
    const listeners = new Set();
    const subscribe = listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    // The changed getter identities make both mounted hooks eligible for a
    // consistency check even when the snapshot value stays unchanged.
    const snapshots = Object.fromEntries(slots.map(slot => [slot, () => live]));
    const targetSnapshots = Object.fromEntries(slots.map(slot => [slot, () => live]));
    const write = () => {
      live = 'v1';
      record('write', {live, listeners: listeners.size});
      if (schedule !== 'before-review') for (const notify of listeners) notify();
    };

    // The factory captures config callbacks. Install wrappers by delegating through
    // the host's commit observer, which runs inside those captured callbacks.
    let mountedPrimary;
    host.setCommitObserver(phase => {
      if (phase === 'begin') {
        record('prepare', {live, screen: readScreen(host.container)});
        if (armed && (schedule === 'after-seal' || schedule === 'fenced')) {
          armed = false;
          if (schedule === 'fenced') {
            deferredWrite = true;
            record('defer');
          } else {
            write();
          }
        }
      } else {
        const primary = host.container.children.find(child => child.type === 'primary');
        mountedPrimary ??= primary;
        record('publish', {live, screen: readScreen(host.container), samePrimary: primary === mountedPrimary});
        if (deferredWrite) {
          deferredWrite = false;
          host.config.scheduleMicrotask(write);
        }
      }
    });

    let resolve;
    const ticket = new Promise(done => { resolve = done; });
    ticket.rtlaSuspense = 'target';
    function Reader({slot, target}) {
      const value = react.useSyncExternalStore(subscribe, (target ? targetSnapshots : snapshots)[slot]);
      record('read', {slot, target, value});
      if (target) scheduler.log(slot);
      return h('reader', {slot, value});
    }
    function Primary({target}) {
      let payload = target ? 'ready' : 'previous';
      if (resource && target) {
        record('resource-read');
        payload = react.use(ticket);
        record('fulfilled', {payload});
      }
      return h('primary', {payload}, slots.map(slot => h(Reader, {key: slot, slot, target})));
    }
    const update = target => {
      const primary = h(Primary, {target});
      const screen = resource ? h(react.Suspense, {fallback: h('fallback')}, primary) : primary;
      reconciler.updateContainer(screen, root, null, null);
    };

    sync(() => update(false));
    flush();
    react.startTransition(() => update(true));
    if (resource) {
      flush();
      record('blocked', {screen: readScreen(host.container)});
      record('resolve');
      resolve('ready');
      // Let React's ping and follow-up root scheduling microtasks run.
      await new Promise(setImmediate);
    }
    if (schedule === 'before-review') {
      host.drainMicrotasks();
      scheduler.unstable_flushNumberOfYields(2);
      scheduler.unstable_clearLog();
      write();
    }
    armed = true;
    flush();
    flush();
    return {version: react.version, trace};
  } finally {
    if (previousProbe === undefined) delete globalThis.__rtlaProbe;
    else globalThis.__rtlaProbe = previousProbe;
  }
}

function readScreen(container) {
  const primary = container.children.find(child => child.type === 'primary' && !child.hidden);
  if (!primary) return {payload: container.children.some(child => child.type === 'fallback') ? 'fallback' : null, batch: []};
  return {
    payload: primary.props.payload,
    batch: primary.children.map(child => [child.props.slot, child.props.value]),
  };
}
