// @ref LLP 0097#b1
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const [target, action, anchor, first] = process.argv.slice(2);
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(process.env.NODE_ENV));
const require = createRequire(target === 'pin'
  ? new URL('../.react/source/build/node_modules/react/package.json', import.meta.url)
  : import.meta.url);
const React = require('react');
if (target === 'release') assert.equal(React.version, '19.3.1');
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
function bundles() {
  return Object.keys(require.cache).flatMap((path) => {
    const match = path.match(/\/node_modules\/((?:react(?:-dom|-server-dom-webpack)?|scheduler)\/.*\.js)$/);
    return match ? [{ file: match[1], sha256: digest(readFileSync(path)) }] : [];
  }).sort((a, b) => a.file.localeCompare(b.file));
}

const kinds = [
  [ArrayBuffer, 'A'], [Int8Array, 'O'], [Uint8Array, 'o'],
  [Uint8ClampedArray, 'U'], [Int16Array, 'S'], [Uint16Array, 's'],
  [Int32Array, 'L'], [Uint32Array, 'l'], [Float32Array, 'G'],
  [Float64Array, 'g'], [BigInt64Array, 'M'], [BigUint64Array, 'm'], [DataView, 'V'],
];
const payload = [0x0a, 0xff, 0x2c, 0x3a, 0, 1, 0x80, 7, 8, 9, 10, 11, 12, 13, 14, 15];
function fixture(changed) {
  return kinds.flatMap(([Kind, tag]) => [0, payload.length].map((size) => {
    const width = Kind.BYTES_PER_ELEMENT ?? 1;
    const bytes = Buffer.from(payload.slice(0, size));
    if (changed && size) bytes[0] = 0x09;
    const backing = new ArrayBuffer(2 * width + size);
    new Uint8Array(backing).fill(0xee);
    new Uint8Array(backing, width, size).set(bytes);
    const make = () => Kind === ArrayBuffer
      ? Uint8Array.from(bytes).buffer
      : new Kind(backing, width, size / width);
    return { Kind, tag, bytes, a: make(), b: make() };
  }));
}

function observe(value, { Kind, bytes }) {
  assert.equal(Object.getPrototypeOf(value), Kind.prototype);
  assert.equal(value.byteLength, bytes.length);
  const window = Kind === ArrayBuffer
    ? new Uint8Array(value)
    : new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  assert.deepEqual(Buffer.from(window), bytes);
  return { kind: Kind.name, hex: Buffer.from(window).toString('hex') };
}

// Read row boundaries only on complete producer captures. Replay uses the original bytes.
function checkRows(phases, expected) {
  const rows = [];
  const reads = [];
  let ordinal = 0;
  for (const word of phases) {
    for (let start = 0; start < word.length;) {
      const colon = word.indexOf(0x3a, start);
      assert(colon >= start);
      const order = ordinal++;
      const tag = String.fromCharCode(word[colon + 1]);
      if (tag === 'T' || kinds.some(([, key]) => key === tag)) {
        const comma = word.indexOf(0x2c, colon + 2);
        assert(comma > colon + 2);
        const size = Number.parseInt(word.toString('ascii', colon + 2, comma), 16);
        const end = comma + 1 + size;
        assert(end <= word.length);
        if (tag !== 'T') rows.push({ order, id: word.toString('ascii', start, colon), tag,
          hex: word.toString('hex', comma + 1, end) });
        start = end;
      } else {
        const newline = word.indexOf(0x0a, colon + 1);
        assert(newline > colon);
        if (tag === '[' || tag === '{') {
          for (const [, id] of word.toString('ascii', colon + 1, newline).matchAll(/"\$([0-9a-f]+)"/g)) {
            reads.push({ id, order });
          }
        }
        start = newline + 1;
      }
    }
  }
  const definitions = new Map(rows.map(({ id, order }) => [id, order]));
  assert.equal(definitions.size, rows.length);
  const binaryReads = reads.filter(({ id }) => definitions.has(id));
  assert.equal(new Set(binaryReads.map(({ id }) => id)).size, rows.length);
  for (const { id, order } of binaryReads) assert(definitions.get(id) < order);
  const words = expected.flatMap(({ tag, bytes }) => Array(2).fill(tag + bytes.toString('hex')));
  assert.deepEqual(rows.map(({ tag, hex }) => tag + hex).sort(), words.sort());
  return rows;
}

