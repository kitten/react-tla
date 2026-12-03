// RR7 seam sweep. Vary the origin of the queued work, event/drain placement,
// the scheduler's stopping point, and one versus two prior ordinary commits.
const update = (lane, root = 'r1', text) => ({
  op: 'update', root, lane, ...(text === undefined ? {} : { text }),
});
const drain = { op: 'microtask' };
const flush = { op: 'flush' };
const stops = [
  ['one', { op: 'slice' }],
  ['paint', { op: 'slice', untilPaint: true }],
  ['full', flush],
];
const [ordinary, continuous, gesture, discrete, transition] =
  ['default', 'blocking', 'gesture', 'sync', 'concurrent'].map(lane => update(lane));
const transition2 = update('concurrent', 'r1', 'transition2');

export const neighbourhoodFixtures = [];
function add(id, steps) {
  neighbourhoodFixtures.push({
    id: `sweep-${id}`, gestureHost: true, gesture: steps.some(({ lane }) => lane === 'gesture'), steps,
  });
}

for (const [origin, initial] of [
  ['default-local', [ordinary, transition]],
  ['default-cross', [ordinary, update('concurrent', 'r2')]],
  ['discrete-local', [discrete, transition]],
]) {
  for (const [stop, window] of stops) {
    add(`${origin}-blocking-${stop}`, [
      ...initial, drain, continuous, drain, window, gesture, discrete,
      ...(origin === 'default-cross' ? [transition] : []),
      drain, flush,
    ]);
  }
}

for (const [stop, window] of stops) {
  add(`default-transition-${stop}`, [
    ordinary, transition, drain, window, gesture, discrete, transition2, drain, flush,
  ]);
}

for (const priority of [ordinary, continuous]) {
  for (const commits of [1, 2]) {
    const prefix = Array.from({ length: commits }, () => [gesture, priority, drain]).flat();
    for (const between of [false, true]) {
      add(`${priority.lane}-count-${commits}-${between ? 'drained' : 'queued'}`, [
        ...prefix, ...(between ? [flush] : []), transition, drain, flush,
      ]);
    }
  }
}

for (const task of [ordinary, continuous, transition]) {
  for (const [stop, window] of stops) {
    add(`tracked-${task.lane}-${stop}`, [task, drain, window]);
  }
}
