import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from 'tla-ts';
import { test } from 'vitest';

import { run } from '../../../kit/run.mjs';
import { verifyDisabledWords } from '../../../kit/word-guards.mjs';
import { claimedOrdinaryFixtures, fixtures, observeGesture } from './drive.mjs';
import { checkScheduleTrace } from './host-trace.mjs';
import { hardcodedContractDepth } from './rootSchedule.mutants.mjs';

const modes = ['development', 'production'];
const hosts = ['mutation', 'persistence'];
const gestures = {
  'gesture-schedules-task': { walk: 0, task1: true, task2: false },
  'gesture-other-root-renders': { walk: 1, task1: false, task2: false },
  'gesture-same-event-discrete': { walk: 2, task1: false, task2: false },
  'gesture-discrete-and-transition': { walk: 2, task1: false, task2: true },
  'gesture-default-walk': { walk: 1, task1: false, task2: true, lanes: 32 },
  'gesture-continuous-walk': { walk: 1, task1: false, task2: true, lanes: 8 },
  'gesture-same-root-discrete': { walk: 1, task1: false, task2: false },
  'gesture-claimed-default-followup': { walk: 2, task1: false, task2: false },
  'gesture-suspends-transition-task': { walk: 2, task1: false, task2: false, lanes1: 320 },
  'gesture-rerenders-after-same-root-update': { walk: 1, task1: false, task2: false, lanes1: 64, log: 'r1:mounted:discrete|r1:gesture:discrete' },
  'gesture-after-sync-drain': { walk: 0, task1: true, task2: false, lanes1: 64 },
  'gesture-transition-claim': { walk: 0, task1: true, task2: true },
  'gesture-same-root-default': { walk: 0, task1: true, task2: false, lanes1: 96, log: '' },
  'gesture-same-root-default-with-discrete-other-root': { walk: 0, task1: true, task2: false, lanes1: 96, log: 'r2:discrete' },
  'gesture-same-root-continuous': { walk: 0, task1: true, task2: false, lanes1: 72, log: '' },
  'gesture-same-root-continuous-with-discrete-other-root': { walk: 0, task1: true, task2: false, lanes1: 72, log: 'r2:discrete' },
  'gesture-claimed-same-root-default': { walk: 2, task1: false, task2: false, log: 'r1:mounted:default|r1:gesture:default' },
  'gesture-claimed-same-root-continuous': { walk: 2, task1: false, task2: false, log: 'r1:mounted:blocking|r1:gesture:blocking' },
};

