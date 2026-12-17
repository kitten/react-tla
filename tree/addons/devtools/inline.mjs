// @ref LLP 0328#b11
import { traceCheck } from '../../../scripts/model/trace-check.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { compileFunction } from 'node:vm';
import { fromBuild, fiberHost, turn, compileInMemory, verifyDevToolsSource } from './backend-fixture.mjs';
const source = verifyDevToolsSource('react-devtools-inline');
const context = resolve(source, 'packages/react-devtools-inline');
const load = createRequire(resolve(context, 'package.json'));
const config = load('./webpack.config.js');
delete config.entry.hookNames;
delete config.externals['react-is'];
config.resolve.alias['react-is'] = resolve(source, 'packages/react-is');
config.resolve.alias['react-debug-tools'] = resolve(source, 'packages/react-debug-tools');
const fs = await compileInMemory(load, load('webpack')({ ...config, context, devtool: false }));
const { JSDOM, VirtualConsole } = createRequire(new URL('../../../harness/package.json', import.meta.url))(
  'jsdom'
);
// jsdom cannot parse the nested inspector styles. This is a lifecycle
// fixture, with inert layout and theme observers.
const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', (e) => {
  if (e.message !== 'Could not parse CSS stylesheet') throw e;
});
const dom = new JSDOM('<div id="panel"></div><iframe></iframe>', {
  virtualConsole,
  url: 'https://test.invalid/',
  pretendToBeVisual: true,
});
const { window } = dom;
for (const key of [
  'window',
  'document',
  'HTMLElement',
  'Element',
  'Node',
  'MutationObserver',
  'localStorage',
  'sessionStorage',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'Event',
  'MouseEvent',
])
  globalThis[key] = window[key];
globalThis.ResizeObserver = window.ResizeObserver = class {
  observe() {}
  disconnect() {}
  unobserve() {}
};
window.matchMedia = () => ({
  matches: false,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
});
const target = document.querySelector('iframe').contentWindow;
function entry(name) {
  const mod = { exports: {} };
  compileFunction(fs.readFileSync(resolve(config.output.path, name + '.js'), 'utf8'), [
    'module',
    'exports',
    'require',
  ])(mod, mod.exports, fromBuild);
  return mod.exports;
}
const React = fromBuild('react');
const { createRoot } = fromBuild('react-dom/client');
const { flushSync } = fromBuild('react-dom');
const backend = entry('backend');
const frontend = entry('frontend');
backend.initialize(target);
const hook = (globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ = target.__REACT_DEVTOOLS_GLOBAL_HOOK__);
const host = fiberHost();
const root = host.root();

function pair() {
  const listeners = [new Set(), new Set()];
  const history = [];
  function wall(n) {
    return {
      listen(fn) {
        listeners[n].add(fn);
        return () => listeners[n].delete(fn);
      },
      send(event, payload) {
        history.push([n, event, payload]);
        for (const fn of listeners[1 - n]) fn({ event, payload });
      },
    };
  }
  const front = frontend.createBridge(target, wall(0));
  const back = backend.createBridge(target, wall(1));
  const store = frontend.createStore(front);
  const Panel = frontend.initialize(target, { bridge: front, store });
  const raise = (e) => {
    throw e;
  };
  const panel = createRoot(document.querySelector('#panel'), {
    onUncaughtError: raise,
    onCaughtError: raise,
    onRecoverableError: raise,
  });
  flushSync(() => panel.render(React.createElement(Panel, { showTabBar: true })));
  backend.activate(target, { bridge: back });
  return { front, back, store, panel, listeners, history };
}
const sessions = [];
const traces = [];
for (const [i, label] of ['first', 'second'].entries()) {
  host.render(root, label);
  const p = pair();
  await turn();
  await turn();
  const item = p.store.getElementAtIndex(0);
  assert.equal(item.displayName, 'App');
  assert(document.querySelector('#panel').textContent.includes('Components'));
  const requestID = 100 + i;
  p.front.send('inspectElement', { id: item.id, rendererID: 1, requestID, path: null, forceFullData: true });
  await turn();
  const responses = p.history.filter(([, event]) => event === 'inspectedElement');
  assert.equal(responses.length, 1);
  const [side, , reply] = responses[0];
  assert.equal(side, 1);
  assert.equal(reply.responseID, requestID);
  assert.equal(reply.id, item.id);
  assert.equal(reply.type, 'full-data');
  assert.equal(reply.value.props.data.label, label);
  const sizes = () => p.listeners.map((set) => set.size);
  const active = sizes();
  p.panel.unmount();
  assert.equal(document.querySelector('#panel').childElementCount, 0);
  assert.equal(hook.reactDevtoolsAgent, null);
  assert.throws(() => p.front.send('getBridgeProtocol'), /shut down/);
  const stopped = sizes();
  // Deliver an explicit inspection on the still subscribed backend side.
  // Agent shutdown must have removed the handler even before backend disposal.
  const before = p.history.length;
  for (const deliver of p.listeners[1])
    deliver({
      event: 'inspectElement',
      payload: { id: item.id, rendererID: 1, requestID: 110 + i, path: null, forceFullData: true },
    });
  await turn();
  assert.equal(p.history.length, before);
  const protocol = new Set([
    'getSavedPreferences',
    'savedPreferences',
    'backendInitialized',
    'operations',
    'inspectElement',
    'inspectedElement',
    'shutdown',
  ]);
  const messages = p.history.filter(([, e]) => protocol.has(e)).map(([side, event]) => [side, event]);
  const operations = p.history.filter(([, e]) => e === 'operations');
  const batch = operations[0][2];
  assert.equal(p.store.getRendererIDForElement(item.id), batch[0]);
  traces.push({
    messages,
    active,
    stopped,
    owner: [batch[0], batch[1], item.id],
    label: reply.value.props.data.label,
  });
  sessions.push({ p, count: p.history.length });
}
host.render(root, null);
await turn();
for (const [i, { p, count }] of sessions.entries()) {
  traces[i].late = p.history.length - count;
  p.back.shutdown();
  traces[i].closed = p.listeners.map((set) => set.size);
}
dom.window.close();
const compare = traceCheck(new URL('./', import.meta.url), 'TraceInline', []);
const result = await compare(traces);
assert.equal(result.status, 'success', JSON.stringify(result));
assert.equal(result.distinctStates, 2);
for (const [name, change] of [
  ['InlineMount', (t) => t[0].messages.splice(1, 1)],
  ['InlineMount', (t) => (t[1].owner = t[0].owner)],
  ['InlineMount', (t) => (t[1].label = t[0].label)],
  ['InlineDisposal', (t) => t[0].stopped[0]++],
  ['InlineDisposal', (t) => t[0].late++],
  ['InlineDisposal', (t) => t[1].closed[1]++],
]) {
  const bad = structuredClone(traces);
  change(bad);
  const rejected = await compare(bad);
  assert.equal(rejected.status, 'invariant-violation');
  assert.equal(rejected.violation.name, name);
}
console.log('PASS two embedded DevTools mounts, inspection, teardown and six controls');
