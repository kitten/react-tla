import assert from 'node:assert/strict';

// Check the fixture program before comparing runs or reducing words to a TLA+ set.
// A schedule lost in every build cannot be detected by comparing those builds.
export function checkWireCapture(capture, target, mode, order) {
  assert.equal(capture.target, target);
  assert.equal(capture.mode, mode);
  assert.deepEqual(capture.authored, ['$🍐', 'left', '$right']);
  const live = order === 'forward' ? ['live-root-left-right', [0, 1, 2]] : ['live-root-right-left', [0, 2, 1]];
  const schedules = [live, ['root-right-left', [0, 2, 1]], ['right-root-left', [2, 0, 1]]];
  assert.deepEqual(capture.observations.map(o => o.name), schedules.map(([name]) => name));
  for (const [index, { name, steps }] of capture.observations.entries()) {
    const expected = [['root', 0]];
    for (const slot of schedules[index][1]) {
      expected.push(['fragment', slot], ['fragment', slot], ['fragment', slot], ['feed', slot]);
      if (slot === 0) expected.push(['demand', 1], ['demand', 2]);
    }
    expected.push(['end', 0]);
    assert.deepEqual(steps.map(s => [s.kind, s.slot]), expected, name);
    for (const step of steps) {
      assert.equal(typeof step.closed, 'boolean', name);
      assert.equal(step.branches.length, 2, name);
      if (target === 'pin') assert.equal(step.stages.length, 3, name);
    }
  }
}

const event = (kind, slot = 0, value = '') => ({ kind, slot, value });
const serverNames = ['plain-late-pipe', 'retry-same-slot', 'out-of-order-settle', 'abort-pending'];

export function checkServerCapture(cases, target, mode) {
  assert.deepEqual(cases.map(c => c.name), serverNames);
  const root = [event('value', 0, 'root'), event('emit', 0, 'root')];
  const reserved = [event('reserve', 1), event('reserve', 2), ...root];
  const end = event('end');
  const plain = [...root, end];
  const rejection = [event('error', 2, 'err'), event('emit', 2, 'err')];
  const success = [event('value', 1, 'done'), event('emit', 1, 'done')];
  // Both pending children must be cancelled. Their aliases use delivery order.
  const aliases = cases[3].word.slice(5, 7);
  assert.deepEqual([...aliases].sort((a, b) => a.slot - b.slot), [event('emit', 1), event('emit', 2)]);
  const aborted = [...reserved, event('abort'), ...aliases, end];
  const words = [plain, plain, [...reserved, ...rejection, ...success, end], aborted];
  const retry = [event('suspend'), event('ping'), event('attempt')];
  const work = [
    [event('attempt'), ...plain],
    [event('attempt'), ...retry, ...retry, ...plain],
    [event('attempt'), ...reserved, ...rejection, event('ping', 1), event('attempt', 1), ...success, end],
    [event('attempt'), ...aborted],
  ];
  for (const [i, fixture] of cases.entries()) {
    assert.equal(fixture.target, target);
    assert.equal(fixture.mode, mode);
    assert.deepEqual(fixture.word, words[i], fixture.name);
    assert.deepEqual(fixture.work, target === 'pin' ? work[i] : [], fixture.name);
  }
}
