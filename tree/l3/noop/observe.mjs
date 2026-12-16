import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';
import { loadReact } from '../../../harness/adapter/load-react.mjs';

const [source, mode, hostMode, fixture] = process.argv.slice(2);
const checkout = fileURLToPath(new URL('../../../.react/source/', import.meta.url));
const requirePin = createRequire(join(checkout, 'package.json'));
const requireRelease = createRequire(new URL('../../../harness/package.json', import.meta.url));
const hermes = requirePin('hermes-parser');
const babel = requirePin('@babel/core');
const mutation = hostMode === 'mutation';
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();

// Run the real private noop factory from the pin, not the kit's synthetic host.
function noopSource(react, constants) {
  const cache = new Map();
  function load(path) {
    if (cache.has(path)) return cache.get(path).exports;
    const mod = { exports: {} };
    cache.set(path, mod);
    const src = execFileSync('git', ['show', pin + ':' + relative(checkout,path)], { cwd: checkout, encoding: 'utf8' });
    const { code } = babel.transformFromAstSync(hermes.parse(src, { babel: true }), src, {
      babelrc: false, configFile: false,
      plugins: ['@babel/plugin-transform-flow-strip-types', '@babel/plugin-transform-modules-commonjs']
        .map(name => requirePin.resolve(name)),
    });
    const local = id => {
      if (id === 'react') return react;
      if (id === 'react-reconciler/constants') return constants;
      if (id === 'scheduler/unstable_mock') return source === 'main'
        ? requirePin('./build/node_modules/scheduler/unstable_mock.js') : requireRelease(id);
      if (id.startsWith('shared/')) return load(join(checkout, 'packages', id + '.js'));
      if (id.startsWith('./')) return load(join(dirname(path), id + '.js'));
      throw new Error('Unexpected noop source import ' + id);
    };
    compileFunction(code, ['require', 'module', 'exports', '__DEV__', '__EXPERIMENTAL__', '__PROFILE__'], { filename: path })(
      local, mod, mod.exports, mode === 'development', true, mode === 'development');
    return mod.exports;
  }
  return load(join(checkout, 'packages/react-noop-renderer/src/createReactNoop.js')).default;
}

