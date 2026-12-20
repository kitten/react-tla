import assert from 'node:assert/strict';
import {makeHost} from '../../../harness/adapter/host.mjs';
import {flushWithMicrotasks} from '../../../harness/adapter/drive.mjs';
import {loadReact} from '../../../harness/adapter/load-react.mjs';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
if (source === 'main') assertPinnedReactHead();
const dev = mode === 'development';
const traces = [];
function begin(kind, strict = false) {
  const trace = [{state: {phase: 'initial', dev, strict, kind}}];
  traces.push(trace);
  return (phase, result) => trace.push({state: {phase, result}});
}

const logs = [];
globalThis.reportError = error => logs.push(['global', error]);
const original = {error: console.error, warn: console.warn};
console.error = (...args) => logs.push(['error', ...args]);
console.warn = (...args) => logs.push(['warn', ...args]);
const raise = error => { throw error; };
function errorKind(fn) {
  try {
    fn();
    return 'none';
  } catch (error) {
    if (error instanceof TypeError) return 'type';
    if (/unmounted component|#188\b/.test(error.message)) return 'removed';
    if (/not be a ReactComponent|#268\b/.test(error.message)) return 'invalid';
    throw error;
  }
}

function session(probeFactory = false) {
  let host, binding, parent;
  const marker = {}, server = {type: 'item', children: []};
  const publicNodes = new WeakMap();
  const {react, reconciler: api, constants, scheduler} = loadReact(source, mode, (react, constants) => {
    host = makeHost(react, constants, () => {}, 'mutation');
    const {createInstance} = host.config;
    Object.assign(host.config, {
      createInstance(type, props, container, context, handle) {
        // Supply the Fiber argument of findHostInstanceWithNoPortals.
        if (type === 'local') parent = handle.return;
        return createInstance(type, props, container, context, handle);
      },
      getPublicInstance(node) {
        if (!publicNodes.has(node)) publicNodes.set(node, {node});
        return publicNodes.get(node);
      },
      bindToConsole(method, args, environment) {
        return () => logs.push([environment, method, ...args]);
      },
      supportsHydration: true,
      getFirstHydratableChildWithinContainer: container => container.children[0] ?? null,
      getFirstHydratableChild: () => null,
      getNextHydratableSibling: node => node === marker ? server : null,
      canHydrateFormStateMarker: node => node === marker ? marker : null,
      isFormStateMarkerMatching: node => node.match,
      canHydrateInstance: (node, type) => node.type === type ? node : null,
      hydrateInstance(node, type, props) { node.props = props; return true; },
      validateHydratableInstance: () => true,
      diffHydratedPropsForDevWarnings: () => null,
      finalizeHydratedChildren: () => false,
      commitHydratedContainer() {},
      commitHydratedInstance() {},
      flushHydrationEvents() {},
      shouldDeleteUnhydratedTailInstances: () => true,
    });
    return host.config;
  }, {instrumentMain: false, bind(make, config) {
    const api = make(config);
    if (probeFactory) {
      const another = make(config);
      binding = {fresh: api !== another && another.createContainer !== api.createContainer,
        empty: typeof make({}).createContainer, invalid: errorKind(() => make(null))};
    }
    return api;
  }});
  const {container} = host;
  function flush() {
    flushWithMicrotasks(host, scheduler);
    scheduler.unstable_clearLog();
  }
  function create(strict, uncaught = raise, caught = raise) {
    return api.createContainer(container, constants.ConcurrentRoot, null, strict, null,
      'client-', uncaught, caught, raise, () => {}, null);
  }
  function publish(root, value) {
    api.updateContainer(value, root, null, null);
    flush();
  }
  return {host, container, react, h: react.createElement, api, constants, create, publish, flush,
    binding, marker, server, publicNodes, parent: () => parent};
}

function factoryAndPortal() {
  const record = begin('factory');
  const {api, binding, create, publish, h, host, container, publicNodes} = session(true);
  host.config.getPublicInstance = () => null;
  const root = create(false);
  publish(root, h('leaf'));
  const instance = api.getPublicRootInstance(root);
  record('bound', {...binding,
    captured: Boolean(instance) && instance === publicNodes.get(container.children[0])});
  publish(root, null);

  const children = h('leaf'), implementation = {};
  const portal = api.createPortal(children, container, implementation, 13);
  const optimistic = Symbol.for('react.optimistic_key');
  const badKey = errorKind(() => api.createPortal(children, container, implementation, Symbol('bad')));
  const warnings = logs.splice(0).map(([method, message]) => {
    assert.match(message, /unsupported type/);
    return method;
  });
  record('portal', {brand: Symbol.keyFor(portal.$$typeof), key: portal.key,
    same: portal.children === children && portal.containerInfo === container && portal.implementation === implementation,
    absent: api.createPortal(children, container, null).key === null,
    optimistic: api.createPortal(children, container, null, optimistic).key === optimistic,
    unchecked: api.createPortal(children, null, null).containerInfo === null, badKey, warnings});
}

function options(kind, strict) {
  const record = begin(kind, strict);
  const {api, react, h, marker, server, container, create, publish, constants, flush} = session();
  const calls = [];
  let renders = 0;
  const recovered = [], stack = [];
  const Probe = kind === 'minimal' ? function Probe() {
    renders++;
    const [value] = react.useActionState(x => x, 1);
    return h('item', {id: 'none', value});
  } : function Probe() {
    renders++;
    const id = react.useId();
    const [value] = react.useActionState(x => x, 1);
    return h('item', {id, value});
  };
  function callback() { calls.push('callback'); }
  function recover(error, info) {
    calls.push('recover');
    assert(!recovered.includes(error));
    recovered.push(error);
    assert.match(error.message, /Hydration failed|#418\b/);
    stack.push(info.componentStack === '' ? 'empty' : 'component');
    if (stack.at(-1) === 'component') assert.match(info.componentStack, /Probe/);
    api.defaultOnRecoverableError(error, info);
  }
  let root;
  if (kind === 'client') {
    root = create(strict);
    api.updateContainer(h(Probe), root, null, callback);
  } else {
    if (kind === 'matching' || kind === 'different') {
      marker.match = kind === 'matching';
      container.children.push(marker, server);
    }
    root = api.createHydrationContainer(h(Probe), callback, container, constants.ConcurrentRoot,
      null, strict, null, 'server-', raise, raise, recover, () => {}, null, [7, 'key', 'action', 0]);
  }
  record('scheduled', {renders, calls: [...calls], empty: api.getPublicRootInstance(root) === null});
  flush();
  const node = container.children.at(-1);
  const {id, value} = node.props;
  const reports = logs.splice(0).map(([channel, error], i) => {
    assert.equal(error, recovered[i]);
    return channel;
  });
  record('ready', {renders, value, id: id.replace(/[0-9a-v]+_$/, ''), reused: node === server, calls,
    reports, stack, empty: api.getPublicRootInstance(root) === null});
  publish(root, null);
  record('cleared', {empty: api.getPublicRootInstance(root) === null,
    removed: !container.children.includes(node)});
}

function errors(kind) {
  const record = begin(kind);
  const {api, h, react, create, publish, container} = session();
  const failure = new Error('example');
  if (kind === 'server') failure.environmentName = 'Server';
  function Boom() { throw failure; }
  class Boundary extends react.Component {
    state = {failed: false};
    static getDerivedStateFromError() { return {failed: true}; }
    render() { return this.state.failed ? h('fallback') : this.props.children; }
  }
  const calls = [];
  function report(type, handler) {
    return (error, info) => {
      assert.equal(error, failure);
      assert.match(info.componentStack, /Boom/);
      if (type === 'caught') assert(info.errorBoundary instanceof Boundary);
      calls.push(type);
      handler(error, info);
    };
  }
  const root = create(false, report('uncaught', api.defaultOnUncaughtError), report('caught', api.defaultOnCaughtError));
  publish(root, kind === 'uncaught' ? h(Boom) : h(Boundary, null, h(Boom)));
  const output = logs.splice(0).map(([method, ...args]) => {
    if (method !== 'warn') assert(args.includes(failure));
    if (dev && method !== 'global') {
      assert(args.some(s => typeof s === 'string' && s.includes('<Boom>')));
      assert(args.some(s => typeof s === 'string' && s.includes(method === 'warn' ? 'error boundary' : 'Boundary')));
    }
    if (method === 'Server') assert.equal(args[0], 'error');
    if (!dev) assert.equal(args.length, 1);
    return method;
  });
  record('reported', {calls, output, retry: container.children[0]?.type === 'fallback'});
  publish(root, null);
}

function lookup(strict) {
  const record = begin('lookup', strict);
  const {api, h, react, create, publish, parent, container, publicNodes} = session();
  const remote = {children: []};
  class Box extends react.Component {
    render() {
      const {portal, local} = this.props;
      return h(react.Fragment, null,
        portal && api.createPortal(h('remote'), remote, null),
        local && h('local'));
    }
  }
  const ref = react.createRef();
  const root = create(strict);
  let instance;
  const rootValue = () => api.getPublicRootInstance(root);
  function identify(value) {
    if (value === null) return 'none';
    if (value === instance) return 'class';
    assert.equal(value, publicNodes.get(value.node));
    assert([container, remote].some(target => target.children.includes(value.node)));
    return value.node.type;
  }
  record('empty', {root: identify(rootValue()), invalid: errorKind(() => api.findHostInstance({foo: 1}))});
  for (const [phase, portal, local] of [
    ['both', true, true], ['remote', true, false], ['local', false, true], ['blank', false, false],
  ]) {
    publish(root, h(Box, {ref, portal, local}));
    instance ??= ref.current;
    assert.equal(ref.current, instance);
    const ordinary = identify(api.findHostInstance(instance));
    const excluded = identify(api.findHostInstanceWithNoPortals(parent()));
    const warned = [1, 2].map(() => identify(api.findHostInstanceWithWarning(instance, 'lookup')));
    const diagnostics = logs.splice(0).map(([method, message, ...args]) => {
      assert.match(message, /deprecated in StrictMode/);
      assert(args.includes('lookup') && args.includes('Box'));
      return method;
    });
    record(phase, {root: identify(rootValue()), ordinary, excluded, warned, diagnostics});
  }
  publish(root, null);
  record('removed', {root: identify(rootValue()), ordinary: errorKind(() => api.findHostInstance(instance)),
    warned: errorKind(() => api.findHostInstanceWithWarning(instance, 'lookup'))});
  publish(root, h('leaf'));
  record('host', {root: identify(rootValue())});
  publish(root, null);
}

try {
  for (const strict of [false, true]) {
    for (const kind of ['client', 'matching', 'different', 'mismatch']) options(kind, strict);
    lookup(strict);
  }
  for (const kind of ['caught', 'server', 'uncaught']) errors(kind);
  options('minimal', false);
  factoryAndPortal();
  assert.deepEqual(logs, []);
} finally {
  Object.assign(console, original);
}
function wrong(kind, phase, change, strict = false) {
  const trace = structuredClone(traces.find(([{state}]) => state.kind === kind && state.strict === strict));
  change(trace.find(({state}) => state.phase === phase).state.result);
  return trace;
}
const rejects = [
  wrong('factory', 'bound', r => r.captured = false),
  wrong('factory', 'portal', r => r.key = 13),
  wrong('client', 'ready', r => r.renders++, true),
  wrong('matching', 'ready', r => r.value = 1),
  wrong('minimal', 'ready', r => r.stack.pop()),
  wrong('mismatch', 'ready', r => r.reports.pop()),
  wrong('server', 'reported', r => r.output = []),
  wrong('uncaught', 'reported', r => r.output.shift()),
  wrong('lookup', 'removed', r => r.ordinary = 'none'),
  wrong('lookup', 'both', r => r.excluded = 'remote'),
  wrong('lookup', 'remote', r => r.diagnostics.push('error'), true),
  wrong('lookup', 'blank', r => r.root = 'none'),
];
checkObservations('l3/reconciler-entry/ReconcilerEntry', traces, {rejects});
console.log(JSON.stringify({source, mode, traces, rejected: rejects.length}));
