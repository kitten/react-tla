import assert from 'node:assert/strict';
import {compileFunction} from 'node:vm';
import {dev, documentHost, fromSource, load, mode} from './packages.mjs';

const babel = fromSource('@babel/core');
const plugin = load('react-refresh/babel');
const transform = code => babel.transformSync(code, {
  babelrc: false, configFile: false, envName: mode, filename: 'fixture.js', plugins: [plugin],
}).code;
const traces = [];
if (!dev) {
  assert.throws(() => load('react-refresh/runtime'), /should not be included in the production bundle/);
  assert.throws(() => transform('function Page() {}'), /should only be enabled in development/);
  traces.push([{state: {edit: 'production', step: 0}}, {state: {step: 1, decision: 'blocked'}}]);
} else {
  const api = load('react-refresh/runtime');
  const R = load('react');
  for (const edit of ['same', 'hook', 'forced', 'nested', 'class', 'wrap', 'compare', 'kind']) {
    function make(next) {
      function Page() {}
      if (edit === 'class') return class Page extends R.Component {};
      if (edit === 'compare') return R.memo(Page, next ? () => true : undefined);
      if (edit === 'kind') return next ? R.memo(Page) : R.forwardRef((props, ref) => null);
      if (edit === 'wrap' && next) return R.memo(Page);
      return Page;
    }
    const old = make(false), next = make(true);
    function useOld() {}
    function useNew() {}
    api.setSignature(useOld, 'before');
    api.setSignature(useNew, 'after');
    api.setSignature(old, 'one', false, () => edit === 'nested' ? [useOld] : []);
    api.setSignature(next, edit === 'hook' ? 'two' : 'one', edit === 'forced',
      () => edit === 'nested' ? [useNew] : []);
    api.register(old, edit);
    api.register(old, 'duplicate');
    assert.equal(api.getFamilyByID('duplicate'), undefined);
    const family = api.getFamilyByID(edit);
    assert.equal(family.current, old);
    assert.equal(api.getFamilyByType(old), family);
    api.register(next, edit);
    assert.equal(family.current, old);
    assert.equal(api.getFamilyByType(next), family);
    const change = api.performReactRefresh();
    const kept = change.updatedFamilies.has(family);
    assert.equal(change.staleFamilies.has(family), !kept);
    assert.equal(family.current, next);
    assert.equal(api.performReactRefresh(), null);
    traces.push([{state: {edit, step: 0}},
      {state: {step: 1, decision: kept ? 'keep' : 'reset', current: 'next'}}]);
  }

  const host = documentHost();
  api.injectIntoGlobalHook(globalThis);
  const {createRoot} = load('react-dom/client');
  const {flushSync} = load('react-dom');
  const root = createRoot(host);
  const trace = [{state: {edit: 'transform', step: 0}}];
  let change;
  function compile(label, extra) {
    const code = transform(`function Counter() {
      const [n, set] = React.useState(0);
      ${extra ? 'React.useRef(null);' : ''}
      save(set);
      return React.createElement('b', null, '${label}' + n);
    }`);
    const registrations = [];
    compileFunction(code, ['React', '$RefreshReg$', '$RefreshSig$', 'save'])(R, (type, id) => {
      api.register(type, id);
      registrations.push(id);
    }, api.createSignatureFunctionForTransform, setter => { change = setter; });
    assert.deepEqual(registrations, ['Counter']);
  }
  compile('A', false);
  const family = api.getFamilyByID('Counter');
  flushSync(() => root.render(R.createElement(family.current)));
  assert.equal(host.textContent, 'A0');
  flushSync(() => change(7));
  trace.push({state: {step: 1, current: host.textContent}});
  for (const label of ['B', 'C']) {
    compile(label, label === 'C');
    const update = api.performReactRefresh();
    const kept = update.updatedFamilies.has(family);
    assert.equal(update.staleFamilies.has(family), !kept);
    trace.push({state: {step: trace.length, current: host.textContent, decision: kept ? 'keep' : 'reset'}});
  }
  root.unmount();
  window.close();
  traces.push(trace);
}
process.stdout.write(JSON.stringify({RefreshFamilies: traces}));