for (const mode of modes) for (const hostMode of hosts) {
  test(`pinned gesture drains (${mode}, ${hostMode})`, async () => {
    for (const fixture of fixtures.filter((entry) => entry.gesture)) {
      const expected = gestures[fixture.id];
      const trace = await observeGesture(mode, hostMode, fixture);
      const final = trace.findLast(({ op }) => op === 'microtask');
      assert.equal(final.walks.findIndex((walk) => walk.gesture) + 1, expected.walk, fixture.id);
      assert.equal(final.task1, expected.task1, fixture.id);
      assert.equal(final.task2, expected.task2, fixture.id);
      if (expected.lanes) assert.equal(final.walks.at(-1).r2.lanes, expected.lanes, fixture.id);
      if (expected.lanes1) assert.equal(final.walks.at(-1).r1.lanes, expected.lanes1, fixture.id);
      if (expected.log !== undefined) assert.equal(final.log, expected.log, fixture.id);
      if (fixture.id === 'gesture-same-event-discrete') {
        assert.deepEqual(final.walks.map((walk) => walk.log), [['r2:discrete'], ['r1:gesture:mounted'], []]);
        assert.deepEqual(final.walks.map((walk) => walk.r1.task), [true, true, false]);
        const premature = structuredClone(trace);
        premature[0].walks[0].gesture = true;
        assert.equal((await checkScheduleTrace(fixture, premature)).accepted, false);
      }
      if (fixture.id === 'gesture-claimed-default-followup') {
        assert.deepEqual(final.walks.map((walk) => walk.log), [['r2:default'], ['r1:gesture:mounted'], []]);
        assert.deepEqual(final.walks.map((walk) => walk.r1.task), [true, true, false]);
        assert(final.walks.every((walk) => walk.r2.lanes === 0 && !walk.r2.task));
        assert.equal(final.pending, 1);
        assert.equal((await checkScheduleTrace(fixture, [{ ...final, pending: 0 }])).accepted, false);
        const missingCommit = structuredClone(final);
        missingCommit.walks[0].log = [];
        missingCommit.log = 'r1:gesture:mounted';
        assert.equal((await checkScheduleTrace(fixture, [missingCommit])).accepted, false);
      }
      if (fixture.id === 'gesture-same-root-discrete') {
        assert.deepEqual(final.walks[0].log, ['r1:mounted:discrete', 'r1:gesture:discrete']);
      }
      if (fixture.id === 'gesture-suspends-transition-task') {
        assert.deepEqual(final.walks.map((walk) => walk.log),
          [['r1:mounted:discrete'], ['r1:gesture:discrete'], []]);
        const probe = trace.at(-1);
        assert.deepEqual([probe.op, probe.log, probe.pending, probe.task1, probe.lanes1], ['flush', '', 0, false, 320]);
        const ranTask = trace.map((event) => event === probe ? { ...event, log: 'r1:mounted:transition' } : event);
        assert.deepEqual(await checkScheduleTrace(fixture, ranTask), { accepted: false });
      }
      if (fixture.id === 'gesture-rerenders-after-same-root-update') {
        assert.deepEqual(trace.map((view) => view.gesture), [1, 1], fixture.id);
      }
      if (fixture.id === 'gesture-after-sync-drain') {
        assert.deepEqual(trace.map((view) => view.pending), [0, 1], fixture.id);
        const phantomTask = [{ ...trace[0], pending: 1 }, trace[1]];
        assert.deepEqual(await checkScheduleTrace(fixture, phantomTask), { accepted: false });
      }
      assert.equal((await checkScheduleTrace(fixture, trace)).accepted, true, fixture.id);
    }
  });
}

for (const mode of modes) for (const hostMode of hosts) {
  test(`claimed ordinary work differs from release (${mode}, ${hostMode})`, async () => {
    for (const fixture of claimedOrdinaryFixtures) {
      for (const source of ['main', 'release']) {
        const { trace } = await run({ source, mode, hostMode, leaf: 'root-schedule', fixture });
        const views = trace.filter((event) => event.event === 'host:schedule-view');
        const text = fixture.steps[0].lane;
        const final = views.at(-1);
        const ordinary = text === 'default' ? 32 : 8;
        const crossRoot = fixture.steps.some((step) => step.root === 'r2');
        assert.equal(final.log, source === 'main' ? `r1:parent|r1:${text}` : '');
        assert.equal(final.lanes1, (source === 'main' ? 0 : ordinary) | (crossRoot ? 0 : 256));
        assert.equal(final.lanes2, crossRoot ? 256 : 0);
        assert.equal(final.task1, source === 'release' || !crossRoot);
        assert.equal(final.task2, crossRoot);
        assert.equal(final.pending, 1);
        assert.equal((await checkScheduleTrace(fixture, trace, source)).accepted, true, fixture.id);
        // An accidental always-TRUE/FALSE selection fails against the other channel.
        const opposite = source === 'main' ? 'release' : 'main';
        assert.deepEqual(await checkScheduleTrace(fixture, trace, opposite), { accepted: false }, fixture.id);
      }
    }
  });
}

