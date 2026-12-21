import { stepWindows, validLaneMask } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import { copyFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { reachedTraceAcceptance, withScratch } from '../../../kit/host-replay.mjs';

const leaf = 'lanes-scheduler-work-loop';
export const cases = [
  { id: 'young-transition', kind: 'transition', ages: [1], commits: [1, 5, 7], slice: 6 },
  { id: 'expired-old-task', kind: 'transition', ages: [10000], commits: [1, 5, 6], slice: 6, expired: true },
  { id: 'expired-fresh-task', kind: 'transition', ages: [4000, 2000], commits: [1, 6, 8, 9], slice: 9, expired: true, fresh: true },
  { id: 'idle-after-time-advance', kind: 'idle', ages: [100000], commits: [1, 5, 7], slice: 6 },
  { id: 'blocked-until-ping', kind: 'blocked', ages: [10000], commits: [1, 8] },
];

export function stepsFor({ kind, ages, fresh }) {
  const ops = kind === 'blocked'
    ? ['mount', 'offer', 'drain', 'advance', 'drain', 'drain', 'resolve', 'drain']
    : ['mount', 'offer', 'slice', 'advance', ...(fresh ? ['boost', 'paint', 'advance'] : []),
      'preempt', 'slice', 'drain'];
  let age = 0;
  return ops.map(op => op === 'advance' ? { op, ms: ages[age++], kind } : { op, kind });
}

export function project(test, inputs, trace) {
  const markers = trace.filter(e => e.event === 'host:starvation')
    .map(e => ({ ...e, data: JSON.parse(e.data) }));
  const windows = stepWindows(inputs, markers, 'view');
  const journal = [];
  let committed = [];
  const steps = [], observations = [];
  const nodes = ['urgent', 'deferred', ...(test.kind === 'blocked' ? ['blocked'] : [])];
  function represented(screen) {
    assert.deepEqual(screen.map(([name, , hidden]) => [name, hidden]), nodes.map(name => [name, false]));
    const counts = Object.fromEntries(screen);
    for (const node of nodes) {
      assert.ok(Number.isInteger(counts[node]) && counts[node] >= 0);
      assert.ok(counts[node] <= journal.filter(({ node: key }) => key === node).length);
    }
    return journal.filter(({ node, ordinal }) => counts[node] >= ordinal).map(({ id }) => id);
  }
  for (const [i, { op }] of inputs.entries()) {
    const rows = windows[i];
    const start = rows[0], view = rows.at(-1);
    if (['offer', 'boost', 'preempt'].includes(op)) {
      const kind = op === 'offer' ? test.kind : 'urgent';
      const node = kind === 'blocked' ? kind : kind === 'urgent' ? 'urgent' : 'deferred';
      journal.push({ node, id: journal.length + 1, ordinal: journal.filter(e => e.node === node).length + 1 });
      steps.push({ kind, gained: [], visible: committed });
    }
    const pubs = rows.slice(1, -1);
    assert.equal(pubs.length, Number(test.commits.includes(i + 1)));
    for (const publication of pubs) {
      assert.equal(publication.op, 'publish');
      const visible = represented(publication.data);
      const gained = visible.filter(id => !committed.includes(id));
      assert.equal(gained.length, Number(op !== 'mount'));
      steps.push({ kind: '', gained, visible });
      committed = visible;
    }
    assert.deepEqual(represented(view.data.screen), committed);
    let renders = [];
    if (op === 'mount') renders = nodes;
    if (op === 'slice') renders = ['deferred'];
    if (op === 'paint' || op === 'preempt') renders = ['urgent'];
    if (test.kind === 'blocked' && op === 'drain' && ['offer', 'resolve'].includes(inputs[i - 1].op)) {
      renders = ['blocked'];
    }
    assert.deepEqual(view.data.renders, renders, `Unexpected renders at step ${i + 1} (${op})`);
    observations.push({ start, view, published: pubs.map(e => e.data) });
  }
  assert.deepEqual(committed, journal.map(({ id }) => id));
  // Check which work each publication acknowledges, not just how many commits ran.
  assert.deepEqual(steps.flatMap(({ gained }) => gained), test.fresh ? [2, 3, 1] :
    test.kind === 'blocked' ? [1] : [2, 1]);
  return { steps, observations };
}

function grey(test, rows, trace) {
  const lane = rows[1].view.data.pending;
  assert.ok(validLaneMask(lane) && lane > 0 && (lane & (lane - 1)) === 0);
  const pending = rows.map(({ view }) => view.data.pending);
  const expired = rows.map(({ view }) => view.data.expired);
  const suspended = rows.map(({ view }) => view.data.suspended);
  assert.ok([...pending, ...expired, ...suspended].every(validLaneMask));
  assert.deepEqual(expired, rows.map((_, i) => test.expired && i === test.slice - 2 ? lane : 0));
  assert.equal(pending.at(-1), 0);
  assert.ok(pending.slice(1, test.commits.at(-1) - 1).every(mask => (mask & lane) !== 0));
  const at = (step, event) => trace.filter(e => e.event === 'react:' + event &&
    rows[step - 1].start.seq < e.seq && e.seq < rows[step - 1].view.seq);
  if (test.slice) {
    const renders = at(test.slice, 'render-start');
    assert.equal(renders.length, 1);
    assert.equal(renders[0].lanes, lane);
    assert.equal(renders[0].forceSync, test.id === 'expired-old-task');
  } else {
    assert.ok(suspended.slice(2, 6).every(mask => mask === lane));
    assert.equal(suspended.at(-1), 0);
    assert.equal(at(5, 'render-start').length + at(6, 'render-start').length, 0);
  }
  assert.deepEqual(at(test.commits.at(-1), 'commit').map(e => e.lanes), [lane]);
  return { lane, pending, expired, suspended,
    sliceForceSync: test.slice ? at(test.slice, 'render-start')[0].forceSync : null };
}

export function replay(steps) {
  return withScratch('rtla-starvation-', scratch => {
    for (const file of ['StarvationContract.tla', 'TraceStarvation.tla', 'TraceStarvation.trace.cfg']) {
      copyFileSync(new URL(file, import.meta.url), join(scratch, file));
    }
    const rows = steps.map(({ kind, gained, visible }) =>
      `[kind |-> ${JSON.stringify(kind)}, gained |-> {${gained}}, visible |-> {${visible}}]`);
    writeFileSync(join(scratch, 'StarvationObservation.tla'),
      '---- MODULE StarvationObservation ----\nSteps == <<' + rows.join(', ') + '>>\n====\n');
    const result = checkModule('TraceStarvation.tla', 'TraceStarvation.trace.cfg', scratch);
    assert.ok(reachedTraceAcceptance(result, { rows: steps.length, cursorStart: 1 }), result.output);
  });
}

export async function gradeStarvation(variant, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  return Promise.all(cases.map(async test => {
    const { source, mode, hostMode } = variant;
    const row = { id: [leaf, test.id, source, mode, hostMode].join('/'),
      sourceTag: 'DERIVED', level: 'MUST', ...variant };
    try {
      const inputs = stepsFor(test);
      const { trace, version } = await run({
        ...variant, leaf, fixture: { steps: inputs },
        ...(expectedVersion !== undefined ? { expectedVersion } : {}),
      }, adapter);
      if (source === 'release') {
        assert.equal(version, expectedVersion ?? release.react);
        assert.ok(!trace.some(e => e.event.startsWith('react:')));
      }
      const { steps, observations } = project(test, inputs, trace);
      const internal = source === 'main' ? grey(test, observations, trace) : undefined;
      replay(steps);
      return { ...row, status: 'PASS', observed: {
        steps, ageAdvancesMs: test.ages, publications: observations.map(e => e.published),
        renders: observations.map(e => e.view.data.renders), ...(internal ? { internal } : {}),
      } };
    } catch (error) {
      return { ...row, status: 'FAIL', finding: error.message };
    }
  }));
}
