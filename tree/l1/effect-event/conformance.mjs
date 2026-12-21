import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const modules = {
  EffectEvent: read('EffectEvent.tla'),
  RenderCommitContract: read('../../../public/contracts/RenderCommitContract.tla'),
};

async function accepts(observed) {
  const {duringRender, beforeCommit, insertion, afterCommit, freshWrapper} = observed;
  const actions = [
    'Prepare(2) /\\ UNCHANGED remaining',
    'Invoke(TRUE)',
    `Invoke(FALSE) /\\ result = ${duringRender === 'throw' ? 0 : -1} /\\ result' = ${beforeCommit}`,
    'Seal',
    'Publish',
    `Invoke(FALSE) /\\ result' = ${insertion} /\\ (wrapper > 0) = ${freshWrapper ? 'TRUE' : 'FALSE'}`,
    'Finish',
    `Invoke(FALSE) /\\ result' = ${afterCommit}`,
  ];
  const result = await check({
    source: `---- MODULE EventReplay ----
EXTENDS EffectEvent
VARIABLE pos
ReplayInit == Init /\\ pos = 0
ReplayNext ==
  /\\ pos < ${actions.length} /\\ pos' = pos + 1
  /\\ CASE ${actions.map((action, i) => `pos = ${i} -> (${action})`).join('\n          [] ')}
ReplaySpec == ReplayInit /\\ [][ReplayNext]_<<vars,pos>>
NeverAccepted == pos < ${actions.length}
====`,
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Implementations = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: module => modules[module],
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') {
    checkTraceCursor(result, {cursor: 'pos', start: 0, rows: actions.length});
    return true;
  }
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

export async function observeEffectEvent(variant) {
  const {react, reconciler, root, flush} = classHost(variant);
  const {createElement: h, useEffectEvent, useInsertionEffect, Suspense, use} = react;
  let release;
  const blocker = new Promise(resolve => {release = resolve;});
  let original, latest;
  const insertions = [];
  const renderCalls = [];
  let bodyCalls = 0;
  const observed = [];
  function HostChild({value}) {
    if (value === 2) use(blocker);
    return h('event-value', {value});
  }
  function Subject({value}) {
    const body = () => { bodyCalls++; return value; };
    const event = useEffectEvent(body);
    if (original) {
      for (const invoke of new Set([original, latest, event])) {
        const before = bodyCalls;
        let error;
        try {
          invoke();
        } catch (caught) {
          error = caught;
        }
        renderCalls.push({error, calls: bodyCalls - before});
      }
    }
    useInsertionEffect(() => {
      original ??= event;
      latest = event;
      insertions.push([value, original()]);
    }, [value]);
    return h(HostChild, {value});
  }
  const render = value => reconciler.updateContainer(
    h(Suspense, {fallback: null}, h(Subject, {value})), root, null, null);
  render(1);
  flush();
  assert.deepEqual(insertions, [[1, 1]]);
  assert.equal(original(), 1);
  react.startTransition(() => render(2));
  flush();
  await new Promise(resolve => setImmediate(resolve));
  flush();
  assert.ok(renderCalls.length > 0, 'Expected an invocation during the suspended render');
  assert.deepEqual(insertions, [[1, 1]]);
  const beforeCommit = original();
  assert.equal(beforeCommit, 1, 'Expected the retained body before publication');
  release();
  await new Promise(resolve => setImmediate(resolve));
  flush();
  assert.deepEqual(insertions, [[1, 1], [2, 2]], 'Expected one Effect Event insertion per commit');
  assert.equal(typeof latest, 'function', 'Expected a callable updated Effect Event');
  assert.equal(latest(), 2, 'Updated Effect Event must call the published body');
  const insertion = insertions[1][1];
  const afterCommit = original();
  assert.equal(afterCommit, 2, 'Expected the retained wrapper to call the published body');
  observed.push({duringRender: 'throw', beforeCommit, insertion, afterCommit, freshWrapper: latest !== original});
  // An update wrapper closed over its own callback only diverges on the next commit.
  const previous = latest;
  render(3);
  flush();
  for (const {error, calls} of renderCalls) {
    assert.equal(calls, 0, 'Effect Event body ran during render');
    assert.match(error?.message ?? '', /useEffectEvent can't be called during rendering|Minified React error #440\b/);
  }
  assert.deepEqual(insertions, [[1, 1], [2, 2], [3, 3]]);
  assert.equal(new Set([original, previous, latest]).size, 3);
  assert.equal(original(), 3);
  assert.equal(previous(), 3, 'The retained update wrapper must follow the next publication');
  assert.equal(latest(), 3);
  for (const entry of observed) {
    assert.ok(await accepts(entry), `EffectEvent trace rejected ${JSON.stringify(entry)}`);
    assert.equal(await accepts({...entry, beforeCommit: 2}), false);
  }
  return observed;
}
