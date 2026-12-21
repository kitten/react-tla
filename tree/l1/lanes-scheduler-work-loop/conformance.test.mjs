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
