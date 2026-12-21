import { expect, test } from 'vitest';
import { run } from '../../../kit/replay/run.mjs';
import { fixtures, gradeSuspenseTransitions, project, replay } from './conformance.mjs';

test('urgent-over-preview replays the hidden primary and rejects altered publications', async () => {
  const rows = await gradeSuspenseTransitions({ source: 'release', mode: 'development', hostMode: 'mutation' });
  const row = rows.find(({ id }) => id.includes('/urgent-over-preview/'));
  expect(row.status, row.finding).toBe('PASS');
  const { steps } = row.observed;
  const preview = steps.findIndex(step => step.view === 'content' && step.pending);
  const fallback = steps.findIndex(step => step.view === 'fallback');
  expect(steps[fallback]).toEqual({ ...steps[preview], view: 'fallback', pending: true, input: 1 });
  for (const damaged of [
    steps.with(fallback, { ...steps[fallback], pending: false, input: 3 }),
    steps.with(fallback, { ...steps[fallback], value: 3 }),
    steps.with(preview, { ...steps[preview], view: 'fallback' }),
  ]) {
    expect(() => replay(damaged, { environment: true })).toThrow('SuspenseTransitionsEnvironment rejected the observed word');
  }
});

test.each(['transition', 'urgent-over-preview'])('%s consumes its quiet checkpoints in input order', async kind => {
  const ops = fixtures[kind].split(' ');
  const { trace } = await run({ source: 'release', mode: 'production', hostMode: 'mutation',
    leaf: 'suspense-transitions', fixture: { steps: ops.map(op => ({ op, kind })) } });
  const events = trace.filter(e => e.event === 'host:suspense').map(e => ({ ...e, data: JSON.parse(e.payload) }));
  project(kind, ops, events);
  const first = events.findIndex(e => e.op === 'view');
  const primary = { ...events[first].data[0] };
  delete primary.hidden;
  for (const wrong of [
    events.with(first, { ...events[first], data: [primary] }),
    events.toSpliced(first, 2, events[first + 1], events[first]),
    events.filter(e => e.op !== 'after-notify'),
    events.filter(e => e.op !== 'returned'),
    [{ step: 'unknown', op: 'throw', data: 'a' }, ...events],
  ]) expect(() => project(kind, ops, wrong)).toThrow();
});
