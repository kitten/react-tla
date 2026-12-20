import assert from 'node:assert/strict';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {source, mode, dev} from '../dom-entry/runtime.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

const traces = [];
const rejects = [];
function record(scenario, values, index, bad) {
  const trace = [{state: {scenario}}, ...values.map((output, i) => ({state: {step: i+1, output}}))];
  traces.push(trace);
  const reject = structuredClone(trace);
  reject[index].state.output = bad;
  rejects.push(reject);
}
const {react, reconciler, root, flush} = classHost({source, mode, hostMode: 'mutation',
  instrumentMain: false});
const {createElement: h, useState, useMemo, useCallback, useLayoutEffect} = react;
function render(child) {
  reconciler.updateContainerSync(child, root, null, null);
  reconciler.flushSyncWork();
}

function pair() {
  let runs = 0;
  const history = [];
  const commits = [];
  function usePair(deps) {
    const value = useMemo(() => ({run: ++runs}), deps);
    const callback = useCallback(() => value, deps);
    const [first = {value, callback}] = history;
    const row = [value === first.value, callback === first.callback, runs, value.run];
    history.push({value, callback, row});
    useLayoutEffect(() => { commits.push(value); });
    return null;
  }
  function Probe({deps}) {
    return usePair(deps);
  }
  return {history, commits, usePair, Probe, last: () => history.at(-1).row};
}

for (const [scenario, before, after] of [
  ['grow',[1],[1,2]], ['shrink',[1,2],[1]], ['change',[1],[2,3]],
  ['add',undefined,[]], ['drop',[],undefined],
]) {
  const {Probe, last} = pair();
  const errors = [];
  const original = console.error;
  console.error = (format, hook) => {
    const kind = format.includes('changed size') ? 'size'
      : format.includes('received a final argument') ? 'presence' : format;
    errors.push(kind + '-' + hook);
  };
  try {
    render(h(Probe, {deps: before}));
    render(h(Probe, {deps: after}));
  } finally { console.error = original; }
  const row = [...last(), errors];
  record(scenario, [row], 1, [!row[0], ...row.slice(1)]);
}

{
  const {Probe, last, history} = pair();
  const steps = [];
  for (const value of [1,1,2]) {
    render(h(react.StrictMode, null, h(Probe, {deps: [value]})));
    const first = history.at(dev ? -2 : -1);
    const end = history.at(-1);
    steps.push([...last(), history.length, first.value === end.value, first.callback === end.callback]);
  }
  record('strict', steps, 2, [false, false, ...steps[1].slice(2)]);
}

{
  const {usePair, last, commits} = pair();
  const pending = Promise.withResolvers();
  let ready = false;
  function Suspend() {
    usePair([]);
    if (!ready) throw pending.promise;
    return null;
  }
  const retry = () => {
    render(h(react.Suspense, {fallback: 'waiting'}, h(Suspend)));
    return [...last(), commits.length];
  };
  const start = retry();
  ready = true;
  pending.resolve();
  const finish = retry();
  record('discard', [start, finish], 2, [true, true, 1, 1, 1]);
}

{
  const {usePair, last, commits} = pair();
  const pending = Promise.withResolvers();
  function Suspend({n}) {
    usePair([n]);
    if (n === 2) throw pending.promise;
    return null;
  }
  const steps = [];
  for (const n of [1,2,1]) {
    render(h(react.Suspense, {fallback: 'waiting'}, h(Suspend, {n})));
    steps.push([...last(), commits.length]);
  }
  pending.resolve();
  record('restore', steps, 3, [false, false, 3, 3, 2]);
}

{
  const {usePair, last, history} = pair();
  const labels = [];
  function useVersion(label) {
    const [first] = useState(label);
    labels.push([label, first]);
    return usePair([]);
  }
  function Before() { return useVersion('before'); }
  function After() { return useVersion('after'); }
  const family = {current: Before};
  const resolve = type => type === Before || type === After ? family : undefined;
  let bridge;
  globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {supportsFiber: true,
    inject({setRefreshHandler, scheduleRefresh}) {
      bridge = {setRefreshHandler, scheduleRefresh};
      return 1;
    }};
  reconciler.injectIntoDevTools();
  assert.equal(typeof bridge.setRefreshHandler === 'function', dev);
  assert.equal(typeof bridge.scheduleRefresh === 'function', dev);
  bridge.setRefreshHandler?.(resolve);
  render(h(Before));
  family.current = After;
  if (dev) bridge.scheduleRefresh(root, {updatedFamilies: new Set([family]), staleFamilies: new Set()});
  flush();
  if (!dev) render(h(Before));
  const row = [...last(), history.length, ...labels.at(-1)];
  record('refresh', [row], 1, [...row.slice(0,-1), 'after']);
  bridge.setRefreshHandler?.(null);
  delete globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__;
}

{
  const log = [];
  let update;
  const Item = react.memo(function Item({name}) {
    const [n, set] = useState(0);
    update = set;
    log.push(name + n);
    return null;
  }, (prev, next) => {
    log.push(prev.name + '>' + next.name);
    return next.name !== 'change';
  });
  const first = react.createRef();
  const second = react.createRef();
  const steps = [];
  for (const [name, ref] of [['a',first],['skip',first],['ref',second],['change',second]]) {
    render(h(Item,{name, ref}));
    steps.push(log.splice(0));
  }
  update(1);
  flush();
  steps.push(log.splice(0));
  record('compare', steps, 3, ['ref0']);
}
render(null);
checkObservations('l3/memo-attempts/MemoAttempts', traces, {rejects, configure: text =>
  dev ? text : text.replace('TRUE', 'FALSE')});
console.log(JSON.stringify(traces));
