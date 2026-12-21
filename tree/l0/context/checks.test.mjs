import { expect, test } from 'vitest';
import { matchesContextFixture } from './checks.mjs';
import { fixtures } from './drive.mjs';

test('a context replay must observe each offer and the resulting readings', () => {
  const { steps } = fixtures.find(({ id }) => id === 'happy-path');
  const arrange = { event: 'host:context-arrange', p1: 1, p2: 0 };
  const offer = { event: 'host:context-offer', fiber: 0, value: 1 };
  const commit = { event: 'host:context-commit', readings: [0, 1, 0] };
  const trace = [arrange, offer, commit, { ...offer, value: 2 }, { ...commit, readings: [0, 2, 0] }];
  expect(matchesContextFixture(steps, trace)).toBe(true);
  for (const wrong of [[], trace.with(0, { ...arrange, p2: 1 }), trace.with(3, offer),
    trace.with(4, commit), trace.with(4, { ...commit, readings: [0, 2] })]) {
    expect(matchesContextFixture(steps, wrong)).toBe(false);
  }
});
