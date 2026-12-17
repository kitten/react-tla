import { expect, test } from 'vitest';
import { gradeSuspenseTransitions, replay } from './conformance.mjs';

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
