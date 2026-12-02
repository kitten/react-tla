import { expect, test } from 'vitest';
import { checkCommitTrace } from '../tree/l0/commit-phase/host-trace.mjs';

const commit = ['prepare', 'snapshot', 'mutation', 'reset', 'layout', 'passive'];

test('the model accepts a host commit and rejects mutation before prepare', async () => {
  expect((await checkCommitTrace(commit)).accepted).toBe(true);
  expect((await checkCommitTrace(['mutation', 'prepare', 'snapshot', 'reset', 'layout', 'passive'])).accepted).toBe(false);
});

test('a commit requires an observed completion unless an earlier endpoint is explicit', async () => {
  expect((await checkCommitTrace([])).accepted).toBe(false);
  expect((await checkCommitTrace(['prepare'])).accepted).toBe(false);
  expect((await checkCommitTrace(commit.slice(0, -1))).accepted).toBe(false);
  expect((await checkCommitTrace(commit.slice(0, -1), { endAt: 'layout' })).accepted).toBe(true);
});
