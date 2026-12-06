// @ref LLP 0099#b1
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough, Transform } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const [target, action, placement, fixture] = process.argv.slice(2);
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

const fixtures = {
  empty: () => new Uint8Array(),
  bytes: () => Uint8Array.of(10, 44, 58, 0, 255, 128),
  pressure: () => Uint8Array.from({ length: 8192 }, (_, i) => i % 256),
  scalars: () => [null, true, false, '', '$undefined', '$D2020-01-01T00:00:00.000Z', 'a\r\n\0é𝄞\ud800',
    0, -0, 1.25, Number.MIN_VALUE, Number.MAX_VALUE, NaN, Infinity, -Infinity, undefined,
    9007199254740993n, -9007199254740993n, new Date(0), new Date(-62198755199999)],
  date: () => new Date(8640000000000000),
};
function observe(actual, authored) {
  if (authored instanceof Uint8Array) {
    assert.equal(Object.getPrototypeOf(actual), Uint8Array.prototype);
    assert.equal(actual.byteLength, authored.byteLength);
    assert.deepEqual([...actual], [...authored]);
    return { kind: 'Uint8Array', byteLength: actual.byteLength, hex: Buffer.from(actual).toString('hex') };
  }
  if (authored instanceof Date) {
    assert.equal(Object.getPrototypeOf(actual), Date.prototype);
    assert.equal(Date.prototype.getTime.call(actual), authored.getTime());
    return { kind: 'Date', milliseconds: authored.getTime() };
  }
  if (Array.isArray(authored)) {
    assert.equal(Object.getPrototypeOf(actual), Array.prototype);
    assert.equal(actual.length, authored.length);
    assert.deepEqual(Object.keys(actual), Object.keys(authored));
    return authored.map((value, i) => observe(actual[i], value));
  }
  assert(Object.is(actual, authored));
  return { kind: authored === null ? 'null' : typeof authored,
    value: Object.is(actual, -0) ? '-0' : String(actual) };
}

