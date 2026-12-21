import { expect, test } from 'vitest';
import { checkServerCapture, checkWireCapture } from '../../src/flight/shared/replay-fixtures.mjs';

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

function serverCapture() {
  const root = [['value', 0, 'root'], ['emit', 0, 'root']];
  const reserve = [['reserve', 1], ['reserve', 2]];
  const retried = [['suspend'], ['ping'], ['attempt']];
  const scenario = (name, operations) => {
    const work = [['attempt'], ...operations, ['end']].map(([kind, slot = 0, value = '']) => ({ kind, slot, value }));
    const word = work.filter(e => !['suspend', 'ping', 'attempt'].includes(e.kind));
    return { name, target: 'pin', mode: 'development', word, work };
  };
  return [
    scenario('plain-late-pipe', root),
    scenario('retry-same-slot', [...retried, ...retried, ...root]),
    scenario('out-of-order-settle', [...reserve, ...root, ['error', 2, 'err'], ['emit', 2, 'err'],
      ['ping', 1], ['attempt', 1], ['value', 1, 'done'], ['emit', 1, 'done']]),
    scenario('abort-pending', [...reserve, ...root, ['abort'], ['emit', 1], ['emit', 2]]),
  ];
}

test('server replay binds each public word and retry schedule to the named fixture', () => {
  const check = capture => checkServerCapture(capture, 'pin', 'development');
  check(serverCapture());
  for (const change of [
    rows => { rows[1].work = rows[0].work; },
    rows => rows[1].work.splice(1, 3),
    rows => { rows[2].work = rows[3].work; },
    rows => { rows[2].word = rows[3].word; },
    rows => { rows[3].word[6].slot = 1; },
    rows => { rows[0].mode = 'production'; },
  ]) {
    const capture = serverCapture();
    change(capture);
    expect(() => check(capture)).toThrow();
  }
});
