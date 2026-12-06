// @ref LLP 0107#b1
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';

const [target] = process.argv.slice(2);
const mode = process.env.NODE_ENV;
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(mode));
const require = createRequire(target === 'pin'
  ? new URL('../.react/source/build/node_modules/react/package.json', import.meta.url)
  : import.meta.url);
const React = require('react');
const flightVersion = require('react-server-dom-webpack/package.json').version;
if (target === 'release') {
  assert.equal(React.version, '19.3.1');
  assert.equal(flightVersion, '19.3.1');
}
const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function scan(word, prefix = false) {
  const rows = [];
  for (let start = 0; start < word.length;) {
    const colon = word.indexOf(58, start);
    if (prefix && colon < 0) break;
    assert(colon >= start);
    if (prefix && colon + 1 === word.length) break;
    const id = word.toString('ascii', start, colon);
    assert.match(id, /^[0-9a-f]*$/);
    const tag = String.fromCharCode(word[colon + 1]);
    const lengthRow = ['T', 'o', 'S'].includes(tag);
    let from = colon + 1;
    let end;
    if (lengthRow) {
      const comma = word.indexOf(44, from);
      if (prefix && comma < 0) break;
      assert(comma > from);
      const size = word.toString('ascii', from + 1, comma);
      assert.match(size, /^[0-9a-f]+$/);
      from = comma + 1;
      end = from + parseInt(size, 16);
      if (prefix && end > word.length) break;
      assert(end <= word.length);
    } else {
      end = word.indexOf(10, from) + 1;
      if (prefix && end === 0) break;
      assert(end > from);
    }
    const kind = lengthRow || /^[A-Z]$/.test(tag) ? tag : 'model';
    const payloadStart = !lengthRow && kind !== 'model' ? from + 1 : from;
    rows.push({ id, kind, payload: word.subarray(payloadStart, lengthRow ? end : end - 1), start, end });
    start = end;
  }
  return rows;
}

const tick = () => new Promise(resolve => setImmediate(resolve));

async function capture(root, order) {
  const output = new PassThrough();
  const writes = [];
  output.on('data', piece => writes.push(Buffer.from(piece)));
  const ended = once(output, 'end');
  const errors = [];
  renderToPipeableStream(root, {}, { onError: error => errors.push(error) }).pipe(output);
  const signal = AbortSignal.timeout(5000);
  const models = () => scan(Buffer.concat(writes), true).filter(row => row.kind === 'model').length;
  for (const [ordinal, [deferred, outcome]] of order.entries()) {
    while (models() <= ordinal) await once(output, 'data', { signal });
    deferred.resolve(outcome);
  }
  await ended;
  assert(output.writableFinished);
  assert.deepEqual(errors, []);
  return Buffer.concat(writes);
}

function certify(rows, authored, values) {
  const tasks = new Map([['0', { label: 'root', value: authored }]]);
  const handles = new Map();
  const places = new Map();
  const definitions = new Map();
  const consumed = new Set();
  const resultRows = [];
  const allocations = [];
  const logicalAliases = [];

  function definition(raw, kind, bytes, row, label) {
    assert.match(raw, /^\$[0-9a-f]+$/);
    const entry = definitions.get(raw.slice(1));
    assert(entry && entry.kind === kind && entry.end <= row.start);
    assert.deepEqual(entry.payload, bytes);
    assert(!consumed.has(entry));
    consumed.add(entry);
    allocations.push([label, entry.id, kind]);
  }

  function visit(value, raw, path, row, label) {
    if (values.has(value)) {
      if (handles.has(value)) {
        assert.equal(raw, '$@' + handles.get(value));
        return;
      }
      assert.match(raw, /^\$@[0-9a-f]+$/);
      const id = raw.slice(2);
      assert(!tasks.has(id));
      handles.set(value, id);
      tasks.set(id, values.get(value));
      return;
    }
    if (value !== null && typeof value === 'object') {
      if (places.has(value)) {
        assert.equal(raw, places.get(value));
        logicalAliases.push([label, raw]);
        return;
      }
      places.set(value, path);
      if (value instanceof Uint8Array || value instanceof Int16Array) {
        definition(raw, value instanceof Uint8Array ? 'o' : 'S',
          Buffer.from(value.buffer, value.byteOffset, value.byteLength), row, label);
        return;
      }
      assert(raw && typeof raw === 'object');
      assert.equal(Array.isArray(raw), Array.isArray(value));
      assert.deepEqual(Object.keys(raw), Object.keys(value));
      for (const key of Object.keys(value)) visit(value[key], raw[key], path + ':' + key, row, label + '.' + key);
      return;
    }
    if (typeof value === 'string' && value.length >= 1024) {
      definition(raw, 'T', Buffer.from(value), row, label);
      return;
    }
    const marker = value === undefined ? '$undefined'
      : typeof value === 'bigint' ? '$n' + value
      : Object.is(value, -0) ? '$-0'
      : typeof value === 'number' && !Number.isFinite(value) ? '$' + value
      : typeof value === 'string' && value.startsWith('$') ? '$' + value : value;
    assert.equal(raw, marker);
  }

  for (const row of rows) {
    if (row.kind === 'N') {
      assert.equal(row.id, '');
      assert(Number.isFinite(JSON.parse(row.payload.toString())));
      continue;
    }
    if (row.kind === 'D') {
      const metadata = JSON.parse(row.payload.toString());
      assert.deepEqual(Object.keys(metadata), ['time']);
      assert(Number.isFinite(metadata.time));
      continue;
    }
    if (row.kind !== 'model') {
      assert(['T', 'o', 'S'].includes(row.kind));
      assert(!definitions.has(row.id) && !tasks.has(row.id));
      definitions.set(row.id, row);
      continue;
    }
    const task = tasks.get(row.id);
    assert(task && !definitions.has(row.id) && !consumed.has(task));
    consumed.add(task);
    resultRows.push([task.label, row.id]);
    visit(task.value, JSON.parse(row.payload.toString()), '$' + row.id, row, task.label);
  }
  assert(rows.filter(row => row.kind === 'D').every(row => tasks.has(row.id)));
  assert.equal(tasks.size, values.size + 1);
  assert.equal(consumed.size, tasks.size + definitions.size);
  return { resultRows, allocations, logicalAliases };
}

