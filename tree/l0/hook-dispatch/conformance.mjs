import { isEntry } from '../../../kit/entry.mjs';
import assert from 'node:assert/strict';
import {checkNestedHook} from './equality-conformance.mjs';
import {readFileSync, writeFileSync} from 'node:fs';
import {withScratch} from '../../../kit/host-replay.mjs';
import {join} from 'node:path';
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

const equalClass = new Set(['eqNum', 'nanNan', 'zeroZero', 'negNeg', 'upEq']);
const restores = new Set(['eqNum', 'nanNan', 'zeroZero', 'negNeg']);

export function expectDispatch(site, name, pending) {
  const equal = equalClass.has(name);
  const eager = site !== 'render' && pending === 'none' && equal;
  const entered = site === 'render' || !eager;
  const published = site === 'render' ? true : pending === 'queued' ? !restores.has(name) : !equal;
  const value = pending === 'queued' ? queuedValue(name) : directValue(name);
  return {eager, entered, published, value};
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
  if (typeof value === 'number' && Number.isNaN(value)) return 'NaN';
  if (Object.is(value, -0)) return 'neg0';
  if (Object.is(value, 0)) return 'pos0';
  if (value === 1) return 'one';
  if (value === 2) return 'two';
  if (value === 4) return 'four';
  if (value === 8) return 'eight';
  if (value === 9) return 'nine';
  if (value === 10) return 'ten';
  throw new Error(`Unexpected state ${String(value)}`);
}

function installProbe(mode, scratch) {
  const bundle = `.react/source/build/node_modules/react-reconciler/cjs/react-reconciler.${mode}.js`;
  const needle = 'if (objectIs(eagerState, currentState)) {';
  const text = readFileSync(bundle, 'utf8');
  assert.equal(text.split(needle).length, 2, `eager probe missing from ${mode}`);
  const dest = join(scratch, 'reconciler.js');
  writeFileSync(dest, text.replace(needle,
    'if (objectIs(eagerState, currentState)) { globalThis.__rtlaEagerBailout = (globalThis.__rtlaEagerBailout|0) + 1;'));
  process.env.RTLA_MUTATED_BUNDLE = dest;
}

function open(variant) {
  const errors = [];
  const warnings = [];
  const previous = console.error;
  console.error = (...args) => { warnings.push(args.map(String).join(' ')); };
  const built = classHost(variant, error => {
    errors.push(String(error).split('\n')[0]);
  });
  let frames = 0;
  built.host.setCommitObserver(stage => { if (stage === 'publish') frames++; });
  const settle = () => {
    for (let round = 0; round < 30; round++) {
      built.flush();
      if (!built.scheduler.unstable_hasPendingWork() && built.root.pendingLanes === 0) return;
    }
    throw new Error('pending work remained');
  };
  return {...built, errors, warnings, frames: () => frames, settle,
    restore() { console.error = previous; }};
}

function offer(spec, view) {
  if (typeof spec.action !== 'function') return spec.action;
  return state => {
    view.calls += 1;
    return spec.action(state);
  };
}

function measure(variant, site, name, spec, pending) {
  const box = open(variant);
  const {react, reconciler, root, sync} = box;
  const h = react.createElement;
  const view = {set: null, setWave: null, state: spec.base, calls: 0, renders: 0};
  const arm = {on: false};
  function Subject({wave}) {
    const laneLike = pending === 'lane' || pending === 'lane-control';
    const [state, setState] = react.useState(laneLike ? 4 : spec.base);
    view.set = setState;
    view.state = state;
    view.renders += 1;
    if (site === 'render' && wave === 1 && arm.on) {
      arm.on = false;
      if (pending === 'queued') setState(9);
      setState(offer(spec, view));
    }
    react.useLayoutEffect(() => {
      if (site !== 'layout' || !arm.on) return;
      if (pending === 'lane' && !Object.is(state, spec.base)) return;
      if (pending !== 'lane' && wave !== 1) return;
      arm.on = false;
      if (pending === 'queued') setState(9);
      setState(offer(spec, view));
    }, [wave, state]);
    react.useEffect(() => {
      if (site !== 'passive' || !arm.on) return;
      if (pending === 'lane' && !Object.is(state, spec.base)) return;
      if (pending !== 'lane' && wave !== 1) return;
      arm.on = false;
      if (pending === 'queued') setState(9);
      setState(offer(spec, view));
    }, [wave, state]);
    return h('text', {value: token(state)});
  }
  function Parent() {
    const [wave, setWave] = react.useState(0);
    view.setWave = setWave;
    return h(Subject, {wave});
  }
  reconciler.updateContainer(h(Parent), root, null, null);
  box.settle();
  if (site === 'event' && pending === 'lane') {
    sync(() => view.set(spec.base));
    box.settle();
  }
  const before = {frames: box.frames(), renders: view.renders, eager: globalThis.__rtlaEagerBailout | 0};
  view.calls = 0;
  if (site === 'event') {
    sync(() => {
      if (pending === 'queued') view.set(9);
      view.set(offer(spec, view));
    });
  } else if (pending === 'lane-control') {
    sync(() => view.set(spec.base));
  } else if (pending === 'lane') {
    arm.on = true;
    sync(() => view.set(spec.base));
  } else if (pending === 'control') {
    sync(() => view.setWave(1));
  } else {
    arm.on = true;
    sync(() => view.setWave(1));
  }
  box.settle();
  const raw = {
    renders: view.renders - before.renders,
    frames: box.frames() - before.frames,
    eager: (globalThis.__rtlaEagerBailout | 0) - before.eager,
    value: token(view.state),
    calls: view.calls,
  };
  assert.deepEqual(box.errors, []);
  assert.deepEqual(box.warnings, []);
  box.restore();
  return raw;
}

