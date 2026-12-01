// Spike: grey-box observation with no patch, through React's DevTools global
// hook (ReactFiberDevToolsHook.js:50 injectInternals, :111 onCommitRoot).
// Installed before the reconciler loads; the custom renderer opts in with
// injectIntoDevTools(). Logs root lane sets at each commit of the rebase scenario.
const seen = [];
globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
  supportsFiber: true, renderers: new Map(),
  inject(internals) { this.renderers.set(1, internals); return 1; },
  checkDCE() {},
  onScheduleFiberRoot() {},
  onCommitFiberRoot(id, root, priority) {
    const b = (x) => x.toString(2).padStart(31, '0');
    seen.push({ ev: 'devtools-commit', priority, pendingLanes: b(root.pendingLanes), finishedLanes: root.finishedLanes === undefined ? null : b(root.finishedLanes), current: root.current.memoizedState?.element ? 'has-element' : null });
  },
  onPostCommitFiberRoot() {},
  setStrictMode() {},
};
const { makeHarness, React, Scheduler, C } = require('./harness.cjs');
const h = makeHarness();
const injected = h.R.injectIntoDevTools({ bundleType: 1, version: '19.3.1', rendererPackageName: 'react-tla-spike' });
let setS;
function App() { const [s, set] = React.useState(''); setS = set; h.emit({ ev: 'render', state: s }); return React.createElement('text', { text: s }); }
(async () => {
  const root = h.createRoot();
  h.R.updateContainer(React.createElement(App), root, null, null);
  await h.drainMicrotasks(); Scheduler.unstable_flushAllWithoutAsserting(); await h.drainMicrotasks();
  h.discrete(() => setS((x) => x + 'A')); React.startTransition(() => setS((x) => x + 'B'));
  h.discrete(() => setS((x) => x + 'C')); React.startTransition(() => setS((x) => x + 'D'));
  await h.drainMicrotasks(); Scheduler.unstable_flushAllWithoutAsserting(); await h.drainMicrotasks();
  console.log('injectIntoDevTools ->', injected);
  for (const e of [...h.trace.filter((e) => e.ev === 'render'), ...seen]) console.log(JSON.stringify(e));
})();
