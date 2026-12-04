import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import Module, { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [source, mode, fixture, mutant] = process.argv.slice(2);
const root = new URL('../../../', import.meta.url);
const pin = readFileSync(new URL('react.sha', root), 'utf8').trim();
const main = source === 'main';
const require = createRequire(new URL(main ? '.react/source/build/node_modules/react/package.json' : 'harness/package.json', root));
const manifest = createRequire(new URL('harness/package.json', root))('./package.json');
const versions = Object.fromEntries(['react','react-reconciler','scheduler','react-test-renderer']
  .filter(name => !main || name !== 'react-reconciler').map(name => [name, require(name + '/package.json').version]));
if (main) {
  assert.equal(readFileSync(new URL('.react/test-renderer.sha', root), 'utf8').trim(), pin);
} else {
  for (const [name, version] of Object.entries(versions)) assert.equal(version, manifest.dependencies[name]);
}
const React = require('react');
const h = React.createElement;
let renderer;
if (mutant) {
  assert.ok(main);
  const filename = fileURLToPath(new URL(`.react/source/build/node_modules/react-test-renderer/cjs/react-test-renderer.${mode}.js`, root));
  const bundle = new Module(filename);
  bundle.filename = filename;
  bundle.paths = Module._nodeModulePaths(dirname(filename));
  bundle._compile(readFileSync(mutant, 'utf8'), filename);
  renderer = bundle.exports;
} else renderer = require('react-test-renderer');

const steps = [];
const identities = new Map();
let container;
const id = object => {
  if (object === container) return '';
  assert.ok(identities.has(object), 'host used an object it did not allocate');
  return identities.get(object);
};
const props = value => JSON.stringify(Object.fromEntries(Object.entries(value)
  .filter(([key]) => key !== 'children').sort(([a],[b]) => a.localeCompare(b))));
const frame = () => ({
  roots: container.children.map(id), ids: [...identities.values()],
  nodes: [...identities.keys()].map(node => node.tag === 'TEXT'
    ? { kind: 'text', label: '', value: node.text, hidden: node.isHidden, children: [] }
    : { kind: 'element', label: node.type, value: props(node.props), hidden: node.isHidden,
        children: node.children.map(id) }),
});
if (main) globalThis.__rtlaObserveTestHost = (name, args, result) => {
  const [a,b,c,d] = args;
  const call = { op: '', x: '', p: '', before: '', kind: '', label: '', value: '' };
  switch (name) {
    case 'createInstance':
    case 'createTextInstance':
      container ??= name === 'createInstance' ? c : b;
      assert.ok(!identities.has(result), 'host recycled an object');
      identities.set(result, 'o' + (identities.size + 1));
      Object.assign(call, name === 'createInstance'
        ? { op: 'create', x: id(result), kind: 'element', label: a, value: props(b) }
        : { op: 'create', x: id(result), kind: 'text', value: a });
      break;
    case 'prepareForCommit': container ??= a; call.op = 'prepare'; break;
    case 'resetAfterCommit': call.op = 'reset'; break;
    case 'clearContainer': call.op = 'clear'; break;
    case 'appendInitialChild':
    case 'appendChild':
    case 'insertBefore':
    case 'removeChild':
      Object.assign(call, { op: name === 'appendInitialChild' ? 'initial' : name === 'removeChild' ? 'remove' : 'insert',
        x: id(b), p: id(a), before: name === 'insertBefore' ? id(c) : '' });
      break;
    case 'commitUpdate':
    case 'commitTextUpdate':
      Object.assign(call, { op: 'update', x: id(a), kind: name === 'commitUpdate' ? 'element' : 'text',
        value: name === 'commitUpdate' ? props(d) : c });
      break;
    case 'hideInstance':
    case 'hideTextInstance':
    case 'unhideInstance':
    case 'unhideTextInstance':
      Object.assign(call, { op: name.startsWith('unhide') ? 'show' : 'hide', x: id(a),
        kind: name.includes('Text') ? 'text' : 'element' });
      break;
    case 'detachDeletedInstance':
      Object.assign(call, { op: 'deleted', x: id(a) });
      break;
    default: assert.fail(name);
  }
  steps.push({ call, ...frame() });
};

const tree = renderer.create(null);
const snapshots = [];
const read = json => json === null || typeof json === 'string' ? json
  : Array.isArray(json) ? json.map(read)
  : { type: json.type, props: json.props, children: json.children?.map(read) ?? null };
const json = () => read(tree.toJSON());
const sync = f => tree.unstable_flushSync(f);
const render = element => { sync(() => tree.update(element)); snapshots.push(json()); };
const box = (type, props, ...children) => ({ type, props, children: children.length ? children : null });
const leaf = (key, n) => h('item', { key, n }, String(n));
const item = n => box('item', { n }, String(n));

const reads = [];
let expected;
switch (fixture) {
  case 'ordered-edits':
    render(h('list', {}, leaf('a',0), leaf('b',1), leaf('c',2)));
    render(h('list', {}, leaf('c',3), leaf('a',4), leaf('b',5)));
    render(h('list', {}, leaf('d',6), leaf('b',5), leaf('a',4)));
    render([leaf('x',7), leaf('y',8)]);
    render([leaf('z',9), leaf('y',8), leaf('x',7)]);
    render(null);
    expected = [box('list',{},item(0),item(1),item(2)), box('list',{},item(3),item(4),item(5)),
      box('list',{},item(6),item(5),item(4)), [item(7),item(8)], [item(9),item(8),item(7)], null];
    break;
  case 'activity-visibility': {
    const activity = (mode, child) => h(React.Activity, {mode}, child);
    const scene = (mode, text) => h('outer', {}, activity(mode,text), activity(mode,h('inner', {}, 'element')), 'always');
    render(scene('visible','before'));
    render(scene('hidden','before'));
    render(scene('visible','after'));
    render(null);
    expected = [box('outer',{},'before',box('inner',{},'element'),'always'), box('outer',{},'always'),
      box('outer',{},'after',box('inner',{},'element'),'always'), null];
    break;
  }
  case 'commit-reads': {
    function After({ n }) {
      React.useLayoutEffect(() => {
        reads.push(['setup', n, json()]);
        return () => reads.push(['cleanup', n, json()]);
      }, [n]);
      return leaf('after',n);
    }
    render(h('pair',{n:0},h(After,{n:0})));
    render(h('pair',{n:1},h(After,{n:1})));
    expected = [box('pair',{n:0},item(0)), box('pair',{n:1},item(1))];
    assert.deepEqual(reads, [['setup',0,expected[0]], ['cleanup',0,box('pair',{n:0},item(1))],
      ['setup',1,expected[1]]]);
    break;
  }
  default: assert.fail(fixture);
}
console.log(JSON.stringify({ snapshots, reads, steps, matches: isDeepStrictEqual(snapshots, expected) }));
