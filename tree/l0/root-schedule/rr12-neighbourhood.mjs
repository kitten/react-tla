import { fromWord, wordId } from './rr8-neighbourhood.mjs';
import { rr11SweepFamilies } from './rr11-neighbourhood.mjs';

export const rr12BeforeWrap = 'c+F c+1 c c c c c c c c +1';

export function rr12SweepFamilies() {
  const words = new Set([...rr11SweepFamilies(), rr12BeforeWrap]);
  for (const [prefix, same, other, ordinary] of [
    ['DC+P gC+1', 'C', 'c', ['D', 'B', 'S']],
    ['dc+P gc+1', 'c', 'C', ['d', 'b', 's']],
    ['C+1', 'C', 'c', ['D', 'B', 'S']],
    ['c+1', 'c', 'C', ['d', 'b', 's']],
    ['C+F C+1', 'C', 'c', ['D', 'B', 'S']],
    ['c+F c+1', 'c', 'C', ['d', 'b', 's']],
  ]) {
    for (const count of [8, 9, 10, 11, 12, 13]) {
      for (const tail of ['+1', '+P', '+F', '+1 +F', '+1 +1',
        other + '+1', same + same + '+1', other + same + '+1', same + other + '+1',
        ...ordinary.map((lane) => lane + '+F')]) {
        words.add([prefix, ...Array(count).fill(same), tail].join(' '));
      }
    }
  }
  return [...words];
}

// Additional step sequences not already fixtured that b84d9f2 rejected.
export const rr12SweepWords = [
  'DC+P gC+1 C C C C C C C C C +1 +1',
  'DC+P gC+1 C C C C C C C C C C +1 +1',
  'DC+P gC+1 C C C C C C C C C C C +1 +1',
  'DC+P gC+1 C C C C C C C C C C C C +1',
  'DC+P gC+1 C C C C C C C C C C C C +P',
  'DC+P gC+1 C C C C C C C C C C C C +F',
  'DC+P gC+1 C C C C C C C C C C C C +1 +F',
  'DC+P gC+1 C C C C C C C C C C C C +1 +1',
  'DC+P gC+1 C C C C C C C C C C C C CC+1',
  'DC+P gC+1 C C C C C C C C C C C C C +1',
  'DC+P gC+1 C C C C C C C C C C C C C +P',
  'DC+P gC+1 C C C C C C C C C C C C C +F',
  'DC+P gC+1 C C C C C C C C C C C C C +1 +F',
  'DC+P gC+1 C C C C C C C C C C C C C +1 +1',
  'DC+P gC+1 C C C C C C C C C C C C C CC+1',
  'C+F C+1 C C C C C C C C Cc+1',
  'C+F C+1 C C C C C C C C C Cc+1',
  'C+F C+1 C C C C C C C C C C Cc+1',
  'C+F C+1 C C C C C C C C C C C Cc+1',
  'C+F C+1 C C C C C C C C C C C C +P',
  'C+F C+1 C C C C C C C C C C C C c+1',
  'C+F C+1 C C C C C C C C C C C C cC+1',
  'C+F C+1 C C C C C C C C C C C C Cc+1',
  'C+F C+1 C C C C C C C C C C C C C +P',
  'C+F C+1 C C C C C C C C C C C C C c+1',
  'C+F C+1 C C C C C C C C C C C C C cC+1',
  'C+F C+1 C C C C C C C C C C C C C Cc+1',
  'c+F c+1 c c c c c c c c cC+1',
  'c+F c+1 c c c c c c c c c +1 +1',
  'c+F c+1 c c c c c c c c c cC+1',
  'c+F c+1 c c c c c c c c c c +1 +1',
  'c+F c+1 c c c c c c c c c c cC+1',
  'c+F c+1 c c c c c c c c c c c +1 +1',
  'c+F c+1 c c c c c c c c c c c cC+1',
  'c+F c+1 c c c c c c c c c c c c +1',
  'c+F c+1 c c c c c c c c c c c c +P',
  'c+F c+1 c c c c c c c c c c c c +1 +F',
  'c+F c+1 c c c c c c c c c c c c +1 +1',
  'c+F c+1 c c c c c c c c c c c c C+1',
  'c+F c+1 c c c c c c c c c c c c cc+1',
  'c+F c+1 c c c c c c c c c c c c Cc+1',
  'c+F c+1 c c c c c c c c c c c c cC+1',
  'c+F c+1 c c c c c c c c c c c c c +1',
  'c+F c+1 c c c c c c c c c c c c c +P',
  'c+F c+1 c c c c c c c c c c c c c +1 +F',
  'c+F c+1 c c c c c c c c c c c c c +1 +1',
  'c+F c+1 c c c c c c c c c c c c c C+1',
  'c+F c+1 c c c c c c c c c c c c c cc+1',
  'c+F c+1 c c c c c c c c c c c c c Cc+1',
  'c+F c+1 c c c c c c c c c c c c c cC+1',
];

