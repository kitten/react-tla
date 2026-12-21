import assert from 'node:assert/strict';
import {makeHost} from '../../../harness/adapter/host.mjs';
import {flushWithMicrotasks} from '../../../harness/adapter/drive.mjs';
import {loadReact} from '../../../harness/adapter/load-react.mjs';

export function reflectionTrace(R, source, mode) {
  const handles = new Map(), labels = new Map();
  let host;
  const {react, reconciler: api, scheduler, constants} = loadReact(source, mode, (react, constants) => {
    host = makeHost(react, constants, () => {}, 'mutation');
    function remember(label, handle, node) {
      handles.set(label, handle);
      labels.set(node, label);
      return node;
    }
    return {
      ...host.config,
      createInstance(type, props, container, context, handle) {
        return remember(type, handle, host.config.createInstance(type, props, container, context, handle));
      },
      createTextInstance(text, container, context, handle) {
        return remember(text, handle, host.config.createTextInstance(text, container, context, handle));
      },
    };
  }, {instrumentMain: false});
  const {LegacyRoot, ConcurrentRoot, NoEventPriority, DiscreteEventPriority, ContinuousEventPriority,
    DefaultEventPriority, IdleEventPriority} = constants;
  const trace = [{state: {phase: 'start', main: source === 'main'}}];
  const record = (phase, result) => trace.push({state: {phase, result, main: source === 'main'}});
  record('constants', {tags: [LegacyRoot, ConcurrentRoot],
    levels: [NoEventPriority, DiscreteEventPriority, ContinuousEventPriority, DefaultEventPriority, IdleEventPriority]});
  const raise = e => { throw e; };
  const root = api.createContainer(host.container, ConcurrentRoot, null, false, null, '',
    raise, raise, raise, () => {}, null);
  const h = react.createElement;
  const remote = {children: []};
  const mounted = new Set();
  function indexBranch(first) {
    for (let node = first; node !== null; node = node.sibling) {
      mounted.add(node);
      indexBranch(node.child);
    }
  }
  function publish(revision) {
    const child = revision && h('box', {revision},
      h('before'),
      h(react.Fragment, {key: 'group'}, api.createPortal(h('portal'), remote, null),
        h('local', {revision}, 'inside'), 'tail'),
      h('after'));
    api.updateContainer(child, root, null, null);
    flushWithMicrotasks(host, scheduler);
    scheduler.unstable_clearLog();
    mounted.clear();
    indexBranch(root.current.child);
  }
  function label(fiber) {
    if (fiber === null) return 'none';
    assert(mounted.has(fiber), 'Expected a Fiber on the committed branch');
    const node = R.getInstanceFromHostFiber(fiber);
    assert(node === fiber.stateNode);
    assert(labels.has(node));
    return labels.get(node);
  }
  publish(1);
  const local = handles.get('local'), portal = handles.get('portal');
  const box = handles.get('box'), fragment = local.return;
  const before = handles.get('before'), after = handles.get('after');
  const inside = handles.get('inside');
  assert.equal(R.getContainerFromFiber(root.current), host.container);
  assert.equal(R.getContainerFromFiber(box), null);
  assert.equal(R.getInstanceFromHostFiber(root.current), host.container);
  function current() {
    const active = R.findCurrentFiberUsingSlowPath(local);
    const group = R.findCurrentFiberUsingSlowPath(fragment);
    // Read the committed path independently. A detached copy retains
    // the same props, nearest-mounted result and containment links.
    const currentGroup = root.current.child.child.sibling;
    assert(group === currentGroup, 'Expected the committed Fragment Fiber');
    assert(active === currentGroup.child.sibling, 'Expected the committed local Fiber');
    return {mounted: R.getNearestMountedFiber(active) === active,
      original: active === local, revision: R.getInstanceFromHostFiber(active).props.revision,
      first: label(R.findCurrentHostFiber(group)), skip: label(R.findCurrentHostFiberWithNoPortals(group)),
      contains: R.doesFiberContain(fragment, active), outside: R.doesFiberContain(fragment, before)};
  }
  record('mounted', current());
  function walk(deep, stop) {
    const order = [];
    const traverse = deep ? R.traverseFragmentInstancesAndTextInstancesDeeply : R.traverseFragmentInstancesAndTextInstances;
    traverse(fragment, (node, a, b, c) => {
      assert.deepEqual([a, b, c], [1, 2, 3]);
      order.push(label(node));
      return order.at(-1) === stop;
    }, 1, 2, 3);
    return order;
  }
  const rootInfo = R.getFragmentRootContainerInfo;
  record('walk', {shallow: walk(false), deep: walk(true), stop: walk(true, 'local'),
    parent: label(R.getFragmentParentInstanceOrContainerFiber(fragment)),
    portaled: [portal, local].map(fiber => R.fiberIsPortaledIntoHost(fiber)),
    target: R.getFragmentPortalContainerInfo(portal) === remote && R.getFragmentPortalContainerInfo(local) === null,
    rootInfo: rootInfo === undefined ? 'absent' : rootInfo(portal) === host.container ? 'root' : 'wrong'});
  record('relations', {
    siblings: R.getFragmentInstanceOrTextInstanceSiblings(fragment).map(label),
    next: [before, fragment, after].map(fiber => label(R.getNextSiblingInstanceOrTextInstanceFiber(fiber))),
    ancestor: R.getLowestCommonAncestor(inside, after, fiber => fiber.return) === box,
    member: [inside, after].map(fiber => R.isFiberContainedByFragment(fiber, fragment)),
    containing: [box, after].map(fiber => R.isFragmentContainedByFiber(fragment, fiber)),
    preceding: [R.isFiberPreceding(before, after), R.isFiberPreceding(after, before)],
    following: [R.isFiberFollowing(before, after), R.isFiberFollowing(after, before)],
  });
  publish(2);
  record('updated', current());
  publish(null);
  assert.throws(() => R.findCurrentFiberUsingSlowPath(local), /unmounted component|#188\b/);
  record('removed', {detached: R.getNearestMountedFiber(local) === null,
    empty: host.container.children.length === 0 && remote.children.length === 0});
  return trace;
}
