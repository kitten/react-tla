// @ref LLP 0328#b15
import { traceCheck } from '../../../src/models/replay/trace-check.mjs';
import assert from 'node:assert/strict';
import { fromBuild, fiberHost, turn } from './backend-fixture.mjs';
import { panelFixture, walls } from './panel-fixture.mjs';
import { compileInMemory } from './backend-fixture.mjs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { compileFunction } from 'node:vm';
const { entry, dom, target, source } = await panelFixture(['react-devtools-fusebox'], undefined, true);
const box = resolve(source, 'packages/react-devtools-fusebox');
const fuse = createRequire(resolve(box, 'package.json'));
const options = fuse('./webpack.config.frontend.js');
options.output.library = { type: 'commonjs2' };
options.experiments.outputModule = false;
for (const name of ['react', 'react-dom', 'react-dom/client', 'scheduler'])
  delete options.resolve.alias[name];
options.externals = {
  react: 'react',
  'react-dom': 'react-dom',
  'react-dom/client': 'react-dom/client',
  scheduler: 'scheduler',
};
for (const name of ['react-debug-tools', 'react-is'])
  options.resolve.alias[name] = resolve(source, 'packages', name);
const built = await compileInMemory(fuse, fuse('webpack')({ ...options, context: box, devtool: false }));
const mod = { exports: {} };
const { createRoot } = fromBuild('react-dom/client');
const { flushSync } = fromBuild('react-dom');
let panel, props;
function imports(name) {
  if (name === 'react-dom/client')
    return {
      createRoot(container) {
        assert.equal(panel, undefined);
        panel = createRoot(container, {
          onCaughtError: (e) => {
            throw e;
          },
          onUncaughtError: (e) => {
            throw e;
          },
        });
        return {
          render(element) {
            props = element.props;
            panel.render(element);
          },
        };
      },
    };
  return fromBuild(name);
}
compileFunction(built.readFileSync(resolve(options.output.path, 'frontend.js'), 'utf8'), [
  'module',
  'exports',
  'require',
])(mod, mod.exports, imports);
const frontend = mod.exports;
const backend = entry('backend');
backend.initialize(target);
const hook = (globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ = target.__REACT_DEVTOOLS_GLOBAL_HOOK__);
const host = fiberHost();
const root = host.root();

function pair() {
  const { listeners, history, wall } = walls();
  const front = frontend.createBridge(wall(0));
  const back = backend.createBridge(target, wall(1));
  const store = frontend.createStore(front);

  front.addListener('getSavedPreferences', () => front.send('savedPreferences', { componentFilters: [] }));
  backend.activate(target, { bridge: back });
  return { front, back, store, history, listeners };
}

const tabs = [];
for (const name of ['initializeComponents', 'initializeProfiler', 'initializeSuspense']) {
  const label = name.slice('initialize'.length).toLowerCase();
  host.render(root, label);
  const p = pair();
  const container = document.querySelector('#panel');
  flushSync(() => {
    assert.equal(frontend[name](container, { bridge: p.front, store: p.store }), undefined);
  });
  await turn();
  await turn();
  assert.equal(props.bridge, p.front);
  assert.equal(props.store, p.store);
  assert.equal(props.showTabBar, false);
  const item = p.store.getElementAtIndex(0);
  assert.equal(item.displayName, 'App');
  const id = p.store.getRendererIDForElement(item.id);
  const operations = p.history.filter(([side, event]) => side === 1 && event === 'operations');
  assert.equal(operations.length, 1);
  const [renderer, rootID] = operations[0][2];
  assert.equal(renderer, id);
  p.front.send('inspectElement', {
    id: item.id,
    rendererID: id,
    requestID: 101,
    path: null,
    forceFullData: true,
  });
  await turn();
  const replies = p.history.filter(([side, event]) => side === 1 && event === 'inspectedElement');
  assert.equal(replies.length, 1);
  const response = replies[0][2];
  assert.equal(response.responseID, 101);
  assert.equal(response.type, 'full-data');
  // These initializers return void. The fixture retains the real DOM root.
  panel.unmount();
  panel = undefined;
  assert.equal(container.childNodes.length, 0);
  await turn();
  assert.equal(hook.reactDevtoolsAgent, null);
  const sizes = () => p.listeners.map((l) => l.size);
  const after = sizes();
  const before = p.history.length;
  for (const listener of p.listeners[1])
    listener({
      event: 'inspectElement',
      payload: { id: item.id, rendererID: id, requestID: 102, path: null, forceFullData: true },
    });
  await turn();
  const late = p.history.length - before;
  const shutdown = p.history.filter(([side, event]) => side === 0 && event === 'shutdown').length;
  p.back.shutdown();
  tabs.push({
    tab: props.overrideTab,
    route: [renderer, rootID, item.id, response.id],
    label: response.value.props.data.label,
    after,
    closed: sizes(),
    shutdown,
    late,
  });
}
host.render(root, null);
dom.window.close();
const compare = traceCheck(new URL('./', import.meta.url), 'TraceFusebox', []);
const result = await compare(tabs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 420));
assert.equal(result.distinctStates, 3);
for (const [prop, change] of [
  ['HostTab', (t) => (t[1].tab = 'components')],
  ['HostTab', (t) => t[2].route[0]++],
  ['HostTab', (t) => (t[2].label = 'profiler')],
  ['HostCleanup', (t) => t[0].shutdown--],
  ['HostCleanup', (t) => t[1].late++],
]) {
  const bad = structuredClone(tabs);
  change(bad);
  const rejected = await compare(bad);
  assert.equal(rejected.status, 'invariant-violation');
  assert.equal(rejected.violation.name, prop);
}
console.log('PASS three Fusebox tabs, host unmount and five controls');
