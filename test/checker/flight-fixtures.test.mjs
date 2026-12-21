import { expect, test } from 'vitest';
import { checkWireCapture } from '../../src/flight/shared/replay-fixtures.mjs';

function wireCapture() {
  const step = (kind, slot) => ({ kind, slot, closed: kind === 'end', branches: [{}, {}], stages: [0, 0, 0] });
  const row = slot => [...Array.from({ length: 3 }, () => step('fragment', slot)), step('feed', slot)];
  const root = () => [...row(0), step('demand', 1), step('demand', 2)];
  const read = step('root', 0);
  const end = step('end', 0);
  return {
    target: 'pin', mode: 'production', authored: ['$🍐', 'left', '$right'],
    observations: [
      { name: 'live-root-left-right', steps: [read, ...root(), ...row(1), ...row(2), end] },
      { name: 'root-right-left', steps: [read, ...root(), ...row(2), ...row(1), end] },
      { name: 'right-root-left', steps: [read, ...row(2), ...root(), ...row(1), end] },
    ],
  };
}

test('wire replay requires both buffered schedules and all three fragments for each row', () => {
  const check = capture => checkWireCapture(capture, 'pin', 'production', 'forward');
  check(wireCapture());
  expect(() => checkWireCapture(wireCapture(), 'pin', 'production', 'reverse')).toThrow();
  for (const change of [
    rows => rows.splice(1),
    rows => { rows[2].steps = rows[1].steps; },
    rows => rows[1].steps.splice(2, 1),
    rows => { rows[2].steps[1].slot = 1; },
    rows => { rows[0].steps[0].closed = 0; },
    rows => { rows[1].steps[1].stages.pop(); },
  ]) {
    const capture = wireCapture();
    change(capture.observations);
    expect(() => check(capture)).toThrow();
  }
});
