import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {tlaTraceValue} from '../../../kit/host-replay.mjs';
import {assertPinnedReactHead} from '../../../src/models/replay/check-observations.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
if (source === 'main') assertPinnedReactHead();

const errors = [];
const {react: R, reconciler, root, host, scheduler, sync, flush} = classHost({
  source, mode, hostMode: 'mutation', instrumentMain: false,
  onCaughtError: error => errors.push(error),
});
const h = R.createElement;
function render(element) {
  reconciler.updateContainerSync(element, root, null, null);
  reconciler.flushSyncWork();
}

const values = {NaN, pos0: 0, neg0: -0, first: {}, second: {}};
function probe() {
  const identities = new Map();
  function token(value) {
    if (!identities.has(value)) identities.set(value, identities.size + 1);
    return identities.get(value);
  }
  const publications = [];
  let attempted, committed;
  function snapshot({deps, memo, callback, cell}) {
    for (const observed of [memo, callback()]) {
      assert.equal(observed.length, deps.length);
      assert(observed.every((value, i) => Object.is(value, values[deps[i]])));
    }
    return {deps, memo: token(memo), callback: token(callback), cell: token(cell), current: cell.current};
  }
  const pending = Promise.withResolvers();
  function Subject({deps, suspend, pause}) {
    const inputs = deps.map(key => values[key]);
    const memo = R.useMemo(() => inputs.slice(), inputs);
    const callback = R.useCallback(() => inputs, inputs);
    const cell = R.useRef('empty');
    const row = {deps, memo, callback, cell};
    attempted = row;
    R.useLayoutEffect(() => {
      committed = row;
      publications.push(snapshot(row));
    });
    if (suspend) throw pending.promise;
    if (pause) scheduler.log('attempt');
    return null;
  }
  const tree = (deps, suspend, key, pause = false) =>
    h(R.Suspense, {fallback: 'waiting'}, h(Subject, {deps, suspend, key, pause}), h('tail'));
  function run(deps, suspend = false, key = 'a') {
    attempted = undefined;
    render(tree(deps, suspend, key));
    assert.equal(attempted.deps, deps);
    return snapshot(attempted);
  }
  function interrupt(deps) {
    R.startTransition(() => reconciler.updateContainer(tree(deps, false, 'a', true), root, null, null));
    host.drainMicrotasks();
    scheduler.unstable_flushNumberOfYields(1);
    assert.deepEqual(scheduler.unstable_clearLog(), ['attempt']);
    assert.equal(attempted.deps, deps);
    return snapshot(attempted);
  }
  function mount(deps) {
    run(deps);
    assert.equal(publications.length, 1);
    assert.equal(committed.cell.current, 'empty');
    committed.cell.current = 'written';
    publications.length = 0;
    return snapshot(committed);
  }
  return {mount, run, interrupt, publications, resolve: pending.resolve};
}

// @ref LLP 0455#b1
const updates = [];
for (const [old, next] of [
  [[], []], [['NaN'], ['NaN']], [['pos0'], ['neg0']], [['neg0'], ['pos0']],
  [['first'], ['first']], [['first'], ['second']],
  [['NaN', 'first'], ['NaN', 'second']], [['neg0', 'first'], ['pos0', 'first']],
]) {
  for (const retained of [true, false]) {
    const p = probe();
    const before = p.mount(old);
    p.run(next, false, retained ? 'a' : 'b');
    assert.equal(p.publications.length, 1);
    updates.push({before, after: p.publications[0], retained});
    render(null);
  }
}

// @ref LLP 0455#b2
const discards = [], restores = [];
for (const deps of [[], ['NaN'], ['neg0', 'first']]) {
  const p = probe();
  const attempt = p.run(deps, true);
  p.resolve();
  const retry = p.run(deps);
  discards.push({attempt, retry, publications: p.publications});
  render(null);
}
for (const [old, next] of [[['pos0'], ['neg0']], [['NaN', 'first'], ['NaN', 'second']]]) {
  for (const interrupted of [false, true]) {
    const p = probe();
    const before = p.mount(old);
    const attempt = interrupted ? p.interrupt(next) : p.run(next, true);
    const restored = p.run(old);
    flush();
    restores.push({interrupted, before, attempt, restored, publications: p.publications});
    p.resolve();
    render(null);
  }
}

class Boundary extends R.Component {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  render() { return this.state.failed ? h('row', {label: 'fallback'}) : this.props.children; }
}

