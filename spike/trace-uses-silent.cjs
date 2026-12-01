// Spike: useSyncExternalStore under a time-sliced transition render. The store is
// mutated between two yields of one render (the "external event between steps"
// the kit would schedule). Property to check from the trace: every commit shows
// one store version across all readers (no tearing).
const { makeHarness, React, Scheduler } = require('./harness.cjs');
const h = makeHarness();
let version = 0; const listeners = new Set();
const store = { subscribe: (l) => (listeners.add(l), () => listeners.delete(l)), get: () => version };
const bump = () => { version++; h.emit({ ev: 'store-write', version }); listeners.forEach((l) => l()); };
function Reader({ id }) {
  const v = React.useSyncExternalStore(store.subscribe, store.get);
  Scheduler.log(`render ${id}`); // yield point for the mock scheduler
  h.emit({ ev: 'render', component: `Reader${id}`, read: v });
  return React.createElement('text', { text: `${id}:${v}` });
}
function App({ n }) { return React.createElement(React.Fragment, null, [0, 1, 2].map((id) => React.createElement(Reader, { key: id, id }))); }
(async () => {
  const root = h.createRoot();
  h.R.updateContainer(React.createElement(App, { n: 0 }), root, null, null);
  await h.drainMicrotasks(); Scheduler.unstable_flushAllWithoutAsserting(); Scheduler.unstable_clearLog(); await h.drainMicrotasks();
  h.emit({ ev: 'step', label: 'transition re-render, sliced' });
  React.startTransition(() => h.R.updateContainer(React.createElement(App, { n: 1 }), root, null, null));
  await h.drainMicrotasks();
  Scheduler.unstable_flushNumberOfYields(1); // render Reader0 then yield
  h.emit({ ev: 'step', label: 'external store write mid-render, listeners not notified' });
  version++; h.emit({ ev: "store-write-silent", version }); await h.drainMicrotasks();
  Scheduler.unstable_flushAllWithoutAsserting(); await h.drainMicrotasks();
  for (const e of h.trace) console.log(JSON.stringify(e));
  // Inline property check (stand-in for the TLA+ trace check)
  const commits = h.trace.filter((e) => e.ev === 'commit-end').map((e) => JSON.parse(e.screen));
  const torn = commits.filter((s) => new Set(s.map((t) => t.split(':')[1])).size > 1);
  console.error(`commits=${commits.length} torn=${torn.length}`);
})();
