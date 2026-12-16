import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { author, cases, recipe } from './words.mjs';

const checkout = resolve(process.argv[2]);
const read = path => readFileSync(new URL(path, import.meta.url));
const pin = read('../../../react.sha').toString().trim();
const manifest = JSON.parse(read('../flight-date-roundtrip/pin.json'));
assert.equal(manifest.pin, pin);
assert.equal(process.env.NODE_ENV, 'production');
assert.equal(process.version, manifest.node);
assert.equal(process.platform, manifest.platform);
assert.equal(process.arch, manifest.arch);
assert.deepEqual(read('../../../pnpm-lock.yaml'), readFileSync(join(checkout, 'pnpm-lock.yaml')));
for (const stamp of ['built', 'flight']) {
  assert.equal(readFileSync(join(checkout, '.react', stamp + '.sha'), 'utf8').trim(), pin);
}
const bundles = join(checkout, '.react/source/build/node_modules');
const load = createRequire(join(bundles, 'resolver.cjs'));
const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
for (const [stem, hash] of Object.entries(manifest.artifacts)) {
  const files = stem.includes('/') ? [load.resolve(stem)] :
    Object.keys(load.cache).filter(file => file.endsWith('/cjs/' + stem + '.production.js'));
  assert.equal(files.length, 1);
  assert(files[0].startsWith(bundles + '/'));
  assert.equal(digest(readFileSync(files[0])), hash);
}

async function capture(fixture, { phases }) {
  const sink = new PassThrough();
  const end = finished(sink);
  let parts = [];
  let length = 0;
  let checkpoint;
  const errors = [];
  sink.on('data', part => {
    parts.push(Buffer.from(part));
    length += part.length;
    if (length >= checkpoint.size) checkpoint.done.resolve();
  });
  const captured = [];
  for (const { role, rows } of phases) {
    const expected = Buffer.concat(rows.map(row => row.bytes));
    checkpoint = { size: expected.length, done: Promise.withResolvers() };
    if (role === 'root') {
      renderToPipeableStream(fixture.root, {}, { onError(error) { errors.push(error); } }).pipe(sink);
    } else {
      fixture.tasks[role].resolve(fixture.results[role]);
    }
    await checkpoint.done.promise;
    const actual = Buffer.concat(parts);
    assert.equal(actual.toString('hex'), expected.toString('hex'), 'Producer phase ' + role);
    captured.push(actual);
    parts = [];
    length = 0;
  }
  await end;
  assert.deepEqual(parts, []);
  assert.deepEqual(errors, []);
  return captured;
}

function observe(fixture, root, results) {
  const forward = new Map();
  const reverse = new Set();
  function match(expected, actual) {
    if (expected === null || typeof expected !== 'object') {
      assert.equal(actual, expected);
      return;
    }
    if (forward.has(expected)) {
      assert.equal(actual, forward.get(expected), 'Retained identity');
      return;
    }
    assert(actual && typeof actual === 'object');
    assert(!reverse.has(actual), 'Distinct allocations');
    forward.set(expected, actual);
    reverse.add(actual);
    if (expected instanceof Promise) {
      assert.equal(typeof actual.then, 'function');
      return;
    }
    assert.equal(Object.getPrototypeOf(actual), Object.getPrototypeOf(expected));
    if (ArrayBuffer.isView(expected)) {
      const window = view => Buffer.from(view.buffer, view.byteOffset, view.byteLength);
      assert.equal(actual.byteLength, 16);
      assert.deepEqual(window(actual), window(expected));
    } else if (expected instanceof Map) {
      assert.equal(actual.size, expected.size);
      const pairs = [...actual];
      [...expected].forEach(([key, value], index) => {
        const [actualKey, actualValue] = pairs[index];
        match(key, actualKey);
        match(value, actualValue);
        assert(actual.has(actualKey));
        assert.equal(actual.get(actualKey), actualValue);
      });
    } else if (expected instanceof Set) {
      assert.equal(actual.size, expected.size);
      const members = [...actual];
      [...expected].forEach((value, index) => {
        match(value, members[index]);
        assert(actual.has(members[index]));
      });
    } else {
      assert.deepEqual(Object.keys(actual), Object.keys(expected));
      for (const key of Object.keys(expected)) match(expected[key], actual[key]);
    }
  }
  match(fixture.root, root);
  for (const [role, expected] of Object.entries(fixture.results)) match(expected, results[role]);
}

