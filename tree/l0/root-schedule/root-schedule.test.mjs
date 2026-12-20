import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { test } from 'vitest';

import { run } from '../../../kit/replay/run.mjs';
import { verifyDisabledWords } from '../../../kit/replay/word-guards.mjs';
import { claimedOrdinaryFixtures, fixtures, observeGesture } from './drive.mjs';
import { checkScheduleScript, checkScheduleTrace, scheduleScript } from './host-trace.mjs';
import replayMutants from './replay-mutants.mjs';
import { hardcodedContractDepth } from './rootSchedule.mutants.mjs';
import { rr9SweepFamilies, rr9SweepWords, rr9TestFixtures } from './rr9-neighbourhood.mjs';
import { rr10SweepFamilies, rr10SweepWords } from './rr10-neighbourhood.mjs';
import { rr11StaleValue, rr11SweepFamilies, rr11SweepWords } from './rr11-neighbourhood.mjs';
import {
  rr12AuditEdges, rr12AuditFamily, rr12AuditNeighbours, rr12BeforeWrap, rr12SweepFamilies, rr12SweepWords,
} from './rr12-neighbourhood.mjs';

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
  'detached-default-before-gesture': { walk: 2, task1: false, task2: false, lanes1: 320 },
  'detached-continuous-before-gesture': { walk: 2, task1: false, task2: false, lanes1: 320 },
  'detached-gesture-default-before-transition': { walk: 2, task1: false, task2: false, lanes1: 576 },
  'detached-gesture-continuous-before-transition': { walk: 2, task1: false, task2: false, lanes1: 576 },
  'detached-idle-turn-consumes-residue': { walk: 2, task1: false, task2: false, lanes1: 576 },
  'gesture-renders-in-scheduler-task': { walk: 1, task1: false, task2: false, lanes1: 64, log: 'r1:mounted:discrete|r1:gesture:discrete' },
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
    for (const fixture of fixtures.filter((entry) => entry.gesture && !/^(sweep|rr8|rr9|rr10|rr11|rr12)-/.test(entry.id))) {
      const expected = fixture.gestureTaskOrder ? gestures['gesture-suspends-transition-task'] : gestures[fixture.id];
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
        const ranTask = trace.map((event) => event === probe
          ? { ...event, log: 'r1:mounted:transition', schedulerLog: 'r1:mounted:transition' }
          : event);
        assert.deepEqual(await checkScheduleTrace(fixture, ranTask), { accepted: false });
      }
      if (fixture.gestureTaskOrder) {
        const priority = fixture.steps.find(({ lane }) => ['default', 'blocking', 'sync'].includes(lane)).lane;
        const probe = trace.at(-1);
        const finalValue = fixture.steps.filter(({ lane }) => lane && lane !== 'gesture').at(-1).lane;
        const text = finalValue === 'concurrent' ? 'transition' : finalValue;
        const detached = priority !== 'sync';
        assert.deepEqual([probe.op, probe.log, probe.gesture, probe.pending, probe.task1, probe.lanes1],
          ['flush', detached ? `r1:mounted:${text}|r1:gesture:${text}` : '',
            Number(detached), 0, false, detached ? 64 : 320], fixture.id);
      }
      if (fixture.id === 'detached-idle-turn-consumes-residue') {
        assert.deepEqual(trace.filter(({ op }) => op === 'flush')
          .map(({ schedulerLog, drainLog, schedulerGesture, task1, pending, lanes1 }) =>
            [schedulerLog, drainLog, schedulerGesture, task1, pending, lanes1]),
        [['', '', 0, false, 0, 64], ['', '', 0, false, 0, 576]]);
      } else if (fixture.id.startsWith('detached-')) {
        const [firstDrain, , flush] = trace;
        const gestureFirst = fixture.id.startsWith('detached-gesture-');
        assert.equal(firstDrain.walks.at(-1).r1.lanes, gestureFirst ? 64 : 256);
        assert.equal(firstDrain.task1, !gestureFirst);
        const text = gestureFirst ? 'transition' : 'discrete';
        assert.deepEqual(
          [flush.schedulerLog, flush.drainLog, flush.schedulerGesture, flush.task1, flush.pending, flush.lanes1],
          [`r1:mounted:${text}|r1:gesture:${text}`, '', 1, false, 0, 64]);
        const forgedEmpty = [...trace.slice(0, -1), {
          ...flush, log: '', gesture: 0, schedulerLog: '', schedulerGesture: 0, lanes1: expected.lanes1,
        }];
        assert.equal(scheduleScript(fixture, forgedEmpty).invalid, false, fixture.id);
        assert.deepEqual(await checkScheduleTrace(fixture, forgedEmpty), { accepted: false }, fixture.id);
      }
      if (fixture.id === 'gesture-renders-in-scheduler-task') {
        const [drain, flush] = trace;
        assert.deepEqual([drain.log, drain.gesture, drain.pending, drain.task1, drain.walks.at(-1).r1.lanes],
          ['', 0, 1, true, 64]);
        assert.deepEqual([flush.op, flush.schedulerLog, flush.schedulerGesture, flush.drainLog, flush.pending, flush.task1, flush.lanes1],
          ['flush', 'r1:gesture:mounted', 1, '', 0, false, 64]);
        const late = trace.map((event) => event === flush
          ? { ...flush, schedulerLog: '', schedulerGesture: 0, drainLog: flush.schedulerLog }
          : event);
        assert.equal(scheduleScript(fixture, late).invalid, false);
        assert.deepEqual(await checkScheduleTrace(fixture, late), { accepted: false });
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
  }, 30_000);
}

