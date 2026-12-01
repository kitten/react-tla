// Spike: drive the published react-reconciler with scheduler/unstable_mock and a
// recording host config, and emit an NDJSON trace of one scenario: the update-queue
// rebase example from ReactFiberClassUpdateQueue.js (A1 B2 C1 D2).
const Module = require('module');
const mockPath = require.resolve('scheduler/unstable_mock');
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (req, ...rest) {
  if (req === 'scheduler') return mockPath; // same trick as React's jest setup
  return origResolve.call(this, req, ...rest);
};
const Scheduler = require('scheduler');
const React = require('react');
const Reconciler = require('react-reconciler');
const C = require('react-reconciler/constants');

const trace = [];
const emit = (e) => trace.push(e);
let currentPriority = C.NoEventPriority ?? 0;
const microtasks = [];
const missing = new Set();
const container = { children: [] };

const hostConfig = {
  supportsMutation: true, supportsPersistence: false, supportsHydration: false,
  isPrimaryRenderer: true, noTimeout: -1, supportsMicrotasks: true,
  scheduleMicrotask: (fn) => microtasks.push(fn),
  scheduleTimeout: setTimeout, cancelTimeout: clearTimeout,
  getRootHostContext: () => ({}), getChildHostContext: (c) => c,
  shouldSetTextContent: () => false,
  createInstance: (type, props) => ({ type, text: props.text, children: [] }),
  createTextInstance: (text) => ({ text }),
  appendInitialChild: (p, c) => p.children.push(c),
  finalizeInitialChildren: () => false,
  prepareForCommit: () => { emit({ ev: 'commit-start' }); return null; },
  resetAfterCommit: () => emit({ ev: 'commit-end', screen: JSON.stringify(container.children.map((c) => c.text)) }),
  getPublicInstance: (i) => i,
  appendChildToContainer: (c, i) => c.children.push(i),
  appendChild: (p, c) => p.children.push(c),
  insertBefore: (p, c, b) => p.children.splice(p.children.indexOf(b), 0, c),
  insertInContainerBefore: (p, c, b) => p.children.splice(p.children.indexOf(b), 0, c),
  removeChild: (p, c) => p.children.splice(p.children.indexOf(c), 1),
  removeChildFromContainer: (p, c) => p.children.splice(p.children.indexOf(c), 1),
  commitUpdate: (inst, type, oldProps, newProps) => { inst.text = newProps.text; },
  commitTextUpdate: (t, o, n) => { t.text = n; },
  clearContainer: (c) => { c.children.length = 0; },
  detachDeletedInstance() {}, preparePortalMount() {},
  getCurrentUpdatePriority: () => currentPriority,
  setCurrentUpdatePriority: (p) => { currentPriority = p; },
  resolveUpdatePriority: () => currentPriority || C.DefaultEventPriority,
  resolveEventType: () => null, resolveEventTimeStamp: () => -1.1,
  shouldAttemptEagerTransition: () => false, trackSchedulerEvent() {},
  maySuspendCommit: () => false, maySuspendCommitOnUpdate: () => false, maySuspendCommitInSyncRender: () => false,
  preloadInstance: () => true, startSuspendingCommit() {}, suspendInstance() {}, waitForCommitToBeReady: () => null,
  getSuspendedCommitReason: () => null, suspendOnActiveViewTransition() {},
  NotPendingTransition: null, HostTransitionContext: React.createContext(null),
  resetFormInstance() {}, requestPostPaintCallback() {},
  getInstanceFromNode: () => null, beforeActiveInstanceBlur() {}, afterActiveInstanceBlur() {},
  rendererPackageName: 'react-tla-spike', rendererVersion: '0.0.0', extraDevToolsConfig: null,
};
const host = new Proxy(hostConfig, { get(t, k) { if (k in t) return t[k]; if (typeof k === 'string') missing.add(k); return undefined; } });
const R = Reconciler(host);

let setS;
function App() {
  const [s, set] = React.useState('');
  setS = set;
  emit({ ev: 'render', component: 'App', state: s });
  React.useLayoutEffect(() => { emit({ ev: 'layout-effect', state: s }); });
  React.useEffect(() => { emit({ ev: 'passive-effect', state: s }); });
  return React.createElement('text', { text: s });
}

async function drainMicrotasks() { while (microtasks.length) microtasks.shift()(); await null; }
async function step(label, fn) { emit({ ev: 'step', label }); fn(); await drainMicrotasks(); }

(async () => {
  const root = R.createContainer(container, C.ConcurrentRoot, null, false, null, '', console.error, console.error, console.error, null);
  await step('mount', () => R.updateContainer(React.createElement(App), root, null, null));
  Scheduler.unstable_flushAllWithoutAsserting(); await drainMicrotasks();
  // A1 B2 C1 D2 : 1 = discrete (SyncLane), 2 = transition
  const discrete = (fn) => { const p = currentPriority; currentPriority = C.DiscreteEventPriority; try { fn(); } finally { currentPriority = p; } };
  await step('enqueue', () => {
    discrete(() => setS((x) => x + 'A'));
    React.startTransition(() => setS((x) => x + 'B'));
    discrete(() => setS((x) => x + 'C'));
    React.startTransition(() => setS((x) => x + 'D'));
  });
  Scheduler.unstable_flushAllWithoutAsserting(); await drainMicrotasks();
  Scheduler.unstable_flushAllWithoutAsserting(); await drainMicrotasks();
  for (const e of trace) console.log(JSON.stringify(e));
  console.error('unknown host config keys read:', [...missing].join(', ') || '(none)');
})();
