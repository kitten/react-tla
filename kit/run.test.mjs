import { expect, test } from 'vitest';
import { run, runWorker } from './run.mjs';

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

test('a dispatch worker keeps its first outcome and labels an exit without a result', async () => {
  const dispatch = code => runWorker('data:text/javascript,' + encodeURIComponent(code), 'Pair worker', 42);
  await expect(dispatch(`
    import { parentPort, workerData } from 'node:worker_threads';
    parentPort.postMessage([workerData, process.execArgv]);
    process.exit(7);
  `)).resolves.toEqual([42, []]);
  await expect(dispatch('throw new Error("worker failed")')).rejects.toThrow('worker failed');
  await expect(dispatch('process.exit(7)')).rejects.toThrow('Pair worker exited with status 7');
});