for (const mode of modes) for (const hostMode of hosts) {
  test(`scheduler task lifetime and multiplicity sweep (${mode}, ${hostMode})`, async () => {
    for (const fixture of fixtures.filter(({ id }) => id.startsWith('sweep-'))) {
      const trace = await observeGesture(mode, hostMode, fixture);
      assert.deepEqual(await checkScheduleTrace(fixture, trace), { accepted: true }, fixture.id);
      const flush = trace.at(-1);
      if (['sweep-default-local-blocking-one', 'sweep-default-cross-blocking-one',
           'sweep-default-transition-paint'].includes(fixture.id)) {
        const drain = trace.at(-2);
        const before = drain.walks.at(-1).r1;
        assert.equal(before.task, false);
        assert.deepEqual([flush.schedulerGesture, flush.lanes1], [1, 64]);
        const otherLog = fixture.id.includes('cross') ? 'r2:transition' : '';
        const negative = [...trace.slice(0, -1), {
          ...flush, log: otherLog, schedulerLog: otherLog,
          gesture: 0, schedulerGesture: 0, lanes1: before.lanes,
        }];
        assert.equal(scheduleScript(fixture, negative).invalid, false, fixture.id);
        assert.deepEqual(await checkScheduleTrace(fixture, negative), { accepted: false }, fixture.id);
      }
      if (fixture.id === 'sweep-default-count-2-queued') {
        assert.deepEqual([flush.schedulerLog, flush.schedulerGesture, flush.lanes1],
          ['r1:gesture:default|r1:mounted:transition|r1:gesture:transition', 2, 64]);
        const negative = [...trace.slice(0, -1), {
          ...flush, log: 'r1:gesture:default', schedulerLog: 'r1:gesture:default',
          gesture: 1, schedulerGesture: 1, lanes1: 1088,
        }];
        assert.equal(scheduleScript(fixture, negative).invalid, false, fixture.id);
        assert.deepEqual(await checkScheduleTrace(fixture, negative), { accepted: false }, fixture.id);
      }
      if (fixture.id === 'sweep-default-count-1-queued') {
        assert.deepEqual([flush.schedulerLog, flush.schedulerGesture, flush.lanes1], ['r1:gesture:default', 1, 576]);
      }
    }
  }, 30_000);
}

// Forged views for RR8 witnesses: each passes projection but not the model.
const rr8Forged = [
  // One gesture start and the transition still pending: r1's task did not run.
  ['rr8-m1-cross', -1, { log: 'r2:transition0|r1:gesture:mounted', schedulerLog: 'r2:transition0|r1:gesture:mounted',
    gesture: 1, schedulerGesture: 1, lanes1: 576 }],
  ['rr8-m1-paint', -1, { log: 'r1:gesture:transition0', schedulerLog: 'r1:gesture:transition0',
    gesture: 1, schedulerGesture: 1, lanes1: 576 }],
  // The idle detached callback survived the partial run.
  ['rr8-m2-paint', -1, { log: 'r1:mounted:transition1|r1:gesture:transition1',
    schedulerLog: 'r1:mounted:transition1|r1:gesture:transition1', gesture: 1, schedulerGesture: 1, lanes1: 64 }],
  ['rr8-m2-yield', -3, { pending: 1 }],
  ['rr8-m2-idle-yield', -1, { pending: 1 }],
  // The detached callback did not install a task for the started transition.
  ['rr8-m3-yield', -3, { task1: false }],
  ['rr8-m3-yield', -1, { log: 'r1:mounted:discrete|r1:gesture:discrete',
    schedulerLog: 'r1:mounted:discrete|r1:gesture:discrete', gesture: 1, schedulerGesture: 1, lanes1: 64 }],
  // Default work preempted the transition render in progress.
  ['rr8-m1-wip-yield', -1, { lanes1: 256, task1: true, pending: 1 }],
  ['rr8-m1-wip-flush', -1, { log: 'r1:mounted:default|r1:mounted:default',
    schedulerLog: 'r1:mounted:default|r1:mounted:default' }],
  // The default commit's sync pass did not render the gesture.
  ['rr8-m2-ordinary-flush', -1, { log: 'r1:mounted:default', schedulerLog: 'r1:mounted:default',
    gesture: 0, schedulerGesture: 0 }],
];

