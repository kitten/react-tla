import assert from 'node:assert/strict';
import {flushWithMicrotasks} from '../../../harness/adapter/drive.mjs';
import {makeHost} from '../../../harness/adapter/host.mjs';
import {loadReact} from '../../../harness/adapter/load-react.mjs';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
if (source === 'main') assertPinnedReactHead();
const dev = mode === 'development';
const start = {state: {phase: 'idle', dev}};

// Only the host callbacks consume internal handles. All results and side
// effects below are read at the exported interface or on actual host objects.
const handles = new WeakMap();
const nodes = new Map();
const attempts = [];
const events = [];
let host, root, accepting, observer;
function id(node) {
  assert.equal(nodes.get(node.props.id), node);
  return node.props.id;
}
const {react, reconciler: api, scheduler, constants} = loadReact(source, mode, (react, constants) => {
  host = makeHost(react, constants, () => {}, 'mutation');
  const {config, container} = host;
  return {
    ...config,
    supportsTestSelectors: true,
    createInstance(type, props, container, context, handle) {
      const node = config.createInstance(type, props, container, context, handle);
      handles.set(node, handle);
      nodes.set(props.id, node);
      return node;
    },
    getInstanceFromNode: node => handles.get(node) ?? null,
    findFiberRoot: node => node === container ? {stateNode: root} : null,
    isHiddenSubtree: handle => handle.memoizedProps?.hidden === true,
    getTextContent: handle => handle.stateNode.props.label ?? null,
    matchAccessibilityRole: (node, role) => node.props.role === role,
    getBoundingRect: node => ({...node.props.rect}),
    setFocusIfFocusable(node) {
      attempts.push(id(node));
      return accepting.includes(id(node));
    },
    setupIntersectionObserver(targets, callback, options) {
      observer = {callback, options};
      events.push(['setup', targets.map(id)]);
      return {
        observe: node => events.push(['observe', id(node)]),
        unobserve: node => events.push(['unobserve', id(node)]),
        disconnect: () => events.push(['disconnect']),
      };
    },
  };
}, {instrumentMain: false});
const raise = e => { throw e; };
root = api.createContainer(host.container, constants.ConcurrentRoot, null, false, null, '',
  raise, raise, raise, () => {}, null);
const h = react.createElement;
function render(element) {
  api.updateContainer(element, root, null, null);
  flushWithMicrotasks(host, scheduler);
  scheduler.unstable_clearLog();
}
function Card({hidden}) {
  return h('panel', {id: 'a', role: 'group', 'data-testname': 'Alpha'},
    h('item', {id: 'edit', role: 'button', 'data-testname': 'EdIt', label: 'Save changes'},
      h('item', {id: 'inner', role: 'button'})),
    h('item', {id: 'cancel', role: 'button', label: 'Exit'}),
    h('mask', {id: 'mask', hidden}, h('item', {id: 'secret', role: 'link', label: 'Private'})));
}
const Other = function Card() {
  return h('panel', {id: 'b', role: 'group'}, h('item', {id: 'help', role: 'link', label: 'Help'}));
};

