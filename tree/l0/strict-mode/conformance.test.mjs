import { expect, test } from 'vitest';
import { checkOffers } from './conformance.mjs';

const value = 327;
const setup = Array.from({ length: 5 }, (_, i) => ['setup', ['layout', i]]);
const cleanup = setup.map(([, id]) => ['cleanup', id]);
const head = [['render', value], ['render', value], ['publish', value]];
const offer = trace => [true, true, 'mount', value, setup, [], trace];
const trace = [...head, ...setup, ...cleanup, ...setup];

test('a caller can offer a larger callback list and an unsampled value with zero explorer bounds', () => {
  expect(() => checkOffers([offer(trace)])).not.toThrow();
});

test('the replay rejects missing cleanup, lost render, and premature setup', () => {
  for (const damaged of [
    [...head, ...setup, ...setup],
    trace.slice(1),
    [...head.slice(0, 2), setup[0], head[2], ...trace.slice(4)],
  ]) {
    expect(() => checkOffers([offer(damaged)])).toThrow(/EachOffered is violated|invariant of EachOffered is equal to FALSE/);
  }
});