function interpret(site, pending, raw, control) {
  if (site === 'render') {
    return {entered: raw.renders === 2, published: raw.frames === 1, value: raw.value, eagerHits: raw.eager};
  }
  if (pending === 'lane') {
    return {
      entered: raw.renders - control.renders > 0,
      published: raw.frames - control.frames > 0,
      value: raw.value,
      eagerHits: raw.eager,
    };
  }
  if (site === 'event') {
    return {entered: raw.renders > 0, published: raw.frames > 0, value: raw.value, eagerHits: raw.eager};
  }
  return {
    entered: raw.renders - control.renders > 0,
    published: raw.frames - control.frames > 0,
    value: raw.value,
    eagerHits: raw.eager,
  };
}

function measureEdges(variant) {
  const box = open(variant);
  const {react, reconciler, root, sync} = box;
  const h = react.createElement;
  const note = {};
  let setPlain;
  function Plain() {
    const [state, set] = react.useState(4);
    setPlain = set;
    note.dispatch = set;
    if (note.initial === undefined) note.initial = state;
    note.plain = state;
    return null;
  }
  reconciler.updateContainer(h(Plain), root, null, null);
  box.settle();
  const first = note.dispatch;
  sync(() => setPlain(5));
  box.settle();
  note.stable = first === note.dispatch;
  note.afterValue = note.plain;
  sync(() => setPlain(() => 6));
  box.settle();
  note.afterUpdater = note.plain;
  let inits = 0;
  function Lazy() {
    const [state, set] = react.useState(() => { inits += 1; return 8; });
    if (note.lazyMount === undefined) note.lazyMount = token(state);
    note.lazy = token(state);
    note.lazySet = set;
    return null;
  }
  reconciler.updateContainer(h(Lazy), root, null, null);
  box.settle();
  note.initsAfterMount = inits;
  sync(() => note.lazySet(10));
  box.settle();
  note.initsAfterUpdate = inits;
  note.lazyAfter = note.lazy;
  const fn = () => 42;
  let fnCalls = 0;
  let storeInits = 0;
  const tracked = () => { fnCalls += 1; return 42; };
  function Store() {
    const [held] = react.useState(() => { storeInits += 1; return fn; });
    note.storedIsFn = held === fn;
    return null;
  }
  function Call() {
    const [called] = react.useState(tracked);
    note.called = called;
    return null;
  }
  reconciler.updateContainer(h(Store), root, null, null);
  box.settle();
  reconciler.updateContainer(h(Call), root, null, null);
  box.settle();
  note.fnCalls = fnCalls;
  note.storeInits = storeInits;
  const warnFrom = box.warnings.length;
  function Second() {
    const [state, set] = react.useState(0);
    note.second = state;
    note.secondSet = set;
    return null;
  }
  reconciler.updateContainer(h(Second), root, null, null);
  box.settle();
  note.callbacks = 0;
  sync(() => note.secondSet(7, () => {note.callbacks++;}));
  box.settle();
  note.secondState = note.second;
  note.secondWarnings = box.warnings.slice(warnFrom);
  note.strict = [];
  function StrictLazy() {
    note.strict.push('body');
    react.useState(() => { note.strict.push('init'); return 1; });
    note.strict.push('return');
    return null;
  }
  reconciler.updateContainer(h(react.StrictMode, null, h(StrictLazy)), root, null, null);
  box.settle();
  assert.deepEqual(box.errors, []);
  note.nestedStates = [];
  const nestedFrom = box.warnings.length;
  function Nested() {
    const [state, set] = react.useState(0);
    react.useLayoutEffect(() => {note.nestedStates.push(state);});
    react.useEffect(() => {
      set(() => { react.useState(1); return 3; });
    }, []);
    return null;
  }
  try {
    reconciler.updateContainer(h(Nested), root, null, null);
    box.settle();
  } catch (error) {
    box.errors.push(String(error).split('\n')[0]);
  }
  note.nestedWarnings = box.warnings.slice(nestedFrom);
  note.nestedErrors = box.errors.splice(0);
  box.restore();
  return note;
}