const find = (...selectors) => api.findAllNodes(host.container, selectors).map(id);
const role = api.createRoleSelector;
const text = api.createTextSelector;
const name = api.createTestNameSelector;
const component = api.createComponentSelector;
const has = api.createHasPseudoClassSelector;
function selector(record, argument, ...path) {
  return {tag: Symbol.keyFor(record.$$typeof), retained: record.value === argument,
    matches: find(...path, record)};
}
function focus(...allowed) {
  accepting = allowed;
  const ok = api.focusWithin(host.container, [role('group')]);
  return {ok, attempts: attempts.splice(0)};
}
function describe(...path) {
  let result;
  try {
    result = api.getFindAllNodesFailureDescription(host.container, path);
  } catch (error) {
    assert(error instanceof RangeError);
    assert.match(error.message, /call stack/i);
    return ['overflow'];
  }
  if (result === null) return [];
  const parsed = /^findAllNodes was able to match part of the selector:\n  (.*)\n\nNo matching component was found for:\n  (.*)$/.exec(result);
  assert(parsed, result);
  return parsed.slice(1);
}
function query(hidden) {
  render(h(react.Fragment, null, h(Card, {hidden}), h(Other)));
  const [a, b] = host.container.children;
  const privateLink = [role('link'), text('Private')];
  const edit = [name('edit'), text('ave')];
  const result = {
    component: selector(component(Card), Card),
    other: find(component(Other)),
    has: selector(has(privateLink), privateLink, role('group')),
    reversed: find(role('group'), has([role('button'), name('Alpha')])),
    role: selector(role('link'), 'link'),
    absent: find(role('missing')),
    name: selector(name('eDiT'), 'eDiT'),
    prefix: find(name('Ed')),
    text: selector(text('ave'), 'ave'),
    folded: find(text('AVE')),
    buttons: find(role('button')),
    scoped: api.findAllNodes(a, [role('link')]).map(id),
    same: find(...edit),
    ordered: find(component(Card), role('link')),
    backwards: find(role('link'), component(Card)),
    first: focus('cancel', 'help'),
    secret: focus('secret'),
    success: describe(component(Card), name('edit')),
    partial: describe(component(Card), role('missing'), text('Save')),
    sameDiagnostic: describe(...edit),
    hasDiagnostic: describe(has([role('missing')])),
  };
  assert.throws(() => api.findAllNodes(b, [role('link')]), /Invalid host root|#364\b/);
  assert.throws(() => api.findAllNodes({}, [role('link')]), /Could not find React container|#362\b/);
  render(null);
  return [start, {state: {phase: 'query', hidden, result}}];
}
function rect([x, y, width, height]) {
  return {x, y, width, height};
}
function geometry(box) {
  render(h(react.Fragment, null,
    h('item', {id: 'base', role: 'tile', rect: rect([0, 0, 4, 4])}),
    h('item', {id: 'target', role: 'tile', rect: rect(box)})));
  const result = api.findBoundingRects(host.container, [role('tile')]);
  render(null);
  return [start, {state: {phase: 'geometry', box, result}}];
}
function observe(first, second) {
  function commit(targets) {
    render(h(react.Fragment, null, ...['a', 'b'].map(key => h('item', {
      id: key, key, role: targets.includes(key) ? 'watched' : 'idle',
    }))));
    assert.deepEqual(find(role('watched')), targets);
  }
  const trace = [start];
  function record(phase, targets) {
    trace.push({state: {phase, targets, result: events.splice(0)}});
  }
  const callback = () => {};
  const options = {threshold: 0.5};
  commit(['a']);
  const initial = [...host.container.children];
  const subscription = api.observeVisibleRects(host.container, [role('watched')], callback, options);
  assert.equal(observer.callback, callback);
  assert.equal(observer.options, options);
  record('setup', ['a']);
  commit(first);
  record('first', first);
  commit(second);
  record('second', second);
  subscription.disconnect();
  record('disconnect', second);
  commit(['b']);
  record('after', ['b']);
  initial.forEach((node, i) => assert.equal(host.container.children[i], node));
  render(null);
  return trace;
}

const sets = [[], ['a'], ['b'], ['a', 'b']];
const traces = [
  query(true), query(false),
  ...[[1, 1, 2, 2], [4, 0, 2, 4], [0, 4, 4, 2], [3, 0, 2, 4], [5, 0, 2, 4], [2, 2, 4, 4]].map(geometry),
  ...sets.flatMap(first => sets.map(second => observe(first, second))),
];

function wrong(trace, index, change) {
  const altered = structuredClone(trace);
  change(altered[index].state);
  return altered;
}
const rejects = [
  ...[
    r => r.component.matches.push('b'),
    r => r.has.matches.push('a'),
    r => r.role.matches.push('secret'),
    r => r.name.retained = false,
    r => r.text.tag = 'selector.test_id',
    r => r.buttons.push('inner'),
    r => r.first.attempts.push('help'),
    r => r.sameDiagnostic = [],
    r => r.hasDiagnostic = [],
  ].map(change => wrong(traces[0], 1, state => change(state.result))),
  wrong(traces[3], 1, state => state.result[0].width--),
  wrong(traces[17], 2, state => state.result = dev ? [] : [['observe', 'b']]),
  wrong(traces[17], 3, state => state.result = [['unobserve', 'b'], ['observe', 'a']]),
];
checkObservations('l3/test-selectors/TestSelectors', traces, {rejects});
console.log(JSON.stringify({source, mode, traces, rejected: rejects.length}));
