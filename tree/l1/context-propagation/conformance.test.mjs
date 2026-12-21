import { expect, test } from 'vitest';
import { run } from '../../../kit/replay/run.mjs';
import { cases, fixture, project } from './conformance.mjs';

test('context propagation requires changed reader evidence from the current attempt', async () => {
  const scenario = cases.find(({ id }) => id === 'resume-through-stable-provider');
  const steps = fixture(scenario);
  const { trace } = await run({ source: 'release', mode: 'production', hostMode: 'mutation',
    leaf: 'context-propagation', fixture: { steps } });
  const events = trace.filter(e => e.event === 'host:context-propagation').map(e => ({ ...e, data: JSON.parse(e.data) }));
  project(scenario, steps, events);
  const i = events.findLastIndex(e => e.op === 'read');
  const read = events[i];
  for (const wrong of [events.toSpliced(i, 1), events.with(i, { ...read, data: { id: 4, version: 0 } }),
    events.toSpliced(i, 0, read), events.toSpliced(i, 2, events[i + 1], read), [...events, { ...read, step: 5 }]]) {
    expect(() => project(scenario, steps, wrong)).toThrow();
  }
});