// The twelve edges.ndjson differences from the RR12 review probe.
export const rr12AuditEdges = [
  'C+1 c C c+1 Cc B D c C C C+1 +P Cc c c c+1',
  'c+F c+1 c B C D C C c C+1 C C c +P C +1 +F',
  'C+F C+1 C B c+1 b c+1 Cc c c+1 c+1 c C c+1 c Cc +F',
  'DC+P gC+1 d c+1 c C c D +P B C cC c+1 C+1 C C +1',
  'c+1 c c C C +P c c c c c c C+1 +1 +F',
  'c+F c+1 C cC +P +P c Cc c c cC cC c +P +F',
  'c+F c+1 Cc c c+1 Cc c C +P c+1 cC c+1 B c c+1 s+F',
  'dc+P gc+1 C Cc c Cc C b c d C+1 c+1 c b C+1 c+1 C +F',
  'c+1 c C c+1 C C+1 +P cC +P C+1 D cC cC c +P',
  'C+1 c c C cC c cC Cc c +P +P b c+1 Cc +F',
  'c+F c+1 c+1 c C cC C C c c D +P C +P cC c+1 +P C+1',
  'C+1 C b C c d c C c C C C D C+1 cC +1 +F',
];

export function rr12AuditFamily() {
  const seeds = new Set(rr12AuditEdges);
  // The 28 extra.ndjson differences already have identical fixture steps.
  for (let count = 8; count <= 11; count++) {
    for (const [prefix, pad, tails] of [
      ['DC+P gC+1', 'C', ['C+1', 'C+P', 'C+F', 'C+1 +F']],
      ['c+F c+1', 'c', ['c+1', 'c+P', 'c+1 +F']],
    ]) {
      for (const tail of tails) seeds.add([prefix, ...Array(count).fill(pad), tail].join(' '));
    }
  }

  // Vary the last window and insert one transition event on either root.
  const words = new Set(seeds);
  for (const word of seeds) {
    const events = word.split(' ');
    const index = events.findLastIndex((event) => event.includes('+'));
    const [updates, window] = events[index].split('+');
    const replace = (...replacement) => events.toSpliced(index, 1, ...replacement).join(' ');
    for (const next of ['1', 'P', 'F']) {
      if (next !== window) words.add(replace(updates + '+' + next));
    }
    if (updates) words.add(replace(updates));
    for (const pad of ['c', 'C']) words.add(replace(pad, events[index]));
  }
  return [...words];
}

