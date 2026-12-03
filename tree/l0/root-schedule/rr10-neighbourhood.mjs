// RR10 seam sweep around the host-trace projection and later-transition value
// check, in the word notation of rr8-neighbourhood.mjs.
import { fromWord, wordId } from './rr8-neighbourhood.mjs';

export const rr10Words = [
  // RR10-M1: named lost-later-transition words (c+1 c+F and C+1 C+1 are in rr9Words).
  ['m1-two-transitions', 'c c+F'],
  ['m1-two-transitions-r2', 'C C+F'],
  ['m1-two-flushes', 'c+F c+F'],
  // Multi-transition batching and interleaving with ordinary work.
  ['val-two-later-yield', 'c+1 c c+1'],
  ['val-two-later-flush', 'c+1 c c+F'],
  ['val-chained-later-yield', 'c+1 c +1 c+1'],
  ['val-chained-later-flush', 'c+1 c +1 c+F'],
  ['val-later-default-yield', 'c+1 c d+1'],
  ['val-later-default-flush', 'c+1 c d+F'],
  ['val-later-continuous-flush', 'c+1 c b+F'],
  ['val-later-discard-by-turn', 'C+1 C b+F'],
  ['val-later-discard-by-walk', 'c+1 c S +F'],
  ['val-cutoff-default-transition', 'c+1 d c+F'],
  ['val-cutoff-claimed-default', 'c+1 c cd+F'],
  ['val-cutoff-claimed-transition', 'c+1 c dc+F'],
  // Unbegun r2 render followed by later transitions or default: an older
  // pending transition (transition1) genuinely renders after transition2 is issued.
  ['val-unbegun-r2-later-yield', 'DC+P gC+1 C+1'],
  ['val-unbegun-r2-later-paint', 'DC+P gC+1 C+P'],
  ['val-unbegun-r2-later-flush', 'DC+P gC+1 C+F'],
  ['val-unbegun-r2-two-later-flush', 'DC+P gC+1 C C+F'],
  ['val-unbegun-r2-later-default-flush', 'DC+P gC+1 C D+F'],
  ['val-unbegun-r2-default-flush', 'DC+P gC+1 D+F'],
  // Silent resumed commit followed by a gesture render in a window or walk.
  ['val-silent-commit-gesture-yield', 'c+1 c +1 g+1'],
  ['val-silent-commit-gesture-flush', 'c+1 c +1 g+F'],
  ['val-silent-commit-gesture-paint-walk', 'c+1 c +P g S'],
  ['val-silent-commit-two-later-gesture-paint', 'c+1 c c +1 g+P'],
  ['val-silent-commit-two-later-gesture-walk', 'c+1 c c +1 g S'],
  // Unbegun r1 render followed by a default paint.
  ['val-unbegun-r1-default-paint', 'dc+P gc+1 d+P'],
];

// The families of the RR10 sweep around the projection and later-transition
// value check: multiple transitions on either root, silent resumed commits
// followed by a gesture, unbegun renders followed by later transitions or
// ordinary updates, and dropped updates interacting with later transitions.
export function rr10SweepFamilies() {
  const words = new Set();
  const stops = ['+1', '+P', '+F'];
  for (const r of ['c', 'C']) {
    const o = r === 'c' ? 'C' : 'c';
    const d = r === 'c' ? 'd' : 'D';
    const b = r === 'c' ? 'b' : 'B';
    const s = r === 'c' ? 's' : 'S';
    for (const s1 of ['', ...stops]) {
      for (const s2 of stops) {
        words.add(`${r}${s1} ${r}${s2}`);
        words.add(`${r}${s1} ${r}${s2} +1`);
        words.add(`${r}${s1} ${r}${s2} +F`);
      }
    }
    for (const mid of [r, d, b, s, o, `${r}${d}`, `${d}${r}`, `${r}${r}`]) {
      for (const s2 of stops) {
        words.add(`${r}+1 ${mid} ${r}${s2}`);
        words.add(`${r}+1 ${r} ${mid}${s2}`);
      }
    }
  }
  for (const setup of ['c+1 c +1', 'c+1 c +P', 'c+1 c c +1', 'c+1 c d+1', 'c+1 c d+P']) {
    for (const tail of ['g+1', 'g+P', 'g+F', 'g S', 'g D', 'g d', 'g s', 'g c+1', 'g c+F', 'c+1', 'c+F', 'd+1', 's']) {
      words.add(`${setup} ${tail}`);
    }
  }
  for (const prefix of ['DC+P gC+1', 'BC+P gC+1', 'DC+P Cg+1', 'dc+P gc+1', 'bc+P gc+1', 'dc+P gcC+1']) {
    for (const next of ['C', 'c', 'D', 'd', 'B', 'b', 'S', 's', 'g', 'CC', 'CD', 'DC', 'cC', 'Cc', 'C C', 'C D', 'D C', '+1 C', '+1 c']) {
      for (const stop of stops) words.add(`${prefix} ${next}${stop}`);
    }
  }
  for (const prefix of ['c d+F d', 'c b+F b', 'c s+F s', 'C D+F D', 'C S+F S', 'c+1 c d+F d', 'CS+F S', 'cd+P d']) {
    for (const next of ['c+P c', 'c+1 c+1', 'c+1 c+F', 'c+F c+F', 'C+P C', 'C+1 C+1', 'C+1 C+F', 'c+1 c +1 g+P', 'c+1 c +1 g S']) {
      words.add(`${prefix} ${next}`);
    }
  }
  for (const [, word] of rr10Words) words.add(word);
  return [...words];
}

