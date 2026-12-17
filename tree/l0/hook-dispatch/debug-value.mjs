import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {classHost} from '../../../harness/adapter/class-host.mjs';

const [source, mode] = process.argv.slice(2);
assert.ok(['main', 'release'].includes(source));
assert.ok(['development', 'production'].includes(mode));
process.env.NODE_ENV = mode;
const {react, root, reconciler, flush} = classHost({source, mode, hostMode: 'mutation'});
const requireReact = createRequire(new URL(source === 'main'
  ? '../../../.react/source/build/node_modules/react/package.json'
  : '../../../harness/package.json', import.meta.url));
assert.equal(react, requireReact('react'));

// Isolate the export from the normal dispatcher's no-op. Observe exact argument
// identity and restore the original dispatcher before doing any rendering.
function checkExport(api, internals) {
  const previous = internals.H;
  const calls = [];
  const value = {};
  const formatter = () => assert.fail('the export formatted the value');
  try {
    internals.H = {useDebugValue: (...args) => calls.push(args)};
    api.useDebugValue(value);
    api.useDebugValue(value, formatter);
  } finally {
    internals.H = previous;
  }
  assert.equal(calls.length, mode === 'development' ? 2 : 0);
  for (const [index, args] of calls.entries()) {
    assert.equal(args[0], value);
    assert.equal(args[1], index === 0 ? undefined : formatter);
  }
}
checkExport(react, react.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE);
const server = createRequire(requireReact.resolve('react/package.json'))('./react.react-server.js');
checkExport(server, server.__SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE);

const renders = [];
const formatted = [];
function Probe({value}) {
  const [first] = react.useState(value);
  react.useDebugValue(value);
  react.useDebugValue(value, input => formatted.push(input));
  const after = react.useRef(value);
  renders.push([value, first, after.current]);
  return null;
}
for (const value of [1, 5, null]) {
  reconciler.updateContainer(value === null ? null : react.createElement(Probe, {value}), root, null, null);
  flush();
}
assert.deepEqual(renders, [[1, 1, 1], [5, 1, 1]]);
assert.deepEqual(formatted, []);
