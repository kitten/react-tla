import assert from 'node:assert/strict';
import { fixtures } from './drive.mjs';
import { expect, test } from 'vitest';
import { sequences } from '../../../kit/replay/explore.mjs';
import { verifyDisabledWords } from '../../../kit/replay/word-guards.mjs';
import { checkFixture } from './checks.mjs';
import { observesFourthRegistration, refAlphabet, refObservations, refWordBound, refWordCase } from './generated.mjs';

test('classifies every bounded ref word and proves the invalid cases disabled', async () => {
  const words = [...sequences(refWordBound, refAlphabet)].filter((word) => word.length > 0);
  const classified = words.map((word) => ({ word, ...refWordCase(word) }));
  const select = (status) => classified.filter((entry) => entry.status === status).map(({ word }) => word);
  assert.equal(select('runnable').length, 53);
  assert.deepEqual(select('outside'), [['mount', 'handle', 'update', 'update']]);
  const invalid = select('invalid');
  assert.equal(invalid.length, 286);
  const verify = (words) => verifyDisabledWords('refs', 'Refs', 'GeneratedRefsInput', words);
  await verify(invalid);
  for (const word of [
    ['unmount'],
    ['mount', 'update', 'handle'],
    ['mount', 'handle', 'handle'],
  ]) {
    assert.equal(refWordCase(word).status, 'runnable');
    await assert.rejects(verify([word]), /invalid-word check: invariant-violation/);
  }
});

test('checks a detached unmount and a handle update without a live imperative ref', () => {
  const mount = { op: 'mount', kind: 'imperative', attached: true, held: 'h1',
    cleanup: true, registered: 1, ran: 0 };
  const retarget = { op: 'retarget', kind: 'callback', attached: true, held: 'instance',
    cleanup: true, registered: 2, ran: 1 };
  const handle = { ...retarget, op: 'replaceHandle', handle: 'h2' };
  const steps = [{ op: 'unmount' }, mount, retarget, handle];
  assert.equal(checkFixture(steps).accepted, true);
  assert.equal(checkFixture([...steps.slice(0, -1), { ...handle, ran: 2 }]).accepted, false);
});

test('ref replay binds a legal callback snapshot to the requested kind', () => {
  const callback = { event: 'host:ref-commit', attached: true, kind: 'callback', held: 'instance',
    cleanup: true, registered: 1, ran: 0 };
  const { fixture } = refWordCase(['mount']);
  expect(() => refObservations(fixture.steps, [callback])).toThrow('kind');
  const { steps } = fixtures.find(({ id }) => id === 'happy-path');
  const object = { ...callback, kind: 'object', cleanup: false, registered: 0 };
  expect(refObservations(steps, [object])).toEqual(steps);
  expect(() => refObservations(steps, [{ ...object, held: 'clear' }])).toThrow('held');
  expect(() => refObservations(steps, [])).toThrow('length');
});

test('the outside word must observe a fourth registration after the third cleanup', () => {
  const model = ['h1', 'h2', 'instance', 'instance'].map((held, i) => ({
    held, attached: true, cleanup: true, kind: i < 2 ? 'imperative' : 'callback', registered: i + 1, ran: i,
  }));
  expect(observesFourthRegistration(model)).toBe(true);
  for (const patch of [{ registered: '4' }, { registered: 5 }, { ran: 2 }, { held: 'clear' }]) {
    expect(observesFourthRegistration(model.with(-1, { ...model.at(-1), ...patch }))).toBe(false);
  }
  expect(observesFourthRegistration(model.with(0, model.at(-1)))).toBe(false);
});
