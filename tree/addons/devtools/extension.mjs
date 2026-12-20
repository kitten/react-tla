// @ref LLP 0328#b14
import { traceCheck } from '../../../src/models/replay/trace-check.mjs';
import assert from 'node:assert/strict';
import { compileFunction } from 'node:vm';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { verifyDevToolsSource, fromSource, turn } from './backend-fixture.mjs';
const source = verifyDevToolsSource('react-devtools-extensions');
const { parse } = fromSource('hermes-parser');
const { transformFromAstSync } = fromSource('@babel/core');
function read(path) {
  return readFileSync(resolve(source, 'packages/react-devtools-' + path + '.js'), 'utf8');
}
function moduleOf(input, bindings = {}, imports = {}) {
  const { code } = transformFromAstSync(parse(input, { babel: true }), input, {
    babelrc: false,
    configFile: false,
    plugins: [
      fromSource('@babel/plugin-transform-flow-strip-types'),
      fromSource('@babel/plugin-transform-modules-commonjs'),
    ],
  });
  const exports = {};
  const require = (name) => {
    assert(Object.hasOwn(imports, name), name);
    return imports[name];
  };
  compileFunction(code, ['exports', 'require', ...Object.keys(bindings)])(
    exports,
    require,
    ...Object.values(bindings)
  );
  return exports;
}
const events = moduleOf(
  read('shared/src/events'),
  {},
  {
    'shared/reportGlobalError': (e) => {
      throw e;
    },
  }
);
const { default: Bridge } = moduleOf(read('shared/src/bridge'), {}, { './events': events });
const constants = moduleOf(read('extensions/src/constants'));
function lines(file, ...ranges) {
  const input = read('extensions/src/' + file).split('\n');
  return ranges.map(([a, b]) => input.slice(a - 1, b).join('\n')).join('\n');
}
function signal() {
  const handlers = new Set();
  return {
    addListener: (fn) => handlers.add(fn),
    removeListener: (fn) => handlers.delete(fn),
    emit: (msg) => [...handlers].forEach((fn) => fn(msg)),
    size: () => handlers.size,
  };
}
const onConnect = signal();
moduleOf(lines('background/index', [28, 248]), {
  chrome: { runtime: { onConnect } },
  ...constants,
  __DEV__: true,
});
const records = [];
function runtime(tab) {
  return {
    connect({ name }) {
      let open = true;
      function port() {
        return { name, sender: { tab: { id: tab } }, onMessage: signal(), onDisconnect: signal() };
      }
      const near = port(),
        far = port();
      for (const [self, other] of [
        [near, far],
        [far, near],
      ]) {
        self.postMessage = (message) => {
          assert(open);
          const copy = structuredClone(message);
          queueMicrotask(() => {
            if (open) other.onMessage.emit(copy);
          });
        };
        self.disconnect = () => {
          if (open) {
            open = false;
            queueMicrotask(() => other.onDisconnect.emit());
          }
        };
      }
      queueMicrotask(() => onConnect.emit(far));
      return near;
    },
  };
}
function page(tab) {
  const messages = signal();
  const window = {
    addEventListener(event, fn) {
      assert.equal(event, 'message');
      messages.addListener(fn);
    },
    postMessage(msg) {
      assert.equal(msg.source, 'react-devtools-content-script');
      records.push(['page', tab, 0, msg.payload.event, msg.payload.payload]);
    },
  };
  const content = moduleOf(lines('contentScripts/proxy', [76, 248]) + '\nexport {connectPort};', {
    ...constants,
    window,
    chrome: { runtime: runtime(tab) },
    document: { prerendering: false },
  });
  content.connectPort();
  return (value) =>
    messages.emit({
      source: window,
      data: { source: 'react-devtools-bridge', payload: { event: 'operations', payload: value } },
    });
}
function panel(tab, session) {
  const onSelectionChanged = signal();
  const chrome = {
    runtime: runtime(tab),
    devtools: { inspectedWindow: { tabId: tab }, panels: { elements: { onSelectionChanged } } },
  };
  const main = moduleOf(
    lines('main/index', [79, 256], [619, 684], [697, 701], [731, 755]) +
      '\nexport function open(){connectExtensionPort(); const bridge=createBridge(); devToolsInstance={bridge}; return bridge;} export {performFullCleanup};',
    { ...constants, chrome, Bridge, setBrowserSelectionFromReact: () => assert.fail() }
  );
  const bridge = main.open();
  bridge.addListener('operations', (v) => records.push(['panel', tab, session, 'operations', v]));
  return {
    inspect: (value) => bridge.send('inspectElement', value),
    close() {
      main.performFullCleanup();
      assert.equal(onSelectionChanged.size(), 0);
      assert.throws(() => bridge.send('inspectElement', 0), /shut down/);
    },
  };
}
const a = page(11);
a(101);
const first = panel(11, 1);
first.inspect(102);
await turn();
const second = panel(22, 2);
second.inspect(202);
await turn();
const b = page(22);
b(201);
await turn();
first.close();
await turn();
a(103);
b(203);
await turn();
const replacement = panel(11, 3);
replacement.inspect(104);
await turn();
replacement.close();
second.close();
await turn();
a(105);
b(205);
await turn();

const compare = traceCheck(new URL('./', import.meta.url), 'TraceExtensionPorts', []);
const result = await compare(records);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 320));
assert.equal(result.distinctStates, 8);
for (const change of [
  (t) => (t[1][1] = 22),
  (t) => (t[5][2] = 1),
  (t) => t.splice(4, 1),
  (t) => t.reverse(),
  (t) => t.push(['panel', 22, 2, 'operations', 205]),
]) {
  const bad = structuredClone(records);
  change(bad);
  const rejected = await compare(bad);
  assert.equal(rejected.status, 'invariant-violation');
  assert.equal(rejected.violation.name, 'TabDelivery');
}
console.log('PASS two extension targets, a replacement panel, seven deliveries and five controls');
