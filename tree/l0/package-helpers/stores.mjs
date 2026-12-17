import assert from 'node:assert/strict';
import {documentHost, load, target} from './packages.mjs';

const R = load('react');
const legacy = target !== 'modern';
const native = target === 'native';
const server = target === 'server';
// Load the shim under its legacy host contract. Give it only the React
// hooks available to that contract, then restore React for the renderer.
const slot = load.cache[load.resolve('react')];
if (legacy) {
  const {useState, useLayoutEffect, useEffect, useDebugValue} = R;
  slot.exports = {useState, useLayoutEffect, useEffect, useDebugValue};
}
let shim;
if (target === 'client') documentHost();
try {
  shim = load('use-sync-external-store/shim').useSyncExternalStore;
} finally {
  slot.exports = R;
}
assert.equal(shim === R.useSyncExternalStore, !legacy);
if (native) assert.equal(shim, load('use-sync-external-store/shim/index.native').useSyncExternalStore);
const {useSubscription} = load('use-subscription');
const result = {StoreAdapters: []};
const host = target === 'client' ? document.getElementById('app') : server ? null : documentHost();
const {flushSync} = load('react-dom');
const {createRoot} = load('react-dom/client');
const {renderToString} = load('react-dom/server.node');

function adapter(wrapper) {
  const trace = [{state: {target, wrapper, step: 0}}];
  let current = 0, entered = 0, left = 0, rendered = 0;
  const listeners = new Set();
  const subscribe = cb => {
    entered++;
    listeners.add(cb);
    return () => { left++; assert(listeners.delete(cb)); };
  };
  let reads = 0;
  const get = () => { reads++; return current; };
  const notify = () => listeners.forEach(cb => cb());
  function Page() {
    rendered++;
    R.useLayoutEffect(() => { current = 1; }, []);
    const value = wrapper ? useSubscription({getCurrentValue: get, subscribe}) : shim(subscribe, get, () => 9);
    return R.createElement('b', null, value);
  }
  function record(value) {
    trace.push({state: {step: trace.length, value, entered, left, rendered}});
  }
  if (server) {
    const html = renderToString(R.createElement(Page));
    assert.match(html, /^<b>[09]<\/b>$/);
    assert.equal(reads, 1);
    record(html[3]);
  } else {
    const root = createRoot(host);
    flushSync(() => root.render(R.createElement(Page)));
    record(host.textContent);
    flushSync(notify);
    record(host.textContent);
    current = 2;
    flushSync(notify);
    record(host.textContent);
    root.unmount();
    notify();
    record(host.textContent);
  }
  return trace;
}
for (const wrapper of [true, false]) result.StoreAdapters.push(adapter(wrapper));

function selection(entry, compare) {
  const {useSyncExternalStoreWithSelector: useSelect} = load('use-sync-external-store/' + entry);
  const trace = [{state: {step: 0, compare, shim: entry.startsWith('shim')}}];
  let current = {key: 1}, count = 0, selected;
  const get = () => current;
  const listeners = new Set();
  function subscribe(cb) { listeners.add(cb); return () => listeners.delete(cb); }
  const equal = compare ? (a, b) => a.key === b.key : undefined;
  const select = value => ({key: value.key, id: ++count});
  const getServer = () => ({key: 9});
  function Page({selector}) {
    selected = useSelect(subscribe, get, getServer, selector, equal);
    return R.createElement('b', null, selected.key);
  }
  const root = createRoot(host);
  function record() {
    assert.equal(host.textContent, String(selected.key));
    trace.push({state: {step: trace.length, count, id: selected.id, key: selected.key}});
  }
  const render = selector => flushSync(() => root.render(R.createElement(Page, {selector})));
  const notify = () => flushSync(() => listeners.forEach(cb => cb()));
  render(select); record();
  notify(); record();
  current = {key: 1};
  notify(); record();
  current = {key: 2};
  notify(); record();
  render(value => select(value)); record();
  root.unmount();
  assert.equal(listeners.size, 0);
  assert.equal(renderToString(R.createElement(Page, {selector: select})), '<b>9</b>');
  return trace;
}
if (!legacy) {
  result.SelectorMemo = [];
  for (const entry of ['with-selector', 'shim/with-selector']) {
    for (const compare of [false, true]) result.SelectorMemo.push(selection(entry, compare));
  }
}
if (host) window.close();
process.stdout.write(JSON.stringify(result));