// @ref LLP 0455#b3
function observe(previous, incoming, refChanged, work, compare, fault) {
  const calls = [];
  let dispatch, rendered;
  const Child = R.memo(function Child({label}) {
    const [count, setCount] = R.useState(0);
    dispatch = setCount;
    rendered = true;
    return h('row', {label, count});
  }, (a, b) => {
    calls.push([a.label, b.label]);
    return compare(a.label, b.label);
  });
  const first = R.createRef();
  const element = (label, ref) => h(Boundary, null, h(Child, {label, ref}));
  render(element(previous, first));
  rendered = false;
  sync(() => {
    if (work) dispatch(1);
    reconciler.updateContainer(element(incoming, refChanged ? R.createRef() : first), root, null, null);
  });
  flush();
  const {label: observed, count} = host.container.children[0].props;
  if (!fault) assert.equal(count, Number(work));
  assert.equal(errors.length, fault ? 1 : 0);
  if (fault) assert.equal(errors[0], fault);
  const caught = errors.splice(0).length > 0;
  render(null);
  return {calls, rendered, observed, caught};
}

const props = ['left', 'right'];
const comparisons = [], faults = [];
for (const previous of props) for (const incoming of props) {
  for (let mask = 0; mask < 16; mask++) {
    const table = Array.from({length: 4}, (_, i) => Boolean(mask & (1 << i)));
    const compare = (a, b) => table[props.indexOf(a) * 2 + props.indexOf(b)];
    for (const refChanged of [false, true]) for (const work of [false, true]) {
      const observation = observe(previous, incoming, refChanged, work, compare);
      comparisons.push({previous, incoming, table, refChanged, work, observation});
    }
  }
  // @ref LLP 0455#b4
  const fault = new Error('comparison failed');
  const observation = observe(previous, incoming, false, false, () => { throw fault; }, fault);
  faults.push({previous, incoming, observation});
}

const environment = readFileSync(new URL(import.meta.resolve('@0no-co/react-tla/environments/cache-observation.tla')), 'utf8');
async function replay(predicate, rows, valid) {
  const result = await check({
    source: String.raw`---- MODULE CacheReplay ----
EXTENDS Naturals, Sequences
C == INSTANCE CacheObservationEnvironment
Rows == ${tlaTraceValue(rows)}
Props == {"left","right"}
Index(pair) == (IF pair[1] = "left" THEN 0 ELSE 2) + (IF pair[2] = "left" THEN 1 ELSE 2)
Table(r) == [pair \in Props \X Props |-> r.table[Index(pair)]]
Reuse(r) == C!Reuse(r.before, r.after, r.retained)
RefCell(r) == C!RefCell(r.before, r.after, r.retained)
Discard(r) == C!Discard(r.attempt, r.retry, r.publications)
Restore(r) == C!Restore(r.before, r.attempt, r.restored, r.publications)
Compare(r) == C!Compare(Props, Table(r), r.previous, r.incoming, r.refChanged, r.work, r.observation)
Partial(r) == C!Compare(Props, [p \in {<<r.previous,r.incoming>>} |-> Table(r)[p]],
                        r.previous, r.incoming, r.refChanged, r.work, r.observation)
ComparatorFault(r) == C!ComparatorFault(r.previous, r.incoming, r.observation)
VARIABLE cursor
Init == cursor = 1
Next == cursor < Len(Rows) /\ cursor' = cursor + 1
Valid == ${predicate}(Rows[cursor])
====`,
    config: 'INIT Init\nNEXT Next\nINVARIANT Valid\nCHECK_DEADLOCK FALSE',
    loadModule: name => name === 'CacheObservationEnvironment' ? environment : undefined,
  });
  assert.equal(result.status, valid ? 'success' : 'invariant-violation',
    predicate + ' ' + (result.failure?.message ?? JSON.stringify(result.violation)));
  if (valid) assert.equal(result.distinctStates, rows.length);
  else assert.equal(result.violation.name, 'Valid');
}

for (const [predicate, rows, alter] of [
  ['Reuse', updates, r => { r.after.callback = 99; }],
  ['RefCell', updates, r => { r.after.current = 'empty'; }],
  ['Discard', discards, r => { r.attempt.memo = r.retry.memo; }],
  ['Restore', restores, r => { r.publications.unshift(r.attempt); }],
  ['Compare', comparisons, r => { r.observation.rendered = !r.observation.rendered; }],
  ['ComparatorFault', faults, r => { r.observation.caught = false; }],
]) {
  await replay(predicate, rows, true);
  const altered = structuredClone(rows[0]);
  alter(altered);
  await replay(predicate, [altered], false);
}
await replay('Partial', [comparisons[0]], false);
await replay('Compare', [{...faults[0], table: [false, false, false, false], work: false, refChanged: false}], false);
console.log(JSON.stringify({source, mode, updates, discards, restores, comparisons, faults}));
