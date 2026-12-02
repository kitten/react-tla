import { expect, test } from 'vitest';
import { run } from './run.mjs';

test.each(['development', 'production'])('captures a release empty mount in %s', async (mode) => {
  const result = await run({ source: 'release', mode, hostMode: 'mutation' });
  expect(result).toEqual({
    version: '19.3.1',
    trace: [
      { event: 'host:commit-start', seq: 0 },
      { event: 'host:commit-phase', seq: 1, phase: 'prepare' },
      { event: 'host:commit-phase', seq: 2, phase: 'reset' },
      { event: 'host:commit-end', seq: 3, childCount: 0 },
    ],
  });
});
