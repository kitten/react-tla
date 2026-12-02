import assert from 'node:assert/strict';
import { test } from 'vitest';

import { run } from '../../../kit/run.mjs';
import { verifyDisabledWords } from '../../../kit/word-guards.mjs';
import { fixtures, observeGesture } from './drive.mjs';
import { checkScheduleTrace } from './host-trace.mjs';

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
  'gesture-transition-claim': { walk: 0, task1: true, task2: true },
};

for (const mode of modes) for (const hostMode of hosts) {
  test(`pinned gesture drains (${mode}, ${hostMode})`, async () => {
    for (const fixture of fixtures.filter((entry) => entry.gesture)) {
      const expected = gestures[fixture.id];
      const trace = await observeGesture(mode, hostMode, fixture);
      const final = trace.at(-1);
      assert.equal(final.walks.findIndex((walk) => walk.gesture) + 1, expected.walk, fixture.id);
      assert.equal(final.task1, expected.task1, fixture.id);
      assert.equal(final.task2, expected.task2, fixture.id);
      if (expected.lanes) assert.equal(final.walks.at(-1).r2.lanes, expected.lanes, fixture.id);
      if (fixture.id === 'gesture-same-event-discrete') {
        assert.deepEqual(final.walks.map((walk) => walk.log), [['r2:discrete'], ['r1:gesture:mounted'], []]);
        assert.deepEqual(final.walks.map((walk) => walk.r1.task), [true, true, false]);
        const premature = structuredClone(trace);
        premature[0].walks[0].gesture = true;
        assert.equal((await checkScheduleTrace(fixture, premature)).accepted, false);
      }
      if (fixture.id === 'gesture-same-root-discrete') {
        assert.deepEqual(final.walks[0].log, ['r1:mounted:discrete', 'r1:gesture:discrete']);
      }
      assert.equal((await checkScheduleTrace(fixture, trace)).accepted, true, fixture.id);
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
