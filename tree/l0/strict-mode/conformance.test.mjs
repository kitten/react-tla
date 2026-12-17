import { expect, test } from 'vitest';
import { run } from '../../../kit/replay/run.mjs';
import { checkOffers, checkWindowOffers, project } from './conformance.mjs';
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

test('ordered window replay checks the reader, mount mode and publication before settling', () => {
  const mount = (reader, outcome, dev = true) => [
    dev, true, 'mount', value, setup, [], dev ? trace : [...head.slice(1), ...setup], [reader, outcome, 8],
  ];
  const update = n => [true, true, 'update', n, [], [], [['render', n], ['render', n], ['publish', n]]];
  const seen = mount('store', 'seen');
  expect(() => checkWindowOffers([seen, update(8)])).not.toThrow();
  expect(() => checkWindowOffers([mount('effect', 'seen'), update(8)])).not.toThrow();
  expect(() => checkWindowOffers([mount('effect', 'missed')])).not.toThrow();
  for (const damaged of [
    [mount('store', 'missed')],
    [seen],
    [seen, update(9)],
    [mount('effect', 'missed', false)],
  ]) {
    expect(() => checkWindowOffers(damaged)).toThrow(/Accepted is violated|invariant of Accepted is equal to FALSE/);
  }
});

test('window fixtures put the write after cleanup with no listener and only the store reader updates', async () => {
  const variant = { source: 'release', mode: 'development', hostMode: 'mutation' };
  for (const fixture of fixtures.filter(f => f.reader)) {
    const { trace } = await run({ ...variant, leaf: 'strict-mode', fixture });
    const [sample] = project(fixture, trace, variant);
    expect(sample.value).toBe(fixture.reader === 'store' ? 8 : 7);
    const write = trace.find(e => e.event === 'host:strict-mode' && e.op === 'write');
    write.payload = JSON.stringify([8, 1]);
    expect(() => project(fixture, trace, variant)).toThrow();
  }
});
