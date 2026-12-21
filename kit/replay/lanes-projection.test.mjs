import { expect, test } from 'vitest';
import { deferredClassCount, observeLanes } from '../../tree/l0/lanes/checks.mjs';

test('only demand above the checked deferred-class count is outside', () => {
  const pending = (count) => ((1 << count) - 1) << 8;
  const trace = (count) => [{ event: 'host:lane-claim', lane: 1 << 8, pending: pending(count) }];
  expect(observeLanes(trace(deferredClassCount)).outside).toBe(false);
  expect(observeLanes(trace(deferredClassCount + 1)).outside).toBe(true);
  expect(() => observeLanes([{ event: 'host:lane-claim', lane: 32 }])).toThrow(/Unexpected lane/);
});

test('a word with no generated lane actions is model stutter, not invalid', () => {
  expect(observeLanes([])).toEqual({ steps: [], outside: false, stutter: true });
});

test('lane masks cannot wrap to a valid pending set during projection', () => {
  for (const pending of [2 ** 32 + 256, -1, 256.5, '256']) {
    expect(() => observeLanes([{ event: 'host:lane-claim', lane: 256, pending }])).toThrow('Invalid lane mask');
  }
});
