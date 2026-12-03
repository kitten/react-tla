import { expect, test } from 'vitest';
import { checkObservations } from './conformance.mjs';

test('a caller can use a content identity outside the standalone alphabet', () => {
  const hidden = { view: 'fallback', identity: 17 };
  const visible = { view: 'content', identity: 17 };
  const events = [
    { kind: 'fallback', before: visible, after: hidden, ready: false, identity: 0 },
    { kind: 'settle', before: hidden, after: hidden, ready: false, identity: 0 },
    { kind: 'content', before: hidden, after: visible, ready: true, identity: 17 },
  ];
  expect(() => checkObservations(events)).not.toThrow();
  expect(() => checkObservations([...events.slice(0, 2), { ...events[2], ready: false }]))
    .toThrow('Invariant Agrees is violated');
});