for (const mode of modes) for (const hostMode of hosts) {
  test(`RR8 scheduler windows and forged results (${mode}, ${hostMode})`, async () => {
    const traces = new Map();
    // The gate grades the rr8-w- sweep words; this test names the witnesses.
    for (const fixture of fixtures.filter(({ id }) => id.startsWith('rr8-') && !id.startsWith('rr8-w-'))) {
      const trace = await observeGesture(mode, hostMode, fixture);
      traces.set(fixture.id, trace);
      assert.deepEqual(await checkScheduleTrace(fixture, trace), { accepted: true }, fixture.id);
    }
    for (const [id, at, change] of rr8Forged) {
      const fixture = fixtures.find((entry) => entry.id === id);
      const views = traces.get(id).filter(({ event }) => event === 'host:schedule-view');
      const index = views.length + at;
      const forged = views.map((view, i) => (i === index ? { ...view, ...change } : view));
      assert.notDeepEqual(forged[index], views[index], id);
      assert.equal(scheduleScript(fixture, forged).invalid, false, `${id} ${at}`);
      assert.deepEqual(await checkScheduleTrace(fixture, forged), { accepted: false }, `${id} ${at}`);
    }
    const flush = (id) => traces.get(id).at(-1);
    assert.deepEqual([flush('rr8-m1-cross').schedulerGesture, flush('rr8-m1-cross').lanes1], [2, 64]);
    assert.deepEqual([flush('rr8-m1-together').schedulerGesture, flush('rr8-m1-together').lanes1], [1, 320]);
    assert.deepEqual([flush('rr8-m2-paint').log, flush('rr8-m2-paint').lanes1], ['', 1088]);
    assert.deepEqual([flush('rr8-m2-control').lanes1, flush('rr8-m3-yield').lanes1, flush('rr8-m3-control').lanes1], [64, 320, 64]);
  }, 20_000);
}

const rr9Witnesses = [
  ...fixtures.filter(({ id }) => id.startsWith('rr9-') && !id.startsWith('rr9-w-')),
  ...rr9TestFixtures,
];

