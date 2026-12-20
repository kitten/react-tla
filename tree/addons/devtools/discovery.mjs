// @ref LLP 0328#b12
// @ref LLP 0328#b13
import { traceCheck } from '../../../src/models/replay/trace-check.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { compileFunction } from 'node:vm';
import { fiberHost, verifyDevToolsSource } from './backend-fixture.mjs';
const dir = resolve(
  verifyDevToolsSource('react-devtools-facade', 'react-devtools-cdt-mcp'),
  'packages/react-devtools-cdt-mcp'
);
const load = createRequire(resolve(dir, 'package.json'));
const { rollup } = load('rollup');
async function build(config) {
  const { output, input, ...options } = config;
  const bundle = await rollup({
    ...options,
    input: resolve(dir, input),
    onwarn(w, output) {
      if (w.code !== 'CIRCULAR_DEPENDENCY') output(w);
    },
  });
  try {
    const {
      output: [{ code, imports }],
    } = await bundle.generate({ format: 'cjs' });
    assert.deepEqual(imports, []);
    const evaluate = compileFunction(code, ['exports', 'window', 'globalThis']);
    if (input === 'src/register.js') {
      assert.throws(() => evaluate({}, undefined, {}), /browser-like environment/);
      const page = new EventTarget();
      const side = {};
      evaluate(side, page, page);
      const groups = [];
      page.dispatchEvent(
        Object.assign(new Event('devtoolstooldiscovery'), { respondWith: (g) => groups.push(g) })
      );
      assert.equal(groups.length, 1);
      assert.deepEqual(
        groups[0].tools.map((t) => t.name),
        toolNames
      );
      const implicit = side.register(page);
      assert.equal(implicit.facade.hook, page.__REACT_DEVTOOLS_GLOBAL_HOOK__);
      implicit.unregister();
      return side;
    }
    const exports = {};
    evaluate(exports, undefined, globalThis);
    return exports;
  } finally {
    await bundle.close();
  }
}
const configs = load('./rollup.config.cjs');
const cdt = await build(configs[0]);
const facade = await build({ ...configs[0], input: '../react-devtools-facade/index.js' });
const toolNames = [
  'get_component_tree',
  'get_component_by_uid',
  'get_component_by_dom_element',
  'find_components',
  'get_component_source',
  'get_owner_stack_trace',
  'get_parent_stack',
  'get_owner_stack',
  'start_profiling',
  'stop_profiling',
  'get_trace_overview',
  'get_commit_report',
].map((n) => 'react_' + n);
assert.deepEqual(Object.keys(cdt).sort(), ['buildToolGroup', 'register']);
assert.deepEqual(Object.keys(facade).sort(), ['createTools', 'installFacade']);
await build(configs[1]);
const target = new EventTarget();
const counts = [];
function discover() {
  const groups = [];
  const e = Object.assign(new Event('devtoolstooldiscovery'), { respondWith: (g) => groups.push(g) });
  target.dispatchEvent(e);
  counts.push(groups.length);
  return groups[0];
}
assert.equal(discover(), undefined);
const reg = cdt.register(target);
assert.equal(cdt.register(target), reg);
assert.equal(target.__REACT_DEVTOOLS_GLOBAL_HOOK__, reg.facade.hook);
globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ = reg.facade.hook;
const { root, render } = fiberHost();
const r = root();
render(r, 'initial');
const group = discover();
assert.equal(group, discover());
assert.equal(group.name, 'react');
assert.deepEqual(
  group.tools.map((t) => t.name),
  toolNames
);
const tools = Object.fromEntries(group.tools.map((t) => [t.name, t.execute]));
const { nodes } = tools.react_get_component_tree({});
assert.deepEqual(
  nodes.map((n) => n.type),
  ['root', 'function', 'host', 'text']
);
const uid = nodes[1].uid;
assert.equal(nodes[0].firstChild, uid);
const inspect = () => tools.react_get_component_by_uid({ uid, includeHooks: true });
const labels = [];
const expected = (label) => ({
  uid,
  type: 'function',
  name: 'App',
  meta: null,
  props: { label },
  hooks: [{ id: 0, name: 'State', value: 5, subHooks: [] }],
});
const initial = inspect();
assert.deepEqual(initial, expected('initial'));
labels.push(initial.props.label);
const bad = tools.react_get_component_by_uid({ uid: 'invalid' });
assert.deepEqual(bad, { error: 'Component not found: "invalid"' });
assert.deepEqual(tools.react_get_component_by_dom_element({}), { error: 'DOM element is required' });
const second = facade.installFacade(target);
assert.equal(second.hook, reg.facade.hook);
assert.deepEqual([...second.fiberRoots.get(0)], [r]);
const t = facade.createTools(second);
assert.deepEqual(t.getComponentTree(), nodes);
assert.deepEqual(t.getComponentByUid(uid, true), expected('initial'));
assert.deepEqual(t.startProfiling('one'), { status: 'started', traceName: 'one' });
render(r, 'updated');
const stopped = t.stopProfiling();
assert.deepEqual(stopped, { status: 'stopped', traceName: 'one', commits: 1 });
const report = t.getCommitReport('one', 0);
assert.deepEqual(
  report.components.map((c) => [c.uid, c.name]),
  nodes.slice(0, 3).map((c) => [c.uid, c.name])
);
assert.equal(report.priority, 'Normal');
const updated = inspect();
assert.deepEqual(updated, expected('updated'));
labels.push(updated.props.label);
reg.unregister();
reg.unregister();
assert.equal(discover(), undefined);
render(r, 'retained');
const retained = inspect();
assert.deepEqual(retained, expected('retained'));
const next = cdt.register(target);
assert.notEqual(next, reg);
reg.unregister();
assert.notEqual(discover(), group);
next.unregister();
assert.equal(discover(), undefined);
const handles = [reg.facade, second, next.facade];
const mounted = handles.map((handle) => {
  const roots = handle.fiberRoots.get(0);
  return roots?.size === 1 && roots.has(r);
});
render(r, null);
assert.deepEqual(t.getComponentTree(), { error: 'No mounted React roots found' });
assert.deepEqual(tools.react_get_component_tree({}), { error: 'No mounted React roots found' });
for (const handle of handles) assert.equal(handle.fiberRoots.get(0).size, 0);
// Check forwarding against a receiver that records all original arguments.
const calls = [];
const original = {
  renderers: new Map(),
  inject(...args) {
    assert.equal(this, original);
    calls.push(['inject', ...args]);
    return 7;
  },
  onCommitFiberRoot(...args) {
    assert.equal(this, original);
    calls.push(['commit', ...args]);
  },
  onPostCommitFiberRoot(...args) {
    assert.equal(this, original);
    calls.push(['post', ...args]);
  },
};
const attached = facade.installFacade({ __REACT_DEVTOOLS_GLOBAL_HOOK__: original });
const renderer = second.hook.renderers.get(0);
const id = original.inject(renderer, 'extra');
assert.equal(id, 7);
assert.equal(attached.rendererInternals.get(id).currentDispatcherRef, renderer.currentDispatcherRef);
original.onCommitFiberRoot(id, r, 3, true, 'tail');
original.onPostCommitFiberRoot(id, r, 'postTail');
assert.deepEqual(calls, [
  ['inject', renderer, 'extra'],
  ['commit', 7, r, 3, true, 'tail'],
  ['post', 7, r, 'postTail'],
]);
const warnings = [];
const error = console.error;
try {
  console.error = (...args) => warnings.push(args);
  const bare = facade.installFacade({});
  const missing = bare.hook.inject({});
  assert.equal(bare.rendererInternals.has(missing), false);
  assert.equal(bare.hook.renderers.has(missing), true);
} finally {
  console.error = error;
}
assert.equal(warnings.length, 1);
assert.match(warnings[0][0], /has no version/);

