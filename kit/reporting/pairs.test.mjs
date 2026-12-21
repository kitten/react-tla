import { expect, test, vi } from 'vitest';
import { checkQueueCases } from '../replay/explore.mjs';
import * as workers from '../replay/run.mjs';
import { matchesScheduledPair, runPair } from './pairs.mjs';
import { gradePair } from './report.mjs';
import { fixtures as schedulerFixtures } from '../../tree/l0/scheduler/drive.mjs';

test.each(['production', 'development'])('scheduler grades both builds with NODE_ENV=%s in the caller', async ambient => {
  const mode = ambient === 'production' ? 'development' : 'production';
  const options = { mode, hostMode: 'mutation', sources: ['main', 'release'], leaves: ['scheduler'] };
  vi.stubEnv('NODE_ENV', ambient);
  try {
    const groups = await runPair(options);
    expect(groups).toEqual(await gradePair(options));
    expect(groups).toHaveLength(2);
    groups.forEach((rows, index) => {
      expect(rows).toHaveLength(schedulerFixtures.length + 1);
      for (const row of rows) expect(row).toMatchObject({ source: options.sources[index], mode, status: 'PASS' });
    });
    expect(process.env.NODE_ENV).toBe(ambient);
  } finally {
    vi.unstubAllEnvs();
  }
});

test('queue execution consumes every submitted word and position in order', () => {
  const inputs = [null, 0, 3].map(position => ({ position, sequence: position === null ? [] : ['transition-a'] }));
  const results = inputs.map(input => ({ ...input, observedCalculations: 2, publications: [''], accepted: true }));
  checkQueueCases(inputs, structuredClone(results));
  const sparse = ['', '1'];
  delete sparse[1];
  for (const altered of [
    results.with(1, { ...results[1], publications: structuredClone(sparse) }),
    results.slice(1), results.toReversed(), results.with(2, results[1]),
    results.with(1, { ...results[1], sequence: ['transition-b'] }),
    results.with(1, { ...results[1], observedCalculations: -1 }),
    results.with(1, { ...results[1], accepted: 'false' }),
    results.with(1, { ...results[1], publications: [] }),
    results.with(1, { ...results[1], publications: ['wrong'] }),
    results.with(1, { ...results[1], finding: 'checker failed' }),
  ]) expect(() => checkQueueCases(inputs, altered)).toThrow(/generated queue execution/);
});

test('scheduled totals require the original measurements even for main alone', async () => {
  const row = { id: 'update-queue/generated/main/development/mutation', observedCalculations: 42,
    counterexamples: [{ position: 0, publications: ['', '1'] }] };
  const worker = vi.spyOn(workers, 'runWorker').mockResolvedValue([[row]]);
  try {
    await runPair({ scheduled: true });
    expect(matchesScheduledPair(row)).toBe(true);
    expect(matchesScheduledPair(structuredClone(row))).toBe(false);
    row.counterexamples[0].replays = [];
    expect(matchesScheduledPair(row)).toBe(true);
    row.observedCalculations++;
    expect(matchesScheduledPair(row)).toBe(false);
    row.observedCalculations--;
    row.counterexamples[0].publications.pop();
    expect(matchesScheduledPair(row)).toBe(false);
  } finally {
    worker.mockRestore();
  }
});
