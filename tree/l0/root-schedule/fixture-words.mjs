// Root-schedule words group updates in one event:
// g gesture, d default, b continuous, s discrete, c transition on r1; upper
// case is r2. A space starts a new event, drained by a microtask. +1 is a
// one-yield Scheduler run, +P runs to the next paint, +F flushes. @r2 sets
// the step root, which the window replay does not read.
const lanes = { g: 'gesture', d: 'default', b: 'blocking', s: 'sync', c: 'concurrent' };

function fromWord(id, word, sweep) {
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
  return gestureFixture(`${sweep}-${id}`, steps, word);
}

// Fixture IDs are lower case: an r2 update X becomes x2 and @r2 becomes at2.
const wordId = (word) => word.replace(/@r2/g, '-at2').replace(/\+([1PF])/g, (_, w) => `-${w.toLowerCase()}`)
  .replace(/[A-Z]/g, (x) => `${x.toLowerCase()}2`).replace(/ /g, '-');

export function gestureFixture(id, steps, word) {
  return { id, ...(word === undefined ? {} : { word }), gestureHost: true,
    gesture: steps.some(({ lane }) => lane === 'gesture'), steps };
}

export function wordFixtures(sweep, named, words = []) {
  return [
    ...named.map(([id, word]) => fromWord(id, word, sweep)),
    ...words.map(word => fromWord(`w-${wordId(word)}`, word, sweep)),
  ];
}

export function repeatUpdateWord(prefix, count, update, tail) {
  return [prefix, ...Array(count).fill(update), tail].join(' ');
}