// Forged views for RR9 witnesses: each passes projection but not the model.
const rr9Forged = [
  // The resumed commit also took the later transition.
  ['rr9-m1-second-yield', -1, { log: '', schedulerLog: '', lanes1: 0, task1: false, pending: 0 }],
  ['rr9-m1-second-flush', -1, { log: '', schedulerLog: '' }],
  // r2's render in progress survived the update on r1 and committed with no log.
  ['rr9-m2-default-yield', -1, { log: '', schedulerLog: '', lanes2: 0, task2: false }],
  ['rr9-m2-gesture-flush', -1, { log: 'r1:gesture:mounted', schedulerLog: 'r1:gesture:mounted' }],
  // Without the update, r2 rendered again from the start.
  ['rr9-m2-control', -1, { log: 'r2:transition0', schedulerLog: 'r2:transition0', lanes2: 512, task2: true, pending: 1 }],
  // The walk scheduled r1's task first.
  ['rr9-m4a-order-yield', -1, { log: 'r1:mounted:transition1', schedulerLog: 'r1:mounted:transition1' }],
  ['rr9-m4a-order-flush', -1, { log: 'r1:mounted:transition1|r2:transition0',
    schedulerLog: 'r1:mounted:transition1|r2:transition0' }],
  // r2's task kept its age across the sync flush.
  ['rr9-m4b-sync-yield', -1, { log: 'r2:discrete', schedulerLog: 'r2:discrete', lanes2: 0, task2: false }],
  ['rr9-m4b-sync-flush', -1, { log: 'r2:discrete|r1:mounted:transition1',
    schedulerLog: 'r2:discrete|r1:mounted:transition1' }],
  // The default update replaced r1's task, so r2's task ran before r1 committed.
  ['rr9-m4c-default-yield', -1, { lanes1: 288, sameTask: true }],
  // The gesture walk left an extra cancelled callback.
  ['rr9-m4e-gesture-task-yield', -1, { pending: 1 }],
  // The dropped update scheduled its lane.
  ['rr9-n3-dropped-second', -1, { task2: true, walks: [{ gesture: false, log: [],
    r1: { lanes: 32, task: true }, r2: { lanes: 32, task: true } }] }],
  // A walk ran although React dropped every update.
  ['rr9-n3-dropped-alone', -1, { pending: 1 }],
  // The commit did not re-queue the dropped update.
  ['rr9-refresh-requeue-sync-pass', -1, { log: 'r2:default', schedulerLog: 'r2:default' }],
  ['rr9-n3-requeue-sync-pass', -1, { log: 'r2:default', schedulerLog: 'r2:default' }, 'release'],
  ['rr9-n3-requeue-continuous', -1, { lanes1: 0, task1: false, pending: 0 }, 'release'],
  // A claimed walk re-queued the dropped discrete update and rendered again.
  ['rr9-n3-requeue-claimed-sync', -1, { log: 'r1:mounted:default|r1:mounted:default|r1:gesture:default', walks: [
    { gesture: false, log: ['r1:mounted:default', 'r1:mounted:default'], r1: { lanes: 64, task: false }, r2: { lanes: 0, task: false } },
    { gesture: true, log: ['r1:gesture:default'], r1: { lanes: 64, task: true }, r2: { lanes: 0, task: false } },
    { gesture: false, log: [], r1: { lanes: 64, task: false }, r2: { lanes: 0, task: false } }] }],
  // The re-queued lane rendered before the gesture, although its root flushed passive effects first.
  ['rr9-refresh-requeue-gesture-first', -1, { log: 'r2:transition1|r2:transition1|r1:gesture:mounted',
    schedulerLog: 'r2:transition1|r2:transition1|r1:gesture:mounted' }],
  ['rr9-refresh-requeue-gesture-last', -1, {
    log: 'r2:transition2|r1:gesture:mounted|r2:transition2|r1:mounted:transition1|r1:gesture:transition1',
    schedulerLog: 'r2:transition2|r1:gesture:mounted|r2:transition2|r1:mounted:transition1|r1:gesture:transition1' }],
  // The render that yielded before its first unit was not in progress.
  ['rr9-x-unbegun-default-yield', -1, { log: 'r1:mounted:default|r1:gesture:default',
    schedulerLog: 'r1:mounted:default|r1:gesture:default', gesture: 1, schedulerGesture: 1,
    lanes1: 576, task1: false, sameTask: false }],
];