for (const mode of modes) for (const hostMode of hosts) {
  test(`same-root ordinary work batches into sync and cancels its prior task (${mode}, ${hostMode})`, async () => {
    for (const fixture of fixtures.filter(({ id }) => id.startsWith('same-root-'))) {
      for (const source of ['main', 'release']) {
        const { trace } = await run({ source, mode, hostMode, leaf: 'root-schedule', fixture });
        const views = trace.filter((event) => event.event === 'host:schedule-view');
        const final = views.at(-1);
        const split = fixture.id.includes('-then-');
        assert.equal(final.pending, Number(split), fixture.id);
        assert.equal(final.log, 'r1:parent|r1:r1');
        assert.equal(final.task1, false);
        assert.equal(final.lanes1, 0);
        assert.equal((await checkScheduleTrace(fixture, trace, source)).accepted, true);
        if (split) {
          assert.equal(views[0].task1, true);
          // The final mock pending bit remains 1 either way. The callback node must not.
          const retained = trace.map((seen) => seen === final ? { ...seen, task1: true } : seen);
          assert.deepEqual(await checkScheduleTrace(fixture, retained, source), { accepted: false });
        }
      }
    }
  });
}

const prefix = ['transition', 'flush', 'continue'];
const tails = ['schedule', 'transition', 'flush', 'continue'];
const steps = {
  schedule: { op: 'update', lane: 'sync' },
  transition: { op: 'update', lane: 'concurrent' },
  flush: { op: 'microtask' },
  continue: { op: 'yield' },
};

for (const mode of modes) test(`pinned post-yield words (${mode})`, async () => {
  for (const tail of tails) {
    const word = [...prefix, tail];
    const fixture = { id: 'generated', steps: word.map((symbol) => steps[symbol]) };
    const { trace } = await run({ source: 'main', mode, hostMode: 'mutation', leaf: 'root-schedule', fixture });
    const views = trace.filter((event) => event.event === 'host:schedule-view');
    const logs = ['', 'r1:parent'];
    if (tail === 'flush') logs.push('');
    if (tail === 'continue') logs.push('r1:r1');
    assert.deepEqual(views.map((view) => view.log), logs, word.join('/'));
    assert(views.every((view) => view.pending === 1), word.join('/'));
    assert.equal((await checkScheduleTrace(fixture, trace)).accepted, true, word.join('/'));
    for (const [index, view] of views.entries()) {
      const broken = (edit) => trace.map((event) => event === view ? { ...event, ...edit } : event);
      assert.equal((await checkScheduleTrace(fixture, broken({ pending: 0 }))).accepted, false);
      const log = view.log === '' ? 'r1:parent|r1:r1' : view.log === 'r1:parent' ? 'r1:r1' : '';
      assert.equal((await checkScheduleTrace(fixture, broken({ log }))).accepted, false, `${word} view ${index}`);
    }
  }
});

test('the excluded-word model enables each of the four post-yield words', async () => {
  for (const tail of tails) {
    await assert.rejects(
      verifyDisabledWords('root-schedule', 'RootSchedule', 'GeneratedScheduleInput', [[...prefix, tail]]),
      /invalid-word check: invariant-violation/,
    );
  }
});

test('the alternate contract config reaches step seven, but a six-step guard does not', async () => {
  const model = readFileSync(new URL('RootScheduleContract.tla', import.meta.url), 'utf8');
  const alternate = readFileSync(new URL('RootScheduleContract.alt.cfg', import.meta.url), 'utf8');
  const config = [
    ...alternate.split('\n').filter((line) => line.startsWith('CONSTANT ')),
    'INIT ProbeInit', 'NEXT ProbeNext', 'CHECK_DEADLOCK FALSE', 'INVARIANT BelowBound',
  ].join('\n');
  // Restrict the exploration to one path through the actual bounded action.
  const source = String.raw`---- MODULE DepthProbe ----
EXTENDS RootScheduleContract
ProbeInit == CheckInit
ProbeNext == CheckNext /\ (steps < MaxSteps => Update(order[1], "sync", FALSE))
BelowBound == steps < MaxSteps
====`;
  const runProbe = (contract) => check({
    source, config, workers: 1, loadModule: (name) => name === 'RootScheduleContract' ? contract : undefined,
  });
  const control = await runProbe(model);
  assert.equal(control.status, 'invariant-violation');
  assert.equal(control.violation.name, 'BelowBound');
  const { find, replace } = hardcodedContractDepth;
  assert.equal(model.split(find).length, 2);
  const mutant = await runProbe(model.replace(find, replace));
  assert.equal(mutant.status, 'success');
});
