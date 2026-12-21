import { isEntry } from '../../../kit/entry.mjs';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {classHost} from '../../../harness/adapter/class-host.mjs';

const classes = {
  eqNum: {base: 1, action: 1},
  neqNum: {base: 1, action: 2},
  nanNan: {base: NaN, action: NaN},
  nanNum: {base: NaN, action: 1},
  zeroZero: {base: 0, action: 0},
  negNeg: {base: -0, action: -0},
  negPos: {base: -0, action: 0},
  posNeg: {base: 0, action: -0},
  upEq: {base: 1, action: state => state},
  upNeq: {base: 1, action: state => (state === 1 ? 2 : state + 1)},
};

const valueClasses = ['eqNum', 'neqNum', 'nanNan', 'nanNum', 'zeroZero', 'negNeg', 'negPos', 'posNeg'];
const equalClass = new Set(['eqNum', 'nanNan', 'zeroZero', 'negNeg', 'upEq']);
const restores = new Set(['eqNum', 'nanNan', 'zeroZero', 'negNeg']);

export function expectReducer(site, name, pending) {
  const equal = equalClass.has(name);
  const published = site === 'render' ? true : pending === 'queued' ? !restores.has(name) : !equal;
  const value = pending === 'queued' ? queuedValue(name) : directValue(name);
  return {eager: false, renders: site === 'render' ? 2 : 1, published, value};
}

export function expectDeferred(kind, name) {
  const offer = directValue(name);
  return kind === 'urgent' && !equalClass.has(name) ? [baseValue(name), offer] : [offer];
}

export function expectOptimistic(pending, name) {
  const offer = directValue(name);
  if (pending === 'stable') {
    const base = baseValue(name);
    return {
      shown: offer, final: base,
      pendingFrames: equalClass.has(name) ? [] : [offer],
      completionFrames: equalClass.has(name) ? [] : [base],
    };
  }
  const replace = pending === 'replace';
  return {
    before: replace ? 'nine' : baseValue(name),
    shown: replace ? 'nine' : offer,
    changed: !replace && !equalClass.has(name),
    final: offer,
  };
}

export function expectContext(name) {
  return {revised: !equalClass.has(name), reading: directValue(name)};
}

function baseValue(name) {
  if (name === 'nanNan' || name === 'nanNum') return 'NaN';
  if (name === 'negNeg' || name === 'negPos') return 'neg0';
  if (name === 'zeroZero' || name === 'posNeg') return 'pos0';
  return 'one';
}

function directValue(name) {
  if (name === 'neqNum' || name === 'upNeq') return 'two';
  if (name === 'nanNum' || name === 'eqNum' || name === 'upEq') return 'one';
  if (name === 'nanNan') return 'NaN';
  if (name === 'negPos' || name === 'zeroZero') return 'pos0';
  return 'neg0';
}

function queuedValue(name) {
  if (name === 'upEq') return 'nine';
  if (name === 'upNeq') return 'ten';
  return directValue(name);
}

function token(value) {
  if (typeof value === 'function') return 'fn';
  if (typeof value === 'number' && Number.isNaN(value)) return 'NaN';
  if (Object.is(value, -0)) return 'neg0';
  if (Object.is(value, 0)) return 'pos0';
  if (value === 1) return 'one';
  if (value === 2) return 'two';
  if (value === 4) return 'four';
  if (value === 7) return 'seven';
  if (value === 8) return 'eight';
  if (value === 9) return 'nine';
  if (value === 10) return 'ten';
  if (value === 42) return 'fortytwo';
  throw new Error(`Unexpected state ${String(value)}`);
}

function hostValue(box) {
  return box.host.container.children[0]?.props.value;
}

function open(variant, onError) {
  const built = classHost(variant, onError);
  const frames = [];
  built.host.setCommitObserver(stage => {
    if (stage === 'publish') frames.push(hostValue(built));
  });
  const render = element => built.reconciler.updateContainer(element, built.root, null, null);
  const settle = () => {
    for (let round = 0; round < 40; round++) {
      built.flush();
      if (!built.scheduler.unstable_hasPendingWork()) return;
    }
    throw new Error('pending work remained');
  };
  return {...built, frames, render, settle};
}