function checkObservation(fixture, root, results) {
  const { map } = results.a;
  const entries = [...map];
  try {
    map.clear();
    for (const [key, value] of entries.toReversed()) map.set(key, value);
    assert.throws(() => observe(fixture, root, results), assert.AssertionError);
  } finally {
    map.clear();
    for (const [key, value] of entries) map.set(key, value);
  }
  assert.throws(() => observe(fixture, root, {
    ...results, alias: { ...results.alias, x: [...results.alias.x] },
  }), { message: /^Retained identity\b/ });
  assert.throws(() => observe(fixture, root, {
    ...results, alias: { ...results.alias, i: results.alias.h },
  }), { message: /^Retained identity\b/ });
}

async function replay(fixture, word, captured, mode, keyFirst) {
  const stream = new PassThrough();
  const end = finished(stream);
  const model = createFromNodeStream(stream, { moduleMap: {}, serverModuleMap: null, moduleLoading: null });
  const roles = Object.keys(word.ids);
  const tickets = Object.fromEntries(roles.map(role => [role, Promise.withResolvers()]));
  const grants = new Set();
  const demanded = new Set();
  const request = (role, thenable, onGrant = () => {}) => {
    assert(!demanded.has(role));
    demanded.add(role);
    thenable.then(value => {
      assert(!grants.has(role));
      grants.add(role);
      onGrant(value);
      tickets[role].resolve(value);
    }, tickets[role].reject);
  };
  const requestKeys = (h, i) => {
    request('h', h);
    request('i', i);
  };
  const reserved = 'h' in fixture.root;
  const requestWriters = root => {
    for (const role of ['a', 'b']) {
      request(role, root[role], result => {
        if (!reserved && role === word.phases[1].role) {
          if (role === 'a' && keyFirst) {
            const [h, i] = result.map.keys();
            requestKeys(h, i);
          } else {
            const [, , h, i] = role === 'a' ? result.map.get('set') : result.set;
            requestKeys(h, i);
          }
        }
      });
    }
  };
  const subscribe = () => request('root', model, root => {
    request('alias', root.alias);
    if (reserved) {
      request('h', root.h);
      request('i', root.i);
    }
    if (mode !== 'alias-first') requestWriters(root);
  });
  if (mode !== 'retained') subscribe();
  const delivered = new Set();
  const check = () => {
    assert.deepEqual(grants, new Set(roles.filter(role =>
      demanded.has(role) && delivered.has(word.ids[role]))));
  };
  for (const [index, phase] of word.phases.entries()) {
    let offset = 0;
    for (const row of phase.rows) {
      const bytes = captured[index].subarray(offset, offset + row.bytes.length);
      offset += bytes.length;
      if (mode === 'byte') {
        for (let i = 0; i < bytes.length - 1; i++) {
          stream.write(bytes.subarray(i, i + 1));
          check();
        }
        stream.write(bytes.subarray(-1));
      } else {
        stream.write(bytes);
      }
      delivered.add(row.id);
      check();
    }
  }
  stream.end();
  await end;
  check();
  if (mode === 'retained') subscribe();
  const root = await tickets.root.promise;
  if (mode === 'alias-first') {
    await tickets.alias.promise;
    assert(!grants.has('a') && !grants.has('b'));
    requestWriters(root);
  }
  check();
  const results = Object.fromEntries(await Promise.all(roles.slice(1).map(async role =>
    [role, await tickets[role].promise])));
  observe(fixture, root, results);
  assert.deepEqual(grants, new Set(roles));
  if (mode === 'byte') checkObservation(fixture, root, results);
}

const fingerprint = createHash('sha256');
let replays = 0;
for (const scenario of cases) {
  const word = recipe(scenario);
  const fixture = author(scenario);
  const deadline = setTimeout(() => {
    throw Error('Incomplete positive replay: ' + JSON.stringify({ ...scenario, Kind: scenario.Kind.name }));
  }, 5000);
  try {
    const captured = await capture(fixture, word);
    fingerprint.update(digest(Buffer.concat(captured)) + '\n');
    for (const mode of ['byte', 'retained', 'alias-first']) {
      await replay(fixture, word, captured, mode, scenario.keyFirst);
      replays++;
    }
  } finally {
    clearTimeout(deadline);
  }
}
console.log({ pin, words: cases.length, replays, observationControls: cases.length * 3, fingerprint: fingerprint.digest('hex') });