// Inspect boundaries only on complete captures. Replay never uses reconstructed rows.
function readRows(word, phase) {
  const rows = [];
  for (let start = 0; start < word.length;) {
    const colon = word.indexOf(58, start);
    assert(colon >= start);
    const id = word.toString('ascii', start, colon);
    const tag = String.fromCharCode(word[colon + 1]);
    if (id !== '' || tag !== 'N') assert.match(id, /^[0-9a-f]+$/);
    if (tag === 'o') {
      const comma = word.indexOf(44, colon + 2);
      assert(comma > colon + 2);
      const size = word.toString('ascii', colon + 2, comma);
      assert.match(size, /^[0-9a-f]+$/);
      const end = comma + 1 + Number.parseInt(size, 16);
      assert(end <= word.length);
      rows.push({ phase, id, tag, end, hex: word.toString('hex', comma + 1, end) });
      start = end;
    } else {
      const lf = word.indexOf(10, colon + 1);
      assert(lf > colon);
      const payload = word.toString('utf8', colon + 1, lf);
      if (/^[A-Z#]/.test(payload)) rows.push({ phase, id, tag, payload: payload.slice(1) });
      else rows.push({ phase, start, id, tag: 'model', payload: JSON.parse(payload) });
      start = lf + 1;
    }
  }
  return rows;
}

if (action === 'capture') {
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const authored = fixtures[fixture]();
  let fulfill;
  const model = placement === 'root' ? authored : {
    value: new Promise((resolve) => { fulfill = resolve; }),
  };
  const pressured = fixture === 'pressure';
  const stream = pressured ? new Transform({
    highWaterMark: 1024,
    transform(bytes, _encoding, callback) {
      setImmediate().then(() => callback(null, bytes));
    },
  }) : new PassThrough();
  const writes = [];
  const events = [];
  stream.on('data', (bytes) => {
    writes.push(Buffer.from(bytes).toString('base64'));
    events.push({ event: 'data', size: bytes.length });
  });
  if (pressured) {
    const write = stream.write.bind(stream);
    stream.write = (...args) => {
      const accepted = write(...args);
      const [bytes] = args;
      const size = typeof bytes === 'string' ? Buffer.byteLength(bytes) : bytes.byteLength;
      events.push({ event: 'write', accepted, size });
      return accepted;
    };
    stream.on('drain', () => events.push({ event: 'drain' }));
  }
  stream.on('finish', () => events.push({ event: 'finish' }));
  stream.on('end', () => events.push({ event: 'end' }));
  const ended = once(stream, 'end');
  const started = once(stream, 'data');
  renderToPipeableStream(model, {}, { onError(error) { throw error; } }).pipe(stream);
  let initialWrites = 0;
  if (fulfill) {
    await started;
    await setImmediate();
    assert(!stream.readableEnded);
    initialWrites = writes.length;
    events.push({ event: 'fulfill' });
    fulfill(authored);
  }
  await ended;
  // Let both Node completion events be recorded before reporting.
  await setImmediate();
  process.stdout.write(JSON.stringify({ initialWrites, writes, events, bundles: bundles() }));
} else {
  assert.equal(action, undefined);
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const results = [];
  for (const [fixture, make] of Object.entries(fixtures)) {
    for (const placement of ['root', 'promise']) {
      const capture = spawnSync(process.execPath, [
        '--conditions=react-server', fileURLToPath(import.meta.url), target, 'capture', placement, fixture,
      ], { encoding: 'utf8', timeout: 10_000 });
      assert.equal(capture.status, 0, capture.error?.message ?? capture.stderr);
      const report = JSON.parse(capture.stdout);
      const writes = report.writes.map((base64) => Buffer.from(base64, 'base64'));
      const phases = [writes.slice(0, report.initialWrites), writes.slice(report.initialWrites)]
        .map((group) => Buffer.concat(group));
      const word = Buffer.concat(phases);
      assert.equal(report.events.filter(({ event }) => event === 'end').length, 1);
      assert.equal(report.events.filter(({ event }) => event === 'finish').length, 1);
      assert(report.events.findIndex(({ event }) => event === 'end') >
        report.events.findLastIndex(({ event }) => event === 'data'));
      const rows = phases.flatMap(readRows);
      const models = rows.filter(({ tag }) => tag === 'model');
      assert.equal(models.length, placement === 'root' ? 1 : 2);
      assert.equal(models[0].id, '0');
      const result = models.at(-1);
      assert.equal(result.phase, 1);
      assert.equal(rows.at(-1), result);
      assert(rows.every(({ tag }) => ['N', 'D', 'o', 'model'].includes(tag)));
      if (placement === 'promise') {
        assert.equal(models[0].phase, 0);
        assert.notEqual(result.id, '0');
        assert.deepEqual(models[0].payload, { value: '$@' + result.id });
      }
      const authored = make();
      let binaryEnd;
      if (authored instanceof Uint8Array) {
        const definitions = rows.filter(({ tag }) => tag === 'o');
        assert.equal(definitions.length, 1);
        const [definition] = definitions;
        assert.equal(definition.phase, 1);
        binaryEnd = definition.end;
        assert.equal(definition.hex, Buffer.from(authored).toString('hex'));
        assert.equal(result.payload, '$' + definition.id);
        assert.notEqual(result.id, definition.id);
        assert(rows.indexOf(definition) < rows.indexOf(result));
      }
      if (fixture === 'pressure') {
        const blocked = report.events.findIndex(({ event, accepted }) => event === 'write' && !accepted);
        const resumed = report.events.findIndex(({ event }, i) => i > blocked && event === 'drain');
        assert(blocked >= 0 && resumed > blocked);
        const writesBeforeDrain = report.events.slice(0, resumed).filter(({ event }) => event === 'write');
        const bytesBeforeDrain = writesBeforeDrain.reduce((sum, { size }) => sum + size, 0);
        assert(bytesBeforeDrain <= phases[0].length + result.start, 'referring model must wait for drain');
      }
      const schedules = [];
      const fragmentations = ['writes', 'byte'];
      if (authored instanceof Uint8Array) fragmentations.push('model-first-byte');
      for (const fragmentation of fragmentations) {
        for (const demand of ['early', 'late']) {
          const stream = new PassThrough();
          const root = createFromNodeStream(stream, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
          let state = 'unread';
          let value;
          let error;
          let rootRead = false;
          const read = async () => {
            state = 'pending';
            try {
              const model = await root;
              rootRead = true;
              value = placement === 'root' ? model : await model.value;
              state = 'fulfilled';
            } catch (reason) {
              error = reason;
              state = 'rejected';
            }
          };
          let reading = demand === 'early' ? read() : undefined;
          const input = [];
          const send = (part) => {
            input.push(Buffer.from(part));
            stream.write(part);
          };
          const states = [];
          const rootReads = [];
          const checkpoints = [];
          for (let phase = 0; phase < phases.length; phase++) {
            if (fragmentation === 'byte') {
              for (const byte of phases[phase]) {
                send(Buffer.from([byte]));
                await setImmediate();
              }
            } else if (fragmentation === 'model-first-byte' && phase === 1) {
              const group = phases[phase];
              send(group.subarray(0, binaryEnd));
              await setImmediate();
              checkpoints.push({ point: 'binary-end', state });
              if (binaryEnd < result.start) {
                send(group.subarray(binaryEnd, result.start));
                await setImmediate();
                checkpoints.push({ point: 'before-model', state });
              }
              send(group.subarray(result.start, result.start + 1));
              await setImmediate();
              checkpoints.push({ point: 'model-first-byte', state });
              assert(checkpoints.every((entry) => entry.state === (demand === 'early' ? 'pending' : 'unread')));
              send(group.subarray(result.start + 1));
            } else {
              const group = phase === 0 ? writes.slice(0, report.initialWrites) : writes.slice(report.initialWrites);
              for (const part of group) send(part);
            }
            await setImmediate();
            states.push(state);
            rootReads.push(rootRead);
          }
          assert.deepEqual(Buffer.concat(input), word);
          assert.deepEqual(states, demand === 'early' ? ['pending', 'fulfilled'] : ['unread', 'unread']);
          assert.deepEqual(rootReads, demand === 'early' ? [placement === 'promise', true] : [false, false]);
          const beforeEnd = demand === 'early' ? observe(value, authored) : null;
          const ended = once(stream, 'end');
          stream.end();
          await ended;
          const atEnd = state;
          assert.equal(atEnd, states.at(-1));
          reading ??= read();
          await reading;
          assert.equal(state, 'fulfilled', String(error));
          const afterEnd = observe(value, authored);
          if (demand === 'early') assert.deepEqual(afterEnd, beforeEnd);
          schedules.push({ fragmentation, demand, states, rootReads, checkpoints, atEnd, beforeEnd, afterEnd });
        }
      }
      results.push({ fixture, placement, rows, schedules, sha256: digest(word), capture: report });
    }
  }
  process.stdout.write(JSON.stringify({ target, version: React.version, mode: process.env.NODE_ENV, bundles: bundles(), results }) + '\n');
}
