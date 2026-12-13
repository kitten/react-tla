import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';

// LLP 0107 abstract producer roles only. No React, rows, bytes, or parser.
const container = (...slots) => ({kind: 'container', slots});
requireFlightRunner(import.meta.url);

const promise = value => ({kind: 'promise', value});
const binary = bytes => ({kind: 'binary', bytes});
const text = value => ({kind: 'text', value});
const long = text('é'.repeat(1022) + '😀');
const short = text('a'.repeat(1023));
const empty = binary(0);
const view = binary(6);
const shared = container(long, long, empty, view);
const left = promise(shared);
const right = promise(container(view, shared, short));
const late = promise(long);
const parent = promise(container(late, left, right));
const fixtures = [
  {value: container(left, right, parent, right), counts: [4, 2, 3], max: 2048},
  {value: container(left, right, shared, shared, parent), counts: [4, 2, 3], max: 2048},
  {value: long, counts: [0, 0, 1], max: 2048},
  {value: empty, counts: [0, 1, 0], max: 0},
  {value: short, counts: [0, 0, 0], max: 0},
];

// Certificate visits authored containers and outcomes by identity, before
// any task order is chosen. Slot owners are containers or result owners.
function inventory(root) {
  const seen = new Set();
  const tasks = new Set();
  const windows = new Map();
  const outlines = new Map();
  function scan(value, owner, index) {
    if (value.kind === 'text') {
      if (value.value.length >= 1024) {
        let bytes = 0;
        for (const scalar of value.value) {
          const cp = scalar.codePointAt(0);
          bytes += cp <= 0x7f ? 1 : cp <= 0x7ff ? 2 : cp <= 0xffff ? 3 : 4;
        }
        if (!outlines.has(owner)) outlines.set(owner, new Map());
        outlines.get(owner).set(index, bytes);
      }
    } else if (!seen.has(value)) {
      seen.add(value);
      switch (value.kind) {
        case 'promise':
          tasks.add(value);
          scan(value.value, value, 0);
          break;
        case 'container':
          value.slots.forEach((slot, i) => scan(slot, value, i));
          break;
        case 'binary':
          windows.set(value, value.bytes);
          break;
      }
    }
  }
  scan(root.value, root, 0);
  return {tasks, windows, outlines};
}

// Replay an abstract task-order prefix from fresh state. Discovery
// enables choices for future walks, never a recursive Promise walk.
function schedule(root, order, mutation) {
  const discovered = new Set();
  const materialized = new Set();
  const done = new Set();
  const events = [];
  function walk(value, owner, index) {
    if (value.kind === 'text') {
      if (value.value.length >= 1024) {
        events.push({kind: 'text', owner, index, bytes: Buffer.byteLength(value.value)});
      }
    } else if (value.kind === 'promise') {
      if (!discovered.has(value)) events.push({kind: 'task', value});
      discovered.add(value);
    } else if (!materialized.has(value) || mutation === 'revisit') {
      materialized.add(value);
      if (value.kind === 'binary') {
        events.push({kind: 'binary', value, bytes: value.bytes});
      } else {
        value.slots.forEach((slot, i) => walk(slot, value, i));
      }
    }
  }
  for (const owner of [root, ...order]) {
    assert(owner === root || discovered.has(owner));
    assert(!done.has(owner));
    done.add(owner);
    if (mutation === 'model-first') events.push({kind: 'model', owner});
    walk(owner.value, owner, 0);
    if (mutation !== 'model-first') events.push({kind: 'model', owner});
  }
  return {events, next: [...discovered].filter(task => !done.has(task))};
}

function verify(root, certificate, order, mutation) {
  const {events, next} = schedule(root, order, mutation);
  const tasks = new Set(certificate.tasks);
  const windows = new Map(certificate.windows);
  const outlines = new Map([...certificate.outlines].map(([owner, slots]) => [owner, new Map(slots)]));
  const ownerWalks = [root, ...order];
  let walkIndex = 0;
  let reservations = 0;
  const remaining = () => tasks.size + windows.size +
    [...outlines.values()].reduce((sum, slots) => sum + slots.size, 0);
  const budget = remaining();
  for (const [i, event] of events.entries()) {
    if (event.kind === 'model') {
      assert.equal(event.owner, ownerWalks[walkIndex++]);
    } else {
      reservations++;
      if (event.kind === 'task') {
        assert(tasks.delete(event.value), 'task charged twice');
      } else if (event.kind === 'binary') {
        assert.equal(event.bytes, windows.get(event.value), 'binary identity charge');
        windows.delete(event.value);
      } else {
        const slots = outlines.get(event.owner);
        assert.equal(event.bytes, slots?.get(event.index), 'text slot charge');
        slots.delete(event.index);
      }
      if (event.bytes === 0) {
        assert(events.slice(i + 1).some(e =>
          e.kind === 'model' && e.owner === ownerWalks[walkIndex]), 'empty definition successor');
      }
    }
    assert.equal(reservations + remaining(), budget);
  }
  assert.equal(walkIndex, ownerWalks.length);
  if (!next.length) assert.equal(remaining(), 0);
  return next;
}

let prefixes = 0;
let complete = 0;
for (const {value, counts, max} of fixtures) {
  const root = {value};
  const cert = inventory(root);
  assert.deepEqual(
    [cert.tasks.size, cert.windows.size, [...cert.outlines.values()].reduce((n, s) => n + s.size, 0)],
    counts,
  );
  assert.equal(Math.max(0, ...cert.windows.values(), ...[...cert.outlines.values()].flatMap(s => [...s.values()])), max);
  function explore(order) {
    prefixes++;
    const next = verify(root, cert, order);
    if (!next.length) complete++;
    for (const task of next) explore([...order, task]);
  }
  explore([]);
}
const repeated = {value: container(shared, shared)};
assert.throws(() => verify(repeated, inventory(repeated), [], 'revisit'), /text slot charge/);
const zero = {value: empty};
assert.throws(() => verify(zero, inventory(zero), [], 'model-first'), /empty definition successor/);
const equalText = {value: container(long, long)};
const undercount = inventory(equalText);
undercount.outlines.get(equalText.value).delete(1);
assert.throws(() => verify(equalText, undercount, []), /text slot charge/);
console.log(`Ordinary resources: ${fixtures.length} authored graphs, ${prefixes} task prefixes, ${complete} complete orders, 3 rejected accounting controls.`);
