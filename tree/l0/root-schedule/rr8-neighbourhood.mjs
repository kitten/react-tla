// RR8 seam sweep, written as words. Letters are updates in one event:
// g gesture, d default, b continuous, s discrete, c transition on r1; upper
// case is r2. A space starts a new event, drained by a microtask. +1 is a
// one-yield Scheduler run, +P runs to the next paint, +F flushes. @r2 sets
// the step root, which the window replay does not read.
const lanes = { g: 'gesture', d: 'default', b: 'blocking', s: 'sync', c: 'concurrent' };

export function fromWord(id, word, sweep = 'rr8') {
  let transitions = 0;
  const steps = word.split(' ').flatMap((event) => {
    const match = /^([gdbscDBSC]*)(?:\+([1PF])(?:@(r[12]))?)?$/.exec(event);
    if (!match || !event) throw new Error(`Invalid root-schedule word: ${word}`);
    const [, updates, window, root = 'r1'] = match;
    const batch = [...updates].map((symbol) => {
      const lane = lanes[symbol.toLowerCase()];
      return {
        op: 'update', root: symbol === symbol.toLowerCase() ? 'r1' : 'r2', lane,
        ...(lane === 'concurrent' ? { text: `transition${transitions++}` } : {}),
      };
    });
    if (batch.length) batch.push({ op: 'microtask' });
    if (window === 'F') batch.push({ op: 'flush', root });
    if (window === '1' || window === 'P') batch.push({ op: 'slice', root, ...(window === 'P' ? { untilPaint: true } : {}) });
    return batch;
  });
  return { id: `${sweep}-${id}`, word, gestureHost: true, gesture: steps.some(({ lane }) => lane === 'gesture'), steps };
}

export const rr8Words = [
  // RR8-M1: a commit in another callback renders the gesture; r1's task restarts it.
  ['m1-cross', 'C gc+F'], ['m1-paint', 'c+P gc+F'],
  ['m1-together', 'gcC+F'], ['m1-r2-root', 'C g+F@r2'],
  ['m1-cross-yield', 'C gc+1'], ['m1-cross-paint', 'C gc+P'],
  ['m1-paint-yield', 'c+P gc+1'], ['m1-paint-paint', 'c+P gc+P'],
  // RR8-M2: a partial run gives an older idle detached callback its turn.
  ['m2-paint', 'gd C+P@r2 sc+F'], ['m2-yield', 'gd D+1@r2 sc+F'], ['m2-control', 'gd sc+F'],
  // RR8-M3: one yield of a detached callback on a suspended gesture root.
  ['m3-yield', 'gdc+1 s+F'], ['m3-control', 'gdc s+F'],
  ['m3-yield-yield', 'gdc+1 +1'], ['m3-paint', 'gdc+P'],
  // RR8-m1: a transition render in progress stays ahead of default work.
  ['m1-wip-yield', 'c+1 d+1'], ['m1-wip-flush', 'c+1 d+F'],
  ['m1-wip-control', 'c d+1'], ['m1-wip-continuous', 'c+1 b+1'], ['m1-wip-gesture', 'c+1 g+1'],
  // RR8-m2: tracked ordinary work on a gesture root, and idle or empty runs.
  ['m2-ordinary-flush', 'g d+F'], ['m2-gesture-yield', 'g+1'], ['m2-gesture-paint', 'g+P'],
  ['m2-idle-yield', 'gd+1'], ['m2-empty-sync', 's+1'], ['m2-empty', '+1'],
];

