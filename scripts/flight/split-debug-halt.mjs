import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0122#b5
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

requireFlightRunner(import.meta.url);

const bounds = JSON.parse(readFileSync(new URL('../flight-split-debug-halt.bounds.json', import.meta.url)));
const M = 0;
const D = 1;
const H = 'P:<empty>';
const greeting = 'span greeting';

function explore({ timing, replay, diagnostics }, fault) {
  assert(['none', 'scalar', 'promise'].includes(diagnostics)
    && typeof timing === 'boolean' && typeof replay === 'boolean', 'profile bound');
  const hasW = diagnostics !== 'none';
  const hasP = diagnostics === 'promise';
  const prefix = [
    timing ? ['D(Tb)', 'D(O)', 'D(Te)', 'M'] : ['D(O)', 'M'],
    [...(timing ? ['N', 'O', 'Tb'] : ['O']), ...(hasW ? ['C', 'W'] : []), 'S', ...(timing ? ['Te'] : [])],
  ];
  const full = [prefix[M], [...prefix[D], ...(hasP ? [H] : [])]];
  const initial = {
    phase: 'attached', debt: 0, queued: [], scheduled: false, cancelled: false,
    buffer: [[], []], seen: [[], []], ends: [], eof: [], closed: false,
    attempts: 0, handle: 'absent', listeners: false, notified: null, demand: null,
    ready: false, authored: null, fulfilled: false,
  };
  const states = [initial];
  const keys = new Set([JSON.stringify(initial)]);
  const witnesses = new Set();
  const recipe = s => s.seen[M].includes('M') && s.seen[D].includes(timing ? 'Te' : 'S');
  const rank = s => ({ attached: 3, reserved: 2, queued: 1, drained: 0 })[s.phase]
    + full.flat().length - s.seen.flat().length + 2 - s.eof.length
    + Number(!s.ready) + Number(s.authored === null)
    + Number(hasP && !s.fulfilled) + Number(hasP && replay && s.demand === null);

  for (const s of states) {
    const installed = s.phase !== 'attached';
    const paid = s.phase === 'drained';
    const seenH = s.seen[D].includes(H);
    const attempt = replay && s.seen[D].includes('W');
    assert.equal(s.attempts, Number(attempt), 'attempt at W dispatch');
    assert.equal(s.closed, s.eof.length === 2, 'second EOF only');
    assert.equal(s.debt, Number(hasP && installed && !paid), 'debug debt');
    assert.deepEqual(s.queued, s.phase === 'queued' ? [H] : [], 'one explicit marker');
    assert.deepEqual(s.ends, !installed ? [] : !hasP ? [D, M] : paid ? [M, D] : [M], 'producer ends');
    assert.equal(s.cancelled, hasP && (paid || s.phase === 'queued'), 'cancel before late reaction');
    assert.equal(s.scheduled, s.phase === 'queued', 'debug-only flush scheduled');
    for (const c of [M, D]) {
      const accepted = !installed ? [] : paid ? full[c] : prefix[c];
      assert.deepEqual([...s.seen[c], ...s.buffer[c]], accepted, 'accepted FIFO word');
      if (s.eof.includes(c)) {
        assert(s.ends.includes(c) && !s.buffer[c].length, 'EOF after its word and end');
      }
    }
    assert.equal(s.handle, seenH ? 'halted' : attempt && hasP ? 'pending' : 'absent', 'explicit halt retained');
    assert.equal(s.listeners, s.demand === 'pending' && !seenH, 'halt clears listeners');
    assert.equal(s.notified, null, 'no settlement callback');
    assert(!s.ready || recipe(s), 'ordinary readiness');
    assert(s.authored === null || (s.ready && s.authored === greeting), 'authored observation');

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
    if (!installed) {
      step(t => {
        t.buffer = structuredClone(prefix);
        t.debt = hasP && fault !== 'erase-reservation' ? 1 : 0;
        t.ends = t.debt ? [M] : [D, M];
        t.phase = hasP ? 'reserved' : 'drained';
      });
    } else if (s.phase === 'reserved') {
      step(t => {
        t.cancelled = true;
        if (fault !== 'omit-marker') t.queued.push(H);
        t.scheduled = fault !== 'skip-closed-flush';
        t.phase = 'queued';
      });
    } else {
      if (s.scheduled) step(t => {
        t.debt -= t.queued.length;
        t.buffer[D].push(...t.queued.splice(0));
        t.ends.push(D);
        t.scheduled = false;
        t.phase = 'drained';
      });
      // A later local resolver queues a reaction. Collapse that reaction into
      // this event because its cancelled branch has no transport effect.
      if (hasP && !s.fulfilled) step(t => {
        t.fulfilled = true;
        if (!t.cancelled || fault === 'late-definition') t.queued.push('P:scalar');
      });

      for (const c of [M, D]) {
        if (s.buffer[c].length) step(t => {
          const row = t.buffer[c].shift();
          t.seen[c].push(row);
          if (row === 'W' && replay && fault !== 'wait-at-W') {
            t.attempts++;
            if (hasP) t.handle = 'pending';
          }
          if (row === H) {
            if (fault !== 'ignore-marker') t.handle = 'halted';
            if (fault !== 'keep-listeners') t.listeners = false;
          }
        });
        if (s.ends.includes(c) && !s.buffer[c].length && !s.eof.includes(c)) step(t => {
          t.eof.push(c);
          t.closed = fault === 'first-eof' || t.eof.length === 2;
          if (t.closed && (t.handle === 'pending' || (fault === 'reject-halted' && t.handle === 'halted'))) {
            t.handle = 'errored';
            if (t.listeners) t.notified = 'reject';
            t.listeners = false;
          }
        });
      }

      if (!s.ready && recipe(s)) step(t => { t.ready = true; });
      if (s.ready && s.authored === null) step(t => {
        t.authored = greeting;
        if (s.closed) witnesses.add('authored-after-close');
      });
      if (hasP && attempt && s.demand === null) {
        if (s.handle === 'pending') step(t => { t.demand = 'pending'; t.listeners = true; });
        if (s.handle === 'halted') step(t => {
          t.demand = s.closed ? 'first-after-close' : 'first-after-marker';
          if (s.closed && fault === 'settle-late-demand') t.notified = 'resolve';
        });
      }
    }

    if (hasP && !seenH && s.authored === greeting) witnesses.add('authored-before-halt-dispatch');
    if (hasP && !s.fulfilled && s.closed) witnesses.add('closed-before-local-fulfillment');
    if (hasP && s.fulfilled && s.phase === 'queued') witnesses.add('local-fulfillment-before-debug-end');
    if (hasP && s.eof[0] === M && !seenH) witnesses.add('main-eof-before-halt-dispatch');
    if (!successors) {
      assert(paid && s.closed && s.authored === greeting && (!hasP || s.fulfilled)
        && (!hasP || !replay || s.demand !== null), 'unfinished stall');
      witnesses.add(`terminal:${s.eof.join(',')}:${s.demand}`);
    }
  }

  for (const order of [[M, D], [D, M]]) {
    for (const demand of hasP && replay ? ['pending', 'first-after-marker', 'first-after-close'] : [null]) {
      assert(witnesses.has(`terminal:${order.join(',')}:${demand}`), 'EOF/demand witness');
    }
  }
  if (hasP) for (const witness of [
    'authored-before-halt-dispatch', 'closed-before-local-fulfillment',
    'local-fulfillment-before-debug-end', 'main-eof-before-halt-dispatch', 'authored-after-close',
  ]) assert(witnesses.has(witness), witness);
  return states.length;
}

for (const [name, profile] of Object.entries(bounds)) {
  for (const timing of profile.timing) for (const replay of profile.replay) for (const diagnostics of profile.diagnostics) {
    const states = explore({ timing, replay, diagnostics });
    console.log(`${name} timing=${timing} replay=${replay} diagnostic=${diagnostics}: ${states} states`);
  }
}

for (const [fault, reason] of Object.entries({
  'erase-reservation': 'debug debt',
  'omit-marker': 'one explicit marker',
  'skip-closed-flush': 'debug-only flush scheduled',
  'late-definition': 'one explicit marker',
  'first-eof': 'second EOF only',
  'wait-at-W': 'attempt at W dispatch',
  'ignore-marker': 'explicit halt retained',
  'keep-listeners': 'halt clears listeners',
  'reject-halted': 'explicit halt retained',
  'settle-late-demand': 'no settlement callback',
})) {
  assert.throws(() => explore({ timing: true, replay: true, diagnostics: 'promise' }, fault),
    error => error.code === 'ERR_ASSERTION' && error.message.startsWith(reason), fault);
  console.log(`control ${fault}: rejected by ${reason}`);
}
