import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0121#b5
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

requireFlightRunner(import.meta.url);

const bounds = JSON.parse(readFileSync(new URL('../flight-split-late-debug.bounds.json', import.meta.url)));
const scalar = 'settled';
const main = 0;
const debug = 1;

function explore({ timing, replay, promises }, fault) {
  assert(promises === 0 || promises === 1, 'scope');
  const promise = promises === 1;
  const words = [
    timing ? ['D(Tb)', 'D(O)', 'D(Te)', 'M'] : ['D(O)', 'M'],
    [...(timing ? ['N', 'O', 'Tb'] : ['O']), 'C', 'W', 'S', ...(timing ? ['Te'] : [])],
  ];
  const states = [{
    phase: 'attached', jobs: [], reservation: 0, queued: [], scheduled: false,
    buffer: [[], []], seen: [[], []], calls: [], eof: [false, false],
    closed: false, ready: false, observed: null, handle: 'absent', attempts: 0, result: null,
  }];
  const keys = new Set();
  const witnesses = new Set();
  const reached = (s, channel, row) => s.seen[channel].includes(row);
  const recipe = s => reached(s, main, 'M') && reached(s, debug, timing ? 'Te' : 'S');
  const ended = (s, channel) => s.calls.includes(channel);
  const done = s => s.closed && s.observed !== null && s.phase === 'drained'
    && (!replay || !promise || s.result === scalar);
  const rank = s => ({ attached: 4, reaction: 3, halt: 2, scheduled: 1, drained: 0 })[s.phase]
    + words.flat().length + promises - s.seen.flat().length
    + s.eof.filter(eof => !eof).length + Number(!s.ready) + Number(s.observed === null);

  for (const s of states) {
    const next = [];
    const step = update => {
      const t = structuredClone(s);
      update(t);
      next.push(t);
      const key = JSON.stringify(t);
      if (!keys.has(key)) {
        keys.add(key);
        states.push(t);
      }
    };
    switch (s.phase) {
      case 'attached':
        step(t => {
          t.buffer = structuredClone(words);
          t.reservation = promise && fault !== 'drop-reservation' ? 1 : 0;
          t.calls = t.reservation ? [main] : [debug, main];
          t.jobs = promise ? (fault === 'halt-first' ? ['halt', 'fulfill'] : ['fulfill', 'halt']) : [];
          t.phase = promise ? 'reaction' : 'drained';
        });
        break;
      case 'reaction':
        step(t => {
          assert.equal(t.jobs.shift(), 'fulfill', 'FIFO jobs');
          t.queued.push('P');
          t.reservation--;
          t.scheduled = fault !== 'skip-closed-request';
          t.phase = 'halt';
        });
        break;
      case 'halt':
        step(t => {
          assert.equal(t.jobs.shift(), 'halt', 'FIFO jobs');
          t.phase = 'scheduled';
        });
        break;
      case 'scheduled':
        if (s.scheduled) step(t => {
          t.buffer[debug].push(...t.queued.splice(0));
          t.calls.push(debug);
          t.scheduled = false;
          t.phase = 'drained';
        });
        break;
    }

    // Independent bridge service after the first-pass microtask checkpoint.
    if (s.phase === 'scheduled' || s.phase === 'drained') {
      for (const c of [main, debug]) {
        if (s.buffer[c].length) step(t => {
          const row = t.buffer[c].shift();
          const seenW = reached(t, debug, 'W');
          t.seen[c].push(row);
          if (row === 'W' && replay && (!promise || fault !== 'wait-for-result' || reached(t, debug, 'P'))) {
            t.attempts++;
            if (promise) t.handle = 'pending';
          }
          if (row === 'P' && seenW && t.handle === 'pending') t.handle = 'retained';
        });
        if (ended(s, c) && !s.buffer[c].length && !s.eof[c]) step(t => {
          t.eof[c] = true;
          t.closed = fault === 'first-eof' || t.eof.every(Boolean);
        });
      }
      if (!s.ready && recipe(s)) step(t => { t.ready = true; });
      if (s.ready && s.observed === null) step(t => { t.observed = 'span greeting'; });
      if (s.handle === 'retained' && s.result === null) step(t => { t.result = scalar; });
    }

    assert.equal(s.closed, s.eof.every(Boolean), 'second EOF');
    assert(!s.ready || recipe(s), 'recipe readiness');
    assert(s.observed === null || (s.ready && s.observed === 'span greeting'), 'authored observation');
    const W = reached(s, debug, 'W');
    const P = reached(s, debug, 'P');
    assert.equal(s.attempts, Number(replay && W), 'W attempt');
    assert.equal(s.handle, promise && replay && W ? (P ? 'retained' : 'pending') : 'absent', 'strong handle');
    assert(s.result === null || (s.handle === 'retained' && s.result === scalar), 'result observation');
    if (ended(s, main)) {
      assert.deepEqual([...s.seen[main], ...s.buffer[main]], words[main], 'main ownership');
      const debt = s.reservation + s.queued.length + Number([...s.buffer[debug], ...s.seen[debug]].includes('P'));
      assert.equal(debt, promises, 'reservation conservation');
      assert.deepEqual([...s.seen[debug], ...s.buffer[debug], ...s.queued],
        [...words[debug], ...(promise && s.reservation === 0 ? ['P'] : [])], 'debug ownership');
      assert.deepEqual(s.calls, promise ? (s.phase === 'drained' ? [main, debug] : [main])
        : [debug, main], 'producer end order');
    }
    for (const c of [main, debug]) {
      assert(!s.eof[c] || (ended(s, c) && !s.buffer[c].length), 'reader EOF');
    }
    assert(done(s) || next.length, 'service');
    const remaining = t => rank(t) + Number(t.result === null && replay && promise);
    for (const t of next) assert(remaining(t) < remaining(s), 'progress');

    if (s.phase === 'reaction' && s.reservation === 1 && !s.queued.length && ended(s, main)) {
      witnesses.add('main ends with unqueued reservation');
    }
    if (s.phase === 'scheduled' && s.scheduled && s.queued[0] === 'P' && ended(s, main)) {
      witnesses.add('closed main with scheduled definition');
    }
    if (s.eof[main] && !s.eof[debug]) witnesses.add('main EOF first');
    if (s.eof[debug] && !s.eof[main]) witnesses.add('debug EOF first');
    if (s.eof[main] && s.queued[0] === 'P' && !ended(s, debug)) witnesses.add('main EOF before debug end');
    if (s.observed !== null && promise && !P) witnesses.add('authored observation before definition');
    if (s.closed && !s.ready) witnesses.add('readiness after both EOFs');
    if (s.attempts && promise && !P) witnesses.add('W attempt with pending handle');
    if (s.closed && s.handle === 'retained' && s.result === null) witnesses.add('scalar demand after both EOFs');
  }
  assert.deepEqual(witnesses, new Set([
    'main EOF first', 'debug EOF first', 'readiness after both EOFs',
    ...(promise ? ['main ends with unqueued reservation', 'closed main with scheduled definition',
      'main EOF before debug end', 'authored observation before definition'] : []),
    ...(promise && replay ? ['W attempt with pending handle', 'scalar demand after both EOFs'] : []),
  ]));
  return states.length;
}

for (const [label, bound] of Object.entries(bounds)) {
  let states = 0;
  let profiles = 0;
  for (const timing of bound.timing) for (const replay of bound.replay) for (const promises of bound.promises) {
    states += explore({ timing, replay, promises });
    profiles++;
  }
  console.log(label, profiles, 'profiles,', states, 'states, witnesses checked');
}
for (const [fault, message] of [
  ['drop-reservation', 'reservation conservation'], ['halt-first', 'FIFO jobs'],
  ['skip-closed-request', 'service'], ['first-eof', 'second EOF'], ['wait-for-result', 'W attempt'],
]) {
  assert.throws(() => explore({ timing: false, replay: true, promises: 1 }, fault),
    { code: 'ERR_ASSERTION', message: new RegExp(message) });
  console.log(fault, 'rejected by', message);
}
