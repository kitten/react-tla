import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const modules = {
  ProfilerCommit: read('ProfilerCommit.tla'),
  RenderCommitContract: read('../../../public/contracts/RenderCommitContract.tla'),
};
const bool = value => value ? 'TRUE' : 'FALSE';

async function accepts(enabled, observations) {
  const actions = observations.flatMap(({order, phases, positiveDuration}) => [
    `Prepare(${bool(enabled)}, 1) /\\ UNCHANGED left`, 'Mutation', 'Layout', 'Passive',
    `UNCHANGED vars /\\ [i \\in DOMAIN log |-> log[i][1]] = <<${order.map(item => JSON.stringify(item)).join(', ')}>>
      /\\ (enabled => Phase \\in {${phases.map(item => JSON.stringify(item)).join(', ')}})
      /\\ (enabled => \\A i \\in DOMAIN log : log[i][5] > 0) = ${bool(!enabled || positiveDuration)}`,
  ]);
  const result = await check({
    source: `---- MODULE ProfilerReplay ----
EXTENDS ProfilerCommit
VARIABLE pos
ReplayInit == Init /\\ pos = 0
ReplayNext ==
  /\\ pos < ${actions.length} /\\ pos' = pos + 1
  /\\ CASE ${actions.map((action, i) => `pos = ${i} -> (${action})`).join('\n          [] ')}
ReplaySpec == ReplayInit /\\ [][ReplayNext]_<<vars,pos>>
NeverAccepted == pos < ${actions.length}
====`,
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Modes = {} Durations = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: name => modules[name],
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') {
    checkTraceCursor(result, {cursor: 'pos', start: 0, rows: actions.length});
    return true;
  }
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

export async function observeProfiler(variant) {
  const {react, host, reconciler, root, scheduler, flush} = classHost(variant);
  const {createElement: h, Profiler, useEffect} = react;
  const seen = [];
  function Subject({value}) {
    scheduler.unstable_advanceTime(1);
    useEffect(() => {seen.push(['effect']);}, [value]);
    return h('item', {value});
  }
  const callback = (kind, value, start) => (id, phase, ...timing) => {
    assert.equal(id, 'profile');
    assert.equal(host.container.children[0].type, 'item');
    assert.equal(host.container.children[0].props.value, value);
    // Only Subject advances the mock clock. Layout and passive work take no ticks.
    const commit = start + 1;
    assert.deepEqual(timing, kind === 'render' ? [1, 1, start, commit] : [0, commit],
      `Unexpected ${kind} timing for Profiler revision ${value}`);
    seen.push([kind, phase, timing[0]]);
  };
  const observations = [];
  for (const value of [1, 2]) {
    const start = scheduler.unstable_now();
    const props = {id: 'profile', onRender: callback('render', value, start), onCommit: callback('commit', value, start),
      onPostCommit: callback('post', value, start)};
    reconciler.updateContainer(h(Profiler, props, h(Subject, {value})), root, null, null);
    flush();
    const frame = seen.splice(0);
    const phases = [...new Set(frame.filter(([kind]) => kind !== 'effect').map(([, phase]) => phase))];
    const order = frame.map(([kind]) => kind);
    const positiveDuration = frame.find(([kind]) => kind === 'render')?.[2] > 0;
    assert.ok(phases.length <= 1);
    observations.push({order, phases, positiveDuration});
  }
  const enabled = variant.mode === 'development';
  assert.ok(await accepts(enabled, observations), `Profiler trace rejected ${JSON.stringify(observations)}`);
  const bad = [...observations];
  bad[1] = {...bad[1], order: ['post', ...bad[1].order]};
  assert.equal(await accepts(enabled, bad), false);
  return observations;
}
