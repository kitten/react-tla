import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {assertPinnedReactHead} from '../../../src/models/replay/check-observations.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';
import {tlaTraceValue} from '../../../kit/host-replay.mjs';
import {observeUseReducerBailout, observeUseStateBailout} from './conformance.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
if (source === 'main') assertPinnedReactHead();

const variant = {source, mode, hostMode: 'mutation', instrumentMain: false};
function open() {
  const {react: R, host, reconciler, root, flush, sync, scheduler} = classHost(variant);
  const render = element => reconciler.updateContainer(element, root, null, null);
  const commit = element => { sync(() => render(element)); flush(); };
  return {R, host, scheduler, render, commit, flush, sync};
}

// @ref LLP 0453#b1
function mount(kind, arg, strict) {
  const {R, commit, sync, flush} = open();
  const calls = [];
  const storedFn = () => { throw new Error('A stored function was invoked'); };
  const init = n => {
    calls.push(kind === 'state' ? arg : n === 4 ? 'four' : 'unexpected');
    return arg === 'wrapper' ? storedFn : 8;
  };
  let dispatch, stored;
  function Subject() {
    const [state, send] = kind === 'state'
      ? R.useState(arg === 'plain' ? 1 : init)
      : R.useReducer((s, v) => v, arg === 'fn' ? storedFn : arg === 'plain' ? 1 : 4,
        arg === 'four' ? init : undefined);
    dispatch = send;
    stored = state;
    return null;
  }
  const element = R.createElement(Subject);
  commit(strict ? R.createElement(R.StrictMode, null, element) : element);
  const first = dispatch;
  const value = stored === storedFn ? 'fn' : stored === 8 ? 'eight' : stored === 1 ? 'plain' : 'unexpected';
  sync(() => first(10));
  flush();
  assert.equal(stored, 10);
  commit(null);
  return {kind, arg, lazy: arg === 'four' || arg === 'wrapper', strict: strict && mode === 'development',
    calls, stored: value, dispatch: first === dispatch ? 'first' : 'changed'};
}

// @ref LLP 0453#b3
function hooks() {
  const {R, scheduler, host, render, commit} = open();
  const h = R.createElement;
  const published = [];
  host.setCommitObserver(stage => {
    if (stage === 'publish' && host.container.children.length) published.push(host.container.children[0].props);
  });
  function Subject({dep}) {
    const value = R.useMemo(() => ({dep}), [dep]);
    const callback = R.useCallback(() => dep, [dep]);
    const cell = R.useRef(null);
    scheduler.log(dep);
    return h('cell', {value, callback, cell});
  }
  const tree = (dep, key = 'a') => [h(Subject, {key, dep}), h('tail', {key: 'tail'})];
  commit(tree('original'));
  commit(tree('original'));
  scheduler.unstable_clearLog();
  R.startTransition(() => render(tree('uncommitted')));
  host.drainMicrotasks();
  scheduler.unstable_flushNumberOfYields(1);
  assert.deepEqual(scheduler.unstable_clearLog(), ['uncommitted']);
  assert.equal(published.length, 2);
  commit(tree('original'));
  commit(tree('new'));
  commit(tree('new', 'b'));
  const rows = [];
  assert.equal(published.length, 5);
  for (const [i, dep] of ['same', 'aborted', 'changed', 'remount'].entries()) {
    const a = published[i], b = published[i + 1];
    const hit = a.value === b.value;
    assert.equal(a.callback === b.callback, hit);
    assert.equal(b.callback(), i < 2 ? 'original' : 'new');
    rows.push({dep, hit, refCell: a.cell === b.cell});
  }
  commit(null);
  return rows;
}

function compare(compared, refChanged, work) {
  const {R, sync, flush, render, commit} = open();
  let dispatch, count = 0;
  const Subject = R.memo(function Subject() {
    [, dispatch] = R.useState(0);
    count++;
    return null;
  }, () => compared);
  const ref = () => {};
  commit(R.createElement(Subject, {ref, label: 'old'}));
  sync(() => {
    if (work) dispatch(1);
    render(R.createElement(Subject, {ref: refChanged ? () => {} : ref, label: 'new'}));
  });
  flush();
  assert([1,2].includes(count));
  commit(null);
  return {compared, refChanged, work, skip: count === 1};
}

