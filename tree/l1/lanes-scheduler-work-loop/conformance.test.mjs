import { expect, test } from 'vitest';
import { run } from '../../../kit/replay/run.mjs';
import { cases, project, stepsFor } from './conformance.mjs';
import { makeStarvationFixture } from './drive.mjs';

test('a blocked counter must render before and after its wait', async () => {
  const scenario = cases.find(({ kind }) => kind === 'blocked');
  const steps = stepsFor(scenario);
  const { trace } = await run({ source: 'release', mode: 'production', hostMode: 'mutation',
    leaf: 'lanes-scheduler-work-loop', fixture: { steps } });
  project(scenario, steps, trace);
  for (const step of [3, steps.length]) {
    const i = trace.findIndex(e => e.event === 'host:starvation' && e.op === 'view' && e.step === step);
    const data = JSON.stringify({ ...JSON.parse(trace[i].data), renders: [] });
    expect(() => project(scenario, steps, trace.with(i, { ...trace[i], data }))).toThrow('Unexpected renders');
  }
  expect(() => project(scenario, steps, [...trace, ...trace])).toThrow();
});

test('an acknowledged advance must move the mock clock by the requested time', () => {
  const scheduler = { unstable_now: () => 0, unstable_clearLog() {}, unstable_advanceTime() {} };
  const driver = makeStarvationFixture({ react: {}, scheduler }, { setCommitObserver() {} }, {}, () => {});
  expect(() => driver.step({ op: 'advance', ms: 10000 })).toThrow('clock advance');
});

// @ref LLP 0013#b9
for (const source of ['main', 'release']) for (const mode of ['development', 'production']) {
  for (const hostMode of ['mutation', 'persistence']) {
    test(`a replacement task retains transition age (${source}, ${mode}, ${hostMode})`, async () => {
      for (const ms of [4999, 5000]) {
        const steps = ['mount', 'offer', 'advance', 'boost', 'paint', 'slice', 'drain']
          .map(op => ({ op, kind: 'transition', ...(op === 'advance' ? { ms } : {}) }));
        const { trace } = await run({ source, mode, hostMode, leaf: 'lanes-scheduler-work-loop', fixture: { steps } });
        const { observations } = project({ kind: 'transition', commits: [1, 5, ms === 5000 ? 6 : 7] }, steps, trace);
        if (source === 'main') {
          const lane = observations[1].view.data.pending;
          const paint = observations[4].view.data;
          expect(lane).toBeGreaterThan(0);
          expect(paint.pending).toBe(lane);
          expect(paint.expired).toBe(ms === 5000 ? lane : 0);
          const { start, view } = observations[5];
          expect(trace.filter(e => e.event === 'react:render-start' && e.seq > start.seq && e.seq < view.seq))
            .toEqual([expect.objectContaining({ lanes: lane, forceSync: false })]);
        }
      }
    });
  }
}
