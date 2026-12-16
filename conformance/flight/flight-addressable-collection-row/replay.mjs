import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { author, cases, recipe } from './words.mjs';

const checkout = resolve(process.argv[2]);
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const manifest = JSON.parse(readFileSync(new URL('../flight-date-roundtrip/pin.json', import.meta.url)));
assert.equal(manifest.pin, pin);
assert.equal(process.env.NODE_ENV, 'production');
for (const stamp of ['built', 'flight']) {
  assert.equal(readFileSync(join(checkout, '.react', stamp + '.sha'), 'utf8').trim(), pin);
}
const bundles = join(checkout, '.react/source/build/node_modules');
const load = createRequire(join(bundles, 'resolver.cjs'));
const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const windowBytes = value => value instanceof ArrayBuffer ? Buffer.from(value) :
  Buffer.from(value.buffer, value.byteOffset, value.byteLength);
for (const [stem, hash] of Object.entries(manifest.artifacts)) {
  const files = stem.includes('/') ? [load.resolve(stem)] :
    Object.keys(load.cache).filter(file => file.endsWith('/cjs/' + stem + '.production.js'));
  assert.equal(files.length, 1);
  assert(files[0].startsWith(bundles + '/'));
  assert.equal(digest(readFileSync(files[0])), hash);
}

async function capture(fixture, word, order) {
  const sink = new PassThrough();
  const end = finished(sink);
  const parts = [];
  let pending;
  let length = 0;
  sink.on('data', chunk => {
    parts.push(Buffer.from(chunk));
    length += chunk.length;
    if (length >= pending.size) pending.done.resolve();
  });
  const errors = [];
  const phases = [];
  for (const [phase, rows] of word.phases.entries()) {
    const expected = Buffer.concat(rows.map(row => row.bytes));
    pending = { size: expected.length, done: Promise.withResolvers() };
    if (phase === 0) {
      renderToPipeableStream(fixture.root, {}, { onError(error) { errors.push(error); } }).pipe(sink);
    } else {
      const index = order[phase - 1] - 1;
      fixture.tasks[index].resolve(fixture.results[index]);
    }
    await pending.done.promise;
    const actual = Buffer.concat(parts.splice(0));
    assert.deepEqual(actual, expected);
    phases.push(actual);
    length = 0;
  }
  await end;
  assert.deepEqual(parts, []);
  assert.deepEqual(errors, []);
  return phases;
}

// Match the public graph to the author, with a bijection for object identity.
function observe(fixture, root, results) {
  const [expectedP, expectedQ] = fixture.results;
  const [p, q] = results;
  const authoredLeaves = [expectedP.path.a, expectedQ.path[0], expectedP.path.c];
  const revivedLeaves = [p.path.a, q.path[0], p.path.c];
  const mapKeys = [...p.holder[0].keys()];
  [...expectedP.holder[0].keys()].forEach((key, i) => {
    assert.equal(mapKeys[i], revivedLeaves[authoredLeaves.indexOf(key)], 'Map iteration order');
  });
  const members = [...q.holder.set];
  [...expectedQ.holder.set].forEach((member, i) => {
    const nested = !fixture.binary.has(member);
    const leaf = nested ? member.branch[0] : member;
    const actual = nested ? members[i]?.branch?.[0] : members[i];
    assert.equal(actual, revivedLeaves[authoredLeaves.indexOf(leaf)], 'Set iteration order');
  });

  const forward = new Map();
  const reverse = new Set();
  function match(expected, actual) {
    if (expected === null || typeof expected !== 'object') {
      assert.equal(actual, expected);
      return;
    }
    if (forward.has(expected)) {
      assert.equal(actual, forward.get(expected), 'Retained allocation identity');
      return;
    }
    assert(actual && typeof actual === 'object');
    assert(!reverse.has(actual));
    forward.set(expected, actual);
    reverse.add(actual);
    if (fixture.tasks.some(({ promise }) => promise === expected)) {
      assert.equal(typeof actual.then, 'function');
      return;
    }
    assert.equal(Object.getPrototypeOf(actual), Object.getPrototypeOf(expected));
    if (fixture.binary.has(expected)) {
      const { bytes } = fixture.binary.get(expected);
      assert.deepEqual(windowBytes(actual), bytes);
    } else if (expected instanceof Map || expected instanceof Set) {
      assert.equal(actual.size, expected.size);
      const items = [...actual];
      [...expected].forEach((item, i) => {
        if (expected instanceof Map) {
          match(item[0], items[i][0]);
          match(item[1], items[i][1]);
          assert(actual.has(forward.get(item[0]) ?? item[0]));
          assert.equal(actual.get(items[i][0]), items[i][1]);
        } else {
          match(item, items[i]);
          assert(actual.has(forward.get(item) ?? item));
        }
      });
    } else {
      assert.deepEqual(Object.keys(actual), Object.keys(expected));
      for (const key of Object.keys(expected)) match(expected[key], actual[key]);
    }
  }
  match(fixture.root, root);
  fixture.results.forEach((result, i) => match(result, results[i]));
}

