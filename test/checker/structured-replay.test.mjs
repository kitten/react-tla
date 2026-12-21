import {expect, test, vi} from 'vitest';
import {gradeConcurrentUpdates} from '../../tree/l1/concurrent-updates/conformance.mjs';
import {gradeCycle} from '../../tree/l1/render-commit/conformance.mjs';
import {gradeEffectsRefs} from '../../tree/l1/effects-refs/conformance.mjs';

// Keep the real checker verdict, but lose the last frame of its evidence.
vi.mock('../../src/models/engine/model-check.mjs', async importOriginal => {
  const {check} = await importOriginal();
  return {check: async options => {
    const result = await check(options);
    if (result.violation?.name === 'NeverAccepted') result.violation.trace.pop();
    return result;
  }};
});

for (const grade of [gradeConcurrentUpdates, gradeCycle, gradeEffectsRefs]) {
  test(grade.name + ' rejects an early NeverAccepted endpoint', async () => {
    const rows = await grade({source: 'release', mode: 'development', hostMode: 'mutation'});
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.status, row.id).toBe('FAIL');
      expect(row.finding, row.id).toMatch(/Incomplete acceptance trace/);
    }
  }, 30000);
}
