import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { loadReact } from '../../../harness/adapter/load-react.mjs';
import { makeHost } from '../../../harness/adapter/host.mjs';

const priorityProfile = process.argv[4] === 'priorities';
const mode = process.argv[2];
const hostMode = process.argv[3];
assert.ok(['development', 'production'].includes(mode));
assert.ok(['mutation', 'persistence'].includes(hostMode));
process.env.NODE_ENV = mode;

const checkout = new URL('../../../.react/source/', import.meta.url);
const requireReact = createRequire(new URL('package.json', checkout));
const { transformFromAstSync } = requireReact('@babel/core');
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const source = execFileSync('git', ['show', `${pin}:packages/react-devtools-shared/src/hook.js`],
  { cwd: checkout, encoding: 'utf8' });
const { parse } = requireReact('hermes-parser');
const ast = parse(source, { babel: true });
const { code } = transformFromAstSync(ast, source, {
  babelrc: false,
  configFile: false,
  plugins: [requireReact('@babel/plugin-transform-flow-strip-types'), requireReact('@babel/plugin-transform-modules-commonjs')],
});

const rows = [];
const ids = new Map();
const fiberIds = new Map();
const rendererEvents = [];
let forwarded = [];
let active;
let hook;
const names = {
  onCommitFiberRoot: 'commit',
  onCommitFiberUnmount: 'unmount',
  onPostCommitFiberRoot: 'post',
};

function members(id) {
  return Array.from(hook.getFiberRoots(id), root => {
    assert.ok(ids.has(root), 'unexpected root in index');
    return ids.get(root);
  }).sort();
}

function forward(kind, id, payload, priority) {
  assert.equal(payload, active.payload);
  if (kind === 'commit') {
    assert.equal(priority, active.priority);
    active.forwarded = priority ?? 0;
  }
  forwarded.push({ kind, id, item: active.item, members: members(id) });
}

function attach(_hook, id, renderer) {
  assert.equal(hook.renderers.get(id), renderer, 'register before attempting attachment');
  // Exercise the unsupported route as a backend result at this boundary.
  if (renderer.rendererPackageName === 'devtools-unsupported') return undefined;
  return {
    handleCommitFiberRoot(root, priority) {
      assert.equal(arguments.length, 2);
      forward('commit', id, root, priority);
    },
    handleCommitFiberUnmount: fiber => forward('unmount', id, fiber),
    handlePostCommitFiberRoot: root => forward('post', id, root),
  };
}

const exports = {};
runInNewContext(code, {
  __DEV__: mode === 'development',
  exports,
  console,
  require(name) {
    if (name === './attachRenderer') return attach;
    // Formatting imports are present but settings are pending in this profile.
    if (name === 'react-devtools-shared/src/constants') return {};
    if (name.startsWith('react-devtools-shared/src/backend/utils/format')) {
      return () => assert.fail('console formatting is outside this replay');
    }
    throw new Error(`Unexpected hook import: ${name}`);
  },
});
const { installHook } = exports;
const globalKey = '__REACT_DEVTOOLS_GLOBAL_HOOK__';
const pendingSettings = new Promise(() => {});
const occupied = { [globalKey]: {} };
const existing = occupied[globalKey];
assert.equal(installHook(occupied, [], pendingSettings), null);
assert.equal(occupied[globalKey], existing);
hook = installHook(globalThis, [], pendingSettings);
assert.equal(globalThis[globalKey], hook);
const descriptor = Object.getOwnPropertyDescriptor(globalThis, globalKey);
assert.equal(descriptor.enumerable, false);
assert.equal(descriptor.configurable, mode === 'development');
assert.equal(descriptor.set, undefined);
assert.equal(hook.supportsFiber, true);
assert.equal(hook.supportsFlight, true);
assert.equal(hook.onScheduleFiberRoot, undefined);

hook.on('renderer', ({ id, renderer, reactBuildType }) => {
  assert.equal(hook.renderers.get(id), renderer);
  assert.equal(hook.rendererInterfaces.has(id), false);
  assert.equal(reactBuildType, mode);
  rendererEvents.push(['renderer', id]);
});
hook.on('renderer-attached', ({ id, rendererInterface }) => {
  assert.equal(hook.rendererInterfaces.get(id), rendererInterface);
  rendererEvents.push(['attached', id]);
});
hook.on('unsupported-renderer-version', () => {
  assert.equal(hook.hasUnsupportedRendererAttached, true);
  rendererEvents.push(['unsupported']);
});

function record(input, metadata = null) {
  assert.ok(forwarded.length <= 1, 'duplicate backend dispatch');
  const registered = Array.from(hook.renderers.keys());
  assert.deepEqual(registered, registered.map((_, index) => index + 1));
  rows.push({
    input,
    metadata,
    state: {
      count: registered.length,
      attached: Array.from(hook.rendererInterfaces.keys()),
      unsupported: hook.hasUnsupportedRendererAttached,
      roots: [1, 2].map(members),
    },
    dispatch: forwarded[0],
  });
  forwarded = [];
}

const inject = hook.inject;
hook.inject = function (renderer) {
  const flag = renderer.rendererPackageName !== 'devtools-unsupported';
  const id = inject.call(this, renderer);
  assert.equal(hook.renderers.get(id), renderer);
  assert.deepEqual(rendererEvents.splice(0), [
    ['renderer', id], flag ? ['attached', id] : ['unsupported'],
  ]);
  record({ kind: 'inject', id, item: '', flag });
  return id;
};

