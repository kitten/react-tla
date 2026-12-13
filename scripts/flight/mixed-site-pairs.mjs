import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { fixture, profiles } from '../flight-mixed-iterator-fixture.mjs';

requireFlightRunner(import.meta.url);

export function programFor(profile, handles) {
  return handles.flatMap(({ calls }, h) => {
    const counts = profile === 'X-alt' && h === 0 ? [...calls].reverse() : calls;
    return counts.flatMap(count => Array.from({ length: count }, (_, k) => ({ h, k: k + 1 })));
  });
}

export function lanesFor(handles) {
  const word = fixture(handles);
  let offset = word.rootLength;
  const lanes = word.blocks.map(sizes => sizes.flatMap((size, block) => {
    const rows = word.rows.slice(offset, offset + size);
    offset += size;
    return rows.map((row, i) => ({ ...row, release: i + 1 === size ? block + 1 : 0 }));
  }));
  return { root: word.rows.slice(0, word.rootLength), lanes };
}

// Observer indices are distinct even when the site, cell and result coincide.
export function* pairs(program) {
  for (let a = 0; a < program.length; a++) {
    for (let b = a; b < program.length; b++) {
      for (const first of ['direct', 'native']) for (const second of ['direct', 'native']) {
        yield [{ site: a, kind: first }, { site: b, kind: second }];
      }
    }
  }
}

export function resultFor(handles, { h, k }, fresh) {
  const { items, ret } = handles[h];
  if (k <= items.length) return { done: false, value: items[k - 1] };
  if (fresh) return { done: true, value: undefined };
  if (k === items.length + 1 && ret !== undefined) return { done: true, value: ret };
  return { done: true };
}

// Signed queue entries distinguish assimilation from reaction. The waiting
// list interleaves direct listeners and assimilation resolves.
const idle = 0, scheduled = 1, waiting = 2, queued = 3, served = 4;

export function initial(lanes) {
  return { pos: lanes.map(() => 0), lock: -1, eof: false, keys: [], jobs: [idle, idle],
    listeners: [], queue: [] };
}

export function transition(lanes, program, observers, before, action, mutation) {
  const { pos, keys, jobs } = before;
  const [kind, arg] = action;
  const s = structuredClone(before);
  const events = [];
  const target = i => keys[observers[i - 1].site];
  const ready = key => key[0] === -1 || lanes[key[0]].slice(0, pos[key[0]])
    .some(row => row.release >= key[1] || row.tag === 67);
  const deliver = i => {
    s.jobs[i - 1] = served;
    events.push(i);
    if (observers[i - 1].kind === 'direct') events.push(-i, 0);
  };
  const resolve = i => {
    if (observers[i - 1].kind === 'direct') deliver(i);
    else {
      s.jobs[i - 1] = queued;
      s.queue.push(i);
    }
  };
  const attach = i => {
    if (ready(target(i))) resolve(i);
    else {
      s.jobs[i - 1] = waiting;
      s.listeners.push(i);
    }
  };
  switch (kind) {
    case 'issue': {
      const { h, k } = program[keys.length];
      const terminal = lanes[h].at(-1).release;
      const retained = pos[h] < lanes[h].length || k <= terminal ||
        keys.some(([owner, ordinal]) => owner === h && ordinal === k);
      s.keys.push(retained ? [h, k] : [-1, keys.length]);
      break;
    }
    case 'register':
      if (observers[arg - 1].kind === 'direct') attach(arg);
      else {
        s.jobs[arg - 1] = scheduled;
        s.queue.push(-arg);
      }
      break;
    case 'job': {
      const entry = s.queue.shift();
      if (entry < 0) attach(-entry);
      else deliver(entry);
      break;
    }
    case 'row': {
      const row = lanes[arg][s.pos[arg]++];
      s.lock = row.release ? -1 : arg;
      const woke = s.listeners.filter(i => {
        const [h, k] = target(i);
        return h === arg && row.release > 0 && (k === row.release || (row.tag === 67 && k > row.release));
      });
      if (mutation !== 'close-registration-order') woke.sort((a, b) => target(a)[1] - target(b)[1]);
      s.listeners = s.listeners.filter(i => !woke.includes(i));
      for (const i of woke) resolve(i);
      break;
    }
    case 'eof':
      s.eof = true;
      break;
  }
  return { state: s, events };
}

function* enabled(lanes, program, observers, s) {
  if (s.keys.length < program.length) yield ['issue'];
  for (const [i, { site }] of observers.entries()) {
    if (s.jobs[i] === idle && site < s.keys.length) yield ['register', i + 1];
  }
  if (s.queue.length) yield ['job'];
  for (const [h, lane] of lanes.entries()) {
    if (s.pos[h] < lane.length && (s.lock === -1 || s.lock === h)) yield ['row', h];
  }
  if (!s.eof && lanes.every((lane, h) => s.pos[h] === lane.length)) yield ['eof'];
}

