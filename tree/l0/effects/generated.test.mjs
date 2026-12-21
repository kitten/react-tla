import { expect, test } from 'vitest';
import { fixtures } from './drive.mjs';
import { checkEffectsReplay, matchesEffectFixture, prepareEffectsReplay } from './generated.mjs';

const arrange = { event: 'host:effects-arrange', k0: 'layout', k1: 'none', k2: 'none' };
const layout = { event: 'host:effects-layout', codes: [4, 0, 0, 0, 0, 0] };
const passive = { event: 'host:effects-passive', codes: [0, 0, 0, 0, 0, 0] };

test('a named effect fixture needs the observed hooks and ordered lists', () => {
  const { steps } = fixtures.find(({ id }) => id === 'happy-path');
  expect(matchesEffectFixture(steps, [arrange, layout, passive])).toBe(true);
  for (const trace of [[], [arrange, passive, layout], [arrange, { ...layout, codes: passive.codes }, passive],
    [arrange, layout, { ...passive, codes: layout.codes }]]) {
    expect(matchesEffectFixture(steps, trace)).toBe(false);
  }
});

test('idle effect words still need the requested arrangement', () => {
  const fixture = prepareEffectsReplay(['flush']);
  const expected = { ...arrange, k1: 'layout', k2: 'passive' };
  expect(checkEffectsReplay(fixture, [expected, passive]).accepted).toBe(true);
  expect(checkEffectsReplay(fixture, [arrange, passive]).accepted).toBe(false);
});
