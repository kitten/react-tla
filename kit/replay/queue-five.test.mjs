import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checkQueue, makeTraceChecker } from '../../tree/l0/update-queue/checks.mjs';
import { replay, wordKey } from './explore.mjs';

const cases = readFileSync(new URL('../../conformance/queue-five.tsv', import.meta.url), 'utf8')
  .trimEnd().split('\n').slice(1).flatMap(line => {
    const [shape, control, word, main, release, positions] = line.split('\t');
    return positions.split(',').map(Number).map(position => ({
      shape, control, sequence: word.split('/'), main: JSON.parse(main), release: JSON.parse(release), position,
    }));
  });

test('all retained five-operation discrepancies have one observation boundary', () => {
  const totals = {};
  for (const { shape, control, sequence, main, release } of cases) {
    expect(sequence).toHaveLength(5);
    expect(release.at(-1)).toBe(main.at(-1));
    totals[shape + '/' + control] = (totals[shape + '/' + control] ?? 0) + 1;
  }
  expect(new Set(cases.map(wordKey)).size).toBe(3247);
  expect(totals).toEqual({
    'same/limit': 600, 'trailing/queue': 748, 'trailing/lanes': 1802,
    'twice/lanes': 2, 'midcopy/lanes': 63, 'insert/lanes': 30, 'swap/lanes': 2,
  });
});

const sample = [...new Map(cases.map(row => [row.shape + row.control, row])).values()];

for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(source + ' %s queue replay counts actual calls', async mode => {
    const variant = { source, mode, hostMode: 'mutation' };
    const check = makeTraceChecker();
    const model = readFileSync(new URL('../../tree/l0/update-queue/TraceUpdateQueue.tla', import.meta.url), 'utf8');
    const capped = makeTraceChecker({source: model.replace('IF CallLimit = 0 THEN 1 ELSE CallLimit', '5')});
    let count = 0;
    for await (const row of replay(variant, sample, 1)) {
      count++;
      const result = await check(row.events, variant);
      expect(result.accepted, result.finding ?? wordKey(row)).toBe(true);
      expect(result.publications, wordKey(row)).toEqual(row[source]);
      if (row.control === 'limit') {
        expect(await capped(row.events, variant)).toMatchObject({accepted: false});
        expect(checkQueue(row.events, variant).accepted).toBe(true);
      }
    }
    expect(count).toBe(sample.length);
  });
}
