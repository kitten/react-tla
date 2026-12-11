import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { loadProductionFlight, until } from './flight-production-replay.mjs';

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'usage: NODE_ENV=production node scripts/check-flight-native-byte-producer-source.mjs <stamped-.react-dir>');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const deadline = setTimeout(() => {
  console.error('native byte producer replay timed out');
  process.exit(1);
}, 15_000);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const text = s => Buffer.from(s);

function io() {
  const stream = new PassThrough();
  return [stream, finished(stream, { signal: AbortSignal.timeout(5000) })];
}

async function produce(windows, rows, late) {
  const [sink, ended] = io();
  const chunks = [];
  sink.on('data', chunk => chunks.push(chunk));
  const wire = () => Buffer.concat(chunks);
  const gates = Array.from({ length: windows.length + 1 }, () => Promise.withResolvers());
  let pulls = 0;
  let closed = false;
  const stream = new ReadableStream({
    type: 'bytes',
    async pull(controller) {
      const i = pulls++;
      await gates[i].promise;
      if (i === windows.length) {
        controller.close();
        closed = true;
      } else {
        const view = new Uint8Array(windows[i].length + 2).fill(222);
        view.set(windows[i], 1);
        controller.enqueue(view.subarray(1, -1));
      }
    },
  });
  const job = renderToPipeableStream(stream, {}, { onError(error) { sink.destroy(error); } });
  if (!late) job.pipe(sink);
  for (let i = 0; i < gates.length; i++) {
    await until(() => pulls === i + 1, 'native producer pull ' + i);
    if (!late) {
      const prefix = Buffer.concat(rows.slice(0, i + 2));
      await until(() => wire().length >= prefix.length, 'held native producer prefix ' + i);
      assert.deepEqual(wire(), prefix);
      assert(!sink.writableEnded);
    }
    gates[i].resolve();
  }
  if (late) {
    await setImmediate();
    assert(closed);
    job.pipe(sink);
  }
  await ended;
  assert.equal(pulls, gates.length);
  assert.deepEqual(wire(), Buffer.concat(rows));
  return wire();
}

function replay(wire) {
  const [input, ended] = io();
  const root = createFromNodeStream(input, manifest);
  let offset = 0;
  return {
    root,
    write(end) {
      assert(end > offset);
      const owned = Buffer.alloc(end - offset);
      wire.copy(owned, 0, offset, end);
      input.write(owned);
      offset = end;
    },
    async end() {
      assert.equal(offset, wire.length);
      input.end();
      await ended;
    },
  };
}

function checkDone(result, byob) {
  assert.equal(result.done, true);
  if (byob) assert.deepEqual(result.value, new Uint8Array(0));
  else assert.equal(result.value, undefined);
}

async function readData(reader, capacity, count, expected, outstanding) {
  const result = await (outstanding ?? (capacity ? reader.read(new Uint8Array(capacity)) : reader.read()));
  assert.equal(result.done, false);
  assert(result.value instanceof Uint8Array);
  assert.equal(result.value.length, count);
  assert.deepEqual(Array.from(result.value), expected);
}

async function lateReplay(wire, cuts, ranges, payload, capacity) {
  const feed = replay(wire);
  for (const end of cuts) feed.write(end);
  await feed.end();
  const stream = await feed.root;
  const byob = capacity > 0;
  const reader = byob ? stream.getReader({ mode: 'byob' }) : stream.getReader();
  const lengths = byob
    ? Array.from({ length: Math.ceil(payload.length / capacity) }, (_, i) =>
      Math.min(capacity, payload.length - i * capacity))
    : cuts.flatMap((end, i) => ranges.map(([lo, hi]) =>
      Math.min(end, hi) - Math.max(cuts[i - 1] ?? 0, lo)).filter(n => n > 0));
  let pos = 0;
  for (const length of lengths) {
    await readData(reader, capacity, length, payload.slice(pos, pos + length));
    pos += length;
  }
  assert.equal(pos, payload.length);
  checkDone(await (byob ? reader.read(new Uint8Array(capacity)) : reader.read()), byob);
}

async function liveReplay(wire, rootEnd, ranges, payload, byob) {
  const feed = replay(wire);
  feed.write(rootEnd);
  const stream = await feed.root;
  const reader = byob ? stream.getReader({ mode: 'byob' }) : stream.getReader();
  const first = byob ? reader.read(new Uint8Array(4)) : reader.read();
  const [[start, firstEnd], [secondStart, lastEnd]] = ranges;
  feed.write(start + 1);
  await readData(reader, byob ? 4 : 0, 1, payload.slice(0, 1), first);
  feed.write(lastEnd);
  if (byob) {
    // With no read outstanding at this delivery, capacity can span two rows.
    await readData(reader, 4, payload.length - 1, payload.slice(1));
    feed.write(wire.length);
    checkDone(await reader.read(new Uint8Array(2)), true);
  } else {
    const remaining = firstEnd - start - 1;
    if (remaining) await readData(reader, 0, remaining, payload.slice(1, 1 + remaining));
    await readData(reader, 0, lastEnd - secondStart, payload.slice(1 + remaining));
    let settled = false;
    const done = reader.read().then(result => {
      settled = true;
      return result;
    });
    await setImmediate();
    assert(!settled, 'the pending default read waits for local C');
    feed.write(wire.length);
    checkDone(await done, false);
  }
  await feed.end();
}

for (const windows of [[[145, 0, 10], [254, 58]], [[58], [0, 44, 255]]]) {
  const headers = windows.map(w => text('1:b' + w.length.toString(16) + ','));
  const rows = [text('1:r\n'), text('0:"$1"\n'),
    ...windows.map((w, i) => Buffer.concat([headers[i], Buffer.from(w)])), text('1:C\n')];
  const word = await produce(windows, rows, false);
  assert.deepEqual(await produce(windows, rows, true), word);
  const rootEnd = rows[0].length + rows[1].length;
  let cursor = rootEnd;
  const ranges = windows.map((w, i) => {
    const start = cursor + headers[i].length;
    cursor = start + w.length;
    return [start, cursor];
  });
  const payload = windows.flat();
  const cuts = new Map();
  function add(points) {
    const plan = [...new Set(points)].sort((a, b) => a - b);
    cuts.set(plan.join(','), plan);
  }
  add([word.length]);
  for (let i = 1; i < word.length; i++) add([i, word.length]);
  add(Array.from(word, (_, i) => i + 1));
  const interiors = ranges.flatMap(([lo, hi]) => Array.from({ length: hi - lo - 1 }, (_, i) => lo + i + 1));
  for (let mask = 0; mask < 2 ** interiors.length; mask++) {
    add([rootEnd, ...ranges.flat(), ...interiors.filter((_, i) => mask & (1 << i)), word.length]);
  }
  for (const plan of cuts.values()) {
    for (const capacity of [0, 2, 4]) await lateReplay(word, plan, ranges, payload, capacity);
  }
  for (const byob of [false, true]) await liveReplay(word, rootEnd, ranges, payload, byob);
  console.log(windows.map(w => w.length).join('+'), word.length, 'wire bytes;',
    cuts.size * 3 + 2, 'replays;', hash(word));
}
for (const side of ['server', 'client']) {
  const file = 'react-server-dom-webpack-' + side + '.node.production.js';
  console.log(file, hash(readFileSync(resolve(artifacts, 'source/build/node_modules/react-server-dom-webpack/cjs', file))));
}
clearTimeout(deadline);
