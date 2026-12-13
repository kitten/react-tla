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
  // A later commit skips the dropped update and re-queues its lane.
  ['n3-requeue-sync-pass', 'CS+F S D+F'], ['n3-requeue-sync-yield', 'CS+F SD+1'],
  ['n3-requeue-continuous', 'cb+F bd+1'], ['n3-requeue-default', 'cd+P db+F'],
  ['n3-requeue-transition', 'C S +F SC+F'], ['n3-requeue-later', 'b+F b+1 b d+1'],
  ['n3-requeue-walk', 'CB +F B cS'], ['n3-requeue-walk-stays', 'CB+F B S'],
  ['n3-requeue-claimed-sync', 's s sgd'], ['n3-requeue-priority', 'cdC+P db+F'], ['n3-requeue-value', 'c d+F d c+P c'],
  ['n3-requeue-gesture-first', 'CS+F S C g+F'], ['n3-requeue-gesture-last', 'CS+F S c C g+F'],
  ['n3-requeue-passive', 'CS+F S C+P sS'], ['n3-requeue-kept', 'cd+P d cd+F'],
  ['n3-requeue-continuous-priority', 'cb+F b c C+F'], ['n3-requeue-window-value', 'b+P b+1 bd+1 c+P'],
  ['n3-requeue-again-value', 's s sbc+1'],
  // The Scheduler pops a finished task only while it is first in its queue.
  ['x-finished-task-stays', 'B+1 B+1 B D+1 +1'], ['x-finished-task-reached', 'B+1 B+1 B D+1 +1 +1'],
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
  // A commit after an update that React dropped as a no-op.
  for (const stale of ['CS+F S', 'cb+F b', 'D+1 D+1 D', 'cs+F s', 'cd+P d']) {
    for (const next of ['D', 'd', 'B', 'b', 'C', 'c', 'S', 's', 'g', 'gD', 'C g', 'c C g']) {
      for (const stop of ['+1', '+F']) words.add(`${stale}${next}${stop}`).add(`${stale} ${next}${stop}`);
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
  'dc+P gcC+1 dc+1', 'dc+P gcC+1 dc+F', 'CS+F S D+1', 'CS+F SD+F', 'CS+F Sd+1', 'CS+F S d+1', 'CS+F Sd+F',
  'CS+F S d+F', 'CS+F SB+1', 'CS+F S B+1', 'CS+F SB+F', 'CS+F S B+F', 'CS+F Sb+1', 'CS+F S b+1', 'CS+F Sb+F',
  'CS+F S b+F', 'CS+F SC+1', 'CS+F S C+1', 'CS+F SC+F', 'CS+F S C+F', 'CS+F Sc+1', 'CS+F S c+1', 'CS+F Sc+F',
  'CS+F S c+F', 'CS+F SS+1', 'CS+F S S+1', 'CS+F SS+F', 'CS+F S S+F', 'CS+F Ss+1', 'CS+F S s+1', 'CS+F Ss+F',
  'CS+F S s+F', 'CS+F Sg+1', 'CS+F S g+1', 'CS+F Sg+F', 'CS+F S g+F', 'CS+F S gD+1', 'CS+F S gD+F',
  'CS+F SC g+1', 'CS+F S C g+1', 'CS+F SC g+F', 'CS+F Sc C g+1', 'CS+F S c C g+1', 'CS+F Sc C g+F',
  'cb+F bD+1', 'cb+F b D+1', 'cb+F bD+F', 'cb+F b D+F', 'cb+F b d+1', 'cb+F bd+F', 'cb+F b d+F', 'cb+F bB+1',
  'cb+F b B+1', 'cb+F bB+F', 'cb+F b B+F', 'cb+F bb+1', 'cb+F b b+1', 'cb+F bb+F', 'cb+F b b+F', 'cb+F bC+1',
  'cb+F b C+1', 'cb+F bC+F', 'cb+F b C+F', 'cb+F bc+1', 'cb+F b c+1', 'cb+F bc+F', 'cb+F b c+F', 'cb+F bS+1',
  'cb+F b S+1', 'cb+F bS+F', 'cb+F b S+F', 'cb+F bs+1', 'cb+F b s+1', 'cb+F bs+F', 'cb+F b s+F', 'cb+F bg+1',
  'cb+F b g+1', 'cb+F bg+F', 'cb+F b g+F', 'cb+F bgD+1', 'cb+F b gD+1', 'cb+F bgD+F', 'cb+F b gD+F',
  'cb+F bC g+1', 'cb+F b C g+1', 'cb+F bC g+F', 'cb+F b C g+F', 'cb+F bc C g+1', 'cb+F b c C g+1',
  'cb+F bc C g+F', 'cb+F b c C g+F', 'D+1 D+1 DD+1', 'D+1 D+1 D D+1', 'D+1 D+1 DD+F', 'D+1 D+1 D D+F',
  'D+1 D+1 Dd+1', 'D+1 D+1 D d+1', 'D+1 D+1 Dd+F', 'D+1 D+1 D d+F', 'D+1 D+1 DB+1', 'D+1 D+1 D B+1',
  'D+1 D+1 DB+F', 'D+1 D+1 D B+F', 'D+1 D+1 Db+1', 'D+1 D+1 D b+1', 'D+1 D+1 Db+F', 'D+1 D+1 D b+F',
  'D+1 D+1 DC+1', 'D+1 D+1 D C+1', 'D+1 D+1 DC+F', 'D+1 D+1 D C+F', 'D+1 D+1 Dc+1', 'D+1 D+1 D c+1',
  'D+1 D+1 Dc+F', 'D+1 D+1 D c+F', 'D+1 D+1 DS+1', 'D+1 D+1 D S+1', 'D+1 D+1 DS+F', 'D+1 D+1 D S+F',
  'D+1 D+1 Ds+1', 'D+1 D+1 D s+1', 'D+1 D+1 Ds+F', 'D+1 D+1 D s+F', 'D+1 D+1 Dg+1', 'D+1 D+1 D g+1',
  'D+1 D+1 Dg+F', 'D+1 D+1 D g+F', 'D+1 D+1 DgD+1', 'D+1 D+1 D gD+1', 'D+1 D+1 DgD+F', 'D+1 D+1 D gD+F',
  'D+1 D+1 DC g+1', 'D+1 D+1 D C g+1', 'D+1 D+1 DC g+F', 'D+1 D+1 D C g+F', 'D+1 D+1 Dc C g+1',
  'D+1 D+1 D c C g+1', 'D+1 D+1 Dc C g+F', 'D+1 D+1 D c C g+F', 'cs+F sD+1', 'cs+F s D+1', 'cs+F sD+F',
  'cs+F s D+F', 'cs+F sd+1', 'cs+F s d+1', 'cs+F sd+F', 'cs+F s d+F', 'cs+F sB+1', 'cs+F s B+1', 'cs+F sB+F',
  'cs+F s B+F', 'cs+F sb+1', 'cs+F s b+1', 'cs+F sb+F', 'cs+F s b+F', 'cs+F sC+1', 'cs+F s C+1', 'cs+F sC+F',
  'cs+F s C+F', 'cs+F sc+1', 'cs+F s c+1', 'cs+F sc+F', 'cs+F s c+F', 'cs+F sS+1', 'cs+F s S+1', 'cs+F sS+F',
  'cs+F s S+F', 'cs+F ss+1', 'cs+F s s+1', 'cs+F ss+F', 'cs+F s s+F', 'cs+F sg+1', 'cs+F s g+1', 'cs+F sg+F',
  'cs+F s g+F', 'cs+F sgD+1', 'cs+F s gD+1', 'cs+F sgD+F', 'cs+F s gD+F', 'cs+F sC g+1', 'cs+F s C g+1',
  'cs+F sC g+F', 'cs+F s C g+F', 'cs+F sc C g+1', 'cs+F s c C g+1', 'cs+F sc C g+F', 'cs+F s c C g+F',
  'cd+P dD+1', 'cd+P d D+1', 'cd+P dD+F', 'cd+P d D+F', 'cd+P dd+1', 'cd+P d d+1', 'cd+P dd+F', 'cd+P d d+F',
  'cd+P dB+1', 'cd+P d B+1', 'cd+P dB+F', 'cd+P d B+F', 'cd+P db+1', 'cd+P d b+1', 'cd+P d b+F', 'cd+P dC+1',
  'cd+P d C+1', 'cd+P dC+F', 'cd+P d C+F', 'cd+P dc+1', 'cd+P d c+1', 'cd+P dc+F', 'cd+P d c+F', 'cd+P dS+1',
  'cd+P d S+1', 'cd+P dS+F', 'cd+P d S+F', 'cd+P ds+1', 'cd+P d s+1', 'cd+P ds+F', 'cd+P d s+F', 'cd+P dg+1',
  'cd+P d g+1', 'cd+P dg+F', 'cd+P d g+F', 'cd+P dgD+1', 'cd+P d gD+1', 'cd+P dgD+F', 'cd+P d gD+F',
  'cd+P dC g+1', 'cd+P d C g+1', 'cd+P dC g+F', 'cd+P d C g+F', 'cd+P dc C g+1', 'cd+P d c C g+1',
  'cd+P dc C g+F', 'cd+P d c C g+F',
];

// Minimal forms of the random words that the model at 9152db3 did not
// accept (600 words of 1 to 4 events, seed 1), where a family or a named
// witness does not already have the word.
export const rr9RandomWords = [
  'B+F B+1 cB', 'B+F B+P B', 'Bb+P', 'C c bC+1', 'c Ds+P', 'C gS+P', 'c s+1 s', 'C Sd+P', 'C+1 C +F',
  'CB+F Bc', 'cb+F bS', 'CB+F cB', 'Cc +F', 'Cc+P', 'cs+1 sD', 'cs+1 sS', 'dC Bc +1', 'Dd+P', 'gC S+1',
  's s s', 'S S S',
];

export const rr9Fixtures = [
  ...rr9Words.map(([id, word]) => fromWord(id, word, 'rr9')),
  ...[...rr9SweepWords, ...rr9RandomWords].map((word) => fromWord(`w-${wordId(word)}`, word, 'rr9')),
];

// Regression witnesses used by the negative and mutant tests.
export const rr9TestFixtures = [
  fromWord('refresh-requeue-sync-pass', 'CS+F S S D+F', 'rr9'),
  fromWord('refresh-requeue-gesture-first', 'CS+F S S C g+F', 'rr9'),
  fromWord('refresh-requeue-gesture-last', 'CS+F S S c C g+F', 'rr9'),
  fromWord('requeue-replaced-default', 'D+F D+F D B D+1', 'rr9'),
  fromWord('requeue-default-after-blocking', 'D+F D+F D B+1 b+1', 'rr9'),
];
