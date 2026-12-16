import { expect, test } from 'vitest';
import { verifyDisabledWords } from './word-guards.mjs';

test('an excluded root-schedule word must be disabled by the scheduling actions', async () => {
  const verify = (words) => verifyDisabledWords('root-schedule', 'RootSchedule', 'GeneratedScheduleInput', words);
  await expect(verify([[], ['flush'], ['schedule', 'continue']])).resolves.toBeUndefined();
  await expect(verify([['transition', 'flush', 'continue']])).rejects.toThrow(/invalid-word check: invariant-violation/);
});

test('an excluded ref word must be disabled by the ref actions', async () => {
  const verify = (words) => verifyDisabledWords('refs', 'Refs', 'GeneratedRefsInput', words);
  await expect(verify([['update'], ['mount', 'mount'], ['handle']])).resolves.toBeUndefined();
  await expect(verify([['unmount']])).rejects.toThrow(/invalid-word check: invariant-violation/);
  await expect(verify([['mount', 'update', 'handle']])).rejects.toThrow(/invalid-word check: invariant-violation/);
  await expect(verify([['mount', 'handle', 'handle']])).rejects.toThrow(/invalid-word check: invariant-violation/);
});