const session = {
  responses: counts,
  tools: group.tools.length,
  failure: bad.error,
  names: nodes.map((n) => n.name),
  report: report.components.map((c) => c.name),
  labels: [...labels, retained.props.label],
  forwarded: calls.map((call) => call.filter((v) => v !== renderer && v !== r)),
  mounted,
  unmounted: handles.map((f) => f.fiberRoots.get(0).size),
};
const compare = traceCheck(new URL('./', import.meta.url), 'TraceToolDiscovery', []);
const result = await compare(session);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 400));
assert.equal(result.distinctStates, 7);
for (const [property, change] of [
  ['Facade', (s) => s.forwarded[1].pop()],
  ['Facade', (s) => s.report.pop()],
  ['Facade', (s) => (s.labels[1] = s.labels[0])],
  ['Facade', (s) => (s.mounted[2] = false)],
  ['Facade', (s) => s.unmounted[2]++],
  ['Discovery', (s) => s.responses[1]++],
  ['Discovery', (s) => s.responses[3]++],
  ['Discovery', (s) => s.tools--],
  ['Discovery', (s) => (s.failure = 'success')],
]) {
  const bad = structuredClone(session);
  change(bad);
  const rejected = await compare(bad);
  assert.equal(rejected.status, 'invariant-violation');
  assert.equal(rejected.violation.name, property);
}
console.log('PASS facade forwarding, twelve registered tools, six discovery events and nine controls');
