import assert from 'node:assert/strict';
import {compileFunction} from 'node:vm';
import {readFileSync} from 'node:fs';
import {documentHost, fromSource, load, pin, src} from './packages.mjs';

function standalone(name, {dom = false, polyfill = false, experiment = true} = {}) {
  const text = readFileSync(new URL('packages/shared/' + name + '.js', src), 'utf8');
  const {code} = fromSource('@babel/core').transformSync(text, {
    configFile: false, babelrc: false, plugins: [fromSource('babel-plugin-syntax-hermes-parser'),
      fromSource('@babel/plugin-transform-flow-strip-types'), fromSource('@babel/plugin-transform-modules-commonjs'),
    ],
  });
  const exports = {};
  function dependency(id) {
    assert(['./objectIs', './hasOwnProperty'].includes(id));
    return standalone(id.slice(2), {polyfill});
  }
  const ObjectAPI = polyfill ? Object.create(Object, {is: {value: undefined}}) : Object;
  compileFunction(code, ['exports', 'require', 'Object', 'window', '__EXPERIMENTAL__', '__PROFILE__'])(
    exports, dependency, ObjectAPI, dom ? {document: {createElement() {}}} : undefined, experiment, false);
  return exports;
}

const shared = {n: 1}, values = [NaN, NaN, 0, -0, shared, shared, {n: 1}];
const comparisons = values.slice(1).map((value, index) => [{value: values[index]}, {value}]);
const traces = [];
if (pin) {
  for (const polyfill of [false, true]) {
    const equal = standalone('shallowEqual', {polyfill}).default;
    const matches = comparisons.map(([a, b]) => equal(a, b));
    assert.equal(equal({x: 1}, Object.create({x: 1}, {y: {value: 1, enumerable: true}})), false);
    const dom = [false, true].map(dom => standalone('ExecutionEnvironment', {dom}).canUseDOM);
    for (const experiment of [false, true]) {
      const read = flags => [flags.enableViewTransition, flags.enableGestureTransition, flags.enableScopeAPI];
      const flags = read(standalone('ReactFeatureFlags', {experiment}));
      const native = read(standalone('forks/ReactFeatureFlags.native-oss', {experiment}));
      traces.push([{state: {step: 0, direct: true, experiment, polyfill}},
        {state: {step: 1, matches}}, {state: {step: 2, dom, flags, native}}]);
    }
  }
}
const host = documentHost();
const R = load('react'), {flushSync} = load('react-dom');
const root = load('react-dom/client').createRoot(host);
let renders = 0;
const Child = R.memo(function Child() { renders++; return null; });
const matches = [];
for (const value of values) {
  const before = renders;
  flushSync(() => root.render(R.createElement(Child, {value})));
  matches.push(renders === before);
}
assert.equal(matches.shift(), false);
const flags = [R.ViewTransition === Symbol.for('react.view_transition'),
  typeof R.unstable_startGestureTransition === 'function',
  load('react-is').isValidElementType(Symbol.for('react.scope'))];
traces.push([{state: {step: 0, direct: false, experiment: pin, polyfill: false}},
  {state: {step: 1, matches}}, {state: {step: 2, flags, dom: [], native: []}}]);
root.unmount();
window.close();
process.stdout.write(JSON.stringify({SharedHelpers: traces}));