for (const mode of modes) for (const hostMode of hosts) {
  test(`RR9 scheduler windows and forged results (${mode}, ${hostMode})`, async () => {
    const traces = { main: new Map(), release: new Map() };
    // The gate grades the rr9-w- sweep words; this test names the witnesses.
    for (const fixture of rr9Witnesses) {
      const trace = await observeGesture(mode, hostMode, fixture);
      traces.main.set(fixture.id, trace);
      assert.deepEqual(await checkScheduleTrace(fixture, trace), { accepted: true }, fixture.id);
      if (!fixture.gesture) {
        const release = await observeGesture(mode, hostMode, fixture, 'release');
        traces.release.set(fixture.id, release);
        assert.deepEqual(await checkScheduleTrace(fixture, release, 'release'), { accepted: true }, fixture.id);
        // The builds differ on a claimed default update, and each trace fails under the other value.
        if (fixture.id.startsWith('rr9-n2-')) {
          assert.notEqual(release[0].log, trace[0].log, fixture.id);
          assert.deepEqual(await checkScheduleTrace(fixture, release, 'main'), { accepted: false }, fixture.id);
          assert.deepEqual(await checkScheduleTrace(fixture, trace, 'release'), { accepted: false }, fixture.id);
        }
      }
    }
    for (const [id, at, change, source = 'main'] of rr9Forged) {
      const fixture = rr9Witnesses.find((entry) => entry.id === id);
      const views = traces[source].get(id).filter(({ event }) => event === 'host:schedule-view');
      const index = views.length + at;
      const forged = views.map((view, i) => (i === index ? { ...view, ...change } : view));
      assert.notDeepEqual(forged[index], views[index], id);
      assert.equal(scheduleScript(fixture, forged).invalid, false, `${id} ${at}`);
      assert.deepEqual(await checkScheduleTrace(fixture, forged, source), { accepted: false }, `${id} ${at}`);
    }
    const last = (id, source = 'main') => traces[source].get(id).at(-1);
    assert.deepEqual([last('rr9-m1-second-yield').log, last('rr9-m1-second-yield').lanes1], ['r1:mounted:transition1', 512]);
    assert.deepEqual([last('rr9-m2-default-yield').log, last('rr9-m2-control').log], ['r2:transition0', '']);
    assert.deepEqual([last('rr9-m4a-order-flush').log, last('rr9-m4b-sync-yield').log],
      ['r2:transition0|r1:mounted:transition1', 'r1:mounted:transition1']);
    assert.deepEqual(last('rr9-n3-dropped-second').dropped, [1]);
    assert.deepEqual([last('rr9-n3-dropped-alone').dropped, last('rr9-n3-dropped-alone').walks], [[0], []]);
    // A second repeat reaches the dropped discrete update on refreshed main.
    assert.equal(last('rr9-n3-requeue-sync-pass').schedulerLog, 'r2:default');
    assert.equal(last('rr9-n3-requeue-sync-pass', 'release').schedulerLog, 'r2:default|r2:default');
    assert.equal(last('rr9-refresh-requeue-sync-pass').schedulerLog, 'r2:default|r2:default');
    const continuous = last('rr9-n3-requeue-continuous', 'release');
    assert.deepEqual([continuous.lanes1, continuous.task1], [8, true]);
    assert.equal(last('rr9-n3-requeue-gesture-first').schedulerLog, 'r2:transition1|r1:gesture:mounted');
    assert.equal(last('rr9-refresh-requeue-gesture-first').schedulerLog, 'r2:transition1|r1:gesture:mounted|r2:transition1');
    assert.equal(last('rr9-refresh-requeue-gesture-last').schedulerLog,
      'r2:transition2|r2:transition2|r1:gesture:mounted|r1:mounted:transition1|r1:gesture:transition1');
    // A dropped update that the projection treats as kept does not replay.
    const kept = traces.main.get('rr9-n3-dropped-second').map(({ dropped, ...view }) => view);
    assert.deepEqual(await checkScheduleTrace(fixtures.find(({ id }) => id === 'rr9-n3-dropped-second'), kept),
      { accepted: false });
  }, 60_000);
}

test('every committed RR9 sweep word belongs to a family', () => {
  const family = new Set(rr9SweepFamilies());
  assert.deepEqual(rr9SweepWords.filter((word) => !family.has(word)), []);
});

