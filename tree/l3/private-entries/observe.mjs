import assert from 'node:assert/strict';
import {setTimeout} from 'node:timers/promises';
import {installHostDOM} from '../../../kit/host-replay.mjs';
import {source, mode, load, published} from '../dom-entry/runtime.mjs';
import {sourceEntry} from '../hydration-entry/pin.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

const window = installHostDOM(published, '<main></main>', {pretendToBeVisual: true});
globalThis.requestAnimationFrame = cb => window.requestAnimationFrame(() => cb(performance.now()));
const main = document.querySelector('main');
const React = load('react');
const {createElement: h, Suspense, unstable_SuspenseList: List} = React;
const {createRoot} = load('react-dom/client');
const {flushSync} = load('react-dom');
const traces = [];
const rejects = [];
function record(scenario, steps, index, bad) {
  const trace = [{state: {scenario}}, ...steps.map((output, i) => ({state: {step: i+1, output}}))];
  traces.push(trace);
  const reject = structuredClone(trace);
  reject[index].state.output = bad;
  rejects.push(reject);
}

async function until(done) {
  for (let i = 0; i < 500 && !done(); ++i) await setTimeout(5);
  assert(done());
}

async function privateEntries() {
  const dynamic = await sourceEntry('shared/forks/ReactFeatureFlags.www-dynamic', mode);
  const flags = await sourceEntry('shared/forks/ReactFeatureFlags.www', mode, true,
    {ReactFeatureFlags: {...dynamic, enableTransitionTracing: true}});
  const shared = await sourceEntry('react/src/ReactSharedInternalsClient', mode);
  const settings = {'shared/ReactFeatureFlags': flags,
    'shared/ReactSharedInternals': shared, './ReactSharedInternalsClient': shared};
  const fb = await sourceEntry('react/index.fb', mode, true, settings);
  const dom = await sourceEntry('react-dom/src/ReactDOMFB.modern', mode, true, {...settings, react: fb});
  const {unstable_LegacyHidden: Hidden, unstable_Scope: Scope, unstable_TracingMarker: Marker,
    createElement: element} = fb;
  const calls = [];
  const cb = Object.fromEntries(['onTransitionStart','onTransitionComplete','onMarkerComplete',
    'onMarkerProgress','onTransitionProgress','onMarkerIncomplete'].map(k => [k,
      (...args) => calls.push([k, ...args])]));
  const root = dom.createRoot(main);
  const render = node => dom.flushSync(() => root.render(node));
  const visibility = [];
  const snapshot = () => [main.textContent, main.firstChild?.style.display ?? 'absent'];
  for (const kind of ['hidden','visible','unstable-defer-without-hiding']) {
    render(element(Hidden, {mode: kind}, element('div', null, kind)));
    visibility.push(snapshot());
    await until(() => main.textContent === kind);
    visibility.push(snapshot());
  }
  record('legacy', visibility, 1, ['hidden','']);
  const ref = fb.createRef();
  const Context = fb.createContext('default');
  const button = id => element('button', {id}, id);
  const group = show => element(Scope, {ref},
    element(Context, {value: 'outer'}, element('div', null,
      element(Context, {value: 'inner'}, show && button('a')))),
    element(Context, {value: 'sibling'}, button('b')));
  const predicate = (type, props, node) => type === 'button' && node.id === props.id;
  const query = () => {
    const scope = ref.current;
    return [scope.DO_NOT_USE_queryAllNodes(predicate).map(n => n.id).join(''),
      scope.DO_NOT_USE_queryFirstNode(predicate).id,
      scope.containsNode(main.querySelector('button')), scope.containsNode(main),
      scope.DO_NOT_USE_queryAllNodes(() => false) === null,
      scope.DO_NOT_USE_queryFirstNode(() => false) === null,
      scope.getChildContextValues(Context).join(',')];
  };
  render(group(true));
  const before = query();
  render(group(false));
  const after = query();
  render(null);
  record('scope', [before, after, [ref.current === null]], 1, [...before.slice(0,6), 'inner,sibling']);
  root.unmount();

  // @ref LLP 0432#r-389
  // Cross the earlier commits' post-paint boundary before the traced mount.
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const tracingRoot = dom.createRoot(main, {unstable_transitionCallbacks: cb});
  fb.startTransition(() => tracingRoot.render(element(Marker, {name:'mark'}, 'trace')), {name:'travel'});
  await until(() => calls.length >= 3);
  const [[start, a, from], [complete, b, label, since, to], [end, c, began, finished]] = calls;
  record('marker', [[start, a], [complete, b, label, since === from && to >= from],
    [end, c, began === from && finished === to, calls.length, main.textContent]],
    2, [end, c, label, true]);
  const stale = structuredClone(traces.at(-1));
  stale[2].state.output[3] = false;
  rejects.push(stale);
  tracingRoot.unmount();
}

function list(revealOrder, tail) {
  const root = createRoot(main);
  const {promise, resolve} = Promise.withResolvers();
  let ready = false;
  function Piece({name}) {
    if (!ready && name === 'b') throw promise;
    return h('span', null, name);
  }
  function render() {
    const children = ['a','b','c'].map(name => h(Suspense, {key: name, fallback: name.toUpperCase()},
      h(Piece, {name})));
    flushSync(() => root.render(List ? h(List, {revealOrder, tail}, children) : children));
    return [main.textContent];
  }
  const before = render();
  ready = true;
  resolve();
  record([revealOrder, tail].filter(Boolean).join('-'), [before, render()], 1, ['abc']);
  root.unmount();
}

try {
  const entries = ['LegacyHidden','Scope','TracingMarker','SuspenseList'].map(k =>
    Object.hasOwn(React, 'unstable_' + k));
  record('public', [entries], 1, [true, true, true, false]);
  list('independent');
  if (source === 'main') {
    for (const order of ['forwards','backwards']) {
      for (const tail of ['visible','collapsed','hidden']) list(order, tail);
    }
    list('forwards');
    list('unstable_legacy-backwards', 'visible');
    list('together');
    await privateEntries();
  }
  checkObservations('l3/private-entries/PrivateEntries', traces, {rejects, configure: text =>
    source === 'release' ? text.replace('TRUE', 'FALSE') : text});
  console.log(JSON.stringify(traces));
} finally {
  window.close();
}