// Every remaining RR10 family word where real React renders a value that a
// naive started.get(root) tightening of the projection rejects, and that is
// not already committed in rr8, rr9, or rr10Words above.
export const rr10SweepWords = [
  'c+1 c +1 g D', 'c+1 c +1 g c+1', 'c+1 c +1 g c+F', 'c+1 c +P g D',
  'c+1 c c +1 g+1', 'c+1 c c +1 g+F', 'c+1 c c +1 g D', 'c+1 c c +1 g c+1', 'c+1 c c +1 g c+F',
  'DC+P gC+1 D+1', 'DC+P gC+1 D+P', 'DC+P gC+1 CC+1', 'DC+P gC+1 CC+P', 'DC+P gC+1 CC+F',
  'DC+P gC+1 C C+1', 'DC+P gC+1 C C+P', 'DC+P gC+1 C D+1', 'DC+P gC+1 C D+P',
  'BC+P gC+1 C+1', 'BC+P gC+1 C+P', 'BC+P gC+1 C+F', 'BC+P gC+1 D+1', 'BC+P gC+1 D+P', 'BC+P gC+1 D+F',
  'BC+P gC+1 CC+1', 'BC+P gC+1 CC+P', 'BC+P gC+1 CC+F', 'BC+P gC+1 C C+1', 'BC+P gC+1 C C+P', 'BC+P gC+1 C C+F',
  'BC+P gC+1 C D+1', 'BC+P gC+1 C D+P', 'BC+P gC+1 C D+F',
  'DC+P Cg+1 C+1', 'DC+P Cg+1 C+P', 'DC+P Cg+1 C+F', 'DC+P Cg+1 D+1', 'DC+P Cg+1 D+P', 'DC+P Cg+1 D+F',
  'DC+P Cg+1 CC+1', 'DC+P Cg+1 CC+P', 'DC+P Cg+1 CC+F', 'DC+P Cg+1 C C+1', 'DC+P Cg+1 C C+P', 'DC+P Cg+1 C C+F',
  'DC+P Cg+1 C D+1', 'DC+P Cg+1 C D+P', 'DC+P Cg+1 C D+F',
  'bc+P gc+1 d+P',
  'c d+F d c+1 c +1 g S', 'c b+F b c+1 c +1 g S', 'c s+F s c+1 c +1 g S',
  'C D+F D c+1 c +1 g+P', 'C D+F D c+1 c +1 g S', 'C S+F S c+1 c +1 g+P',
  'c+1 c d+F d c+1 c +1 g S', 'CS+F S c+1 c +1 g+P', 'cd+P d c+1 c +1 g S',
];

export const rr10Fixtures = [
  ...rr10Words.map(([id, word]) => fromWord(id, word, 'rr10')),
  ...rr10SweepWords.map((word) => fromWord(`w-${wordId(word)}`, word, 'rr10')),
];
