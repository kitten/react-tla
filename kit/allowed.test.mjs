import { expect, test } from 'vitest';
import { evaluateGate } from './allowed.mjs';

test('the known adjustment finding is the only allowed failure', async () => {
  const id = 'update-queue/retain-render-adjustments/main/production/mutation';
  const { unexpected } = await evaluateGate([
    { id, status: 'FAIL', ruling: 'R-002' },
    { id, status: 'FAIL', ruling: 'R-001' },
    { id, status: 'FAIL' },
    { id: 'update-queue/rebase/main/production/mutation', status: 'FAIL' },
    { id: 'report-only', status: 'INFO' },
  ]);
  expect(unexpected).toEqual([id, id, 'update-queue/rebase/main/production/mutation']);
});

test('generated failures require a class allow-list entry', async () => {
  const id = 'update-queue/generated/main/production/mutation';
  const { unexpected } = await evaluateGate([
    { id, status: 'FAIL', counterexamples: [{ sequence: ['urgent'] }] },
    { id, status: 'FAIL', counterexamples: [{ ruling: 'R-002' }] },
  ]);
  expect(unexpected).toEqual([id, id]);
});