async function compare(expected, actual, values, forward = new Map(), reverse = new Set()) {
  if (expected === null || typeof expected !== 'object') return assert(Object.is(actual, expected));
  if (forward.has(expected)) return assert.equal(actual, forward.get(expected));
  assert(actual && typeof actual === 'object' && !reverse.has(actual));
  forward.set(expected, actual);
  reverse.add(actual);
  const next = (a, b) => compare(a, b, values, forward, reverse);
  if (values.has(expected)) return next(values.get(expected).value, await actual);
  if (ArrayBuffer.isView(expected)) {
    assert.equal(actual.constructor, expected.constructor);
    assert.deepEqual([...actual], [...expected]);
    return;
  }
  assert.equal(Array.isArray(actual), Array.isArray(expected));
  assert.deepEqual(Object.keys(actual), Object.keys(expected).filter(key => Array.isArray(expected) || expected[key] !== undefined));
  for (const key of Object.keys(expected)) await next(expected[key], actual[key]);
}

const results = [];
for (const order of ['left', 'right']) {
  const left = Promise.withResolvers();
  const right = Promise.withResolvers();
  const child = Promise.withResolvers();
  const backing = new Int16Array([99, 257, -50, 99]);
  const shared = { pair: [backing.subarray(1, 3), new Uint8Array()], text: 'café music 𝄞'.repeat(100) };
  const l = { child: child.promise, shared, also: shared.pair[1], absent: undefined };
  const r = { shared, also: shared, scalars: [undefined, NaN, -0, Infinity, -Infinity, 12n, '$value', null, true, 3] };
  const c = shared.pair;
  const root = { left: left.promise, alias: left.promise, right: right.promise };
  const values = new Map([[left.promise, { label: 'left', value: l }], [right.promise, { label: 'right', value: r }],
    [child.promise, { label: 'child', value: c }]]);
  const first = order === 'left' ? [[left, l], [right, r]] : [[right, r], [left, l]];
  const word = await capture(root, [...first, [child, c]]);
  const rows = scan(word);
  const certificate = certify(rows, root, values);
  assert.deepEqual(certificate.resultRows.map(([label]) => label), ['root', order, order === 'left' ? 'right' : 'left', 'child']);
  assert(certificate.logicalAliases.some(([label, path]) => label === 'child' && path.endsWith(':shared:pair')));
  for (const demand of ['early', 'late']) {
    const input = new PassThrough();
    const decoded = createFromNodeStream(input, manifest);
    const ended = once(input, 'end');
    const rootEnd = rows.find(row => row.id === '0' && row.kind === 'model').end;
    if (demand === 'early') {
      const reading = Promise.resolve(decoded);
      for (const byte of word.subarray(0, rootEnd)) input.write(Buffer.of(byte));
      const value = await reading;
      assert.equal(value.left, value.alias);
      let resolved = false;
      const pending = Promise.all([value.left, value.right]).then(() => { resolved = true; });
      pending.catch(() => {});
      await tick();
      assert.equal(resolved, false);
      const childRow = rows.find(row => row.id === certificate.resultRows.at(-1)[1] && row.kind === 'model');
      for (const byte of word.subarray(rootEnd, childRow.start)) input.write(Buffer.of(byte));
      await pending;
      let childReady = false;
      const childReading = Promise.resolve((await value.left).child).then(() => { childReady = true; });
      childReading.catch(() => {});
      await tick();
      assert.equal(childReady, false);
      for (const byte of word.subarray(childRow.start)) input.write(Buffer.of(byte));
      await childReading;
    } else {
      input.write(word);
    }
    input.end();
    await ended;
    await compare(root, await decoded, values);
  }
  results.push({ order, ...certificate, bytes: word.length, sha256: hash(word), base64: word.toString('base64') });
}
assert.notDeepEqual(results[0].allocations.map(([, id]) => id), results[1].allocations.map(([, id]) => id));
const bundles = Object.keys(require.cache)
  .filter(path => /\/(react|react-server-dom-webpack)\//.test(path)).sort()
  .map(path => ({ name: path.match(/\/(react|react-server-dom-webpack)\/.*$/)[0].slice(1),
    sha256: hash(readFileSync(path)) }));
console.log(JSON.stringify({ target, mode, node: process.version, reactVersion: React.version, flightVersion, bundles, results }, null, 2));