const modules = {
  UseReducerContract: readFileSync(new URL('../../../public/contracts/UseReducerContract.tla', import.meta.url), 'utf8'),
  HookObservationEnvironment: readFileSync(new URL('../../../public/environments/HookObservationEnvironment.tla', import.meta.url), 'utf8'),
};
// @ref LLP 0453#b2
async function accepts(rows, predicate) {
  const result = await check({
    source: String.raw`---- MODULE HookReplay ----
EXTENDS Naturals, Sequences
O == INSTANCE HookObservationEnvironment
Word == ${tlaTraceValue(rows)}
InitValue(arg) == IF arg = "wrapper" THEN "fn" ELSE "eight"
Reduce(prev, action) ==
  CASE action = "upEq" -> prev
    [] action = "upNeq" -> IF prev = "one" THEN "two" ELSE "ten"
    [] action = "nine" -> "nine"
    [] action = "neqNum" -> "two"
    [] action \in {"nanNum","eqNum"} -> "one"
    [] action = "nanNan" -> "NaN"
    [] action \in {"negPos","zeroZero"} -> "pos0"
    [] OTHER -> "neg0"
Mount(r) == O!Mount(r.kind,r.arg,r.lazy,r.strict,r.calls,r.stored,InitValue)
            /\ O!StableDispatch("first",r.dispatch)
Dispatch(r) ==
  LET actions == IF r.pending = "queued" THEN <<"nine",r.name>> ELSE <<r.name>>
  IN /\ O!Value(r.previous, actions, r.stored, Reduce)
     /\ O!Entered(r.kind,r.site,r.pending,r.previous,r.stored,r.entries)
     /\ O!Published(r.site,r.previous,r.stored,r.frames)
Cache(r) == /\ r.hit = (r.dep \in {"same","aborted"})
            /\ r.refCell = (r.dep # "remount")
Comparison(r) == r.skip = (r.compared /\ ~r.work /\ ~r.refChanged)
VARIABLE cursor
Init == cursor = 1
Next == cursor < Len(Word) /\ cursor' = cursor+1
Valid == ${predicate}(Word[cursor])
====`,
    config: 'INIT Init\nNEXT Next\nINVARIANT Valid\nCHECK_DEADLOCK FALSE',
    loadModule: name => modules[name],
  });
  if (result.status === 'success') {
    assert.equal(result.distinctStates, rows.length, 'Incomplete observation scan');
    return true;
  }
  assert.equal(result.status, 'invariant-violation', result.failure?.message ?? JSON.stringify(result));
  assert.equal(result.violation.name, 'Valid');
  return false;
}

const mounts = [], comparisons = [], cache = hooks(), dispatch = [];
for (const kind of ['state', 'reducer']) {
  for (const arg of ['plain', 'four', kind === 'state' ? 'wrapper' : 'fn']) {
    for (const strict of [false, true]) mounts.push(mount(kind, arg, strict));
  }
}
const bits = [false, true];
for (const compared of bits) for (const ref of bits) for (const work of bits) comparisons.push(compare(compared, ref, work));
const observe = {...variant, onDispatchObservation: row => dispatch.push(row)};
await observeUseReducerBailout(observe);
await observeUseStateBailout({...observe, instrumentMain: true});
assert.equal(dispatch.length, 220);

for (const [predicate, rows, field] of [
  ['Mount', mounts, 'dispatch'], ['Dispatch', dispatch, 'stored'],
  ['Cache', cache, 'hit'], ['Comparison', comparisons, 'skip'],
]) {
  assert(await accepts(rows, predicate), '0453 rejected ' + predicate);
  const altered = structuredClone(rows);
  altered[0][field] = typeof altered[0][field] === 'boolean' ? !altered[0][field] : 'wrong';
  assert(!await accepts(altered, predicate), '0453 accepted altered ' + predicate);
}
console.log(JSON.stringify({source, mode, mounts, dispatch, cache, comparisons}));
