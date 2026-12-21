import { expect, test } from 'vitest';
import { fixtures } from './drive.mjs';
import { refObservations, refWordCase } from './generated.mjs';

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
