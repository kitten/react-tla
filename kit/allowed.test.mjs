import { expect, test } from 'vitest';
import { evaluateGate } from './allowed.mjs';

test('a run that did not include a check does not call its allow-list entry unused', async () => {
  const variant = { source: 'main', mode: 'development', hostMode: 'mutation' };
  const { unexpected } = await evaluateGate([], { variants: [variant] });
  expect(unexpected).toEqual([]);
});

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
    { id, status: 'FAIL', counterexamples: [{ sequence: ['urgent'], position: null }] },
    { id, status: 'FAIL', counterexamples: [{ ruling: 'R-002', sequence: ['urgent'], position: null }] },
  ]);
  expect(unexpected).toEqual([id, id]);
});

test('generated class requires its configuration, word and position, and stays used', async () => {
  const { evaluateAllowList } = await import('./allowed.mjs');
  const variant = { source: 'main', mode: 'production', hostMode: 'mutation' };
  const witness = { sequence: ['transition-a'], position: 9 };
  const entry = { id: 'R-011', citation: 'R-011', reason: 'Recorded difference',
    scope: [{ ...variant, witnesses: [witness] }] };
  const citations = new Set(['R-011']);
  const failure = { ...variant, id: 'update-queue/generated/main/production/mutation',
    status: 'FAIL', counterexamples: [{ ...witness, ruling: 'R-011' }] };
  const assess = (checks, allowed = [entry]) => evaluateAllowList(checks, allowed, citations, { variants: [variant] });
  expect(assess([failure]).unexpected).toEqual([]);
  expect(assess([{ ...failure, hostMode: 'persistence' }]).unexpected).toContain(failure.id);
  expect(assess([{ ...failure, counterexamples: [{ ...witness, position: 0, ruling: 'R-011' }] }]).unexpected).toContain(failure.id);
  expect(assess([{ ...failure, status: 'PASS' }]).unexpected[0]).toMatch(/^unused-allow-list\/R-011/);
  expect(() => assess([failure], [{ ...entry, scope: undefined }])).toThrow(/requires a scoped list/);
});