for (const [callback, kind] of Object.entries(names)) {
  const original = hook[callback];
  hook[callback] = function (id, payload, priority, didError) {
    if (kind === 'unmount' && !fiberIds.has(payload)) {
      fiberIds.set(payload, `fiber${fiberIds.size + 1}`);
    }
    const item = (kind === 'unmount' ? fiberIds : ids).get(payload);
    assert.ok(item, `unrecognized ${kind} payload`);
    const flag = kind === 'commit' && payload.current.memoizedState?.element != null;
    if (kind === 'commit') {
      if (!priorityProfile) assert.equal(didError, false);
      assert.equal(typeof didError, 'boolean');
      assert.ok(priority === undefined || [1, 2, 3, 5].includes(priority));
    }
    const captured = kind === 'commit' && (payload.current.flags & 128) !== 0;
    active = { payload, item, priority, forwarded: 0 };
    original.apply(this, arguments);
    // DidCapture in ReactFiberFlags.js is 128. The hook accepts the
    // fourth argument but its backend callback gets only root and priority.
    const metadata = kind === 'commit' ? {
      priority: priority ?? 0, forwarded: active.forwarded,
      didError, captured,
    } : null;
    record({ kind, id, item, flag }, metadata);
  };
}

const strict = [];
const setStrictMode = hook.setStrictMode;
hook.setStrictMode = function (id, flag) {
  strict.push([id, flag]);
  setStrictMode.call(this, id, flag);
};

function renderer(name) {
  let host;
  const runtime = loadReact('main', mode, (react, constants) => {
    host = makeHost(react, constants, () => {}, hostMode);
    return { ...host.config, rendererPackageName: name };
  });
  assert.equal(runtime.reconciler.injectIntoDevTools(), true);
  return { ...runtime, host };
}

const failure = new Error('expected render failure');
const uncaught = [];
function rootFor(runtime, name) {
  const raise = error => { throw error; };
  const root = runtime.reconciler.createContainer(
    { children: [] }, runtime.constants.ConcurrentRoot, null, name === 'b', null,
    '', name === 'd' ? e => uncaught.push(e) : raise, raise, raise, () => {}, null,
  );
  ids.set(root, name);
  return root;
}

function render(runtime, root, children, expected) {
  const start = rows.length;
  runtime.reconciler.updateContainer(children, root, null, null);
  runtime.host.drainMicrotasks();
  runtime.scheduler.unstable_flushAllWithoutAsserting();
  runtime.host.drainMicrotasks();
  const events = rows.slice(start).map(row => row.input.kind);
  assert.deepEqual(events, expected, `callbacks for root ${ids.get(root)}`);
  const commit = rows.slice(start).find(row => row.input.kind === 'commit');
  assert.equal(commit.input.flag, children !== null);
}

const unsupported = renderer('devtools-unsupported');
const supported = renderer('devtools-supported');
if (priorityProfile) {
  prioritySchedule(supported);
} else {
  originalSchedule(unsupported, supported);
}
console.log(JSON.stringify(rows));

function originalSchedule(unsupported, supported) {
  const a = rootFor(unsupported, 'a');
  const b = rootFor(supported, 'b');
  const c = rootFor(supported, 'c');
  function WithPassiveEffect() {
    supported.react.useEffect(() => () => {}, []);
    return supported.react.createElement('child');
  }

  render(unsupported, a, unsupported.react.createElement('first'), ['commit']);
  render(supported, b, supported.react.createElement(WithPassiveEffect), ['commit', 'post']);
  render(supported, c, supported.react.createElement('second'), ['commit']);
  render(supported, b, null, ['unmount', 'unmount', 'commit', 'post']);
  render(unsupported, a, null, ['unmount', 'commit', 'post']);
  render(supported, c, null, ['unmount', 'commit', 'post']);
  if (mode === 'development') {
    assert.ok(strict.length > 0 && strict.length % 2 === 0);
    assert.deepEqual(strict, Array.from({ length: strict.length }, (_, index) => [2, index % 2 === 0]));
  } else {
    assert.deepEqual(strict, []);
  }
}

function prioritySchedule(runtime) {
  const { react, reconciler, constants, host, scheduler } = runtime;
  const c = rootFor(runtime, 'c');
  const d = rootFor(runtime, 'd');
  function Fail() { throw failure; }
  function schedule(root, children, priority) {
    host.config.setCurrentUpdatePriority(priority);
    try {
      reconciler.updateContainer(children, root, null, null);
    } finally {
      host.config.setCurrentUpdatePriority(constants.NoEventPriority);
    }
  }
  function drain(expected) {
    const start = rows.length;
    host.drainMicrotasks();
    reconciler.flushSyncWork();
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
    assert.deepEqual(rows.slice(start).map(({ input }) => [input.kind, input.item]), expected);
  }
  // Queue default work first. The discrete update on the other root wins.
  schedule(d, react.createElement('two'), constants.DefaultEventPriority);
  schedule(c, react.createElement('one'), constants.DiscreteEventPriority);
  drain([['commit', 'c'], ['commit', 'd']]);
  schedule(c, react.createElement('one'), constants.ContinuousEventPriority);
  drain([['commit', 'c']]);
  schedule(d, react.createElement(Fail), constants.DefaultEventPriority);
  drain([['unmount', 'fiber1'], ['commit', 'd'], ['post', 'd']]);
  assert.equal(uncaught.length, 1);
  assert.equal(uncaught[0], failure);
  schedule(d, react.createElement('ok'), constants.DiscreteEventPriority);
  drain([['commit', 'd']]);
  for (const [root, name, fiber] of [[d, 'd', 'fiber2'], [c, 'c', 'fiber3']]) {
    schedule(root, null, constants.DefaultEventPriority);
    drain([['unmount', fiber], ['commit', name], ['post', name]]);
  }
  assert.equal(uncaught.length, 1);
  assert.equal(uncaught[0], failure);
}
