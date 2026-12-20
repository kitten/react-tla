import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {hasBuiltReactStamp} from '../../../harness/adapter/load-react.mjs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main','release'].includes(source));
assert(['development','production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
const pin = source === 'main', dev = mode === 'development';
const server = process.execArgv.includes('--conditions=react-server');
if (pin) {
  assertPinnedReactHead();
  assert(hasBuiltReactStamp());
}
const load = createRequire(new URL(pin ? '../../../.react/source/build/node_modules/react/package.json'
  : '../../../harness/package.json', import.meta.url));
const React = load('react');
if (!pin) assert.equal(React.version, '19.3.1');
for (const entry of ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime']) {
  assert.equal(load.resolve(entry).includes('.react-server.'), server);
}
const {jsx, jsxs} = load('react/jsx-runtime');
const {jsxDEV} = load('react/jsx-dev-runtime');
assert.equal(typeof jsxDEV, dev ? 'function' : 'undefined');
const temp = React.optimisticKey;
if (pin) assert.equal(temp, Symbol.for('react.optimistic_key'));
else assert(!('optimisticKey' in React));

function Example() {}
Example.defaultProps = {label: 'fallback', children: 'defaultChild'};
const cases = ['missing','null','pair','empty','symbol','throw','defer',
  'explicit','spread','both','undefined','inherited'];
const token = Symbol('prop');
const fail = new Error('getter');
function sample(api, make, kind) {
  const classic = api === 'create';
  const props = Object.create(kind === 'inherited' ? {extra: 1, key: 'base'} : {extra: 1});
  const config = {null: null, pair: 'own', empty: '', symbol: Symbol('bad'), throw: 'own',
    spread: pin ? temp : 'own', both: 'own', undefined: undefined};
  if (classic && pin && kind === 'explicit') config.explicit = temp;
  if (Object.hasOwn(config, kind)) props.key = config[kind];
  const keyArg = pin && ['explicit', 'both'].includes(kind) ? temp : 'arg';
  const children = kind === 'pair' ? ['a','b'] : kind === 'null' ? [null] : [];
  if (children.length) props.children = classic ? 'replace' : children.length === 1 ? null : children;
  Object.defineProperty(props, 'hidden', {value: 1});
  props[token] = 1;
  let calls = 0;
  Object.defineProperty(props, 'label', {enumerable: true, get() {
    calls++;
    if (['throw','defer'].includes(kind)) throw fail;
    return kind === 'null' ? null : kind === 'pair' ? 'two' : undefined;
  }});
  let element;
  try {
    element = classic ? make(Example, props, ...children) : make(Example, props, keyArg, false);
  } catch (error) {
    if (error !== fail) assert(error instanceof TypeError && /Symbol/.test(error.message));
    return {key: error === fail ? 'thrown' : 'TypeError', fields: [], selected: []};
  }
  assert(React.isValidElement(element));
  const p = element.props;
  const fields = [p === props, calls, 'hidden' in p, token in p, Object.hasOwn(p, 'extra'),
    typeof Object.getOwnPropertyDescriptor(p,'label')?.get === 'function'];
  let label;
  try { label = String(p.label); }
  catch (error) { assert.equal(error, fail); label = 'thrown'; }
  if (Array.isArray(p.children)) assert.deepEqual(p.children, ['a','b']);
  const selected = [label, Array.isArray(p.children) ? 'two' : String(p.children)];
  const key = element.key === null ? 'none' : pin && element.key === temp ? 'optimistic' : element.key;
  return {key, fields, selected};
}

function descriptors(api, make) {
  const classic = api === 'create';
  const trace = [{state: {classic, dev, step: 0}}];
  for (let flags = 0; flags < 64; flags++) {
    const props = Object.create({});
    let calls = 0;
    const write = Boolean(flags & 16);
    const field = flags & 8 ? {get() { calls++; return 42; }, set: write ? () => {} : undefined}
      : {value: 42, writable: write};
    Object.defineProperty(flags & 1 ? props : Object.getPrototypeOf(props), 'value',
      {...field, enumerable: Boolean(flags & 2), configurable: Boolean(flags & 4)});
    if (flags & 32) props.key = 'k';
    const result = make('span', props);
    const read = calls;
    const d = Object.getOwnPropertyDescriptor(result.props, 'value');
    const descriptor = d ? [d.enumerable, d.configurable, Boolean(d.get),
      d.get ? Boolean(d.set) : d.writable] : [];
    if (d) assert.equal(result.props.value, 42);
    trace.push({state: {step: flags + 1, descriptor, read}});
  }
  return trace;
}

const traces = [], flags = [], warnings = [];
const previous = console.error;
try {
  console.error = (...args) => warnings.push(String(args[0]));
  for (const [api, make] of Object.entries({create: React.createElement, jsx, jsxs, jsxDEV})) {
    if (!make) continue;
    flags.push(descriptors(api, make));
    traces.push([{state: {pin, server, dev, api, available: typeof temp === 'symbol', step: 0}},
      ...cases.map((kind, i) => ({state: {step: i + 1, ...sample(api, make, kind)}}))]);
  }
} finally { console.error = previous; }
assert.equal(warnings.some(s => s.includes('spread')), dev);
const rejects = structuredClone(traces);
for (const trace of rejects) trace[1].state.fields[0] = !trace[1].state.fields[0];
checkObservations('l0/element-inputs/ElementInputs', traces, {rejects});

const duplicate = structuredClone(flags);
for (const trace of duplicate) trace[44].state.read += 2;
checkObservations('l0/element-inputs/PropDescriptor', flags, {rejects: duplicate});

function observeSlots(word) {
  const {react: R, root, host, reconciler, sync, flush} =
    classHost({source, mode, hostMode: 'mutation', instrumentMain: false});
  const h = R.createElement;
  let next = 0;
  function Child() {
    const [id] = R.useState(() => ++next);
    return h('box', {id});
  }
  const t = pin ? R.optimisticKey : 'temporary';
  assert.equal(R.optimisticKey, temp);
  const keys = {
    one: [[t], ['a'], ['b']],
    pair: [[t, 'tail'], ['a','tail'], ['b','tail']],
    swap: [[t,'a'], ['a','b'], ['a','b']],
    forced: [['old','tail'], [t,'tail'], ['a','tail']],
  };
  const frames = [{state: {pin, word, step: 0, ids: []}}];
  for (const frame of keys[word]) {
    const list = h('list', null, ...frame.map(key => h(Child, {key})));
    sync(() => reconciler.updateContainer(list, root, null, null));
    flush();
    const ids = host.container.children[0].children.map(c => c.props.id);
    frames.push({state: {step: frames.length, ids}});
  }
  sync(() => reconciler.updateContainer(null, root, null, null));
  flush();
  return frames;
}
const slots = server ? [] : ['one','pair','swap','forced'].map(observeSlots);
if (!server) {
  const bad = structuredClone(slots);
  for (const trace of bad) trace[3].state.ids[0]++;
  checkObservations('l0/element-inputs/OptimisticSlots', slots, {rejects: bad});
}
console.log(JSON.stringify({traces, slots}));
