import {test, expect} from 'vitest';
import {captureOutcomes} from '../../../kit/capture-outcomes.mjs';
import {replaySuspenseOutcomes} from '../../../kit/outcome-replay.mjs';

for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(source + ' promise outcomes in %s', async mode => {
    const rows = await captureOutcomes(source, mode);
    expect(rows.map(row => row.expected)).toEqual([0, false, '', null, 'ready', 'failed']);
    expect(await replaySuspenseOutcomes(rows)).toMatchObject({pass: true, checked: 6});
    for (const [index, row] of rows.entries()) {
      expect(row.rows[0].view).toBe('fallback');
      for (const fault of [{view: 'fallback'}, {boundary: !row.boundary}, {payload: String(row.expected) + '!'}]) {
        expect(await replaySuspenseOutcomes(rows.with(index, {...row, ...fault})))
          .toMatchObject({pass: false, index, rule: '0446#b1'});
      }
    }
  });
}

test('suspense replay distinguishes a falsy value from its printed form and refuses empty evidence', async () => {
  await expect(replaySuspenseOutcomes([])).rejects.toThrow(/settled/);
  const observation = {outcome: 'fulfilled', expected: false, payload: 'false', view: 'content', boundary: false};
  expect((await replaySuspenseOutcomes([observation])).pass).toBe(false);
  await expect(replaySuspenseOutcomes([{...observation, payload: undefined}])).rejects.toThrow(/payload/);
});
