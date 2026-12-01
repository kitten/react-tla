// Spike: run the rebase scenario on a probe-transformed build and print the
// lanes React actually used, next to what the black-box harness saw.
const lanesOf = (x) => ({ 2: 'Sync', 32: 'Default', 256: 'Transition1' })[x] ?? x.toString(2);
const probes = [];
globalThis.__rtlaProbe = (event, a) => probes.push({ ev: event, ...Object.fromEntries(Object.entries(a).map(([k, v]) => [k, typeof v === 'number' && k !== 'forceSync' ? lanesOf(v) : v])) });
const { makeHarness, React, Scheduler } = require('./harness.cjs');
const h = makeHarness(); h.emit = (e) => probes.push(e); 
let setS;
function App() { const [s, set] = React.useState(''); setS = set; probes.push({ ev: 'render', state: s }); return React.createElement('text', { text: s }); }
(async () => {
  const root = h.createRoot();
  h.R.updateContainer(React.createElement(App), root, null, null);
  await h.drainMicrotasks(); Scheduler.unstable_flushAllWithoutAsserting(); await h.drainMicrotasks();
  probes.length = 0;
  h.discrete(() => setS((x) => x + 'A')); React.startTransition(() => setS((x) => x + 'B'));
  h.discrete(() => setS((x) => x + 'C')); React.startTransition(() => setS((x) => x + 'D'));
  await h.drainMicrotasks(); Scheduler.unstable_flushAllWithoutAsserting(); await h.drainMicrotasks();
  for (const e of probes) console.log(JSON.stringify(e));
})();