// Forged lost-value and stale-value views for RR10 witnesses: each passes
// projection syntax but is rejected by HostSchedule's exact hook-queue model.
const rr10Forged = [
  // RR10-M1 named lost-later-transition words (tested on both main and release).
  ['rr10-m1-two-transitions', -1, { log: 'r1:mounted:transition0', schedulerLog: 'r1:mounted:transition0', lanes1: 0 }],
  ['rr10-m1-two-transitions-r2', -1, { log: 'r2:transition0', schedulerLog: 'r2:transition0', lanes2: 0 }],
  ['rr9-m1-second-flush', -1, { log: 'r1:mounted:transition0', schedulerLog: 'r1:mounted:transition0', lanes1: 0 }],
  ['rr9-m1-second-other-root', -1, { log: 'r2:transition0', schedulerLog: 'r2:transition0', lanes2: 0 }],
  ['rr9-m1-second-other-root', -1, { log: 'r2:transition0', schedulerLog: 'r2:transition0', lanes2: 512 }],
  ['rr10-m1-two-flushes', -1, { log: 'r1:mounted:transition0', schedulerLog: 'r1:mounted:transition0', lanes1: 0 }],
  ['rr9-m1-second-yield', -1, { log: 'r1:mounted:transition0', schedulerLog: 'r1:mounted:transition0' }],
  // Multi-transition batching: losing transition2 to transition1 or transition0.
  ['rr10-val-two-later-flush', -1, { log: 'r1:mounted:transition1', schedulerLog: 'r1:mounted:transition1' }],
  ['rr10-val-later-discard-by-turn', -1, { log: 'r1:mounted:blocking|r2:transition0',
    schedulerLog: 'r1:mounted:blocking|r2:transition0' }],
  ['rr10-val-later-discard-by-walk', -1, { log: 'r1:mounted:transition0', schedulerLog: 'r1:mounted:transition0' }],
  // Unbegun r2 render with later transition: wrongly taking transition2 first or dropping transition2.
  ['rr10-val-unbegun-r2-later-yield', -1, { log: 'r2:transition2', schedulerLog: 'r2:transition2' }],
  ['rr10-val-unbegun-r2-later-flush', -1, { log: 'r2:transition1|r2:transition1',
    schedulerLog: 'r2:transition1|r2:transition1' }],
  ['rr10-val-unbegun-r2-later-flush', -1, { log: 'r2:transition2|r2:transition2',
    schedulerLog: 'r2:transition2|r2:transition2' }],
  // Silent resumed commit followed by gesture: wrong committed value in window or walk.
  ['rr9-x-gesture-after-silent-commit', -1, { log: 'r1:gesture:mounted', schedulerLog: 'r1:gesture:mounted' }],
  ['rr9-x-gesture-after-silent-commit', -1, { log: 'r1:gesture:transition1', schedulerLog: 'r1:gesture:transition1' }],
  ['rr9-x-gesture-walk-after-silent-commit', -1, { log: 'r1:gesture:mounted|r2:discrete', walks: [
    { gesture: true, log: ['r1:gesture:mounted', 'r2:discrete'], r1: { lanes: 576, task: false }, r2: { lanes: 0, task: false } },
    { gesture: false, log: [], r1: { lanes: 576, task: false }, r2: { lanes: 0, task: false } }] }],
  ['rr9-x-gesture-walk-after-silent-commit', -1, { log: 'r1:gesture:transition1|r2:discrete', walks: [
    { gesture: true, log: ['r1:gesture:transition1', 'r2:discrete'], r1: { lanes: 576, task: false }, r2: { lanes: 0, task: false } },
    { gesture: false, log: [], r1: { lanes: 576, task: false }, r2: { lanes: 0, task: false } }] }],
  // Unbegun r1 render with pending default: wrongly logging stale transition0.
  ['rr9-x-unbegun-default-yield', -1, { log: 'r1:mounted:transition0', schedulerLog: 'r1:mounted:transition0' }],
  // Re-queued walk flush: wrongly logging stale default instead of committed transition1.
  ['rr9-n3-requeue-value', -1, { log: 'r1:mounted:default', walks: [
    { gesture: false, log: ['r1:mounted:default'], r1: { lanes: 1024, task: true }, r2: { lanes: 0, task: false } },
    { gesture: false, log: [], r1: { lanes: 1024, task: true }, r2: { lanes: 0, task: false } }] }],
];

for (const mode of modes) for (const hostMode of hosts) {
  test(`RR10 value checks and forged lost-value results (${mode}, ${hostMode})`, async () => {
    const traces = { main: new Map(), release: new Map() };
    for (const fixture of fixtures.filter(({ id }) => id.startsWith('rr10-') && !id.startsWith('rr10-w-'))) {
      const trace = await observeGesture(mode, hostMode, fixture, 'main');
      traces.main.set(fixture.id, trace);
      assert.deepEqual(await checkScheduleTrace(fixture, trace, 'main'), { accepted: true }, fixture.id);
      if (!fixture.gesture) {
        const release = await observeGesture(mode, hostMode, fixture, 'release');
        traces.release.set(fixture.id, release);
        assert.deepEqual(await checkScheduleTrace(fixture, release, 'release'), { accepted: true }, fixture.id);
      }
    }
    for (const [id, at, change] of rr10Forged) {
      const fixture = fixtures.find((entry) => entry.id === id);
      for (const source of fixture.gesture ? ['main'] : ['main', 'release']) {
        const trace = traces[source].get(id) ?? await observeGesture(mode, hostMode, fixture, source);
        traces[source].set(id, trace);
        const views = trace.filter(({ event }) => event === 'host:schedule-view');
        const index = views.length + at;
        const forged = views.map((view, i) => (i === index ? { ...view, ...change } : view));
        assert.notDeepEqual(forged[index], views[index], `${source} ${id}`);
        assert.equal(scheduleScript(fixture, forged).invalid, false, `${source} ${id} ${at}`);
        assert.deepEqual(await checkScheduleTrace(fixture, forged, source), { accepted: false }, `${source} ${id} ${at}`);
      }
    }
    assert.equal(traces.main.get('rr10-val-unbegun-r2-later-yield').at(-1).log, 'r2:transition1');
    assert.equal(traces.main.get('rr10-val-unbegun-r2-later-flush').at(-1).log, 'r2:transition1|r2:transition2');
  }, 60_000);
}