export {observeUseReducerBailout, observeDeferredObjectIs, observeOptimisticPassthrough} from './equality-conformance.mjs';

export async function observeUseStateBailout(variant) {
  assert.ok(variant.hostMode === 'mutation' || variant.hostMode === 'persistence');
  const previous = process.env.RTLA_MUTATED_BUNDLE;
  const counter = Object.getOwnPropertyDescriptor(globalThis, '__rtlaEagerBailout');
  const error = console.error;
  try {
    if (variant.source === 'main') {
      return withScratch('rtla-eager-', scratch => {
        installProbe(variant.mode, scratch);
        return observeDispatch(variant);
      });
    }
    delete process.env.RTLA_MUTATED_BUNDLE;
    return observeDispatch(variant);
  } finally {
    console.error = error;
    if (previous === undefined) delete process.env.RTLA_MUTATED_BUNDLE;
    else process.env.RTLA_MUTATED_BUNDLE = previous;
    if (counter) Object.defineProperty(globalThis, '__rtlaEagerBailout', counter);
    else delete globalThis.__rtlaEagerBailout;
  }
}

function observeDispatch(variant) {
  const controls = {};
  for (const site of ['passive', 'layout', 'render']) {
    controls[site] = measure(variant, site, 'eqNum', classes.eqNum, 'control');
    controls[`${site}:lane`] = measure(variant, site, 'eqNum', classes.eqNum, 'lane-control');
  }
  const cells = [];
  for (const site of ['event', 'passive', 'layout', 'render']) {
    for (const [name, spec] of Object.entries(classes)) {
      const pendings = site === 'render' ? ['none', 'queued'] : ['none', 'queued', 'lane'];
      for (const pending of pendings) {
        const raw = measure(variant, site, name, spec, pending);
        const control = pending === 'lane' ? controls[`${site}:lane`] : controls[site];
        const seen = interpret(site, pending, raw, control ?? {renders: 0, frames: 0});
        const expected = expectDispatch(site, name, pending);
        const trigger = site === 'event' || site === 'render' ? undefined : control;
        variant.onDispatchObservation?.({kind: 'state', site, name, pending,
          previous: token(spec.base), stored: raw.value,
          entries: raw.renders - (trigger?.renders ?? 0),
          frames: raw.frames - (trigger?.frames ?? 0)});
        const label = `${variant.source}/${variant.mode} ${site} ${name} ${pending}`;
        assert.equal(seen.entered, expected.entered, `${label} entered ${JSON.stringify(raw)}`);
        assert.equal(seen.published, expected.published, `${label} published ${JSON.stringify(raw)}`);
        assert.equal(seen.value, expected.value, `${label} value ${JSON.stringify(raw)}`);
        if (variant.source === 'main') {
          assert.equal(seen.eagerHits > 0, expected.eager, `${label} eager ${JSON.stringify(raw)}`);
        } else if (expected.eager) {
          assert.equal(seen.entered, false, `${label} release bailout still rendered`);
        }
        if (name === 'upEq' || name === 'upNeq') assert.equal(raw.calls, 1, `${label} updater calls`);
        cells.push({site, name, pending, ...expected});
      }
    }
  }
  const edges = measureEdges(variant);
  assert.equal(edges.stable, true);
  assert.equal(edges.initial, 4);
  assert.equal(edges.afterValue, 5);
  assert.equal(edges.afterUpdater, 6);
  assert.equal(edges.initsAfterMount, 1);
  assert.equal(edges.initsAfterUpdate, 1);
  assert.equal(edges.lazyMount, 'eight');
  assert.equal(edges.lazyAfter, 'ten');
  assert.equal(edges.storedIsFn, true);
  assert.equal(edges.storeInits, 1);
  assert.equal(edges.called, 42);
  assert.equal(edges.fnCalls, 1);
  assert.equal(edges.secondState, 7);
  assert.equal(edges.callbacks, 0, 'Unexpected useState callback invocation');
  assert.equal(edges.secondWarnings.length, variant.mode === 'development' ? 1 : 0);
  if (variant.mode === 'development') assert.match(edges.secondWarnings[0], /second callback argument/);
  assert.deepEqual(edges.strict, variant.mode === 'development'
    ? ['body', 'init', 'init', 'return', 'body', 'return']
    : ['body', 'init', 'return'], 'Unexpected Strict Mode initializer order');
  checkNestedHook(edges, variant.mode);
  return {cells: cells.length, edges: {
    strictInits: edges.strict.filter(event => event === 'init').length,
    secondWarnings: edges.secondWarnings.length, nested: edges.nestedErrors.length,
  }};
}

if (isEntry(import.meta.url)) {
  const [source, mode, hostMode = 'mutation'] = process.argv.slice(2);
  process.env.NODE_ENV = mode;
  const observed = await observeUseStateBailout({source, mode, hostMode});
  console.log(JSON.stringify(observed));
}