const steps = [], timeline = [];
globalThis.__rtlaProbe = name => {
  if (['render-start', 'commit', 'root'].includes(name)) timeline.push(name);
};
let container, next = 0, pending, badReplacement = false;
const ids = new WeakMap();
function id(x) {
  assert.ok(ids.has(x), 'Host used an unidentified object');
  return ids.get(x);
}
const fresh = x => {
  assert.ok(!ids.has(x), 'Host returned an existing object');
  ids.set(x, 'o' + ++next);
  return id(x);
};
const payload = x => JSON.stringify([x.type ?? null, x.prop ?? null, x.text, x.hidden]);
function frame(xs) {
  return xs.flatMap(x => [[id(x), payload(x), (x.children ?? []).map(id)], ...frame(x.children ?? [])]);
}
const note = (op, x = '', p = '', before = '', value = '', children = []) => {
  steps.push({ call: { op, x, p, before, value, children }, frame: frame(container.children) });
  if (op === 'prepare' || op === 'reset') timeline.push(op);
};
function wrap(config) {
  const observe = (name, after) => {
    const original = config[name];
    assert.equal(typeof original, 'function', name);
    config[name] = (...args) => {
      const result = original(...args);
      after(result, ...args);
      return result;
    };
  };
  for (const name of ['createInstance', 'createTextInstance']) {
    observe(name, x => note('create', fresh(x), '', '', payload(x)));
  }
  observe('appendInitialChild', (_, p, x) => note('initial', id(x), id(p)));
  observe('prepareForCommit', () => note('prepare'));
  observe('resetAfterCommit', () => note('reset'));
  if (mutation) {
    for (const name of ['appendChild', 'appendChildToContainer', 'insertBefore', 'insertInContainerBefore']) {
      observe(name, (_, p, x, b) => note('insert', id(x), p === container ? '' : id(p), b ? id(b) : ''));
    }
    for (const name of ['removeChild', 'removeChildFromContainer']) {
      observe(name, (_, p, x) => note('remove', id(x), p === container ? '' : id(p)));
    }
    observe('clearContainer', () => note('clear'));
    for (const name of ['commitUpdate', 'commitTextUpdate', 'resetTextContent', 'hideInstance',
      'hideTextInstance', 'unhideInstance', 'unhideTextInstance']) {
      observe(name, (_, x) => note('update', id(x), '', '', payload(x)));
    }
  } else {
    for (const name of ['cloneInstance', 'cloneHiddenInstance', 'cloneHiddenTextInstance']) {
      observe(name, (x, old) => note(name === 'cloneInstance' ? 'clone' : 'cloneHidden', fresh(x), id(old), '', payload(x), (x.children ?? []).map(id)));
    }
    observe('createContainerChildSet', set => {
      if (pending) note('discard');
      pending = set;
      note('set');
    });
    observe('appendChildToContainerChildSet', (_, set, x) => {
      assert.equal(set, pending);
      note('append', id(x));
    });
    observe('finalizeContainerChildren', (_, target, set) => {
      assert.equal(target.pendingChildren, set);
      assert.equal(set, pending);
      note('seal');
    });
    observe('replaceContainerChildren', (_, target, set) => {
      assert.equal(target, container);
      badReplacement ||= set !== pending;
      assert.equal(target.children, set, 'Container did not adopt the complete child set');
      pending = undefined;
      note('replace');
    });
  }
  return config;
}
const build = loadReact(source, mode, noopSource, {
  bind: (factory, noop) => noop(config => factory(wrap(config)), mutation),
});
const renderer = build.reconciler;
const { react: React, scheduler, constants } = build;
container = renderer.getOrCreateRootContainer(undefined, constants.ConcurrentRoot);
const h = React.createElement;
const item = (key, prop, type = 'item') => h(type, { key, prop });
const box = children => h('box', null, children);
const endpoints = [], reads = [], visibility = [];
function render(element, expected) {
  renderer.flushSync(() => renderer.render(element));
  scheduler.unstable_flushAllWithoutAsserting();
  assert.ok(!badReplacement, 'Reconciler did not pass the finalized child set');
  const view = xs => xs.map(x => x.type ? [x.type, x.prop ?? null, view(x.children)] : x.text);
  const visible = view(container.children);
  assert.deepEqual(visible, expected);
  endpoints.push(visible);
}
const leaf = (prop, type = 'item') => [type, prop, []];
const Text = ({ value }) => value;
if (fixture === 'mount-move-replace-remove') {
  render(box([item('a','A'), item('b','B'), item('c','C')]), [['box', null, [leaf('A'),leaf('B'),leaf('C')]]]);
  render(box([item('c','C'), item('a','A2'), item('b','B')]), [['box', null, [leaf('C'),leaf('A2'),leaf('B')]]]);
  render(box([item('d','D'), item('a','new','other'), item('c','C')]), [['box', null, [leaf('D'),leaf('new','other'),leaf('C')]]]);
  render(null, []);
} else if (fixture === 'top-level-and-text') {
  render([item('a','A'), h('label', {key:'l'}, h(Text, {value:'old'}))], [leaf('A'),['label',null,['old']]]);
  render([h('label', {key:'l'}, h(Text, {value:'new'})), item('a','A')], [['label',null,['new']],leaf('A')]);
  render(null, []);
  render([item('a','fresh')], [leaf('fresh')]);
} else if (fixture === 'mutation-window-and-discard') {
  const snapshot = () => {
    const [parent] = container.children;
    return parent ? [parent.prop, parent.children[0].prop] : [];
  };
  function Child({ value }) {
    React.useLayoutEffect(() => {
      reads.push(['setup', snapshot()]);
      return () => reads.push(['cleanup', snapshot()]);
    }, [value]);
    return h('child', {prop:value});
  }
  const blocked = new Promise(() => {});
  function Pause() { throw blocked; }
  const boundary = children => h(React.Suspense, {fallback: h('fallback')}, children);
  const tree = value => boundary(h('parent', {prop:value}, h(Child, {value})));
  render(tree(0), [['parent',0,[leaf(0,'child')]]]);
  const start = steps.length;
  React.startTransition(() => renderer.render(boundary([h('draft', {key:'draft'}), h(Pause, {key:'pause'})])));
  await Promise.resolve();
  scheduler.unstable_flushAllWithoutAsserting();
  const attempt = steps.slice(start);
  assert.ok(attempt.some(e => e.call.op === 'create'), 'Discard witness did not allocate');
  assert.ok(!attempt.some(e => e.call.op === 'prepare'));
  assert.deepEqual(snapshot(), [0,0]);
  assert.deepEqual(reads, [['setup',[0,0]]]);
  note('discard');
  pending = undefined;
  render(tree(1), [['parent',1,[leaf(1,'child')]]]);
  assert.deepEqual(reads, [['setup',[0,0]], ['cleanup',mutation ? [0,1] : [0,0]], ['setup',[1,1]]]);
  render(null, []);
} else if (fixture === 'activity-hide-reveal') {
  const child = item('a', 'A');
  let original;
  for (const mode of ['visible', 'hidden', 'visible']) {
    const start = steps.length;
    render(h(React.Activity, {mode}, child), [leaf('A')]);
    const [instance] = container.children;
    assert.equal(instance.hidden, mode === 'hidden');
    if (!original) original = instance;
    else if (mode === 'hidden') assert.notEqual(instance, original);
    else {
      assert.equal(instance, original);
      assert.ok(!steps.slice(start).some(({call}) => ['create', 'clone', 'cloneHidden'].includes(call.op)));
    }
    visibility.push([id(instance), instance.hidden]);
  }
} else throw new Error('Unknown fixture ' + fixture);
assert.ok(steps.some(e => e.call.op === (mutation ? 'insert' : 'replace')));
if (fixture !== 'activity-hide-reveal') {
  assert.ok(steps.some(e => e.call.op === 'remove' || e.call.op === 'replace' && !e.frame.length));
}
console.log(JSON.stringify({ steps, timeline, endpoints, reads, visibility, version: React.version }));