test('every committed RR10 sweep word belongs to a family', () => {
  const family = new Set(rr10SweepFamilies());
  assert.deepEqual(rr10SweepWords.filter((word) => !family.has(word)), []);
});

for (const mode of modes) for (const hostMode of hosts) {
  test(`RR11 wrap restarts instead of resuming (${mode}, ${hostMode})`, async () => {
    for (const [id, value] of [['rr11-before-wrap', 'transition1'], ['rr11-wrap', 'transition10']]) {
      const fixture = fixtures.find((entry) => entry.id === id);
      const trace = await observeGesture(mode, hostMode, fixture);
      assert.equal(trace.at(-1).schedulerLog, `r2:${value}`);
      assert.deepEqual(await checkScheduleTrace(fixture, trace), { accepted: true }, id);
      // Both alternatives on each word are submitted values. The log cannot select
      // whether the turn restarts. Reject the other value on either side.
      const other = id === 'rr11-wrap' ? rr11StaleValue : { log: 'r2:transition9', schedulerLog: 'r2:transition9' };
      const forged = [...trace.slice(0, -1), { ...trace.at(-1), ...other }];
      const projected = scheduleScript(fixture, forged);
      assert.equal(projected.invalid, false, id);
      assert.deepEqual(await checkScheduleScript(projected, 'main'), { accepted: false }, id);
    }
  });
}

for (const mode of modes) for (const hostMode of hosts) {
  test(`RR12 restart projects to ContractNext (${mode}, ${hostMode})`, async () => {
    const contract = readFileSync(new URL('RootScheduleContract.tla', import.meta.url), 'utf8');
    // Keep RunTurn available to the host, but remove the restart from the
    // public relation. A trace must not pass on the strength of RunTurn alone.
    const action = '       RunTurn(root, kind, cut, preempt, same, requeue)';
    assert.equal(contract.split(action).length, 2);
    const noRestart = contract.replace(action, () =>
      String.raw`       /\ (~preempt \/ schedule[root].ordinary)` + '\n' + String.raw`       /\ ` + action.trimStart());
    for (const source of ['main', 'release']) {
      for (const [word, wraps] of [
        ['c+F c+1 c c c c c c c c c +1', true],
        [rr12BeforeWrap, false],
      ]) {
        const fixture = fixtures.find((entry) => entry.word === word);
        const trace = await observeGesture(mode, hostMode, fixture, source);
        const projected = scheduleScript(fixture, trace);
        assert.equal(projected.invalid, false, word);
        const { schedulerLog, pending, task1, lanes1 } = trace.at(-1);
        assert.deepEqual([schedulerLog, pending, task1],
          [`r1:mounted:${wraps ? 'transition10' : 'transition9'}`, 1, true], word);
        assert.notEqual(lanes1, 0, word);
        assert.deepEqual(await checkScheduleScript(projected, source), { accepted: true }, word);
        assert.deepEqual(await checkScheduleScript(projected, source, undefined, noRestart),
          { accepted: !wraps }, word);
      }
    }
  });
}

test('every committed RR11 sweep word belongs to a family', () => {
  const family = new Set(rr11SweepFamilies());
  assert.deepEqual(rr11SweepWords.filter((word) => !family.has(word)), []);
});

test('every committed RR12 sweep word belongs to a family', () => {
  const family = new Set(rr12SweepFamilies());
  assert.deepEqual(rr12SweepWords.filter((word) => !family.has(word)), []);
});

test('RR12 audit witnesses are fixtures in the widened family', () => {
  const family = new Set(rr12AuditFamily());
  const words = [...rr12AuditEdges, ...rr12AuditNeighbours];
  const fixtureWords = new Set(fixtures.map(({ word }) => word));
  assert.equal(rr12AuditEdges.length, 12);
  assert.deepEqual(words.filter((word) => !family.has(word) || !fixtureWords.has(word)), []);
});