function measureReducer(variant, site, spec, pending) {
  const box = open(variant);
  const {react, render, sync} = box;
  const h = react.createElement;
  const view = {renders: 0};
  let armed = false;
  let dispatching = false;
  let eager = false;
  function reducer(state, action) {
    if (dispatching) eager = true;
    return typeof action === 'function' ? action(state) : action;
  }
  function probe() {
    armed = false;
    dispatching = true;
    if (pending === 'queued') view.dispatch(9);
    view.dispatch(spec.action);
    dispatching = false;
  }
  function Subject({wave}) {
    const laneLike = pending === 'lane' || pending === 'lane-control';
    const [state, dispatch] = react.useReducer(reducer, laneLike ? 4 : spec.base);
    view.dispatch = dispatch;
    view.renders++;
    if (site === 'render' && wave === 1 && armed) probe();
    function effect(at) {
      if (site !== at || !armed) return;
      if (pending === 'lane' ? Object.is(state, spec.base) : wave === 1) probe();
    }
    react.useLayoutEffect(() => effect('layout'), [wave, state]);
    react.useEffect(() => effect('passive'), [wave, state]);
    return h('text', {value: token(state)});
  }
  function Parent() {
    const [wave, setWave] = react.useState(0);
    view.setWave = setWave;
    return h(Subject, {wave});
  }
  render(h(Parent));
  box.settle();
  if (site === 'event' && pending === 'lane') {
    sync(() => view.dispatch(spec.base));
    box.settle();
  }
  const before = {frames: box.frames.length, renders: view.renders};
  if (site === 'event') {
    sync(probe);
  } else if (pending === 'lane-control') {
    sync(() => view.dispatch(spec.base));
  } else if (pending === 'lane') {
    armed = true;
    sync(() => view.dispatch(spec.base));
  } else if (pending === 'control') {
    sync(() => view.setWave(1));
  } else {
    armed = true;
    sync(() => view.setWave(1));
  }
  box.settle();
  return {
    renders: view.renders - before.renders,
    frames: box.frames.length - before.frames,
    eager,
    value: hostValue(box),
  };
}

function reducerEdges(variant) {
  const warnings = [];
  const errors = [];
  const previous = console.error;
  console.error = (...args) => warnings.push(args.map(String).join(' '));
  try {
    return measureEdges(open(variant, error => errors.push(String(error))), warnings, errors);
  } finally {
    console.error = previous;
  }
}