// Additional acceptance differences from b84d9f2 in rr12AuditFamily,
// retaining one word per step sequence not already covered by a fixture.
export const rr12AuditNeighbours = [
  'C+1 c C c+1 Cc B D c C C C+1 +P Cc c c c+P',
  'C+1 c C c+1 Cc B D c C C C+1 +P Cc c c c+F',
  'C+1 c C c+1 Cc B D c C C C+1 +P Cc c c c c+1',
  'C+1 c C c+1 Cc B D c C C C+1 +P Cc c c C c+1',
  'c+F c+1 c B C D C C c C+1 C C c +P C +1 +1',
  'c+F c+1 c B C D C C c C+1 C C c +P C +1 +P',
  'c+F c+1 c B C D C C c C+1 C C c +P C +1 c +F',
  'c+F c+1 c B C D C C c C+1 C C c +P C +1 C +F',
  'C+F C+1 C B c+1 b c+1 Cc c c+1 c+1 c C c+1 c Cc +1',
  'C+F C+1 C B c+1 b c+1 Cc c c+1 c+1 c C c+1 c Cc +P',
  'C+F C+1 C B c+1 b c+1 Cc c c+1 c+1 c C c+1 c Cc c +F',
  'C+F C+1 C B c+1 b c+1 Cc c c+1 c+1 c C c+1 c Cc C +F',
  'DC+P gC+1 d c+1 c C c D +P B C cC c+1 C+1 C C +P',
  'DC+P gC+1 d c+1 c C c D +P B C cC c+1 C+1 C C +F',
  'DC+P gC+1 d c+1 c C c D +P B C cC c+1 C+1 C C C +1',
  'c+1 c c C C +P c c c c c c C+1 +1 +1',
  'c+1 c c C C +P c c c c c c C+1 +1 +P',
  'c+1 c c C C +P c c c c c c C+1 +1 c +F',
  'c+1 c c C C +P c c c c c c C+1 +1 C +F',
  'c+F c+1 C cC +P +P c Cc c c cC cC c +P +1',
  'c+F c+1 C cC +P +P c Cc c c cC cC c +P +P',
  'c+F c+1 C cC +P +P c Cc c c cC cC c +P c +F',
  'c+F c+1 C cC +P +P c Cc c c cC cC c +P C +F',
  'c+F c+1 Cc c c+1 Cc c C +P c+1 cC c+1 B c c+1 s+1',
  'c+F c+1 Cc c c+1 Cc c C +P c+1 cC c+1 B c c+1 s+P',
  'c+F c+1 Cc c c+1 Cc c C +P c+1 cC c+1 B c c+1 s',
  'c+F c+1 Cc c c+1 Cc c C +P c+1 cC c+1 B c c+1 c s+F',
  'c+F c+1 Cc c c+1 Cc c C +P c+1 cC c+1 B c c+1 C s+F',
  'dc+P gc+1 C Cc c Cc C b c d C+1 c+1 c b C+1 c+1 C +1',
  'dc+P gc+1 C Cc c Cc C b c d C+1 c+1 c b C+1 c+1 C +P',
  'dc+P gc+1 C Cc c Cc C b c d C+1 c+1 c b C+1 c+1 C c +F',
  'dc+P gc+1 C Cc c Cc C b c d C+1 c+1 c b C+1 c+1 C C +F',
  'c+1 c C c+1 C C+1 +P cC +P C+1 D cC cC c +1',
  'c+1 c C c+1 C C+1 +P cC +P C+1 D cC cC c +F',
  'c+1 c C c+1 C C+1 +P cC +P C+1 D cC cC c c +P',
  'c+1 c C c+1 C C+1 +P cC +P C+1 D cC cC c C +P',
  'C+1 c c C cC c cC Cc c +P +P b c+1 Cc +1',
  'C+1 c c C cC c cC Cc c +P +P b c+1 Cc +P',
  'C+1 c c C cC c cC Cc c +P +P b c+1 Cc c +F',
  'C+1 c c C cC c cC Cc c +P +P b c+1 Cc C +F',
  'c+F c+1 c+1 c C cC C C c c D +P C +P cC c+1 +P C+P',
  'c+F c+1 c+1 c C cC C C c c D +P C +P cC c+1 +P C+F',
  'c+F c+1 c+1 c C cC C C c c D +P C +P cC c+1 +P C',
  'c+F c+1 c+1 c C cC C C c c D +P C +P cC c+1 +P c C+1',
  'c+F c+1 c+1 c C cC C C c c D +P C +P cC c+1 +P C C+1',
  'C+1 C b C c d c C c C C C D C+1 cC +1 +1',
  'C+1 C b C c d c C c C C C D C+1 cC +1 +P',
  'C+1 C b C c d c C c C C C D C+1 cC +1 c +F',
  'C+1 C b C c d c C c C C C D C+1 cC +1 C +F',
  'DC+P gC+1 C C C C C C C C C+1 +P',
  'DC+P gC+1 C C C C C C C C C+1 c +F',
  'DC+P gC+1 C C C C C C C C C+1 C +F',
  'DC+P gC+1 C C C C C C C C C C+1 +P',
  'DC+P gC+1 C C C C C C C C C C+1 c +F',
  'DC+P gC+1 C C C C C C C C C C+1 C +F',
  'DC+P gC+1 C C C C C C C C C C C+1 +P',
  'DC+P gC+1 C C C C C C C C C C C+1 c +F',
  'DC+P gC+1 C C C C C C C C C C C+1 C +F',
  'DC+P gC+1 C C C C C C C C C C C C+1 +P',
  'DC+P gC+1 C C C C C C C C C C C C+1 c +F',
  'DC+P gC+1 C C C C C C C C C C C C+1 C +F',
  'c+F c+1 c c c c c c c c c+1 +P',
  'c+F c+1 c c c c c c c c c+1 c +F',
  'c+F c+1 c c c c c c c c c+1 C +F',
  'c+F c+1 c c c c c c c c c C c+1',
  'c+F c+1 c c c c c c c c c C c+P',
  'c+F c+1 c c c c c c c c c c+1 +P',
  'c+F c+1 c c c c c c c c c c+1 c +F',
  'c+F c+1 c c c c c c c c c c+1 C +F',
  'c+F c+1 c c c c c c c c c c C c+1',
  'c+F c+1 c c c c c c c c c c C c+P',
  'c+F c+1 c c c c c c c c c c c+1 +P',
  'c+F c+1 c c c c c c c c c c c+1 c +F',
  'c+F c+1 c c c c c c c c c c c+1 C +F',
  'c+F c+1 c c c c c c c c c c c C c+1',
  'c+F c+1 c c c c c c c c c c c C c+P',
  'c+F c+1 c c c c c c c c c c c c+1 +P',
  'c+F c+1 c c c c c c c c c c c c+1 c +F',
  'c+F c+1 c c c c c c c c c c c c+1 C +F',
];

export const rr12Fixtures = [
  fromWord('before-wrap', rr12BeforeWrap, 'rr12'),
  ...[...rr12SweepWords, ...rr12AuditEdges, ...rr12AuditNeighbours].map((word) => fromWord(`w-${wordId(word)}`, word, 'rr12')),
];