test('each replay rule of the contract and of the host queue has a mutant that rejects its witness', async () => {
  const sources = Object.fromEntries(['RootScheduleContract.tla', 'HostSchedule.tla']
    .map((name) => [name, readFileSync(new URL(name, import.meta.url), 'utf8')]));
  const scripts = new Map();
  for (const { name, target, fixture: id, find, replace, source = 'main' } of replayMutants) {
    const fixture = [...fixtures, ...rr9TestFixtures].find((entry) => entry.id === id);
    const key = `${source}:${id}`;
    if (!scripts.has(key)) {
      scripts.set(key, scheduleScript(fixture, await observeGesture('development', 'mutation', fixture, source)));
    }
    const script = scripts.get(key);
    assert.equal(sources[target].split(find).length, 2, name);
    const changed = sources[target].replace(find, () => replace);
    assert.deepEqual(await checkScheduleScript(script, source), { accepted: true }, name);
    const mutant = target === 'HostSchedule.tla'
      ? await checkScheduleScript(script, source, changed)
      : await checkScheduleScript(script, source, undefined, changed);
    assert.deepEqual(mutant, { accepted: false }, name);
  }
}, 60_000);

test('each flush observation guard rejects a projected negative control', async () => {
  const model = readFileSync(new URL('HostSchedule.tla', import.meta.url), 'utf8');
  const fixture = fixtures.find(({ id }) => id === 'gesture-suspends-transition-task');
  const trace = await observeGesture('development', 'mutation', fixture);
  const flush = trace.at(-1);
  const withFlush = (change) => scheduleScript(fixture, [...trace.slice(0, -1), { ...flush, ...change }]);
  const blocking = fixtures.find(({ id }) => id === 'gesture-same-root-default');
  const blockedTrace = await observeGesture('development', 'mutation', blocking);
  // A task is alive with ordinary work ahead of the gesture. Falsely report
  // an empty scheduler flush that still reaches the real end state.
  const withScheduledRoot = scheduleScript(
    { ...blocking, steps: [...blocking.steps, { op: 'flush' }] },
    [...blockedTrace, { ...flush, log: '', schedulerLog: '', gesture: 0, schedulerGesture: 0, lanes1: 64 }],
  );
  // A flush that logs a stale earlier transition value passes projection and
  // matches every non-value guard, so only step.vals = vals rejects it.
  const twoTrans = fixtures.find(({ id }) => id === 'rr10-m1-two-transitions');
  const twoTransTrace = await observeGesture('development', 'mutation', twoTrans);
  const withStaleValue = scheduleScript(twoTrans, [
    ...twoTransTrace.slice(0, -1),
    { ...twoTransTrace.at(-1), log: 'r1:mounted:transition0', schedulerLog: 'r1:mounted:transition0' },
  ]);
  // Each guard of the window check, removed alone, admits its negative control.
  const guard = (text) => String.raw`                 /\ ${text}` + '\n';
  const tests = [
    ['lane mask', withFlush({ lanes1: 64 }), guard('LanesMatch(schedule, step)')],
    ['scheduled root', withScheduledRoot, ['step.events = events', 'step.vals = vals',
      'step.schedulerStarts = Starts(wev)', 'step.gestureStarts = Starts(events)',
      'step.saw = (events # <<>>)'].map(guard)],
    ['rendered values', withStaleValue, guard('step.vals = vals')],
    ['pending bit', withFlush({ pending: 1 }), guard('(Len(q) # 0) = step.pending')],
    ['r1 task bit', withFlush({ task1: true }), guard('(schedule["r1"].node # 0) = step.task1')],
    ['r2 task bit', withFlush({ task2: true }), guard('(schedule["r2"].node # 0) = step.task2')],
    ['r1 sync bit', withFlush({ lanes1: 322 }), String.raw`  /\ C!HasSync(s["r1"]) = step.sync1` + '\n'],
    ['r2 sync bit', withFlush({ lanes2: 2 }), String.raw`  /\ C!HasSync(s["r2"]) = step.sync2` + '\n'],
    ['r1 gesture bit', withFlush({ lanes1: 256 }), String.raw`  /\ s["r1"].gesture = step.gesture1` + '\n'],
    ['r2 gesture bit', withFlush({ lanes2: 64 }), String.raw`  /\ s["r2"].gesture = step.gesture2` + '\n'],
  ];
  assert.deepEqual(await checkScheduleTrace(fixture, trace), { accepted: true });
  for (const [label, script, finds] of tests) {
    assert.equal(script.invalid, false, label);
    assert.deepEqual(await checkScheduleScript(script, 'main'), { accepted: false }, label);
    let changed = model;
    for (const find of [finds].flat()) {
      assert.equal(changed.split(find).length, 2, label);
      changed = changed.replace(find, '');
    }
    assert.deepEqual(await checkScheduleScript(script, 'main', changed), { accepted: true }, label);
  }
});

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