function check(lanes, program, observers, mutation) {
  const seen = new Set();
  const todo = [initial(lanes)];
  const witnesses = new Set();
  let edges = 0;
  while (todo.length) {
    const s = todo.pop();
    const id = JSON.stringify(s);
    if (seen.has(id)) continue;
    seen.add(id);
    const actions = [...enabled(lanes, program, observers, s)];
    if (!actions.length) {
      assert(s.eof && s.keys.length === program.length);
      assert.deepEqual(s.jobs, [served, served]);
    }
    const keyFor = i => s.keys[observers[i - 1].site];
    const readyAt = ([owner, ordinal]) => {
      if (owner < 0 || s.pos[owner] === lanes[owner].length) return true;
      const release = lanes[owner].findIndex(row => row.release === ordinal);
      return release >= 0 && release < s.pos[owner];
    };
    assert.equal(new Set([...s.queue, ...s.listeners]).size, s.queue.length + s.listeners.length);
    for (const [j, [owner, ordinal]] of s.keys.entries()) {
      const { h, k } = program[j];
      assert.deepEqual([owner, ordinal], owner < 0 ? [-1, j] : [h, k]);
      if (owner < 0) {
        assert.equal(s.pos[h], lanes[h].length);
        assert(k > lanes[h].at(-1).release);
        assert(!s.keys.some(key => key.join() === [h, k].join()));
      }
    }
    for (const [i, observer] of observers.entries()) {
      const id = i + 1;
      assert.equal(s.listeners.includes(id), s.jobs[i] === waiting);
      assert.equal(s.queue.includes(-id), s.jobs[i] === scheduled);
      assert.equal(s.queue.includes(id), s.jobs[i] === queued);
      if (s.jobs[i] !== idle) assert(observer.site < s.keys.length);
      if (s.jobs[i] === waiting) assert(!readyAt(keyFor(id)));
      if (s.jobs[i] >= queued) assert(readyAt(keyFor(id)));
    }
    const [a, b] = observers.map(({ site }) => s.keys[site]);
    if (a && b) {
      if (a[0] === -1 && b[0] === -1 && a[1] !== b[1]) witnesses.add('distinct fast');
      if (observers[0].site !== observers[1].site && a[0] >= 0 && a.join() === b.join() &&
          a[1] > lanes[a[0]].at(-1).release) witnesses.add('shared surplus');
      const siblings = a[0] !== b[0] && a[0] >= 0 && b[0] >= 0;
      if (siblings && observers.every(o => o.kind === 'direct') && s.jobs.every(j => j === waiting)) {
        witnesses.add('pending sibling directs');
      }
      if (siblings && observers.every(o => o.kind === 'native')) {
        if (s.jobs[0] === served && s.jobs[1] === waiting) witnesses.add('first sibling wins');
        if (s.jobs[1] === served && s.jobs[0] === waiting) witnesses.add('second sibling wins');
      }
    }
    for (const action of actions) {
      edges++;
      const { state, events } = transition(lanes, program, observers, s, action, mutation);
      const [kind, h] = action;
      const expected = [];
      if (kind === 'issue') {
        const { h: owner, k } = program[s.keys.length];
        const frozen = Math.max(lanes[owner].at(-1).release,
          ...s.keys.filter(key => key[0] === owner).map(key => key[1]));
        const fresh = s.pos[owner] === lanes[owner].length && k > frozen;
        assert.deepEqual(state.keys.at(-1), fresh ? [-1, s.keys.length] : [owner, k]);
      }
      // Oracle uses the old queues and the row interval, independently of
      // the transition's filter and stable sort.
      if (kind === 'row') {
        const row = lanes[h][s.pos[h]];
        if (row.release) {
          const last = row.tag === 67 ? Math.max(row.release,
            ...s.keys.filter(key => key[0] === h).map(key => key[1])) : row.release;
          const wake = [];
          for (let k = row.release; k <= last; k++) {
            for (const i of s.listeners) if (keyFor(i).join() === [h, k].join()) wake.push(i);
          }
          const expectedQueue = [...s.queue, ...wake.filter(i => observers[i - 1].kind === 'native')];
          assert.deepEqual(state.queue, expectedQueue, 'row reaction enqueue order');
          expected.push(...wake.filter(i => observers[i - 1].kind === 'direct'));
        } else assert.deepEqual(state.queue, s.queue);
      }
      if (kind === 'register' || (kind === 'job' && s.queue[0] < 0)) {
        const i = kind === 'register' ? h : -s.queue[0];
        const crossed = readyAt(keyFor(i));
        const next = kind === 'register' && observers[i - 1].kind === 'native' ? scheduled :
          !crossed ? waiting : observers[i - 1].kind === 'direct' ? served : queued;
        assert.equal(state.jobs[i - 1], next);
        if (next === served) expected.push(i);
      }
      if (kind === 'job' && s.queue[0] > 0) expected.push(s.queue[0]);
      assert.deepEqual(events, expected.flatMap(i => observers[i - 1].kind === 'direct' ?
        [i, -i, 0] : [i]), 'direct/reaction delivery order');
      for (const id of expected) {
        assert(s.jobs[id - 1] !== served);
        assert.equal(state.jobs[id - 1], served);
      }
      const rank = t => t.pos.reduce((sum, p) => sum + p, 0) + t.keys.length +
        Number(t.eof) + t.jobs[0] + t.jobs[1];
      assert(rank(state) > rank(s));
      todo.push(state);
    }
  }
  return { states: seen.size, edges, witnesses };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [profile, handles] of Object.entries(profiles)) {
    const program = programFor(profile, handles);
    const { lanes } = lanesFor(handles);
    const totals = { pairs: 0, states: 0, edges: 0 };
    const reached = new Set();
    for (const observers of pairs(program)) {
      const { states, edges, witnesses } = check(lanes, program, observers);
      totals.pairs++;
      totals.states += states;
      totals.edges += edges;
      for (const witness of witnesses) reached.add(witness);
    }
    for (const witness of ['first sibling wins', 'second sibling wins', 'pending sibling directs']) assert(reached.has(witness));
    if (profile === 'X-main') {
      for (const witness of ['shared surplus', 'distinct fast']) assert(reached.has(witness));
    }
    assert.throws(() => check(lanes, program, [
      { site: handles[0].items.length, kind: 'native' },
      { site: handles[0].items.length + 1, kind: 'native' },
    ], 'close-registration-order'), /row reaction enqueue order/);
    console.log(profile, totals, [...reached], 'close-order control detected');
  }
}
