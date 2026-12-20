import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join, dirname} from 'node:path';
import {hasBuiltReactStamp} from '../../../harness/adapter/load-react.mjs';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';
const [source, mode] = process.argv.slice(2);
assert.equal(mode, process.env.NODE_ENV);
const pin = source === 'main';
const server = process.execArgv.includes('--conditions=react-server');
const req = createRequire(new URL(pin ? '../../../.react/source/build/node_modules/react/package.json'
  : '../../../harness/package.json', import.meta.url));
if (pin) {
  assertPinnedReactHead();
  assert(hasBuiltReactStamp());
}
const React = req('react');
if (!pin) assert.equal(React.version, '19.3.1');
assert.equal(req.resolve('react').endsWith('react.react-server.js'), server);
const path = req.resolve('react/compiler-runtime');
assert.equal(path, join(dirname(req.resolve('react')), 'compiler-runtime.js'));
const runtime = req('react/compiler-runtime');
const [bundle, ...rest] = ['development','production'].filter(m =>
  req.cache[join(dirname(path), 'cjs', 'react-compiler-runtime.' + m + '.js')]);
assert(bundle && !rest.length);
const root = typeof React.__COMPILER_RUNTIME?.c === 'function';
let failure;
const previous = console.error;
try {
  console.error = message => assert.match(message, /Invalid hook call/);
  runtime.c(2);
} catch (error) {
  assert(error instanceof TypeError);
  failure = /reading '(H|useMemoCache)'/.exec(error.message)?.[1];
} finally {
  console.error = previous;
}
assert(failure);
const trace = [{state:{step:0,dev:mode === 'development',server}},
  {state:{step:1,bundle,root,exports:Object.keys(runtime)}}, {state:{step:2,failure}}];
const bad = structuredClone(trace);
bad[1].state.root = !root;
checkObservations('l0/compiler-tools/RuntimeEntry',[trace],{rejects:[bad]});
console.log(JSON.stringify(trace));
