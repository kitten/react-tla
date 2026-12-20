// @ref LLP 0328#b7
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { traceCheck } from '../../../src/models/replay/trace-check.mjs';
import { backendFixture, fromSource, fromBuild, fiberHost, turn, connect } from './backend-fixture.mjs';

const { backend, hook } = await backendFixture();
const { JSDOM } = createRequire(new URL('../../../harness/package.json', import.meta.url))('jsdom');
const dom = new JSDOM('<div id="app"></div>', { runScripts: 'outside-only' });
dom.window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = hook;
const events = [];
const operations = [];
hook.on('renderer', ({ id, renderer }) => {
  assert.equal(hook.renderers.get(id), renderer);
  assert(!hook.rendererInterfaces.has(id));
  events.push(['register', id, 0]);
});
hook.on('renderer-attached', ({ id, rendererInterface }) => {
  assert.equal(hook.rendererInterfaces.get(id), rendererInterface);
  assert.equal(rendererInterface.renderer, hook.renderers.get(id));
  events.push(['attach', id, 0]);
});
hook.on('unsupported-renderer-version', () => {
  assert(hook.hasUnsupportedRendererAttached);
  events.push(['unsupported', hook.renderers.size, 0]);
});
hook.on('operations', batch => operations.push(batch));

const { root, render } = fiberHost();
const a = root();
const b = root();
render(a, 'first');
render(b, 'second');
assert.deepEqual([...hook.getFiberRoots(1)], [a, b]);
assert.equal(operations.length, 0);

// Load the real browser entry. This fixture never resolves a module reference.
globalThis.__webpack_require__ = () => assert.fail('unexpected module request');
globalThis.__webpack_require__.u = () => {};
fromBuild('react-server-dom-webpack/client.browser');
assert.equal(hook.renderers.get(2).rendererPackageName, 'react-server-dom-webpack');
assert.deepEqual(hook.rendererInterfaces.get(2).inspectElement(42, 9, null),
  { id: 9, responseID: 42, type: 'not-found' });

for (const name of ['react-15/dist/react.js', 'react-dom-15/dist/react-dom.js']) {
  dom.window.eval(readFileSync(fromSource.resolve(name), 'utf8'));
}
const { React, ReactDOM, document } = dom.window;
assert.equal(React.version, '15.6.2');
assert.equal(ReactDOM.version, '15.6.2');
const container = document.getElementById('app');
function Legacy({ value }) { return React.createElement('span', null, value); }
ReactDOM.render(React.createElement(Legacy, { value: 'legacy' }), container);
assert.equal(container.textContent, 'legacy');
assert.equal(operations.length, 1);
assert.equal(operations[0][0], 3);

// The pinned compatibility threshold declines even a Fiber-shaped renderer.
assert.equal(hook.inject({ version: '999.9.9', currentDispatcherRef: { current: null } }), 4);
assert.deepEqual([...hook.rendererInterfaces.keys()], [1, 2, 3]);
const session = connect(backend);
await turn();
assert.equal(session.messages.shift().event, 'backendInitialized');
function batches(stage) {
  const messages = session.messages.splice(0);
  for (const { event, payload } of messages) {
    assert.equal(event, 'operations');
    const [renderer, rootID, size] = payload;
    if (stage === 'initial') {
      // Skip the UTF-8 string table. The next operation adds a root.
      assert.deepEqual(payload.slice(3 + size, 6 + size), [1, rootID, 11]);
    } else {
      const remove = [2, 3, rootID + 2, rootID + 1, rootID];
      const suspense = [9, 1, rootID];
      assert.deepEqual(payload.slice(3), renderer === 3 ? [...remove, ...suspense] : [...suspense, ...remove]);
    }
    events.push([stage, renderer, rootID]);
  }
  return messages.map(message => message.payload);
}
assert.deepEqual(batches('initial'), operations.slice(1));
assert.deepEqual(operations[0], operations[3]);
for (const [renderer, id, field, expected] of [
  [1, 2, 'label', 'first'], [1, 5, 'label', 'second'], [3, 8, 'value', 'legacy'],
]) {
  const response = hook.rendererInterfaces.get(renderer).inspectElement(id, id, null, true);
  assert.equal(response.type, 'full-data');
  assert.equal(response.value.props.data[field], expected);
}
ReactDOM.unmountComponentAtNode(container);
render(a, null);
render(b, null);
await turn();
assert.deepEqual(batches('remove'), operations.slice(4));
assert.equal(hook.getFiberRoots(1).size, 0);
await session.send('shutdown');
dom.window.close();

const compare = traceCheck(new URL('./', import.meta.url), 'TraceAttachment', []);
const result = await compare(events);
assert.equal(result.status, 'success', JSON.stringify(result));
assert.equal(result.distinctStates, events.length + 1);
for (const alter of [
  rows => rows.splice(8, 0, rows[8]),
  rows => rows[10][1] = 2,
  rows => rows[7][0] = 'attach',
  rows => rows[12][2] = 4,
]) {
  const changed = structuredClone(events);
  alter(changed);
  const rejected = await compare(changed);
  assert.equal(rejected.status, 'invariant-violation');
  assert.equal(rejected.violation.name, 'Attachment');
}
console.log('PASS late connection: Fiber, Flight, legacy, unsupported and four attachment controls');