export function checkNestedHook(edges, mode) {
  assert.deepEqual(edges.nestedStates, [0], 'Unexpected publication from an invalid nested Hook');
  assert.equal(edges.nestedErrors.length, 1, 'Expected one nested Hook failure');
  if (mode === 'development') {
    assert.match(edges.nestedErrors[0], /^Error: Should have a queue\./);
    assert.ok(edges.nestedWarnings.some(message => /Do not call Hooks inside/.test(message)),
      'Missing nested Hook warning');
  } else {
    assert.match(edges.nestedErrors[0], /^Error: Minified React error #311\b/);
    assert.deepEqual(edges.nestedWarnings, []);
  }
}

function measureEdges(box, warnings, errors) {
  const {react, render, sync} = box;
  const h = react.createElement;
  const note = {};
  const replace = (state, action) => action;
  function Plain() {
    const [state, dispatch] = react.useReducer(replace, 4);
    note.dispatch = dispatch;
    if (note.initial === undefined) note.initial = state;
    note.plain = state;
    return null;
  }
  render(h(Plain));
  box.settle();
  const first = note.dispatch;
  sync(() => first(5));
  box.settle();
  note.stable = first === note.dispatch;
  note.afterValue = note.plain;
  const inputs = [];
  function Lazy() {
    const [state, dispatch] = react.useReducer(replace, 4, input => {
      inputs.push(input);
      return input * 2;
    });
    if (note.lazyMount === undefined) note.lazyMount = token(state);
    note.lazy = token(state);
    note.lazyDispatch = dispatch;
    return null;
  }
  render(h(Lazy));
  box.settle();
  note.inputsAfterMount = [...inputs];
  sync(() => note.lazyDispatch(10));
  box.settle();
  note.inputsAfterUpdate = inputs;
  note.lazyAfter = note.lazy;
  note.storedCalls = 0;
  const fn = () => { note.storedCalls++; return 42; };
  function Store() {
    const [held] = react.useReducer(replace, fn);
    note.storedIsFn = held === fn;
    return null;
  }
  note.callInputs = [];
  function Call() {
    const [called] = react.useReducer(replace, null, input => { note.callInputs.push(input); return 42; });
    note.called = called;
    return null;
  }
  render(h(Store));
  box.settle();
  render(h(Call));
  box.settle();
  const warnFrom = warnings.length;
  function Second() {
    const [state, dispatch] = react.useReducer(replace, 0);
    note.second = state;
    note.secondDispatch = dispatch;
    return null;
  }
  render(h(Second));
  box.settle();
  note.callbacks = 0;
  sync(() => note.secondDispatch(7, () => { note.callbacks++; }));
  box.settle();
  note.secondState = note.second;
  note.secondWarnings = warnings.slice(warnFrom);
  note.strict = [];
  function StrictLazy() {
    note.strict.push('body');
    const [state] = react.useReducer(replace, 4, input => { note.strict.push(input); return input; });
    note.strictState = state;
    return null;
  }
  render(h(react.StrictMode, null, h(StrictLazy)));
  box.settle();
  assert.deepEqual(errors, []);
  note.nestedStates = [];
  const nestedFrom = warnings.length;
  function Nested() {
    const [state, dispatch] = react.useReducer((state, action) => {
      react.useState(1);
      return action;
    }, 0);
    react.useLayoutEffect(() => {note.nestedStates.push(state);});
    react.useEffect(() => { dispatch(3); }, []);
    return null;
  }
  try {
    render(h(Nested));
    box.settle();
  } catch (error) {
    errors.push(String(error).split('\n')[0]);
  }
  note.nestedWarnings = warnings.slice(nestedFrom);
  note.nestedErrors = errors.splice(0);
  return note;
}

export async function observeUseReducerBailout(variant) {
  const controls = {};
  for (const site of ['passive', 'layout']) {
    controls[site] = measureReducer(variant, site, classes.eqNum, 'control');
    controls[site + ':lane'] = measureReducer(variant, site, classes.eqNum, 'lane-control');
  }
  let cells = 0;
  for (const site of ['event', 'passive', 'layout', 'render']) {
    for (const [name, spec] of Object.entries(classes)) {
      const pendings = site === 'render' ? ['none', 'queued'] : ['none', 'queued', 'lane'];
      for (const pending of pendings) {
        const raw = measureReducer(variant, site, spec, pending);
        const control = controls[pending === 'lane' ? site + ':lane' : site];
        const expected = expectReducer(site, name, pending);
        variant.onDispatchObservation?.({kind: 'reducer', site, name, pending,
          previous: token(spec.base), stored: raw.value,
          entries: raw.renders - (control?.renders ?? 0),
          frames: raw.frames - (control?.frames ?? 0)});
        const label = `${variant.source}/${variant.mode} reducer ${site} ${name} ${pending}`;
        assert.equal(raw.eager, expected.eager, label + ' eager reduction');
        assert.equal(raw.renders - (control?.renders ?? 0), expected.renders, label + ' renders');
        assert.equal(raw.frames - (control?.frames ?? 0), Number(expected.published), label + ' frames');
        assert.equal(raw.value, expected.value, label + ' host');
        cells++;
      }
    }
  }
  const edges = reducerEdges(variant);
  assert.equal(edges.stable, true);
  assert.equal(edges.initial, 4);
  assert.equal(edges.afterValue, 5);
  assert.deepEqual(edges.inputsAfterMount, [4], 'initializer input');
  assert.deepEqual(edges.inputsAfterUpdate, [4]);
  assert.equal(edges.storedCalls, 0);
  assert.equal(edges.lazyMount, 'eight');
  assert.equal(edges.lazyAfter, 'ten');
  assert.equal(edges.storedIsFn, true);
  assert.equal(edges.called, 42);
  assert.deepEqual(edges.callInputs, [null]);
  assert.equal(edges.secondState, 7);
  assert.equal(edges.callbacks, 0);
  assert.equal(edges.secondWarnings.length, variant.mode === 'development' ? 1 : 0);
  if (variant.mode === 'development') assert.match(edges.secondWarnings[0], /second callback argument/);
  assert.equal(edges.strictState, 4);
  assert.deepEqual(edges.strict, variant.mode === 'development' ? ['body', 4, 4, 'body'] : ['body', 4]);
  checkNestedHook(edges, variant.mode);
  return {cells};
}

function measureDeferred(variant, kind, spec) {
  const box = open(variant);
  const {react, sync, render, settle, frames} = box;
  const renders = [];
  function Child({value}) {
    const shown = token(react.useDeferredValue(value));
    renders.push(shown);
    return react.createElement('text', {value: shown});
  }
  render(react.createElement(Child, {value: spec.base}));
  settle();
  assert.deepEqual(frames.splice(0), [token(spec.base)]);
  renders.length = 0;
  const update = () => render(react.createElement(Child, {value: spec.action}));
  sync(() => kind === 'background' ? react.startTransition(update) : update());
  settle();
  return {frames, renders};
}

async function measureOptimistic(variant, pending, spec) {
  const box = open(variant);
  const {react, sync, render, settle, host} = box;
  const inputs = [];
  const folds = [];
  let add;
  function Child({base}) {
    const [value, dispatch] = react.useOptimistic(base, (state, action) => {
      folds.push(token(state));
      return action === 'keep' ? state : action;
    });
    add = dispatch;
    inputs.push(token(base));
    return react.createElement('text', {value: token(value)});
  }
  render(react.createElement(Child, {base: spec.base}));
  settle();
  assert.deepEqual(box.frames.splice(0), [token(spec.base)]);
  let release;
  if (pending !== 'none') {
    const gate = new Promise(resolve => { release = resolve; });
    const action = {stable: spec.action, keep: 'keep', replace: 9}[pending];
    sync(() => react.startTransition(async () => {
      add(action);
      await gate;
    }));
    host.drainMicrotasks();
    assert.deepEqual(folds, [token(spec.base)], 'initial optimistic action');
  }
  const before = hostValue(box);
  if (pending === 'stable') {
    const pendingFrames = box.frames.splice(0);
    release();
    await setImmediate();
    settle();
    return {shown: before, final: hostValue(box), pendingFrames, completionFrames: box.frames};
  }
  inputs.length = folds.length = 0;
  sync(() => render(react.createElement(Child, {base: spec.action})));
  host.drainMicrotasks();
  const shown = hostValue(box);
  const offered = token(spec.action);
  assert.deepEqual(inputs, [offered], 'passthrough did not reach the hook');
  if (pending !== 'none') {
    assert.deepEqual(folds, [offered], 'pending action did not rebase on the offer');
    release();
    await setImmediate();
  }
  settle();
  return {before, shown, changed: before !== shown, final: hostValue(box)};
}

function measureContext(variant, spec) {
  const box = open(variant);
  const {react, render, sync, settle} = box;
  const Ctx = react.createContext(null);
  const reads = [];
  function Consumer() {
    const reading = token(react.useContext(Ctx));
    reads.push(reading);
    return react.createElement('text', {value: reading});
  }
  const child = react.createElement(Consumer);
  const provide = value => render(react.createElement(Ctx.Provider, {value}, child));
  provide(spec.base);
  settle();
  const before = hostValue(box);
  assert.equal(before, token(spec.base));
  reads.length = 0;
  sync(() => provide(spec.action));
  settle();
  const reading = hostValue(box);
  return {revised: reading !== before, reading, reads};
}

async function checkValues(variant, cases, measure, oracle) {
  let cells = 0;
  for (const kind of cases) {
    for (const name of valueClasses) {
      const label = `${variant.source}/${variant.mode} ${kind} ${name}`;
      const seen = await measure(variant, kind, classes[name]);
      assert.deepEqual(seen, oracle(kind, name), label);
      cells++;
    }
  }
  return {cells};
}

export function observeDeferredObjectIs(variant) {
  return checkValues(variant, ['urgent', 'background'], measureDeferred, (kind, name) => {
    const frames = expectDeferred(kind, name);
    return {frames, renders: frames};
  });
}

export function observeOptimisticPassthrough(variant) {
  return checkValues(variant, ['none', 'keep', 'replace', 'stable'], measureOptimistic, expectOptimistic);
}

export function observeContextObjectIs(variant) {
  return checkValues(variant, ['context'], (v, _, spec) => measureContext(v, spec), (_, name) => {
    const expected = expectContext(name);
    return {...expected, reads: expected.revised ? [expected.reading] : []};
  });
}

if (isEntry(import.meta.url)) {
  const [which, source, mode, hostMode = 'mutation'] = process.argv.slice(2);
  process.env.NODE_ENV = mode;
  const fns = {
    reducer: observeUseReducerBailout,
    deferred: observeDeferredObjectIs,
    optimistic: observeOptimisticPassthrough,
    context: observeContextObjectIs,
  };
  const observed = await fns[which]({source, mode, hostMode});
  console.log(JSON.stringify(observed));
}
