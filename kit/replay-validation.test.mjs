import { expect, test } from 'vitest';
import { checkTraceCursor } from './replay-validation.mjs';

function witness(positions) {
  return { status: 'invariant-violation', violation: {
    name: 'NeverAccepted', trace: positions.map(cursor => ({ state: { cursor, pos: cursor } })),
  } };
}

test('a structured acceptance witness consumes each supplied row and stops at its own endpoint', () => {
  checkTraceCursor(witness([0]), { rows: 0, start: 0 });
  checkTraceCursor(witness([1, 2, 3]), { rows: 2, cursor: 'pos' });
  checkTraceCursor(witness([0, 0, 1, 1, 2]), { rows: 2, start: 0, hidden: true });
  for (const positions of [[], [0, 1, 2], [1], [1, 2], [1, 3], [1, 1, 2, 3], [1, 2, 3, 4]]) {
    expect(() => checkTraceCursor(witness(positions), { rows: 2 })).toThrow(/acceptance trace/);
  }
  for (const positions of [[1, 2, 2], [1, 1, 3], [1, 2, 1, 2, 3], [1, 2, 3, 3], [1, '2', 3]]) {
    expect(() => checkTraceCursor(witness(positions), { rows: 2, hidden: true })).toThrow(/acceptance trace/);
  }
  const wrong = witness([1, 2]);
  wrong.violation.name = 'WellTyped';
  expect(() => checkTraceCursor(wrong, { rows: 1 })).toThrow(/acceptance trace/);
});
