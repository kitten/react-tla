// @ref LLP 0328#b16
import { traceCheck } from '../../../src/models/replay/trace-check.mjs';
import assert from 'node:assert/strict';
import { checkInspection, fromBuild, fiberHost, turn } from './backend-fixture.mjs';
import { panelFixture, walls } from './panel-fixture.mjs';
import { resolve } from 'node:path';
import { compileFunction } from 'node:vm';
const { entry, dom, window, target, source, load } = await panelFixture(
  ['react-devtools-shell'],
  '<div id="devtools"></div><button id="mountButton"></button><iframe id="target"></iframe>'
);
const { listeners, history, wall } = walls();
const React = fromBuild('react');
const { createRoot } = fromBuild('react-dom/client');
const { flushSync } = fromBuild('react-dom');
const backend = entry('backend');
const frontend = entry('frontend');
const front = frontend.createBridge(target, wall(0));
const back = backend.createBridge(target, wall(1));
let store, panel;
const order = [];
const modules = {
  react: React,
  'react-dom/client': {
    createRoot(node) {
      order.push('panel');
      panel = createRoot(node, {
        onCaughtError: (e) => {
          throw e;
        },
        onUncaughtError: (e) => {
          throw e;
        },
      });
      return panel;
    },
  },
  'react-devtools-inline/backend': {
    initialize(w) {
      order.push('install');
      backend.initialize(w);
    },
    activate(w) {
      order.push('activate');
      backend.activate(w, { bridge: back });
    },
  },
  'react-devtools-inline/frontend': {
    initialize(w) {
      order.push('frontend');
      store = frontend.createStore(front);
      return frontend.initialize(w, { store, bridge: front });
    },
  },
};
function evaluate(file) {
  const text = readFileSync(resolve(source, 'packages/react-devtools-' + file + '.js'), 'utf8');
  const { code } = load('@babel/core').transformFromAstSync(
    load('hermes-parser').parse(text, { babel: true }),
    text,
    {
      babelrc: false,
      configFile: false,
      plugins: [
        load('@babel/plugin-transform-flow-strip-types'),
        load('@babel/plugin-transform-modules-commonjs'),
      ],
    }
  );
  const exports = {};
  compileFunction(code, ['require', 'exports', '__webpack_public_path__'])(
    (id) => {
      assert(Object.hasOwn(modules, id), id);
      return modules[id];
    },
    exports,
    ''
  );
  return exports;
}
import { readFileSync } from 'node:fs';
modules['react-devtools-shared/src/devtools'] = evaluate('shared/src/devtools/index');
evaluate('shell/src/app/devtools');
const hook = (globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ = target.__REACT_DEVTOOLS_GLOBAL_HOOK__);
const host = fiberHost();
const root = host.root();
host.render(root, 'old');
window.mountTestApp = () => host.render(root, 'new');
window.unmountTestApp = () => host.render(root, null);
const script = target.document.querySelector('script');
assert.equal(script.getAttribute('src'), 'dist/app-index.js');
flushSync(() => script.onload());
const button = document.getElementById('mountButton');
// Store lookups during removal can warn about the retired ID and 0.
const warn = console.warn;
const warnings = [];
console.warn = (...args) => warnings.push(args);
const seen = [],
  removed = [];
const fullData = () =>
  history.filter(([side, event, p]) => side === 1 && event === 'inspectedElement' && p.type === 'full-data');
for (let i = 0; i < 2; i++) {
  await turn();
  await turn();
  const item = store.getElementAtIndex(0);
  assert.equal(item.displayName, 'App');
  const before = history.length;
  back.send('selectElement', item.id);
  const deadline = Date.now() + 5000;
  while (fullData().length <= i) {
    assert(Date.now() < deadline, 'selection did not produce an inspection');
    await turn();
  }
  const response = fullData()[i][2];
  const request = history
    .slice(before)
    .find(
      ([side, event, p]) => side === 0 && event === 'inspectElement' && p.requestID === response.responseID
    );
  assert(request);
  assert.equal(request[2].id, item.id);
  checkInspection(response, request[2].requestID, item.id);
  seen.push([response.id, response.value.props.data.label]);
  button.click();
  await turn();
  removed.push(store.numElements);
  assert.equal(button.innerText, 'Mount test app');
  if (!i) {
    button.click();
    assert.equal(button.innerText, 'Unmount test app');
  }
}
panel.unmount();
await turn();
assert.equal(hook.reactDevtoolsAgent, null);
assert.equal(fullData().length, 2);
const shutdown = history.filter(([side, event]) => side === 0 && event === 'shutdown').length;
back.shutdown();
dom.window.close();
console.warn = warn;
for (const warning of warnings) {
  assert.equal(warning.length, 1);
  assert.match(warning[0], /^No element found with id "(0|2|5)"$/);
}
const sample = { order, seen, removed, shutdown, listeners: listeners.map((l) => l.size) };
const compare = traceCheck(new URL('./', import.meta.url), 'TraceShell', []);
const result = await compare(sample);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 300));
assert.equal(result.distinctStates, 2);
for (const change of [
  (t) => t.removed.pop(),
  (t) => t.removed.push(t.removed[0]),
  (t) => t.order.reverse(),
  (t) => (t.seen[1] = t.seen[0]),
  (t) => t.removed[0]++,
  (t) => t.shutdown++,
  (t) => t.listeners[0]++,
]) {
  const bad = structuredClone(sample);
  change(bad);
  const rejected = await compare(bad);
  assert.equal(rejected.status, 'invariant-violation');
  assert.equal(rejected.violation.name, 'ShellSelection');
}
console.log('PASS shell activation, two selections, mount button, host cleanup and seven controls');
