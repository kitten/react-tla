// RR9 seam sweep, in the word notation of rr8-neighbourhood.mjs.
import { fromWord, wordId } from './rr8-neighbourhood.mjs';

export const rr9Words = [
  // RR9-M1: a later transition stays pending when the render in progress resumes and commits.
  ['m1-second-yield', 'c+1 c+1'], ['m1-second-flush', 'c+1 c+F'], ['m1-second-other-root', 'C+1 C+1'],
  // RR9-M2: an update on a root with a suspended gesture commit discards r2's render in progress.
  ['m2-default-yield', 'g+F C+1 d+1'], ['m2-default-flush', 'g+F C+1 d+F'],
  ['m2-gesture-flush', 'g+F C+1 g+F'], ['m2-control', 'g+F C+1 +1'],
  // RR9-M4a: one walk schedules tasks in root-list order.
  ['m4a-order-flush', 'Cc+F'], ['m4a-order-yield', 'Cc+1'], ['m4a-order-reentry', 'c+F Cc+F'],
  // RR9-M4b: a sync flush cancels the root's task and the follow-up walk schedules a younger one.
  ['m4b-sync-yield', 'C c S+1'], ['m4b-sync-flush', 'C c S+F'], ['m4b-sync-first-root', 'c C s+1'],
  ['m4b-sync-default', 'cD s +1'],
  // RR9-M4c: a default update keeps the task of a render in progress.
  ['m4c-default-yield', 'c C+1 d+1'], ['m4c-default-flush', 'c C+1 d+F'],
  // RR9-M4d: a claimed ordinary flush replaces a tracked transition task before its commit unlinks it.
  ['m4d-claimed-continuous', 'cC cB+1'], ['m4d-claimed-default', 'cC dg+1'],
  ['m4d-claimed-flush', 'c C dg+F'],
  // RR9-M4e: a walk that renders a gesture reuses the root's task and queues no extra callback.
  ['m4e-gesture-task-yield', 'g D+1'], ['m4e-gesture-task-paint', 'g D+P'],
  // RR9-m1: rules that had no fixture.
  ['n1-passive-sync', 'gsc+F cC+P@r2 gbc gcC+P'], ['n1-ordinary-blocks-gesture', 'bC gdc+P d+P'],
  ['n1-detached-priority', 'cB DC+1'],
  // RR9-m2: the builds differ on a claimed default update followed by a window.
  ['n2-cutoff-paint', 'dc+P'], ['n2-cutoff-flush', 'dc+F'],
  // RR9-m3: React drops an update that repeats the current state.
  ['n3-dropped-second', 'D+1 D+1 dD'], ['n3-dropped-first', 'cd+1 dD'], ['n3-dropped-alone', 'D+1 D+1 D'],
  ['n3-dropped-window', 'D+1 D+1 D+1'],
  // Found while fixing: a resumed commit ensures a walk, pending passive effects defer the
  // first root of a sync flush, and a restarted gesture commit replaces the gesture task.
  ['x-resume-walk-gesture', 'C+1 +F gC+1'], ['x-resume-walk-order', 'c+1 +1 Cc+1'],
  ['x-passive-defers-sync', 'c +P sS'], ['x-passive-defers-claimed', 'C+P B dC'],
  ['x-regraded-task', 'dc+P gcC+1 +1'],
  // Found by a surviving mutant: a render that yields before its first unit of work is in progress.
  ['x-unbegun-default-yield', 'dc+P gc+1 d+1'], ['x-unbegun-default-flush', 'dc+P gc+1 d+F'],
  ['x-unbegun-resumed', 'dc+P gc+1 +1 +1'],
  // Found by longer random words: a gesture renders the value that a resumed render committed with no log.
  ['x-gesture-after-silent-commit', 'c+1 c +1 g+P'], ['x-gesture-walk-after-silent-commit', 'c+1 c +1 g S'],
];

