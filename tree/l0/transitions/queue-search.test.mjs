import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {observeJson} from '../../../kit/host-replay.mjs';
import {auditPublicBoundary} from '../../../src/contracts/public-contracts.mjs';

test('an ordered receipt and serial action observation give no joint scheduling credit', () => {
  const sample = fileURLToPath(new URL('./ActionQueueCheck.tla', import.meta.url));
  expect(auditPublicBoundary([sample])).toMatchObject({
    assumptions: ['TransitionsContract', 'UpdateQueueContract'],
    requiredPremises: [],
    notices: [{id: 'multiContractComposition', declared: false}],
  });
});

const script = fileURLToPath(new URL('./observe-action-queue.mjs', import.meta.url));
for (const source of ['main','release']) {
  test.each(['development','production'])(source + ' %s action cohorts, queue cuts and search', async mode => {
    const reports = await observeJson(script, [source, mode], mode);
    expect(reports.map(group => group.linked)).toEqual([false,true]);
    for (const {linked, rows} of reports) {
      expect(rows).toHaveLength(24);
      for (const row of rows) {
        expect(row.queue[1]).toEqual(row.arrival === 'before' ? [linked ? 3 : 2] : linked ? [1,2] : [1]);
        expect(row.frames.at(-1)[1]).toBe(['empty','failed'].includes(row.policy) ? 0 : linked ? 4 : 3);
        expect(row.frames.at(-1)[3]).toBe({empty:'',failed:'c',new:'c',return:'a'}[row.policy]);
      }
    }
  }, 30000);
}
