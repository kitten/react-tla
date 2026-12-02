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
  expect(assess([{ ...failure, status: 'PASS' }]).unused[0]).toMatch(/^R-011:/);
  expect(() => assess([failure], [{ ...entry, scope: undefined }])).toThrow(/requires a scoped list/);
});

test('only a declared, actually absent source capability permits a skip', async () => {
  const { gestureEntry, gestureSkipReason } = await import('./capabilities.mjs');
  const { evaluateAllowList } = await import('./allowed.mjs');
  const skipped = { id: 'root-schedule/gesture-schedules-task/release/development/mutation',
    status: 'SKIP', source: 'release', mode: 'development', hostMode: 'mutation',
    capability: gestureEntry, reason: gestureSkipReason };
  const assess = (check, hasEntry) => evaluateAllowList([check], [], new Set(), { hasEntry });
  expect(assess(skipped, () => false).unexpected).toEqual([]);
  expect(assess(skipped, () => true).unexpected).toEqual([skipped.id]);
  expect(assess({ ...skipped, capability: undefined }, () => false).unexpected).toEqual([skipped.id]);
  const main = { ...skipped, source: 'main', id: skipped.id.replace('/release/', '/main/') };
  expect(assess(main, () => true).unexpected).toEqual([main.id]);
});

test('full grading reports malformed allow-list ids even when no check uses them', async () => {
  const { evaluateAllowList } = await import('./allowed.mjs');
  const variant = { source: 'main', mode: 'development', hostMode: 'mutation' };
  const id = 'scheduler/expiry/main/develoment/mutation';
  const entries = [{ id, reason: 'Known exception', citation: 'R-021' }];
  const grade = (complete) => evaluateAllowList([], entries, new Set(['R-021']), {
    variants: [variant], complete,
  });
  expect(grade(true)).toEqual({ unexpected: [`malformed-allow-list/${id}`], unused: [] });
  expect(grade(false)).toEqual({ unexpected: [], unused: [] });
});