// The families of the sweep. Each one varies a named cause over both
// roots, the three window stops and the neighbouring updates.
export function rr9SweepFamilies() {
  const words = new Set();
  const stops = ['+1', '+P', '+F'];
  // A second transition while a transition render is in progress.
  for (const first of ['c+1', 'C+1', 'cC+1', 'Cc+1']) {
    for (const second of ['c', 'C', 'cC', 'Cc']) {
      for (const stop of stops) for (const tail of ['', ' +1', ' +F']) words.add(`${first} ${second}${stop}${tail}`);
    }
  }
  // An update on a root with a suspended gesture commit while r2 renders.
  for (const prefix of ['g+F C+1', 'g+P C+1', 'gS C+1', 'g+F C+P']) {
    for (const update of ['', 'd', 'b', 's', 'g', 'c', 'D', 'gd', 'gc']) {
      for (const stop of ['+1', '+F']) words.add(`${prefix} ${update}${stop}`);
    }
  }
  // An r2 update before an r1 update in one event, with r1-first controls.
  for (const other of ['C', 'D', 'B', 'S']) {
    for (const stop of ['+1', '+F']) {
      for (const own of ['c', 'd', 'b', 's', 'g']) words.add(`${other}${own}${stop}`).add(`${own}${other}${stop}`);
      for (const own of ['c', 'd', 'b', 's']) words.add(`c+F ${other}${own}${stop}`);
    }
  }
  // A sync flush on a root that has a task.
  for (const setup of ['C c', 'c C', 'cD', 'Cd', 'cC', 'Cc', 'c D', 'C d', 'b C', 'C b']) {
    for (const sync of ['s', 'S', 'sS', 'Ss']) for (const stop of ['+1', '+F']) words.add(`${setup} ${sync}${stop}`);
  }
  words.add('cD s +1');
  // An update while a transition render is in progress on either root.
  for (const setup of ['c C+1', 'C c+1', 'cC+1', 'Cc+1']) {
    for (const update of ['d', 'D', 'b', 'B', 's', 'S']) {
      for (const stop of ['+1', '+F']) words.add(`${setup} ${update}${stop}`);
    }
  }
  // A claimed ordinary flush on a root that has a tracked transition task.
  for (const setup of ['cC', 'c C', 'C c', 'Cc']) {
    for (const event of ['cB', 'cD', 'dg', 'bg', 'Cb', 'Cd', 'gd', 'gb', 'dc', 'bc', 'DC', 'BC']) {
      for (const stop of ['+1', '+F']) words.add(`${setup} ${event}${stop}`);
    }
  }
  // A walk that renders a gesture on a root that already has a task.
  for (const setup of ['g', 'gc']) {
    for (const event of ['D', 'B', 'S', 'C', 'DC', 'd', 's']) for (const stop of stops) words.add(`${setup} ${event}${stop}`);
  }
  // An update after a render that yielded before its first unit of work.
  for (const prefix of ['dc+P gc+1', 'bc+P gc+1', 'dc+P gcC+1']) {
    for (const update of ['', 'd', 'b', 's', 'c', 'g', 'D', 'C', 'dc']) {
      for (const stop of ['+1', '+F']) words.add(`${prefix} ${update}${stop}`);
    }
  }
  for (const [, word] of rr9Words) words.add(word);
  return [...words];
}

