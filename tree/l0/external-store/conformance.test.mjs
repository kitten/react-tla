import { expect, test } from 'vitest';
import { checkObservations } from './conformance.mjs';

test('imported review accepts a caller-sized sample set outside the standalone alphabet', () => {
  const samples = [
    { before: 'left', current: 'left' },
    { before: 'middle', current: 'middle' },
    { before: 'right', current: 'throws' },
  ];
  const event = { kind: 'review', samples, retry: true };
  expect(() => checkObservations([event])).not.toThrow();
  expect(() => checkObservations([{ ...event, retry: false }])).toThrow('Invariant Agrees is violated');
});
