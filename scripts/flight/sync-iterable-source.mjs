import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { boundProfiles } from '../flight-sync-iterable-bound.mjs';
import { leaves, profiles } from '../flight-sync-iterable-profiles.mjs';
import { loadProductionFlightBundles, openPinnedFlightNode, sha256 } from '../flight-node-artifacts.mjs';

const [arg, mode] = process.argv.slice(2);
assert(arg, 'usage: pnpm flight sync-iterable-source --mode production -- <pinned .react directory> [--row-bound]');
assert.equal(process.env.NODE_ENV, 'production');
const { load } = openPinnedFlightNode(resolve(arg));
const { serverFile, clientFile, renderToPipeableStream, createFromNodeStream, manifest } =
  loadProductionFlightBundles(load);
const stream = () => {
  const input = new PassThrough();
  return [input, finished(input, { signal: AbortSignal.timeout(3000) })];
};

async function produce(profile, latePipe) {
  const { root, calls, expectedCalls } = profile.author();
  const [sink, end] = stream();
  const chunks = [];
  sink.on('data', bytes => chunks.push(bytes));
  const request = renderToPipeableStream(root, {}, { onError(error) { sink.destroy(error); } });
  if (latePipe) {
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, expectedCalls, 'enumeration completed before pipe');
  }
  request.pipe(sink);
  await end;
  assert.deepEqual(calls, expectedCalls);
  const word = Buffer.concat(chunks);
  assert.deepEqual(word, Buffer.concat(profile.rows), profile.name + ' exact emitted word');
  return word;
}

function observe(profile, root) {
  if (profile.observe) return profile.observe(root);
  const { shape, self } = profile;
  const { sequence, alias } = root;
  assert.deepEqual(Reflect.ownKeys(root),
    shape !== 'identity' ? ['sequence', 'alias'] :
      self ? ['sequence', 'alias', 'a'] : ['a', 'b', 'sequence', 'alias']);
  assert.equal(sequence, alias, 'one retained destination');
  const expected = shape === 'leaves' ? leaves : shape === 'identity' ? ['a', 'b', 'a'] : [];
  const record = value => {
    assert.equal(Object.getPrototypeOf(value), Object.prototype);
    assert.deepEqual(Reflect.ownKeys(value), ['x']);
    assert.equal(value.x, 7);
  };
  const roles = new Map();
  if (shape === 'identity') {
    record(root.a);
    roles.set('a', root.a);
    if (!self) {
      record(root.b);
      roles.set('b', root.b);
    }
  }
  const read = (iterator, i) => {
    const step = iterator.next();
    assert.deepEqual(Reflect.ownKeys(step).sort(), ['done', 'value']);
    if (i === expected.length) {
      assert.equal(step.done, true);
      assert.equal(step.value, undefined);
      return;
    }
    assert.equal(step.done, false);
    if (shape !== 'identity') {
      assert(Object.is(step.value, expected[i]), 'yield SameValue/code units');
      return;
    }
    record(step.value);
    if (!roles.has(expected[i])) roles.set(expected[i], step.value);
    assert.equal(step.value, roles.get(expected[i]));
    if (roles.size === 2) assert.notEqual(roles.get('a'), roles.get('b'));
  };
  if (self) {
    assert(!Array.isArray(sequence));
    assert.equal(sequence[Symbol.iterator](), sequence);
    // Switch to the alias after the first read so a fresh cursor would be observable.
    for (let i = 0; i <= expected.length; i++) read(i === 0 ? sequence : alias, i);
    read(alias, expected.length);
  } else {
    assert.equal(Object.getPrototypeOf(sequence), Array.prototype);
    assert.deepEqual(Reflect.ownKeys(sequence), [...expected.map((_, i) => String(i)), 'length']);
    const first = sequence[Symbol.iterator]();
    assert.notEqual(first, sequence);
    for (let i = 0; i <= expected.length; i++) read(first, i);
    const second = alias[Symbol.iterator]();
    assert.notEqual(second, first);
    for (let i = 0; i <= expected.length; i++) read(second, i);
  }
}

async function replay(profile, word, ends, timing) {
  const [input, end] = stream();
  const root = createFromNodeStream(input, manifest);
  let calls = 0;
  let value;
  const demand = () => root.then(result => { calls++; value = result; }, error => { throw error; });
  if (timing !== 'late-root') demand();
  let offset = 0;
  for (const next of ends) {
    input.write(word.subarray(offset, next));
    offset = next;
    assert.equal(calls, Number(timing !== 'late-root' && offset === word.length));
  }
  if (timing === 'early') observe(profile, value);
  input.end();
  await end;
  if (timing === 'late-root') demand();
  assert.equal(calls, 1);
  if (timing !== 'early') observe(profile, value);
}

let replays = 0;
assert(mode === undefined || mode === '--row-bound');
const suite = mode ? boundProfiles : profiles;
for (const profile of suite) {
  const word = await produce(profile, false);
  const late = await produce(profile, true);
  const parts = [
    [word.length],
    [1, word.length - 1, word.length],
    Array.from({ length: word.length }, (_, i) => i + 1),
  ];
  if (mode) {
    let offset = 0;
    for (const row of profile.rows.slice(0, -1)) {
      offset += row.length;
      parts.push([offset, word.length], [offset - 1, offset + 1, word.length]);
    }
  } else if (profile.self) {
    const boundary = profile.rows[0].length;
    parts.push([boundary, word.length], [boundary - 1, boundary + 1, word.length]);
  }
  for (const ends of parts) {
    for (const timing of ['early', 'late-root', 'late-drain']) {
      for (const bytes of mode ? [word, late] : [timing === 'late-root' ? late : word]) {
        await replay(profile, bytes, ends, timing);
        replays++;
      }
    }
  }
}
for (const file of [serverFile, clientFile]) {
  console.log(file.split('/').at(-1), sha256(readFileSync(file)));
}
console.log(suite.length + ' fixed authors, ' + replays + ' decoded replays');
