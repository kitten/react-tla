import { expect, test } from 'vitest';
import { schedulerGrammar, verifySchedulerDisabledWords } from './generated.mjs';

test('a cancel without a scheduled handle must not be a no-op', async () => {
  const invalid = [['cancel'], ['advance', 'cancel', 'schedule']];
  const validNoOps = [
    ['schedule', 'cancel', 'cancel'],
    ['schedule', 'advance', 'yield-now', 'cancel'],
  ];
  expect(invalid.map(schedulerGrammar)).toEqual([false, false]);
  expect(validNoOps.map(schedulerGrammar)).toEqual([true, true]);
  await expect(verifySchedulerDisabledWords(invalid)).resolves.toBeUndefined();
  for (const word of validNoOps) {
    await expect(verifySchedulerDisabledWords([word]))
      .rejects.toThrow(/invariant-violation NoInvalidWordCompletes/);
  }
});