// Every family word that the model at 9152db3 did not accept on the pin,
// except the named witnesses above. Each one replays in all four pinned
// variants, and a word with no gesture also replays on React 19.3.1.
export const rr9SweepWords = [
  'c+1 c+1 +1', 'c+1 c+1 +F', 'c+1 c+P', 'c+1 c+P +1', 'c+1 c+P +F', 'c+1 c+F +1', 'c+1 c+F +F', 'c+1 cC+1',
  'c+1 cC+1 +1', 'c+1 cC+1 +F', 'c+1 cC+P', 'c+1 cC+P +1', 'c+1 cC+P +F', 'c+1 cC+F', 'c+1 cC+F +1',
  'c+1 cC+F +F', 'c+1 Cc+1', 'c+1 Cc+1 +1', 'c+1 Cc+1 +F', 'c+1 Cc+P', 'c+1 Cc+P +1', 'c+1 Cc+P +F',
  'c+1 Cc+F', 'c+1 Cc+F +1', 'c+1 Cc+F +F', 'C+1 C+1 +1', 'C+1 C+1 +F', 'C+1 C+P', 'C+1 C+P +1',
  'C+1 C+P +F', 'C+1 C+F', 'C+1 C+F +1', 'C+1 C+F +F', 'C+1 cC+1', 'C+1 cC+1 +1', 'C+1 cC+1 +F', 'C+1 cC+P',
  'C+1 cC+P +1', 'C+1 cC+P +F', 'C+1 cC+F', 'C+1 cC+F +1', 'C+1 cC+F +F', 'C+1 Cc+1', 'C+1 Cc+1 +1',
  'C+1 Cc+1 +F', 'C+1 Cc+P', 'C+1 Cc+P +1', 'C+1 Cc+P +F', 'C+1 Cc+F', 'C+1 Cc+F +1', 'C+1 Cc+F +F',
  'cC+1 c+1', 'cC+1 c+1 +1', 'cC+1 c+1 +F', 'cC+1 c+P', 'cC+1 c+P +1', 'cC+1 c+P +F', 'cC+1 c+F',
  'cC+1 c+F +1', 'cC+1 c+F +F', 'cC+1 cC+1', 'cC+1 cC+1 +1', 'cC+1 cC+1 +F', 'cC+1 cC+P', 'cC+1 cC+P +1',
  'cC+1 cC+P +F', 'cC+1 cC+F', 'cC+1 cC+F +1', 'cC+1 cC+F +F', 'cC+1 Cc+1', 'cC+1 Cc+1 +1', 'cC+1 Cc+1 +F',
  'cC+1 Cc+P', 'cC+1 Cc+P +1', 'cC+1 Cc+P +F', 'cC+1 Cc+F', 'cC+1 Cc+F +1', 'cC+1 Cc+F +F', 'Cc+1 c+1',
  'Cc+1 c+1 +1', 'Cc+1 c+1 +F', 'Cc+1 c+P', 'Cc+1 c+P +1', 'Cc+1 c+P +F', 'Cc+1 c+F', 'Cc+1 c+F +1',
  'Cc+1 c+F +F', 'Cc+1 C+1', 'Cc+1 C+1 +1', 'Cc+1 C+1 +F', 'Cc+1 C+P', 'Cc+1 C+P +1', 'Cc+1 C+P +F',
  'Cc+1 C+F', 'Cc+1 C+F +1', 'Cc+1 C+F +F', 'Cc+1 cC+1', 'Cc+1 cC+1 +1', 'Cc+1 cC+1 +F', 'Cc+1 cC+P',
  'Cc+1 cC+P +1', 'Cc+1 cC+P +F', 'Cc+1 cC+F', 'Cc+1 cC+F +1', 'Cc+1 cC+F +F', 'Cc+1 Cc+1', 'Cc+1 Cc+1 +1',
  'Cc+1 Cc+1 +F', 'Cc+1 Cc+P', 'Cc+1 Cc+P +1', 'Cc+1 Cc+P +F', 'Cc+1 Cc+F', 'Cc+1 Cc+F +1', 'Cc+1 Cc+F +F',
  'g+F C+1 g+1', 'g+F C+1 c+1', 'g+F C+1 c+F', 'g+F C+1 gc+1', 'g+F C+1 gc+F', 'g+P C+1 d+1', 'g+P C+1 d+F',
  'g+P C+1 g+1', 'g+P C+1 g+F', 'g+P C+1 c+1', 'g+P C+1 c+F', 'g+P C+1 gc+1', 'g+P C+1 gc+F', 'gS C+1 d+1',
  'gS C+1 d+F', 'gS C+1 g+1', 'gS C+1 g+F', 'gS C+1 c+1', 'gS C+1 c+F', 'gS C+1 gc+1', 'gS C+1 gc+F', 'Cg+1',
  'c+F Cc+1', 'Cg+F', 'Dd+1', 'c+F Dd+1', 'Dd+F', 'c+F Dd+F', 'Bb+1', 'c+F Bb+1', 'Bb+F', 'c+F Bb+F',
  'c C s+F', 'cD s+1', 'cD sS+1', 'cD Ss+1', 'cC s+1', 'cC s+F', 'Cc s+1', 'Cc s+F', 'Cc sS+1', 'Cc sS+F',
  'Cc Ss+1', 'Cc Ss+F', 'c D s+1', 'c D s+F', 'c D sS+1', 'c D Ss+1', 'C d S+1', 'C d S+F', 'C d sS+1',
  'C d Ss+1', 'c C+1 s+1', 'c C+1 s+F', 'C c+1 D+1', 'C c+1 D+F', 'C c+1 S+1', 'C c+1 S+F', 'cC+1 d+1',
  'cC+1 d+F', 'cC+1 s+1', 'cC+1 s+F', 'Cc+1 d+1', 'Cc+1 d+F', 'Cc+1 D+1', 'Cc+1 D+F', 'Cc+1 b+1', 'Cc+1 b+F',
  'Cc+1 B+1', 'Cc+1 B+F', 'Cc+1 s+1', 'Cc+1 s+F', 'Cc+1 S+1', 'Cc+1 S+F', 'cC cB+F', 'cC dg+F', 'cC Cd+1',
  'cC Cd+F', 'cC gd+1', 'cC gd+F', 'cC dc+1', 'cC dc+F', 'cC BC+1', 'cC BC+F', 'c C cB+1', 'c C cB+F',
  'c C dg+1', 'c C Cd+1', 'c C Cd+F', 'c C gd+1', 'c C gd+F', 'c C dc+1', 'c C dc+F', 'c C BC+1', 'c C BC+F',
  'C c cD+1', 'C c cD+F', 'C c bg+1', 'C c bg+F', 'C c Cb+1', 'C c Cb+F', 'C c gb+1', 'C c gb+F', 'C c bc+1',
  'C c bc+F', 'C c DC+1', 'C c DC+F', 'Cc cB+1', 'Cc cB+F', 'Cc dg+1', 'Cc dg+F', 'Cc Cd+1', 'Cc Cd+F',
  'Cc gd+1', 'Cc gd+F', 'Cc dc+1', 'Cc dc+F', 'Cc BC+1', 'Cc BC+F', 'gc D+1', 'gc D+P', 'dc+P gc+1 b+F',
  'dc+P gc+1 s+1', 'dc+P gc+1 s+F', 'dc+P gc+1 c+1', 'dc+P gc+1 g+1', 'bc+P gc+1 d+1', 'bc+P gc+1 d+F',
  'bc+P gc+1 b+F', 'bc+P gc+1 s+1', 'bc+P gc+1 s+F', 'bc+P gc+1 c+1', 'bc+P gc+1 g+1', 'dc+P gcC+1 +F',
  'dc+P gcC+1 d+1', 'dc+P gcC+1 d+F', 'dc+P gcC+1 b+F', 'dc+P gcC+1 s+1', 'dc+P gcC+1 s+F', 'dc+P gcC+1 c+1',
  'dc+P gcC+1 c+F', 'dc+P gcC+1 g+1', 'dc+P gcC+1 g+F', 'dc+P gcC+1 C+1', 'dc+P gcC+1 C+F',
  'dc+P gcC+1 dc+1', 'dc+P gcC+1 dc+F',
];

