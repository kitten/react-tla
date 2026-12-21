import assert from 'node:assert/strict';
import {domHostRequires} from '../../../kit/host-replay.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {sourceEntry} from '../../l3/hydration-entry/pin.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert.equal(process.env.NODE_ENV, mode);
const {require: load} = domHostRequires(source);
const react = load('react');
if (source === 'release') {
  assert.equal(react.version, '19.3.1');
  assert.throws(() => load.resolve('react-native-renderer/fabric'), {code: 'MODULE_NOT_FOUND'});
}
const commits = [], commands = [], roots = [], instances = [];
const fabricUIManager = {
  createNode: (tag, type, root, props, handle) => ({tag, type, root, props, handle, children: []}),
  createChildSet: () => [],
  appendChildToSet: (set, child) => set.push(child),
  appendChild: (node, child) => node.children.push(child),
  cloneNodeWithNewChildren: node => ({...node, children: []}),
  cloneNodeWithNewProps: (node, props) => ({...node, props}),
  cloneNodeWithNewChildrenAndProps: (node, props) => ({...node, props, children: []}),
  completeRoot(tag, children) {
    assert.equal(tag, 11);
    commits.push(children);
  },
  dispatchCommand(node, name, args) {
    assert(node === inner, 'command must target the mounted child');
    commands.push([node.tag, name, ...args]);
  },
  sendAccessibilityEvent(node, name) {
    assert(node === outer, 'accessibility event must target the mounted parent');
    commands.push([node.tag, name]);
  },
};
const native = {
  fabricUIManager,
  ReactFiberErrorDialog: {showErrorDialog: () => false},
  ReactNativeViewConfigRegistry: {get: type => ({uiViewClassName: type, validAttributes: {value: true}})},
  ReactNativeFeatureFlags: {},
  deepFreezeAndThrowOnMutationInDev() {},
  createAttributePayload: props => ({value: props.value}),
  diffAttributePayloads: (prev, next) => prev.value === next.value ? null : {value: next.value},
  createPublicRootInstance(tag) {
    assert.equal(tag, 11, 'unexpected public surface tag');
    roots.push({tag});
    return roots.at(-1);
  },
  createPublicInstance(tag, config, handle, root) {
    assert.equal(root, roots.at(-1));
    const value = {tag, handle};
    instances.push(value);
    return value;
  },
  getNodeFromPublicInstance: value => value.handle && api.getNodeFromInternalInstanceHandle(value.handle),
  getNativeTagFromPublicInstance: value => value.tag,
  getInternalInstanceHandleFromPublicInstance: value => value.handle,
};
const api = await sourceEntry('react-native-renderer/fabric', mode, false, {
  react, scheduler: load('scheduler'), 'react-native/setup-env': {}, 'react-native/react-private-interface': native,
});
const dev = mode === 'development';
const {createElement: h, createRef, useState} = react;
const parent = createRef(), child = createRef();
const trace = [{state: {phase: 'fresh', dev}}];
const record = (phase, result) => trace.push({state: {phase, result}});
let update;
function View() {
  const [value, set] = useState(1);
  update = set;
  return h('View', {ref: parent}, h('Child', {ref: child, value}));
}
const tag = 11;
const root = () => api.getPublicInstanceFromRootTag(tag);
const mount = () => api.flushSync(() => api.render(h(View), tag, null, true));
function currentTree(firstTag, revision) {
  assert.equal(commits.length, revision);
  const children = commits.at(-1);
  assert.equal(children.length, 1);
  const [outer] = children;
  assert.equal(outer.children.length, 1);
  const [inner] = outer.children;
  assert.equal(inner.children.length, 0);
  for (const [node, type, expected, ref] of [
    [outer, 'View', firstTag + 2, parent.current], [inner, 'Child', firstTag, child.current],
  ]) {
    assert.equal(node.type, type);
    assert.equal(node.root, tag);
    assert.equal(node.tag, expected, 'unexpected committed shadow tag');
    assert.equal(api.findNodeHandle(ref), expected);
    assert.equal(node.handle, ref.handle);
    assert.equal(api.getNodeFromInternalInstanceHandle(node.handle), node);
    assert.equal(api.getPublicInstanceFromInternalInstanceHandle(node.handle), ref);
  }
  return {outer, inner};
}
assert.equal(root(), null);
assert.throws(() => api.render(h(View), tag, null, false), /Unsupported Legacy Mode/);
mount();
const {outer, inner} = currentTree(2, 1);
const parentRef = parent.current, childRef = child.current;
assert.equal(api.findNodeHandle(null), null);
assert.equal(api.findNodeHandle(23), 23);
record('mounted', {root: root() === roots[0], tags: [api.findNodeHandle(parentRef), api.findNodeHandle(childRef)],
  value: inner.props.value, instances: instances.length});
const warnings = [];
const saved = console.error;
console.error = message => {
  assert.match(message, /isn't a native component/);
  warnings.push(message.split(' ')[0]);
};
try {
  api.dispatchCommand(childRef, 'select', [1, 2]);
  api.sendAccessibilityEvent(parentRef, 'focus');
  api.dispatchCommand({}, 'skip', []);
  api.sendAccessibilityEvent({}, 'skip');
} finally { console.error = saved; }
let contains;
if (dev) {
  contains = [api.isChildPublicInstance(parentRef, childRef), api.isChildPublicInstance(childRef, parentRef)];
} else {
  assert.throws(() => api.isChildPublicInstance(parentRef, childRef), /not available in production/);
  contains = 'throws';
}
record('commands', {commands, warnings, contains});
api.flushSync(() => update(2));
const {outer: nextOuter, inner: next} = currentTree(2, 2);
assert.notEqual(nextOuter, outer);
assert.equal(outer.children[0], inner);
assert.equal(inner.props.value, 1);
assert.equal(root(), roots[0]);
record('updated', {same: child.current === childRef && parent.current === parentRef,
  cloned: next !== inner, value: next.props.value, instances: instances.length});
api.flushSync(() => api.stopSurface(tag));
record('stopped', {empty: commits.at(-1).length === 0, detached: child.current === null && parent.current === null,
  gone: root() === null});
mount();
const restarted = currentTree(6, 4);
assert.equal(roots.length, 2);
assert.equal(instances.length, 4);
assert.notEqual(parent.current, parentRef);
assert.notEqual(child.current, childRef);
record('restarted', {fresh: root() === roots[1] && roots[1] !== roots[0], value: restarted.inner.props.value,
  tags: [api.findNodeHandle(parent.current), api.findNodeHandle(child.current)]});
api.flushSync(() => api.unmountComponentAtNode(tag));
assert.equal(root(), null);
assert.equal(commits.length, 5, 'unmount alias must publish an empty child set');
assert.deepEqual(commits.at(-1), []);
assert.equal(parent.current, null);
assert.equal(child.current, null);

const rejects = [
  [3, {same: false}], [2, {commands: []}], [5, {tags: [4, 2]}],
].map(([i, change]) => {
  const bad = structuredClone(trace);
  Object.assign(bad[i].state.result, change);
  return bad;
});
checkObservations('l4/fabric-compat/FabricCompat', [trace], {rejects});
console.log(JSON.stringify({source, mode, traces: [trace], rejected: rejects.length}));
