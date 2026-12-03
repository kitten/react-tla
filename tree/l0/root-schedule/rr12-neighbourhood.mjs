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

export const rr12Fixtures = [
  fromWord('before-wrap', rr12BeforeWrap, 'rr12'),
  ...rr12SweepWords.map((word) => fromWord(`w-${wordId(word)}`, word, 'rr12')),
];
