import assert from 'node:assert/strict';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {loadInspector} from './inspector.mjs';

const mode = process.argv[2];
assert.ok(['development', 'production'].includes(mode));
process.env.NODE_ENV = mode;
const dev = mode === 'development';
const {react, root, reconciler, flush} = classHost({mode, source: 'main', hostMode: 'mutation'});
const {inspectHooks, inspectHooksOfFiber} = loadInspector(react);
const formatted = [];
const renders = [];

function useChild(value) {
  react.useState(value);
  react.useDebugValue(value, input => {
    formatted.push(input);
    return input + 10;
  });
}
function useOuter(value) {
  react.useDebugValue(value);
  useChild(value + 1);
  useChild(value + 2);
  react.useDebugValue(value + 3);
}
function useBare() {
  react.useRef(1);
}
function App({value}) {
  renders.push(value);
  react.useDebugValue(0);
  useOuter(value);
  useBare();
  return null;
}

function project(nodes) {
  return nodes.map(({name, value, subHooks}) => [name, value, project(subHooks)]);
}

for (const value of [1, 5]) {
  reconciler.updateContainer(react.createElement(App, {value}), root, null, null);
  flush();
  assert.deepEqual(renders.splice(0), [value]);
  assert.deepEqual(formatted, []);
  for (const mounted of [false, true, true]) {
    const dispatcher = react.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
    const original = dispatcher.H;
    const tree = mounted ? inspectHooksOfFiber(root.current.child) : inspectHooks(App, {value});
    assert.equal(dispatcher.H, original);
    assert.deepEqual(renders.splice(0), [value]);
    assert.deepEqual(formatted.splice(0), dev ? [value + 1, value + 2] : []);
    const initial = mounted ? 1 : value;
    assert.deepEqual(project(tree), [
      ['Outer', dev ? [value, value + 3] : undefined, [
        ['Child', dev ? value + 11 : undefined, [['State', initial + 1, []]]],
        ['Child', dev ? value + 12 : undefined, [['State', initial + 2, []]]],
      ]],
      ['Bare', undefined, [['Ref', 1, []]]],
    ]);
  }
}
reconciler.updateContainer(null, root, null, null);
flush();
assert.deepEqual(renders, []);
assert.deepEqual(formatted, []);
console.log(`PASS debug labels ${mode}: mount, update, six inspections and unmount`);
