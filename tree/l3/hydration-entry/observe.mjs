import {reflectionTrace} from './reflection.mjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {makeHost} from '../../../harness/adapter/host.mjs';
import {withUpdatePriority, flushWithMicrotasks} from '../../../harness/adapter/drive.mjs';
import {loadReact} from '../../../harness/adapter/load-react.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {sourceEntry} from './pin.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
const main = source === 'main';
const load = createRequire(new URL('../../../harness/package.json', import.meta.url));
const reflect = main ? await sourceEntry('react-reconciler/reflection', mode)
  : load('react-reconciler/reflection');
const raise = error => { throw error; };

function hydration(target, method, priority) {
  const marker = {}, item = {type: 'item', children: []};
  const boundary = ['suspense', 'activity'].includes(target);
  const events = [];
  let host, handle;
  function claim(node) { return node === marker ? marker : null; }
  function remember(node, fiber) {
    assert.equal(node, marker);
    handle = fiber;
  }
  function finish(node) {
    assert.equal(node, marker);
    events.push('boundary');
  }
  const {react, reconciler: api, scheduler, constants} = loadReact(source, mode, (react, constants) => {
    host = makeHost(react, constants, () => {}, 'mutation');
    host.container.children.push(boundary ? marker : item);
    return {
      ...host.config,
      supportsHydration: true,
      getFirstHydratableChildWithinContainer: container => container.children[0],
      getFirstHydratableChild: () => null,
      getNextHydratableSibling: () => null,
      canHydrateInstance: node => node === item ? item : null,
      hydrateInstance(node, type, props, context, fiber) {
        assert.equal(node, item);
        if (!boundary) handle = fiber;
        events.push(scheduler.unstable_getCurrentPriorityLevel());
        return true;
      },
      validateHydratableInstance: () => true,
      diffHydratedPropsForDevWarnings: () => null,
      finalizeHydratedChildren: () => false,
      commitHydratedContainer() {},
      commitHydratedInstance() {},
      flushHydrationEvents() {},
      shouldDeleteUnhydratedTailInstances: () => true,
      canHydrateSuspenseInstance: claim,
      canHydrateActivityInstance: claim,
      hydrateActivityInstance: remember,
      hydrateSuspenseInstance: remember,
      getFirstHydratableChildWithinSuspenseInstance: () => item,
      getFirstHydratableChildWithinActivityInstance: () => item,
      getNextHydratableInstanceAfterSuspenseInstance: () => null,
      getNextHydratableInstanceAfterActivityInstance: () => null,
      isSuspenseInstancePending: () => false,
      isSuspenseInstanceFallback: () => false,
      commitHydratedActivityInstance: finish,
      commitHydratedSuspenseInstance: finish,
    };
  }, {instrumentMain: false});
  const child = react.createElement('item');
  const tree = boundary
    ? react.createElement(target === 'suspense' ? react.Suspense : react.Activity, null, child) : child;
  const root = api.createHydrationContainer(tree, () => events.push('root'), host.container,
    constants.ConcurrentRoot, null, false, null, '', raise, raise, raise, () => {}, null, null);
  if (target === 'root') handle = root.current;
  else api.attemptSynchronousHydration(root.current);
  assert(handle);
  assert.equal(reflect.getSuspenseInstanceFromFiber(handle), target === 'suspense' ? marker : null);
  assert.equal(reflect.getActivityInstanceFromFiber(handle), target === 'activity' ? marker : null);
  assert.equal(reflect.isFiberSuspenseAndTimedOut(handle), false);
  const trace = [];
  const record = phase => trace.push({state: {phase, method, target, priority, events: events.splice(0)}});
  record('ready');
  withUpdatePriority(host, constants[priority + 'EventPriority'], () => {
    if (method !== 'baseline') assert.equal(api[method](handle), undefined);
  });
  record('returned');
  host.drainMicrotasks();
  record('microtask');
  flushWithMicrotasks(host, scheduler);
  record('drained');
  assert.deepEqual(trace.map(row => row.state.phase), ['ready', 'returned', 'microtask', 'drained']);
  api.updateContainer(null, root, null, null);
  flushWithMicrotasks(host, scheduler);
  return trace;
}
const traces = [];
for (const target of ['root', 'host', 'suspense', 'activity']) {
  for (const method of ['baseline', 'attemptContinuousHydration', 'attemptHydrationAtCurrentPriority', 'attemptSynchronousHydration']) {
    for (const priority of method === 'attemptHydrationAtCurrentPriority'
      ? ['Discrete', 'Continuous', 'Default', 'Idle'] : ['Discrete']) {
      traces.push(hydration(target, method, priority));
    }
  }
}

function wrongCall(method, index, events) {
  const bad = structuredClone(traces.find(([{state}]) => state.method === method &&
    state.target === 'suspense' && state.priority === 'Discrete'));
  bad[index].state.events = events;
  return bad;
}
const swapped = structuredClone(traces.find(([{state}]) => state.target === 'suspense'));
swapped[1].state.target = 'activity';
const calls = [
  swapped,
  wrongCall('attemptContinuousHydration', 3, [5, 'boundary']),
  wrongCall('attemptHydrationAtCurrentPriority', 2, []),
  wrongCall('attemptSynchronousHydration', 1, []),
];
checkObservations('l3/hydration-entry/HydrationEntry', traces, {rejects: calls});
const reflection = reflectionTrace(reflect, source, mode);
assert.deepEqual(reflection.map(row => row.state.phase),
  ['start', 'constants', 'mounted', 'walk', 'relations', 'updated', 'removed']);
const rejects = [
  ['constants', {tags: [1, 0]}], ['updated', {original: true}],
  ['walk', {stop: ['portal']}], ['relations', {containing: [true, false]}],
].map(([phase, change]) => {
  const bad = structuredClone(reflection);
  Object.assign(bad.find(({state}) => state.phase === phase).state.result, change);
  return bad;
});
const switched = structuredClone(reflection);
switched.at(-1).state.main = !main;
rejects.push(switched);
checkObservations('l3/hydration-entry/ReflectionEntry', [reflection], {rejects});
console.log(JSON.stringify({source, mode, traces, reflection, rejected: calls.length + rejects.length}));