if (action === 'capture') {
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const cases = fixture(anchor === 'changed');
  const a = cases.map((test) => test.a);
  const b = cases.map((test) => test.b);
  const outputs = {
    map: { collection: new Map(cases.flatMap(({ a, b }) => [[a, 'first'], [b, 'second']])), path: a },
    set: { collection: new Set(cases.flatMap(({ a, b }) => [b, a])), path: b },
  };
  const settlers = {};
  const root = {
    ...(anchor !== 'collection' ? { a, b } : {}),
    map: new Promise((resolve) => { settlers.map = resolve; }),
    set: new Promise((resolve) => { settlers.set = resolve; }),
  };
  const stream = new PassThrough();
  const writes = [];
  stream.on('data', (bytes) => writes.push(Buffer.from(bytes)));
  const ended = once(stream, 'end');
  const initialWrite = once(stream, 'data');
  renderToPipeableStream(root, {}).pipe(stream);

  const phases = [];
  const take = () => {
    assert(writes.length > 0, 'expected producer bytes in each phase');
    phases.push(Buffer.concat(writes.splice(0)).toString('base64'));
  };
  await initialWrite;
  assert(!stream.readableEnded);
  take();
  const firstWrite = once(stream, 'data');
  settlers[first](outputs[first]);
  await firstWrite;
  assert(!stream.readableEnded);
  take();
  const second = first === 'map' ? 'set' : 'map';
  settlers[second](outputs[second]);
  await ended;
  take();
  process.stdout.write(JSON.stringify({ phases, bundles: bundles() }));
} else {
  assert.equal(action, undefined);
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const results = [];
  for (const anchor of ['root', 'collection', 'changed']) {
    for (const first of ['map', 'set']) {
      const capture = spawnSync(process.execPath, [
        '--conditions=react-server', fileURLToPath(import.meta.url), target, 'capture', anchor, first,
      ], { encoding: 'utf8', timeout: 10_000 });
      assert.equal(capture.status, 0, capture.error?.message ?? capture.stderr);
      const report = JSON.parse(capture.stdout);
      const phases = report.phases.map((bytes) => Buffer.from(bytes, 'base64'));
      const expected = fixture(anchor === 'changed');
      const rows = checkRows(phases, expected);
      const schedules = [];
      for (const schedule of ['live-phase', 'live-byte', 'live-sliced', 'retained']) {
        const stream = new PassThrough();
        const root = createFromNodeStream(stream, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
        const values = {};
        const demand = async () => {
          const model = await root;
          const pending = Promise.all(['map', 'set'].map(async (name) => {
            values[name] = await model[name];
          }));
          return { model, pending };
        };
        const send = async (bytes) => {
          if (schedule === 'live-byte') {
            for (const byte of bytes) {
              stream.write(Buffer.from([byte]));
              await setImmediate();
            }
          } else if (schedule === 'live-sliced') {
            for (let offset = 0; offset < bytes.length; offset += 17) {
              // An intentionally offset transport slice, not a change to the wire.
              const slice = bytes.subarray(offset, offset + 17);
              const transport = Buffer.alloc(slice.length + 1);
              slice.copy(transport, 1);
              stream.write(transport.subarray(1));
            }
          } else {
            stream.write(bytes);
          }
          await setImmediate();
        };

        let reading;
        if (schedule === 'retained') {
          await send(Buffer.concat(phases));
        } else {
          const initial = demand();
          await send(phases[0]);
          reading = await initial;
          assert.deepEqual(Object.keys(values), []);
          await send(phases[1]);
          assert.deepEqual(Object.keys(values), [first]);
          await send(phases[2]);
        }
        const ended = once(stream, 'end');
        stream.end();
        await ended;
        reading ??= await demand();
        await reading.pending;

        const { map, set } = values;
        assert.equal(Object.getPrototypeOf(map.collection), Map.prototype);
        assert.equal(Object.getPrototypeOf(set.collection), Set.prototype);
        const entries = [...map.collection];
        const members = [...set.collection];
        assert.equal(entries.length, 2 * expected.length);
        assert.equal(members.length, entries.length);
        assert.equal(new Set(entries.map(([key]) => key)).size, entries.length);
        assert.equal(map.path.length, expected.length);
        assert.equal(set.path.length, expected.length);
        const observations = expected.map((test, i) => {
          const [[a, av], [b, bv]] = entries.slice(2 * i, 2 * i + 2);
          assert.equal(av, 'first');
          assert.equal(bv, 'second');
          assert.notEqual(a, b);
          assert.equal(a, map.path[i]);
          assert.equal(b, set.path[i]);
          assert.equal(members[2 * i], b);
          assert.equal(members[2 * i + 1], a);
          if (anchor !== 'collection') {
            assert.equal(reading.model.a[i], a);
            assert.equal(reading.model.b[i], b);
          }
          // Never compare the backing buffers to prove or excuse object identity.
          return [observe(a, test), observe(b, test)];
        });
        schedules.push({ schedule, observations });
      }
      results.push({ anchor, first, schedules, rows, sha256: digest(Buffer.concat(phases)), ...report });
    }
  }
  process.stdout.write(JSON.stringify({ target, version: React.version, mode: process.env.NODE_ENV, bundles: bundles(), results }) + '\n');
}
