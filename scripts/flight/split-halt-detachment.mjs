import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0123#b5
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

requireFlightRunner(import.meta.url);

const bounds = JSON.parse(readFileSync(new URL('../flight-split-halt-detachment.bounds.json', import.meta.url)));
const H = 'P:<empty>';
const greeting = 'span greeting';

function explore({ timing, replay, promise, pressure }, fault) {
  assert([timing, replay, promise].every(x => typeof x === 'boolean'));
  assert(['sampled', 'final-false', 'none'].includes(pressure));
  const main = timing ? ['D(Tb)', 'D(O)', 'D(Te)', 'M'] : ['D(O)', 'M'];
  const debug = [...(timing ? ['N', 'O', 'Tb'] : ['O']), ...(promise ? ['C', 'W'] : []),
    'S', ...(timing ? ['Te'] : [])];
  const word = [main, [...debug, ...(promise ? [H] : [])]];
  const initial = {
    pass: false, job: 0, reserved: promise, marker: false, flag: false, callback: false,
    owner: null, flow: true, paused: null, accepted: [0, 0], seen: [0, 0],
    ends: [], eof: [], closed: false, requestClosed: false,
    attempts: 0, handle: 'absent', listeners: false, demand: null, notified: false,
    ready: false, authored: null,
  };
  const states = [initial];
  const keys = new Set([JSON.stringify(initial)]);
  const witnesses = new Set();
  const owesMain = s => main.length - s.accepted[0];
  const recipe = s => s.seen[0] === main.length
    && s.seen[1] > debug.indexOf(timing ? 'Te' : 'S');
  const rank = s => 4 * Number(!s.pass) + (promise ? 2 * (3 - s.job) : 0)
    + 3 * owesMain(s) + Number(s.paused !== null) + Number(s.callback)
    + word[1].length - s.accepted[1]
    + word.flat().length - s.seen[0] - s.seen[1]
    + 4 - s.ends.length - s.eof.length
    + Number(!s.ready) + Number(s.authored === null)
    + Number(replay && promise && s.demand === null);

  function flush(t, from, count, sampled) {
    if (from === 'callback') {
      t.callback = false;
      t.flag = false;
      if (fault === 'drop-callback-when-detached' && !t.flow) return;
    }
    if (t.marker && (from !== 'drain' || fault !== 'drain-skips-debug')) {
      t.marker = false;
      t.reserved = false;
      t.accepted[1]++;
      t.owner = from;
    }
    if (t.flow) {
      t.flag = false;
      t.accepted[0] += count - Number(sampled && fault === 'retain-accepted');
      if (sampled || (from === 'first' && pressure === 'final-false' && fault === 'sample-final')) {
        t.flow = false;
        t.paused = owesMain(t) ? 'suffix' : 'close-only';
      }
    }
    if (owesMain(t) && fault !== 'end-debug-with-main-debt') return;
    if (!t.reserved && !t.ends.includes(1)) t.ends.push(1);
    if (t.flow) {
      t.ends.push(0);
      t.requestClosed = true;
      t.flow = false;
    }
  }

  for (const s of states) {
    const seenH = promise && s.seen[1] === word[1].length;
    const attempt = replay && promise && s.seen[1] > debug.indexOf('W');
    assert.equal(s.attempts, Number(attempt), 'W attempt');
    assert.equal(s.closed, s.eof.length === 2, 'second EOF');
    assert.equal(s.handle, seenH ? 'halted' : attempt ? 'pending' : 'absent', 'halt retained');
    assert.equal(s.listeners, s.demand === 'pending' && !seenH, 'listeners cleared');
    assert(!s.notified, 'no callback notification');
    assert(!s.ready || recipe(s), 'authored recipes');
    assert(s.authored === null || (s.ready && s.authored === greeting), 'authored projection');
    assert.equal(s.requestClosed, s.ends.includes(0), 'main end sets CLOSED');
    assert.equal(s.reserved, promise && s.owner === null, 'reservation paid only on marker submission');
    assert.equal(s.marker, promise && s.job > 0 && s.reserved, 'one queued marker');
    assert(!s.ends.includes(1) || (!owesMain(s) && !s.reserved), 'debug close guards');
    assert(!s.ends.includes(0) || (!owesMain(s) && s.paused === null), 'main close guards');
    assert.equal(s.flow, !s.pass, 'main is closed or detached after first flush');
    assert.equal(s.paused !== null, s.pass && !s.requestClosed, 'drain owns main resume');
    assert(!s.flag || s.callback, 'flag implies callback, not conversely');
    for (const c of [0, 1]) {
      assert(s.seen[c] <= s.accepted[c] && s.accepted[c] <= word[c].length, 'FIFO ownership cuts');
      if (s.eof.includes(c)) assert(s.ends.includes(c) && s.seen[c] === word[c].length, 'EOF follows end and delivery');
    }

    let successors = 0;
    const step = update => {
      const t = structuredClone(s);
      update(t);
      assert(rank(t) < rank(s), 'finite effective service');
      successors++;
      const key = JSON.stringify(t);
      if (!keys.has(key)) {
        keys.add(key);
        states.push(t);
      }
    };
    function mainFlush(from) {
      const debt = owesMain(s);
      const choices = [[debt, false]];
      if (pressure === 'sampled') {
        for (let count = 1; count <= debt; count++) choices.push([count, true]);
      }
      for (const [count, sampled] of choices) step(t => {
        if (from === 'first') {
          t.pass = true;
          t.accepted[1] = debug.length;
        }
        t.flow = true;
        t.paused = null;
        flush(t, from, count, sampled);
        assert.equal(t.accepted[0], s.accepted[0] + count, 'sampled entry already accepted');
        assert.equal(t.paused !== null, sampled, 'final write capacity not sampled');
        if (from === 'drain' && s.marker) assert.equal(t.owner, 'drain', 'drain submits marker first');
        if (from === 'drain' && promise && s.paused) {
          witnesses.add(`${s.paused}:${s.reserved ? 'queued' : 'paid'}`);
        }
      });
    }

    if (!s.pass) {
      mainFlush('first');
    } else if (promise && s.job < 3) {
      // First-pass checkpoint: halt, local resolver, then cancelled reaction.
      step(t => {
        if (t.job++ === 0) {
          t.marker = true;
          t.flag = t.callback = true;
        } else if (t.job === 3 && fault === 'late-definition') {
          t.accepted[1]++;
        }
      });
    } else {
      if (s.callback && (s.flag || fault !== 'flag-cancels-callback')) step(t => {
        flush(t, 'callback', 0, false);
        if (s.marker) assert.equal(t.owner, 'callback', 'scheduled callback submits marker while detached or CLOSED');
        else assert.deepEqual([t.accepted, t.ends], [s.accepted, s.ends], 'stale callback has no output');
      });
      if (s.paused) mainFlush('drain');

      for (const c of [0, 1]) {
        if (s.seen[c] < s.accepted[c]) step(t => {
          const row = word[c][t.seen[c]++];
          if (row === 'W' && replay) {
            t.attempts++;
            t.handle = 'pending';
          }
          if (row === H) {
            t.handle = 'halted';
            t.listeners = false;
          }
        });
        if (s.ends.includes(c) && s.seen[c] === word[c].length && !s.eof.includes(c)) step(t => {
          t.eof.push(c);
          t.closed = fault === 'first-eof' || t.eof.length === 2;
          if (t.closed && t.handle === 'halted' && fault === 'reject-halted') t.handle = 'errored';
        });
      }
      if (!s.ready && recipe(s)) step(t => { t.ready = true; });
      if (s.ready && s.authored === null) step(t => { t.authored = greeting; });
      if (attempt && s.demand === null) step(t => {
        t.demand = seenH ? s.closed ? 'closed' : 'halted' : 'pending';
        t.listeners = !seenH;
        if (seenH && fault === 'settle-halted-demand') t.notified = true;
      });
    }
    if (s.owner === 'drain' && s.callback && !s.flag) witnesses.add('callback survives drain');
    if (s.owner === 'drain' && s.requestClosed && !s.callback) witnesses.add('stale callback serviced');
    if (s.paused === 'close-only' && s.authored === greeting) witnesses.add('authored before main end');
    if (promise && s.eof[0] === 0 && !seenH) witnesses.add('main EOF before halt');
    if (s.owner === 'callback' && s.paused === 'suffix' && !s.ends.length) witnesses.add('paid without end');
    if (s.owner === 'callback' && s.paused === 'close-only' && s.ends.join() === '1') witnesses.add('debug end while detached');
    if (promise && s.authored === greeting && !seenH) witnesses.add('authored before halt');
    if (s.closed && s.authored === null) witnesses.add('authored available after shared close');

    if (!successors) {
      assert(!s.callback && s.closed && s.authored === greeting && (!attempt || s.demand !== null), 'unfinished service');
      witnesses.add(`terminal:${s.eof.join()}:${s.demand}`);
    }
  }

  if (promise && pressure === 'sampled') {
    for (const pause of ['suffix', 'close-only']) {
      for (const when of ['queued', 'paid']) assert(witnesses.has(`${pause}:${when}`), `${pause}:${when}`);
    }
    for (const name of ['callback survives drain', 'stale callback serviced', 'paid without end',
      'debug end while detached', 'authored before main end']) {
      assert(witnesses.has(name), name);
    }
  }
  if (promise) {
    assert(witnesses.has('authored before halt'));
    assert(witnesses.has('main EOF before halt'));
  }
  assert(witnesses.has('authored available after shared close'));
  for (const order of ['0,1', '1,0']) {
    for (const demand of promise && replay ? ['pending', 'halted', 'closed'] : [null]) {
      assert(witnesses.has(`terminal:${order}:${demand}`), 'EOF/demand witness');
    }
  }
  return states.length;
}

for (const [name, profile] of Object.entries(bounds)) {
  for (const timing of profile.timing) for (const replay of profile.replay)
    for (const promise of profile.promise) for (const pressure of profile.pressure) {
      const states = explore({ timing, replay, promise, pressure });
      console.log(`${name} timing=${timing} replay=${replay} promise=${promise} pressure=${pressure}: ${states} states`);
    }
}
for (const [fault, reason] of Object.entries({
  'retain-accepted': 'sampled entry already accepted',
  'sample-final': 'final write capacity not sampled',
  'drain-skips-debug': 'drain submits marker first',
  'drop-callback-when-detached': 'scheduled callback submits marker',
  'flag-cancels-callback': 'unfinished service',
  'end-debug-with-main-debt': 'debug close guards',
  'late-definition': 'FIFO ownership cuts',
  'first-eof': 'second EOF',
  'reject-halted': 'halt retained',
  'settle-halted-demand': 'no callback notification',
})) {
  assert.throws(() => explore({
    timing: true, replay: true, promise: true, pressure: fault === 'sample-final' ? 'final-false' : 'sampled',
  }, fault), error => error.code === 'ERR_ASSERTION' && error.message.startsWith(reason), fault);
  console.log(`control ${fault}: rejected by ${reason}`);
}
