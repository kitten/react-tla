import { expect, test } from 'vitest';
import { checkCommitTrace } from '../tree/l0/commit-phase/host-trace.mjs';

const commit = ['prepare', 'snapshot', 'mutation', 'reset', 'layout', 'passive'];

test('the model accepts a host commit and rejects mutation before prepare', () => {
  expect(checkCommitTrace(commit).accepted).toBe(true);
  expect(checkCommitTrace(['mutation', 'prepare', 'snapshot', 'reset', 'layout', 'passive']).accepted).toBe(false);
});
