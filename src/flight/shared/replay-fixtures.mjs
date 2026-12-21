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
