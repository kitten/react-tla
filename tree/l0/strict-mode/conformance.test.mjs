import { expect, test } from 'vitest';
import { run } from '../../../kit/replay/run.mjs';
import { checkOffers, project } from './conformance.mjs';
import { fixtures } from './drive.mjs';

const value = 327;
const setup = Array.from({ length: 5 }, (_, i) => ['setup', ['layout', i]]);
const cleanup = setup.map(([, id]) => ['cleanup', id]);
const head = [['render', value], ['render', value], ['publish', value]];
const offer = trace => [true, true, 'mount', value, setup, [], trace];
const trace = [...head, ...setup, ...cleanup, ...setup];

test('a caller can offer a larger callback list and an unsampled value with zero explorer bounds', () => {
  expect(() => checkOffers([offer(trace)])).not.toThrow();
});

test('a cleanup after the final settled value cannot escape replay', async () => {
  const fixture = fixtures.find(({ id }) => id === 'strict-both');
  const variant = { source: 'release', mode: 'development', hostMode: 'mutation' };
  const { trace } = await run({ ...variant, leaf: 'strict-mode', fixture });
  const cleanup = trace.find(e => e.event === 'host:strict-mode' && e.op === 'cleanup');
  expect(project(fixture, trace, variant)).toHaveLength(fixture.steps.length);
  expect(() => project(fixture, [...trace, { ...cleanup, seq: trace.at(-1).seq + 1 }], variant))
    .toThrow(/outside a step window/);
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
