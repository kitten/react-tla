import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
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
  return {eager: false, entered: true, published, value};
}

export function expectDeferred(kind, name) {
  const equal = equalClass.has(name);
  const offer = directValue(name);
  const base = baseValue(name);
  const follow = kind === 'urgent' && !equal;
  return {shown: follow ? base : offer, follow, final: offer};
}

export function expectOptimistic(pending, name) {
  const equal = equalClass.has(name);
  const offer = directValue(name);
  const base = baseValue(name);
  return {
    ran: !equal,
    shown: pending === 'replace' ? 'nine' : (equal ? base : offer),
  };
}

export function expectContext(name) {
  const equal = equalClass.has(name);
  return {ran: !equal, reading: directValue(name)};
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

function open(variant) {
  const errors = [];
  const warnings = [];
  const previous = console.error;
  console.error = (...args) => { warnings.push(args.map(String).join(' ')); };
  const built = classHost(variant, error => { errors.push(String(error).split('\n')[0]); });
  let frames = 0;
  built.host.setCommitObserver(stage => { if (stage === 'publish') frames++; });
  const settle = () => {
    for (let round = 0; round < 40; round++) {
      built.flush();
      if (!built.scheduler.unstable_hasPendingWork() && built.root.pendingLanes === 0) return;
    }
    throw new Error('pending work remained');
  };
  return {...built, errors, warnings, frames: () => frames, settle,
    restore() { console.error = previous; }};
}

function offer(spec) {
  return spec.action;
}

function measureReducer(variant, site, spec, pending) {
  const box = open(variant);
  const {react, reconciler, root, sync} = box;
  const h = react.createElement;
  const reducer = (state, action) => (typeof action === 'function' ? action(state) : action);
  const view = {dispatch: null, state: spec.base, renders: 0};
  const arm = {on: false};
  function Subject({wave}) {
    const laneLike = pending === 'lane' || pending === 'lane-control';
    const [state, dispatch] = react.useReducer(reducer, laneLike ? 4 : spec.base);
    view.dispatch = dispatch;
    view.state = state;
    view.renders += 1;
    if (site === 'render' && wave === 1 && arm.on) {
      arm.on = false;
      if (pending === 'queued') dispatch(9);
      dispatch(offer(spec));
    }
    react.useLayoutEffect(() => {
      if (site !== 'layout' || !arm.on) return;
      if (pending === 'lane' && !Object.is(state, spec.base)) return;
      if (pending !== 'lane' && wave !== 1) return;
      arm.on = false;
      if (pending === 'queued') dispatch(9);
      dispatch(offer(spec));
    }, [wave, state]);
    react.useEffect(() => {
      if (site !== 'passive' || !arm.on) return;
      if (pending === 'lane' && !Object.is(state, spec.base)) return;
      if (pending !== 'lane' && wave !== 1) return;
      arm.on = false;
      if (pending === 'queued') dispatch(9);
      dispatch(offer(spec));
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
    sync(() => view.dispatch(spec.base));
    box.settle();
  }
  const before = {frames: box.frames(), renders: view.renders};
  if (site === 'event') {
    sync(() => {
      if (pending === 'queued') view.dispatch(9);
      view.dispatch(offer(spec));
    });
  } else if (pending === 'lane-control') {
    sync(() => view.dispatch(spec.base));
  } else if (pending === 'lane') {
    arm.on = true;
    sync(() => view.dispatch(spec.base));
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
    value: token(view.state),
  };
  box.restore();
  return raw;
}

function interpret(site, pending, raw, control) {
  if (site === 'render') {
    return {entered: raw.renders === 2, published: raw.frames === 1, value: raw.value};
  }
  if (pending === 'lane') {
    return {
      entered: raw.renders - control.renders > 0,
      published: raw.frames - control.frames > 0,
      value: raw.value,
    };
  }
  if (site === 'event') {
    return {entered: raw.renders > 0, published: raw.frames > 0, value: raw.value};
  }
  return {
    entered: raw.renders - control.renders > 0,
    published: raw.frames - control.frames > 0,
    value: raw.value,
  };
}

function reducerEdges(variant) {
  const box = open(variant);
  const {react, reconciler, root, sync} = box;
  const h = react.createElement;
  const note = {};
  const replace = (state, action) => action;
  let dispatchPlain;
  function Plain() {
    const [state, dispatch] = react.useReducer(replace, 4);
    dispatchPlain = dispatch;
    note.dispatch = dispatch;
    if (note.initial === undefined) note.initial = state;
    note.plain = state;
    return null;
  }
  reconciler.updateContainer(h(Plain), root, null, null);
  box.settle();
  const first = note.dispatch;
  sync(() => dispatchPlain(5));
  box.settle();
  note.stable = first === note.dispatch;
  note.afterValue = note.plain;
  let inits = 0;
  function Lazy() {
    const [state, dispatch] = react.useReducer(replace, 0, () => { inits += 1; return 8; });
    if (note.lazyMount === undefined) note.lazyMount = token(state);
    note.lazy = token(state);
    note.lazyDispatch = dispatch;
    return null;
  }
  reconciler.updateContainer(h(Lazy), root, null, null);
  box.settle();
  note.initsAfterMount = inits;
  sync(() => note.lazyDispatch(10));
  box.settle();
  note.initsAfterUpdate = inits;
  note.lazyAfter = note.lazy;
  const fn = () => 42;
  function Store() {
    const [held] = react.useReducer(replace, fn);
    note.storedIsFn = held === fn;
    return null;
  }
  let fnCalls = 0;
  function Call() {
    const [called] = react.useReducer(replace, null, () => { fnCalls += 1; return 42; });
    note.called = called;
    return null;
  }
  reconciler.updateContainer(h(Store), root, null, null);
  box.settle();
  reconciler.updateContainer(h(Call), root, null, null);
  box.settle();
  note.fnCalls = fnCalls;
  const warnFrom = box.warnings.length;
  function Second() {
    const [state, dispatch] = react.useReducer(replace, 0);
    note.second = state;
    note.secondDispatch = dispatch;
    return null;
  }
  reconciler.updateContainer(h(Second), root, null, null);
  box.settle();
  sync(() => note.secondDispatch(7, () => 99));
  box.settle();
  note.secondState = note.second;
  note.secondWarnings = box.warnings.slice(warnFrom).length;
  let bodies = 0;
  let strictInits = 0;
  function StrictLazy() {
    bodies += 1;
    react.useReducer(replace, 0, () => { strictInits += 1; return 1; });
    return null;
  }
  reconciler.updateContainer(h(react.StrictMode, null, h(StrictLazy)), root, null, null);
  box.settle();
  note.strictBodies = bodies;
  note.strictInits = strictInits;
  function Nested() {
    const [, dispatch] = react.useReducer((state, action) => {
      react.useState(1);
      return action;
    }, 0);
    react.useEffect(() => { dispatch(3); }, []);
    return null;
  }
  try {
    reconciler.updateContainer(h(Nested), root, null, null);
    box.settle();
  } catch (error) {
    box.errors.push(String(error).split('\n')[0]);
  }
  note.nestedErrors = box.errors.splice(0);
  box.restore();
  return note;
}

export async function observeUseReducerBailout(variant) {
  const controls = {};
  for (const site of ['passive', 'layout', 'render']) {
    controls[site] = measureReducer(variant, site, classes.eqNum, 'control');
    controls[`${site}:lane`] = measureReducer(variant, site, classes.eqNum, 'lane-control');
  }
  const cells = [];
  for (const site of ['event', 'passive', 'layout', 'render']) {
    for (const [name, spec] of Object.entries(classes)) {
      const pendings = site === 'render' ? ['none', 'queued'] : ['none', 'queued', 'lane'];
      for (const pending of pendings) {
        const raw = measureReducer(variant, site, spec, pending);
        const control = pending === 'lane' ? controls[`${site}:lane`] : controls[site];
        const seen = interpret(site, pending, raw, control ?? {renders: 0, frames: 0});
        const expected = expectReducer(site, name, pending);
        const label = `${variant.source}/${variant.mode} reducer ${site} ${name} ${pending}`;
        assert.equal(seen.entered, expected.entered, `${label} entered ${JSON.stringify(raw)}`);
        assert.equal(seen.published, expected.published, `${label} published ${JSON.stringify(raw)}`);
        assert.equal(seen.value, expected.value, `${label} value ${JSON.stringify(raw)}`);
        cells.push({site, name, pending, ...expected});
      }
    }
  }
  const edges = reducerEdges(variant);
  assert.equal(edges.stable, true);
  assert.equal(edges.initial, 4);
  assert.equal(edges.afterValue, 5);
  assert.equal(edges.initsAfterMount, 1);
  assert.equal(edges.initsAfterUpdate, 1);
  assert.equal(edges.lazyMount, 'eight');
  assert.equal(edges.lazyAfter, 'ten');
  assert.equal(edges.storedIsFn, true);
  assert.equal(edges.called, 42);
  assert.equal(edges.fnCalls, 1);
  assert.equal(edges.secondState, 7);
  assert.equal(edges.secondWarnings > 0, variant.mode === 'development');
  assert.equal(edges.strictInits, edges.strictBodies);
  assert.equal(edges.strictBodies, variant.mode === 'development' ? 2 : 1);
  assert.ok(edges.nestedErrors.some(error => /311|Should have a queue/.test(error)), edges.nestedErrors.join('\n'));
  return {cells: cells.length};
}

function measureDeferred(variant, kind, spec) {
  const box = open(variant);
  const {react, reconciler, root, sync} = box;
  const h = react.createElement;
  const seen = [];
  const view = {};
  function Child({value}) {
    seen.push(token(react.useDeferredValue(value)));
    return h('text', {value: seen.at(-1)});
  }
  function Parent() {
    const [value, set] = react.useState(spec.base);
    const [, setWave] = react.useState(0);
    view.set = set;
    view.setWave = setWave;
    return h(Child, {value});
  }
  reconciler.updateContainer(h(Parent), root, null, null);
  box.settle();
  const mark = seen.length;
  const equal = Object.is(spec.base, spec.action);
  const run = () => { if (equal) view.setWave(1); else view.set(spec.action); };
  if (kind === 'background') sync(() => react.startTransition(run));
  else sync(run);
  box.settle();
  const log = seen.slice(mark);
  box.restore();
  return {shown: log[0], follow: log.length > 1, final: log.at(-1)};
}

export async function observeDeferredObjectIs(variant) {
  const cells = [];
  for (const kind of ['urgent', 'background']) {
    for (const name of valueClasses) {
      const seen = measureDeferred(variant, kind, classes[name]);
      const expected = expectDeferred(kind, name);
      const label = `${variant.source}/${variant.mode} deferred ${kind} ${name}`;
      assert.deepEqual(seen, expected, label);
      cells.push({kind, name, ...expected});
    }
  }
  return {cells: cells.length};
}

function hostValue(box) {
  const node = box.host.container.children[0];
  return node?.props?.value;
}

async function measureOptimistic(variant, pending, spec) {
  const box = open(variant);
  const {react, reconciler, root, sync} = box;
  const h = react.createElement;
  const seen = [];
  const view = {};
  function Child({base}) {
    const [value, add] = react.useOptimistic(base, (state, action) => (action === 'keep' ? state : action));
    view.add = add;
    seen.push(token(value));
    return h('text', {value: seen.at(-1)});
  }
  function Parent() {
    const [value, dispatch] = react.useReducer((_, next) => next, spec.base);
    view.dispatch = dispatch;
    return h(Child, {base: value});
  }
  reconciler.updateContainer(h(Parent), root, null, null);
  box.settle();
  if (pending === 'none') {
    const mark = seen.length;
    sync(() => view.dispatch(spec.action));
    box.settle();
    const log = seen.slice(mark);
    const shown = log.at(-1) ?? hostValue(box);
    box.restore();
    return {ran: log.length > 0, shown};
  }
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  sync(() => react.startTransition(async () => {
    view.add(pending === 'keep' ? 'keep' : 9);
    await gate;
  }));
  box.flush();
  const mark = seen.length;
  sync(() => view.dispatch(spec.action));
  box.flush();
  const log = seen.slice(mark);
  const shown = log.at(-1) ?? hostValue(box);
  release();
  await setImmediate();
  box.flush();
  box.restore();
  return {ran: log.length > 0, shown};
}

export async function observeOptimisticPassthrough(variant) {
  const cells = [];
  for (const pending of ['none', 'keep', 'replace']) {
    for (const name of valueClasses) {
      const seen = await measureOptimistic(variant, pending, classes[name]);
      const expected = expectOptimistic(pending, name);
      const label = `${variant.source}/${variant.mode} optimistic ${pending} ${name}`;
      assert.deepEqual(seen, expected, label);
      cells.push({pending, name, ...expected});
    }
  }
  return {cells: cells.length};
}

function measureContext(variant, spec) {
  const box = open(variant);
  const {react, reconciler, root, sync} = box;
  const h = react.createElement;
  const Ctx = react.createContext(spec.base);
  const seen = [];
  const view = {};
  function Consumer() {
    seen.push(token(react.useContext(Ctx)));
    return h('text', {value: seen.at(-1)});
  }
  function Parent() {
    const [value, dispatch] = react.useReducer((_, next) => next, spec.base);
    view.dispatch = dispatch;
    return h(Ctx.Provider, {value}, h(Consumer));
  }
  reconciler.updateContainer(h(Parent), root, null, null);
  box.settle();
  const mark = seen.length;
  sync(() => view.dispatch(spec.action));
  box.settle();
  const log = seen.slice(mark);
  const reading = log[0] ?? token(spec.base);
  box.restore();
  return {ran: log.length > 0, reading};
}

export async function observeContextObjectIs(variant) {
  const cells = [];
  for (const name of valueClasses) {
    const seen = measureContext(variant, classes[name]);
    const expected = expectContext(name);
    const label = `${variant.source}/${variant.mode} context ${name}`;
    assert.deepEqual(seen, expected, label);
    cells.push({name, ...expected});
  }
  return {cells: cells.length};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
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
