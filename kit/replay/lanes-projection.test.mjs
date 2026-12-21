import { expect, test } from 'vitest';
import { checkLaneInputs, deferredClassCount, observeLanes } from '../../tree/l0/lanes/checks.mjs';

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

test('a lane stutter still records the requested seek, ping and clock', () => {
  const snapshot = { pending: 0, suspended: 0, pinged: 0, expired: 0, entangled: 0 };
  const drain = { event: 'host:lane-drain', ...snapshot };
  const seek = { event: 'host:lane-seek', position: 2 };
  const ping = { event: 'host:lane-pinged', ...snapshot };
  const clock = { event: 'host:lane-clock', ...snapshot, advanced: 5000 };
  const steps = [{ op: 'seek', position: 2 }, { op: 'ping' }, { op: 'arm-expiration' }];
  checkLaneInputs(steps, [drain, seek, ping, clock]);
  for (const wrong of [[], [drain, seek, clock], [drain, seek, clock, ping], [drain, seek, ping, clock, clock],
    [drain, seek, ping, { ...clock, advanced: 0 }], [drain, { ...seek, position: 1 }, ping, clock]]) {
    expect(() => checkLaneInputs(steps, wrong)).toThrow();
  }
  const claim = { event: 'host:lane-claim', ...snapshot, kind: 'transition', lane: 256 };
  expect(() => checkLaneInputs([steps[0], { op: 'transition' }], [drain, seek, claim])).toThrow('seek');
});