function checkOracle(fixture, root, results) {
  const [p, q, aliases] = results;
  const map = p.holder[0];
  const set = q.holder.set;
  const pairs = [...map];
  const members = [...set];
  const writeMap = entries => {
    map.clear();
    for (const [key, value] of entries) map.set(key, value);
  };
  const writeSet = entries => {
    set.clear();
    for (const member of entries) set.add(member);
  };
  try {
    writeMap(pairs.toReversed());
    assert.throws(() => observe(fixture, root, results), { message: /^Map iteration order\b/ });
  } finally {
    writeMap(pairs);
  }
  try {
    writeSet(members.toReversed());
    assert.throws(() => observe(fixture, root, results), { message: /^Set iteration order\b/ });
  } finally {
    writeSet(members);
  }
  const [a, ...rest] = aliases.path;
  const copy = structuredClone(a);
  assert.notEqual(copy, a);
  assert.equal(Object.getPrototypeOf(copy), Object.getPrototypeOf(a));
  assert.deepEqual(windowBytes(copy), windowBytes(a));
  assert.throws(() => observe(fixture, root, [p, q, { ...aliases, path: [copy, ...rest] }]),
    { message: /^Retained allocation identity\b/ });
  return 3;
}

async function replay(fixture, word, phases, mode) {
  const stream = new PassThrough();
  const end = finished(stream);
  const model = createFromNodeStream(stream, { moduleMap: {}, serverModuleMap: null, moduleLoading: null });
  const grants = [0, 0, 0, 0];
  const tickets = grants.map(() => Promise.withResolvers());
  const handle = (root, i) => root[['p', 'q', 'aliases'][i - 1]].then(value => {
    grants[i]++;
    tickets[i].resolve(value);
  }, tickets[i].reject);
  const subscribe = () => model.then(root => {
    grants[0]++;
    for (const i of mode === 'alias' ? [3] : [1, 2, 3]) handle(root, i);
    tickets[0].resolve(root);
  }, tickets[0].reject);

  if (mode !== 'retained') subscribe();
  const delivered = new Set();
  function check(rows) {
    for (const { id } of rows) delivered.add(id);
    assert.deepEqual(grants, grants.map((_, i) =>
      Number(delivered.has(i) && (mode !== 'alias' || i === 0 || i === 3))));
  }
  for (const [index, bytes] of phases.entries()) {
    const rows = word.phases[index];
    if (mode === 'byte' || mode === 'alias') {
      let offset = 0;
      for (const row of rows) {
        const slice = bytes.subarray(offset, offset + row.bytes.length);
        offset += slice.length;
        if (mode === 'byte') {
          for (let i = 0; i < slice.length - 1; i++) {
            stream.write(slice.subarray(i, i + 1));
            check([]);
          }
          stream.write(slice.subarray(-1));
        } else stream.write(slice);
        check([row]);
      }
    } else {
      for (let i = 0; i < bytes.length; i += 17) {
        const part = bytes.subarray(i, i + 17);
        const offset = Buffer.alloc(part.length + 1);
        part.copy(offset, 1);
        stream.write(offset.subarray(1));
      }
      if (mode !== 'retained') check(rows);
    }
  }
  stream.end();
  await end;
  if (mode === 'retained') {
    assert.deepEqual(grants, [0, 0, 0, 0]);
    subscribe();
  }
  const root = await tickets[0].promise;
  if (mode === 'alias') {
    assert.deepEqual(grants, [1, 0, 0, 1]);
    handle(root, 1);
    handle(root, 2);
  }
  const results = await Promise.all(tickets.slice(1).map(ticket => ticket.promise));
  observe(fixture, root, results);
  assert.deepEqual(grants, [1, 1, 1, 1]);
  return mode === 'byte' ? checkOracle(fixture, root, results) : 0;
}

let replays = 0;
let oracleControls = 0;
const fingerprint = createHash('sha256');
for (const scenario of cases) {
  const fixture = author(scenario);
  const word = recipe(fixture, scenario.order);
  const deadline = setTimeout(() => {
    throw Error('Incomplete positive replay: ' + JSON.stringify({ ...scenario, Kind: scenario.Kind.name }));
  }, 5000);
  try {
    const phases = await capture(fixture, word, scenario.order);
    fingerprint.update(digest(Buffer.concat(phases)) + '\n');
    for (const mode of ['byte', 'offset', 'retained', 'alias']) {
      oracleControls += await replay(fixture, word, phases, mode);
      replays++;
    }
  } finally {
    clearTimeout(deadline);
  }
}
console.log({ pin, node: process.version, words: cases.length, replays, oracleControls, fingerprint: fingerprint.digest('hex') });