// Minimal forms of the random words that the model at 9152db3 did not
// accept (600 words of 1 to 4 events, seed 1), where a family or a named
// witness does not already have the word.
export const rr9RandomWords = [
  'B+F B+1 cB', 'B+F B+P B', 'Bb+P', 'C c bC+1', 'c Ds+P', 'C gS+P', 'c s+1 s', 'C Sd+P', 'C+1 C +F',
  'CB+F Bc', 'cb+F bS', 'CB+F cB', 'Cc +F', 'Cc+P', 'cs+1 sD', 'cs+1 sS', 'dC Bc +1', 'Dd+P', 'gC S+1',
  's s s', 'S S S',
];

// The update queue re-queues a dropped update when a later commit skips
// it. The driver marks these traces and the replay does not grade them.
export const rr9OutsideWords = ['CS+F S D+F', 'CS+F SD+1', 'cb+F bd+1', 'C S +F SC+F', 'b+F b+1 b d+1'];
export const rr9OutsideFixtures = rr9OutsideWords.map((word) => fromWord(`o-${wordId(word)}`, word, 'rr9'));

export const rr9Fixtures = [
  ...rr9Words.map(([id, word]) => fromWord(id, word, 'rr9')),
  ...[...rr9SweepWords, ...rr9RandomWords].map((word) => fromWord(`w-${wordId(word)}`, word, 'rr9')),
];
