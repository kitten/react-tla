export const commitAlphabet = ['begin', 'layout', 'flush', 'again'];
export const commitWordBound = 4;

export function commitWord(word) {
  return {
    steps: word.map((op) => op === 'begin' ? { op, lane: 'concurrent' } : { op }),
  };
}
