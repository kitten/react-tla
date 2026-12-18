import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {flushWithMicrotasks, withUpdatePriority} from '../../../harness/adapter/drive.mjs';
import {makeHost} from '../../../harness/adapter/host.mjs';
import {loadReact} from '../../../harness/adapter/load-react.mjs';
import {checkLifetimes, group, row, portalSteps} from './lifetime-replay.mjs';

const [source, mode] = process.argv.slice(2);
assert.ok(['main', 'release'].includes(source) && ['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
const dev = mode === 'development';

function setup() {
  let host;
  const {react: R, scheduler, reconciler, constants} = loadReact(source, mode, (react, constants) => {
    host = makeHost(react, constants, () => {}, 'mutation', {moveOnAppend: true});
    return {
      ...host.config,
      createFragmentInstance: () => ({}),
      updateFragmentInstanceFiber() {},
      commitNewChildToFragmentInstance() {},
      deleteChildFromFragmentInstance() {},
    };
  }, {instrumentMain: false});
  const errors = [];
  const raise = error => errors.push(error);
  const root = reconciler.createContainer(host.container, constants.ConcurrentRoot,
    null, false, null, '', raise, raise, raise, () => {}, null);
  const flush = () => {
    flushWithMicrotasks(host, scheduler);
    if (errors.length) throw errors[0];
  };
  const render = (tree, transition = false) => {
    const update = () => reconciler.updateContainer(tree, root, null, null);
    if (transition) R.startTransition(update);
    else withUpdatePriority(host, constants.DiscreteEventPriority, update);
    flush();
  };
  let next = 0;
  function useItem({label, generation}) {
    const [token] = R.useState(() => ++next);
    return R.createElement('item', {label, token, generation});
  }
  function Counter(props) { return useItem(props); }
  function Other(props) { return useItem(props); }
  return {R, scheduler, reconciler, host, render, flush, Counter, Other};
}

const a = row('a'), b = row('b'), c = row('c');
const x = row('a', 'x'), y = row('b', 'y');
const bare = children => [group('root', children)];
const fragment = (kind, children, key) => [group(kind, children, key)];
const parent = (key, children) => group('parent', children, key);
const activity = (key, hidden = false) => [group('activity', a, key, '-', hidden)];
const cases = {
  'key-return': [bare(x), bare(y), bare(x)],
  'keyed-move': [bare([x, y]), bare([y, x])],
  'keyed-type': [bare([x, y]), bare([row('a', 'x', 'other'), y])],
  'keyed-removal': [bare(x), bare([]), bare(x)],
  'unkeyed-swap-insert': [bare([a, b]), bare([b, a]), bare([c, b, a])],
  'unkeyed-type': [bare(a), bare(b), bare(row('c', '-', 'other'))],
  'mixed-move': [bare([x, b]), bare([b, x])],
  'hole-compact': [bare([null, a]), bare([a])],
  'first-unkeyed-type': [bare([row('a', '-', 'other'), b]), bare(b)],
  'hole-single': [bare([null, a]), bare([null, b]), bare(b)],
  'keyless-empty-key': [bare(a), bare(row('a', '')), bare(a)],
  'cross-parent': [[parent('left', x), parent('right', [])], [parent('left', []), parent('right', x)]],
  'parent-move': [[parent('left', a), parent('right', b)], [parent('right', b), parent('left', a)]],
  'parent-type': [[parent('left', x)], [group('otherParent', x, 'left')]],
  'parent-key': [[parent('left', x)], [parent('right', x)]],
  'direct-lazy-direct': [bare(a), bare(row('a', '-', 'lazy')), bare(a)],
  'lazy-direct': [bare(row('a', '-', 'lazy')), bare(a)],
  'distinct-memo': [bare(row('a', '-', 'memo')), bare(row('b', '-', 'memo')), bare(row('b', '-', 'memo2'))],
  'fragment-transparent-nested': [bare(x), fragment('plain', x), fragment('nested', x)],
  'fragment-ref': [bare(x), fragment('fragment', x), fragment('fragment', x), bare(x)],
  'fragment-empty-key': [fragment('plain', x), fragment('fragment', x, ''), fragment('fragment', x, '')],
  'fragment-siblings': [fragment('fragment', [x, y], 'g'), fragment('fragment', [y, x], 'g'),
    fragment('fragment', [x, y], 'h')],
  'fragment-mixed': [fragment('fragment', [x, b], 'g'), fragment('fragment', [b, x], 'g'),
    fragment('fragment', [b, x], 'h')],
  'portal-target-key': portalSteps,
  'activity-hidden': [activity('a'), activity('a', true), activity('a'), activity('b')],
  'activity-hidden-replace': [activity('a'), activity('a', true), activity('b', true), activity('b')],
  'duplicate-key': [bare([x, row('b', 'x')])],
};

function capture(name, steps) {
  const {R, reconciler, host, render, Counter, Other} = setup();
  const h = R.createElement;
  const targets = {left: {children: []}, right: {children: []}};
  const ref = R.createRef();
  const types = {
    direct: Counter, other: Other,
    lazy: R.lazy(() => ({then(resolve) { resolve({default: Counter}); }})),
    memo: R.memo(Counter), memo2: R.memo(Counter),
  };
  const parents = {
    parent: ({children, id}) => h('parent', {id}, children),
    otherParent: ({children, id}) => h('parent', {id}, children),
  };
  const asKey = key => key === '-' ? undefined : key;
  function element({kind, key, children, single, target, hidden}) {
    const slots = children.map(item => item && h(types[item.kind], {key: asKey(item.key), label: item.label}));
    const kids = single ? slots[0] : slots;
    const props = {key: asKey(key)};
    switch (kind) {
      case 'root': return kids;
      case 'plain': return h(R.Fragment, null, kids);
      case 'nested': return h(R.Fragment, null, h(R.Fragment, null, kids));
      case 'fragment': return h(R.Fragment, key === '-' ? {ref} : props, kids);
      case 'portal': return reconciler.createPortal(kids, targets[target], null, key);
      case 'activity': return h(R.Activity, {...props, mode: hidden ? 'hidden' : 'visible'}, kids);
      default: return h(parents[kind], {...props, id: key}, kids);
    }
  }

  const previous = console.error;
  let warnings;
  try {
    console.error = (...args) => warnings.push(String(args[0]));
    return steps.map(groups => {
      warnings = [];
      const duplicate = name === 'duplicate-key';
      render(groups.length === 1 ? element(groups[0]) : groups.map(element));
      const warned = warnings.some(w => w.includes('two children with the same key'));
      assert.ok(warnings.every(w => w.includes('Each child in a list') || w.includes('two children with the same key')),
        warnings.join('\n'));
      const tokens = [];
      if (!duplicate) {
        const [first] = groups;
        const root = host.container.children;
        const portal = first.kind === 'portal';
        if (portal) assert.deepEqual(root, []);
        for (const [id, container] of Object.entries(targets)) {
          if (id !== first.target) assert.deepEqual(container.children, []);
        }
        assert.equal(ref.current !== null, first.kind === 'fragment' && first.key === '-');
        const nested = Object.hasOwn(parents, first.kind);
        if (nested) assert.deepEqual(root.map(child => child.props.id), groups.map(g => g.key));
        groups.forEach(({children, target, hidden}, i) => {
          const items = nested ? root[i].children : portal ? targets[target].children : root;
          assert.deepEqual(items.map(item => item.props.label), children.filter(Boolean).map(child => child.label));
          for (const item of items) {
            assert.equal(Boolean(item.hidden), hidden);
            tokens.push(item.props.token);
          }
        });
      }
      return {groups, tokens, duplicate, warned, dev};
    });
  } finally {
    console.error = previous;
    render(null);
  }
}

const boundaries = {
  'suspense-ready-return': [['ready','a'], ['ready','a'], ['ready','b'], ['ready','a']],
  'suspense-first': [['urgent','a'], ['wake','a',1]],
  'suspense-urgent-retain': [['ready','a'], ['urgent','a'], ['wake','a',2]],
  'suspense-urgent-replace': [['ready','a'], ['urgent','b'], ['wake','b',2]],
  'suspense-transition-retain': [['ready','a'], ['transition','a'], ['wake','a',2]],
  'suspense-transition-replace': [['ready','a'], ['transition','b'], ['wake','b',2]],
  'suspense-late-wake': [['ready','a'], ['urgent','a'], ['urgent','b'], ['wake','a',2], ['wake','b',3]],
  'suspense-late-return': [['urgent','a'], ['ready','b'], ['urgent','a'], ['wake','a',1], ['wake','a',3]],
};

async function captureBoundary(steps) {
  const {R, host, scheduler, render, flush, Counter} = setup();
  const h = R.createElement;
  function Read({resource}) {
    if (!resource.ready) {
      resource.attempted = true;
      throw resource.promise;
    }
    return h(Counter, {label: resource.key, generation: resource.generation});
  }
  const frames = [], resources = new Map();
  let latest;
  try {
    for (const [kind, key, origin] of steps) {
      scheduler.unstable_advanceTime(1000);
      if (kind === 'wake') {
        const resource = resources.get(origin);
        assert.equal(resource.key, key);
        assert.ok(resource.attempted && !resource.ready);
        resource.ready = true;
        resource.resolve();
      } else {
        latest = frames.length + 1;
        const resource = {key, generation: latest, ready: kind === 'ready', ...Promise.withResolvers()};
        resources.set(latest, resource);
        const fallback = h('fallback', {label: key, generation: latest});
        render(h(R.Suspense, {key, fallback}, h(Read, {resource})),
          kind === 'transition');
        assert.equal(Boolean(resource.attempted), !resource.ready);
      }
      await setImmediate();
      flush();
      const primary = host.container.children.filter(node => node.type === 'item');
      const visible = host.container.children.filter(node => !node.hidden);
      assert.ok(primary.length <= 1 && visible.length === 1);
      assert.equal(host.container.children.length, primary.length + Number(visible[0].type === 'fallback'));
      const [{type, props}] = visible;
      assert.ok(type === 'item' || type === 'fallback');
      const deferred = kind === 'transition' && type === 'item';
      assert.equal(props.generation, deferred ? frames.at(-1).generation : latest);
      assert.equal(props.label, resources.get(props.generation).key);
      frames.push({kind, key, origin, generation: props.generation, view: type === 'item' ? 'content' : 'fallback',
        token: primary[0]?.props.token ?? 0});
    }
    return frames;
  } finally {
    render(null);
  }
}

const traces = {};
for (const [name, steps] of Object.entries(cases)) traces[name] = capture(name, steps);
for (const [name, steps] of Object.entries(boundaries)) traces[name] = await captureBoundary(steps);
await checkLifetimes(traces);
console.log(JSON.stringify(traces));