// The widened RR8 sweep: every word that the model at 7a16f99 did not
// accept on the pin. Families: a window on a gesture root, an event after
// a paint stop, equal-priority tasks on both roots, tracked ordinary work
// on a gesture root, idle or empty windows, and a transition render in
// progress. Each one replays in all four pinned variants.
export const rr8SweepWords = [
  'g+1 s+F', 'g+1 c+F', 'g+1 sc+F', 'g+1 +F', 'g+1 +1', 'g+P s+F', 'g+P +F', 'gd+1 s+F',
  'gd+1 c+F', 'gd+1 sc+F', 'gd+1 +F', 'gd+1 +1', 'gd+P', 'gd+P s+F', 'gd+P +F', 'gb+1',
  'gb+1 s+F', 'gb+1 c+F', 'gb+1 sc+F', 'gb+1 +F', 'gb+1 +1', 'gb+P', 'gb+P s+F', 'gb+P +F',
  'gc+1', 'gc+1 s+F', 'gc+1 c+F', 'gc+1 sc+F', 'gc+1 +F', 'gc+1 +1', 'gc+P', 'gc+P s+F',
  'gc+P +F', 'gdc+1', 'gdc+1 c+F', 'gdc+1 sc+F', 'gdc+1 +F', 'gdc+P s+F', 'gdc+P +F', 'gbc+1',
  'gbc+1 s+F', 'gbc+1 c+F', 'gbc+1 sc+F', 'gbc+1 +F', 'gbc+1 +1', 'gbc+P', 'gbc+P s+F',
  'gbc+P +F', 'gs+1', 'gs+1 s+F', 'gs+1 c+F', 'gs+1 sc+F', 'gs+1 +F', 'gs+1 +1', 'gs+P',
  'gs+P s+F', 'gs+P +F', 'gsc+1', 'gsc+1 s+F', 'gsc+1 c+F', 'gsc+1 sc+F', 'gsc+1 +F',
  'gsc+1 +1', 'gsc+P', 'gsc+P s+F', 'gsc+P +F', 'g d+1', 'g d+1 s+F', 'g d+1 c+F',
  'g d+1 sc+F', 'g d+1 +F', 'g d+1 +1', 'g d+P', 'g d+P s+F', 'g d+P +F', 'g c+1', 'g c+1 s+F',
  'g c+1 c+F', 'g c+1 sc+F', 'g c+1 +F', 'g c+1 +1', 'g c+P', 'g c+P s+F', 'g c+P +F',
  'gd c+1', 'gd c+1 s+F', 'gd c+1 c+F', 'gd c+1 sc+F', 'gd c+1 +F', 'gd c+1 +1', 'gd c+P',
  'gd c+P s+F', 'gd c+P +F', 'gd gd+1', 'gd gd+1 s+F', 'gd gd+1 c+F', 'gd gd+1 sc+F',
  'gd gd+1 +F', 'gd gd+1 +1', 'gd gd+P', 'gd gd+P s+F', 'gd gd+P +F', 'c g+1', 'c g+1 s+F',
  'c g+1 c+F', 'c g+1 sc+F', 'c g+1 +F', 'c g+1 +1', 'c g+P', 'c g+P s+F', 'c g+P +F', 'C g+1',
  'C g+1 s+F', 'C g+1 c+F', 'C g+1 sc+F', 'C g+1 +F', 'C g+1 +1', 'C g+P', 'C g+P s+F',
  'C g+P +F', 'c+P g+1', 'c+P g+P', 'c+P s+1', 'c+P s+P', 'C+P@r2 gc+F', 'C+P@r2 gc+1',
  'C+P@r2 gc+P', 'dc+P gc+F', 'dc+P gc+1', 'dc+P gc+P', 'gdc+P g+F', 'gdc+P gc+F',
  'gdc+P gd+F', 'gdc+P sc+F', 'gdc+P d+F', 'gdc+P c+F', 'gdc+P b+F', 'gdc+P gs+F', 'gdc+P D+F',
  'gdc+P C+F', 'gdc+P gC+F', 'gdc+P g+1', 'gdc+P g+P', 'gdc+P gc+1', 'gdc+P gc+P', 'gdc+P s+1',
  'gdc+P s+P', 'd+P gc+1', 'd+P gc+P', 'c+1 +P g+F', 'c+1 +P gc+F', 'c+1 +P gd+F',
  'c+1 +P s+F', 'c+1 +P sc+F', 'c+1 +P d+F', 'c+1 +P c+F', 'c+1 +P b+F', 'c+1 +P gs+F',
  'c+1 +P D+F', 'c+1 +P C+F', 'c+1 +P gC+F', 'c+1 +P gc+1', 'c+1 +P gc+P', 'C g+F', 'C gdc+F',
  'C d+F', 'C c+1', 'C gc+1 +1', 'C gc+1 +F', 'g b+F', 'g b+1', 'gc d+F', 'gc b+F', '+P',
  's+P', 'gd s+1', 'c+F +1', 'c+1 s+1', 'c+1 d+P', 'c+1 +1 d+1', 'C+1@r2 D+1@r2', 'c+1 D+1',
];

// Fixture IDs are lower case: an r2 update X becomes x2 and @r2 becomes at2.
export const wordId = (word) => word.replace(/@r2/g, '-at2').replace(/\+([1PF])/g, (_, w) => `-${w.toLowerCase()}`)
  .replace(/[A-Z]/g, (x) => `${x.toLowerCase()}2`).replace(/ /g, '-');

export const rr8Fixtures = [
  ...rr8Words.map(([id, word]) => fromWord(id, word)),
  ...rr8SweepWords.map((word) => fromWord(`w-${wordId(word)}`, word)),
];
