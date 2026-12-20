import assert from 'node:assert/strict';
import {R, tools, session, compatibility} from './runtime.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

function cache(fallback) {
  const lib = compatibility(fallback ? {...R, __COMPILER_RUNTIME:undefined} : R);
  const marker = Symbol.for('react.memo_cache_sentinel');
  const publish = session();
  const trace = [{state: {fallback, step:0, delegated:lib.c === R.__COMPILER_RUNTIME?.c}}];
  let last;
  function Widget({value}) {
    const slots = lib.c(2);
    const before = slots.map(v => v === marker ? 0 : v);
    const same = slots === last;
    last = slots;
    slots[0] = value;
    const tagged = slots[marker] === true;
    return R.createElement('box',{before,same,tagged});
  }
  for (let step = 1; step <= 4; step++) {
    if (step === 3) lib.$reset(last);
    const {before,same,tagged} = publish(R.createElement(Widget,{key:step === 4 ? 1 : 0,value:step}));
    trace.push({state:{step, before, same, tagged}});
  }
  publish(null);
  return trace;
}

function guard() {
  const lib = compatibility();
  assert.throws(() => lib.$dispatcherGuard(0), e => e instanceof TypeError && /current/.test(e.message));
  assert.throws(() => lib.$makeReadOnly(), /TODO/);
  // A separate legacy-shaped carrier exercises the old dispatcher stack.
  // React itself keeps its ordinary dispatcher throughout.
  const original = {useState: () => 'allowed', useMemoCache: n => n};
  const slot = {current: original};
  const stub = {...R, __CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE: undefined,
    __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: {ReactCurrentDispatcher: slot}};
  const {$dispatcherGuard: change} = compatibility(stub);
  const result = ['missing','todo'];
  change(0);
  assert.throws(() => slot.current.useState(), /Unexpected React hook call/);
  result.push('blocked', String(slot.current.useMemoCache(2)));
  change(2);
  result.push(slot.current.useState());
  change(3);
  assert.throws(() => slot.current.useState(), /Unexpected React hook call/);
  result.push('blocked');
  change(1);
  assert.equal(slot.current, original);
  result.push(slot.current.useState());
  assert.throws(() => change(1), /unexpected null/);
  result.push('underflow');
  return result;
}

function monitoring() {
  const lib = compatibility(), publish = session();
  function Widget() {
    lib.useRenderCounter('Widget');
    return R.createElement('row');
  }
  const counts = [];
  publish(R.createElement(Widget));
  const counters = lib.renderCounterRegistry.get('Widget');
  const [cell] = counters;
  counts.push(counters.size,cell.count);
  publish(R.createElement(Widget));
  counts.push(counters.size,cell.count);
  publish(R.createElement(Widget));
  counts.push(counters.size,cell.count);
  lib.clearRenderCounterRegistry();
  counts.push(cell.count);
  publish(null);
  counts.push(counters.size);
  const errors = [];
  const previous = console.error;
  try {
    console.error = text => errors.push(text);
    const check = (old,next) => lib.$structuralCheck(old,next,'v','Widget','prop','L');
    check({n:1},{n:2});
    check({n:1},{n:2});
    check({a:{b:{c:1}}},{a:{b:{c:2}}});
    check({a:{b:1}},{a:{b:2}});
    check(new Map([['n',1]]), new Map([['n',2]]));
  } finally { console.error = previous; }
  return {counts, errors:errors.map(text => text.split('] v')[1].split(' changed')[0])};
}

function mutations() {
  const events = [];
  const build = tools('./packages/make-read-only-util/dist/makeReadOnly.js').default;
  const track = build((type, source, key) => events.push([type,source,key]), ['Skip']);
  class Skip { value = 1; }
  const model = {n:1, nested:{m:2}, old:3, swapped:4, current:5, skip:new Skip()};
  Object.defineProperty(model,'fixed',{writable:true,value:6});
  const publish = session();
  function View({item}) {
    assert.equal(track(item, 'props'),item);
    return R.createElement('cell',{n:item.n,m:item.nested.m});
  }
  const render = () => publish(R.createElement(View,{item:model}));
  const first = render();
  model.current++;
  model.skip.value++;
  model.fixed++;
  model.n++;
  model.nested.m++;
  delete model.old;
  Object.defineProperty(model,'swapped',{value:0,writable:true,configurable:true});
  model.added = 7;
  assert.equal(events.length,2);
  const next = render();
  model.added++;
  publish(null);
  return {events, reads:[first.n,first.m,next.n,next.m]};
}
const data = {guard:guard(), ...monitoring(), ...mutations()};
const traces = [cache(false),cache(true)];
for (const trace of traces) trace.push({state:{step:5, ...data}});
const rejects = structuredClone(traces);
rejects[0][5].state.events.pop();
rejects[1][3].state.before[0] = 2;
checkObservations('l0/compiler-tools/CompilerHelpers',traces,{rejects});
console.log(JSON.stringify(traces));
