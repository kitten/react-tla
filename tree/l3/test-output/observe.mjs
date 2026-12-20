import assert from 'node:assert/strict';
import Module from 'node:module';
import {loadReact} from '../../../harness/adapter/load-react.mjs';
import {domHostRequires} from '../../../kit/host-replay.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {sourceEntry} from '../hydration-entry/pin.mjs';
import {dependencies, tools} from './deps.mjs';

const [source, mode] = process.argv.slice(2);
assert.equal(process.env.NODE_ENV, mode);
const {require: load} = domHostRequires(source);
const deps = dependencies(load);
const {createElement: h} = deps.react;
const traces = [];
const rejects = [];
function observe(phase, result, change) {
  const trace = [{state: {phase: 'start', result: []}}, {state: {phase, result}}];
  traces.push(trace);
  const bad = structuredClone(trace);
  Object.assign(bad[1].state.result, change);
  rejects.push(bad);
}

const {default: factory} = await sourceEntry('react-noop-renderer/src/createReactNoop', mode, true,
  {...deps, 'react-reconciler/constants': load('react-reconciler/constants')});
for (const mutation of [true, false]) {
  const {reconciler: noop, scheduler} = loadReact(source, mode, () => ({}),
    {instrumentMain: false, bind: fn => factory(fn, mutation)});
  const write = prop => noop.flushSync(() => {
    noop.render(h('box', {prop}));
    return prop;
  });
  write('one');
  const [before] = noop.dangerouslyGetChildren();
  noop.startTrackingHostCounters();
  const token = write('two');
  const count = noop.stopTrackingHostCounters();
  const reset = noop.stopTrackingHostCounters();
  const [after] = noop.dangerouslyGetChildren();
  assert.throws(() => noop.getChildren(), /getChildrenAsJSX/);
  scheduler.unstable_scheduleCallback(scheduler.unstable_NormalPriority, () => scheduler.log('tick'));
  observe(mutation ? 'mutation' : 'persistent', {token, same: before === after,
    prop: noop.getChildrenAsJSX().props.prop, count, reset,
    log: noop.flushNextYield(), drained: scheduler.unstable_clearLog()}, {same: before !== after});
}

if (source === 'release') {
  assert.equal(load('jest-react/package.json').version, '0.18.0');
  assert.equal(load('react-test-renderer/package.json').version, '19.3.1');
  assert.throws(() => load('jest-react'), error =>
    error.code === 'MODULE_NOT_FOUND' && error.message.includes('internal-test-utils/consoleMock'));
}
// Resolve just the private Jest support module for the duration of import.
const consoleMock = await sourceEntry('internal-test-utils/consoleMock', mode, false, deps);
let match;
if (source === 'main') {
  const entry = await sourceEntry('jest-react/index', mode, true,
    {...deps, 'internal-test-utils/consoleMock': consoleMock});
  match = entry.unstable_toMatchRenderedOutput;
} else {
  const original = Module._load;
  try {
    Module._load = function(id, ...rest) {
      if (id === 'internal-test-utils/consoleMock') return consoleMock;
      return original.call(this, id, ...rest);
    };
    match = load('jest-react').unstable_toMatchRenderedOutput;
  } finally {
    Module._load = original;
  }
}
globalThis.expect = tools('expect').expect ?? tools('expect');
const renderer = load('react-test-renderer');
const messages = [];
const error = console.error;
let root;
try {
  console.error = message => messages.push(message);
  root = renderer.create(null);
} finally {
  console.error = error;
}
assert.deepEqual(messages.map(message => message.includes('react-test-renderer is deprecated')),
  mode === 'development' ? [true] : []);
function View({name}) {
  return h('box', {name}, 'a', 'b');
}
const update = name => root.unstable_flushSync(() => root.update(h(View, {name})));
update('old');
const child = root.root.findByType('box');
update('new');
const current = root.root.findByProps({name: 'new', children: child.props.children});
const json = root.toJSON();
const tree = root.toTree();
assert.throws(() => root.root.findByProps({name: 'old'}), /No instances/);
observe('query', {same: child === current, parent: current.parent === root.root,
  count: root.root.findAllByType('box').length, text: current.children,
  serialized: [json.type, json.props.name, ...json.children],
  tree: [tree.nodeType, tree.rendered.nodeType, ...tree.rendered.rendered]}, {count: 0});
const expected = h('box', {name: 'new'}, 'ab');
root._Scheduler.log('busy');
assert.throws(() => match(root, expected), /yielded values/);
const wrong = match(root, h('box', {name: 'new'}, 'wrong'));
const pass = match(root, expected).pass;
root.unstable_flushSync(() => root.unmount());
assert.throws(() => root.root, /unmounted/);
observe('compare', {pass, mismatch: wrong.pass, diagnostic: wrong.message().length > 0,
  empty: match(root, null).pass}, {mismatch: true});
checkObservations('l3/test-output/TestOutput', traces, {rejects});
console.log(JSON.stringify({source, mode, traces, rejected: rejects.length}));
