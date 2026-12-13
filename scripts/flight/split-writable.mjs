import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0120#b5
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

requireFlightRunner(import.meta.url);

const bounds = JSON.parse(readFileSync(new URL('../flight-split-writable.bounds.json', import.meta.url)));
const main = 0, debug = 1;
const endpoints = [main, debug];

function explore({ timing, empty, replay, capacity }, fault) {
  const words = [
    timing ? ['D(Tb)', 'D(O)', 'D(Te)', 'M'] : ['D(O)', 'M'],
    [...(timing ? ['N', 'O', 'Tb'] : ['O']), 'C', ...(empty ? ['B', 'A'] : []),
      'W', 'S', ...(timing ? ['Te'] : [])],
  ];
  const start = {
    queue: words, buffer: [[], []], seen: [[], []], pipe: 'unattached',
    calls: [], ends: [false, false], closed: false, ready: false, read: false,
  };
  const ready = s => s.seen[main].includes('M') && s.seen[debug].includes(timing ? 'Te' : 'S');
  const ownership = s => {
    for (const c of endpoints) {
      assert.deepEqual([...s.seen[c], ...s.buffer[c], ...s.queue[c]], words[c], 'ownership');
    }
  };
  const done = s => s.closed && s.read;
  const states = [start], keys = new Set([JSON.stringify(start)]);
  const witnesses = new Set();

  for (const s of states) {
    const successors = [];
    function step(update) {
      const t = structuredClone(s);
      update(t);
      ownership(t);
      const fingerprint = JSON.stringify(t);
      if (!keys.has(fingerprint)) {
        keys.add(fingerprint);
        states.push(t);
      }
      successors.push(t);
    }
    function flush(attach, count, pressure) {
      step(t => {
        if (attach) t.pipe = 'attached';
        const transfer = (c, n) => t.buffer[c].push(...t.queue[c].splice(0, n));
        transfer(debug, fault === 'stop-debug' ? 1 : t.queue[debug].length);
        if (t.pipe === 'attached') {
          transfer(main, fault === 'retry-false' && pressure === 'observed' ? count - 1 : count);
          if (pressure === 'observed') {
            if (fault === 'retry-false') t.buffer[main].push(t.queue[main][0]);
            t.pipe = 'paused';
          }
        }
        if (!t.queue[main].length && !t.queue[debug].length) {
          if (!t.calls.length) t.calls.push(debug);
          if (t.pipe === 'attached') {
            t.calls.push(main);
            t.pipe = 'ended';
          }
        }
        // A false from completeWriting is ignored, like an accepted true.
      });
    }
    if (s.pipe === 'unattached' && s.queue[debug].length) flush(false, 0, 'none');
    if (s.pipe === 'unattached' || s.pipe === 'paused') {
      const n = s.queue[main].length;
      flush(true, n, 'none');
      if (capacity === 'observed' || fault === 'retry-false') {
        for (let k = 1; k <= n; k++) flush(true, k, 'observed');
      }
    }
    for (const c of endpoints) {
      if (s.buffer[c].length) step(t => t.seen[c].push(t.buffer[c].shift()));
      if (s.calls.includes(c) && !s.buffer[c].length && !s.ends[c]) {
        step(t => {
          t.ends[c] = true;
          t.closed = fault === 'first-eof' || t.ends.every(Boolean);
        });
      }
    }
    if (!s.ready && (ready(s) || (fault === 'eof-readies' && s.ends[main]))) {
      step(t => { t.ready = true; });
    }
    if (s.ready && !s.read) step(t => { t.read = true; });

    for (const c of endpoints) {
      assert(!s.ends[c] || (s.calls.includes(c) && s.seen[c].length === words[c].length), 'reader EOF');
    }
    assert(s.queue[main].length === words[main].length || !s.queue[debug].length, 'debug first');
    assert(s.calls.every((c, i) => c === [debug, main][i] && s.queue.every(q => !q.length)), 'producer close');
    assert.equal(s.closed, s.ends.every(Boolean), 'second EOF');
    assert(!s.ready || ready(s), 'readiness');
    assert(!s.read || s.ready, 'demand');
    assert(done(s) || successors.length, 'service');

    const rank = t => 2 * t.queue.flat().length + t.buffer.flat().length
      + 2 - t.calls.length + 2 - t.ends.filter(Boolean).length + Number(!t.ready) + Number(!t.read);
    for (const t of successors) assert(rank(t) < rank(s), 'progress');
    if (!s.queue[debug].length && s.pipe === 'unattached') witnesses.add('debug drained before pipe');
    if (!s.queue[main].length && s.ends[main] && s.buffer[debug].length && !s.seen[debug].includes('S') && !s.ready) {
      witnesses.add('main EOF with unread debug');
    }
    if (!s.queue[main].length && s.pipe === 'paused' && s.calls.length === 1) {
      witnesses.add('last accepted main occurrence pauses');
    }
    if (s.queue[main].length && s.pipe === 'paused') witnesses.add('main suffix paused');
    if (s.ends[debug] && !s.ends[main]) witnesses.add('debug EOF first');
    if (s.closed && !s.ready) witnesses.add('service after both EOFs');
    if (s.closed && s.ready && !s.read) witnesses.add('demand after both EOFs');
    if (s.read && !s.ends.some(Boolean)) witnesses.add('demand before EOFs');
    if (replay && s.seen[debug].includes('W') && !ready(s)) witnesses.add('W milestone before readiness');
  }
  assert.deepEqual(witnesses, new Set([
    'debug drained before pipe', 'main EOF with unread debug', 'debug EOF first',
    'service after both EOFs',
    'demand after both EOFs', 'demand before EOFs',
    ...(capacity === 'observed' ? ['last accepted main occurrence pauses', 'main suffix paused'] : []),
    ...(replay ? ['W milestone before readiness'] : []),
  ]));
  return states.length;
}

for (const [label, bound] of Object.entries(bounds)) {
  let states = 0, profiles = 0;
  for (const timing of bound.timing) for (const empty of bound.empty) {
    for (const replay of bound.replay) for (const capacity of bound.capacity) {
      states += explore({ timing, empty, replay, capacity });
      profiles++;
    }
  }
  console.log(label, profiles, 'profiles,', states, 'states, witnesses checked');
}
for (const [fault, message] of [
  ['stop-debug', 'debug first'], ['retry-false', 'ownership'],
  ['first-eof', 'second EOF'], ['eof-readies', 'readiness'],
]) {
  assert.throws(() => explore({ timing: false, empty: false, replay: false, capacity: 'observed' }, fault),
    { code: 'ERR_ASSERTION', message: new RegExp(message) });
  console.log(fault, 'rejected by', message);
}
