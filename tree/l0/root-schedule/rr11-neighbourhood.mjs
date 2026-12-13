import { repeatUpdateWord, wordFixtures } from './fixture-words.mjs';

const unbegun = 'DC+P gC+1';

export const rr11Words = [
  ['before-wrap', repeatUpdateWord(unbegun, 8, 'C', '+1')],
  ['wrap', repeatUpdateWord(unbegun, 9, 'C', '+1')],
];

export const rr11StaleValue = { log: 'r2:transition1', schedulerLog: 'r2:transition1' };

export function rr11SweepFamilies() {
  const words = new Set(rr11Words.map(([, word]) => word));
  for (const [prefix, update, other] of [
    [unbegun, 'C', 'c'], ['dc+P gc+1', 'c', 'C'],
    ['C+1', 'C', 'c'], ['c+1', 'c', 'C'],
    ['C+F C+1', 'C', 'c'], ['c+F c+1', 'c', 'C'],
  ]) {
    for (const count of [7, 8, 9, 10, 11]) {
      for (const tail of ['+1', '+P', '+F', '+1 +F']) {
        words.add(repeatUpdateWord(prefix, count, update, tail));
      }
      const ordinary = update === 'C' ? ['D', 'B', 'S'] : ['d', 'b', 's'];
      for (const tail of [other + '+1', update + update + '+1', other + update + '+1',
        ...ordinary.map((lane) => lane + '+F')]) {
        words.add(repeatUpdateWord(prefix, count, update, tail));
      }
    }
  }
  return [...words];
}

// Remaining words whose acceptance changes from b84d9f2 in any variant.
export const rr11SweepWords = [
  'C+F C+1 C C C C C C C C C +P',
  'C+F C+1 C C C C C C C C C C +P',
  'C+F C+1 C C C C C C C C C C C +P',
  'C+F C+1 C C C C C C C C C C C c+1',
  'C+F C+1 C C C C C C C C C C C cC+1',
  'C+F C+1 C C C C C C C C C C c+1',
  'C+F C+1 C C C C C C C C C C cC+1',
  'C+F C+1 C C C C C C C C C c+1',
  'C+F C+1 C C C C C C C C C cC+1',
  'C+F C+1 C C C C C C C C cC+1',
  'DC+P gC+1 C C C C C C C C C +1 +F',
  'DC+P gC+1 C C C C C C C C C +F',
  'DC+P gC+1 C C C C C C C C C +P',
  'DC+P gC+1 C C C C C C C C C C +1',
  'DC+P gC+1 C C C C C C C C C C +1 +F',
  'DC+P gC+1 C C C C C C C C C C +F',
  'DC+P gC+1 C C C C C C C C C C +P',
  'DC+P gC+1 C C C C C C C C C C C +1',
  'DC+P gC+1 C C C C C C C C C C C +1 +F',
  'DC+P gC+1 C C C C C C C C C C C +F',
  'DC+P gC+1 C C C C C C C C C C C +P',
  'DC+P gC+1 C C C C C C C C C C C CC+1',
  'DC+P gC+1 C C C C C C C C C C CC+1',
  'DC+P gC+1 C C C C C C C C C CC+1',
  'DC+P gC+1 C C C C C C C C CC+1',
  'c+F c+1 c c c c c c c c Cc+1',
  'c+F c+1 c c c c c c c c c +1',
  'c+F c+1 c c c c c c c c c +1 +F',
  'c+F c+1 c c c c c c c c c +P',
  'c+F c+1 c c c c c c c c c C+1',
  'c+F c+1 c c c c c c c c c Cc+1',
  'c+F c+1 c c c c c c c c c c +1',
  'c+F c+1 c c c c c c c c c c +1 +F',
  'c+F c+1 c c c c c c c c c c +P',
  'c+F c+1 c c c c c c c c c c C+1',
  'c+F c+1 c c c c c c c c c c Cc+1',
  'c+F c+1 c c c c c c c c c c c +1',
  'c+F c+1 c c c c c c c c c c c +1 +F',
  'c+F c+1 c c c c c c c c c c c +P',
  'c+F c+1 c c c c c c c c c c c C+1',
  'c+F c+1 c c c c c c c c c c c Cc+1',
  'c+F c+1 c c c c c c c c c c c cc+1',
  'c+F c+1 c c c c c c c c c c cc+1',
  'c+F c+1 c c c c c c c c c cc+1',
  'c+F c+1 c c c c c c c c cc+1',
];

export const rr11Fixtures = wordFixtures('rr11', rr11Words, rr11SweepWords);
