import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { loadProductionFlight, until } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'usage: pnpm flight native-byte-producer-source --mode production -- <stamped-.react-dir>');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const deadline = setTimeout(() => {
  console.error('native byte producer replay timed out');
  process.exit(1);
}, 60_000);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const text = s => Buffer.from(s);

function io() {
  const stream = new PassThrough();
  return [stream, finished(stream, { signal: AbortSignal.timeout(5000) })];
}

async function produce(windows, rows, pipeAt) {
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
  for (let i = 0; i < gates.length; i++) {
    await until(() => pulls === i + 1, 'native producer pull ' + i);
    if (i === pipeAt) job.pipe(sink);
    if (i >= pipeAt) {
      const prefix = Buffer.concat(rows.slice(0, i + 2));
      await until(() => wire().length >= prefix.length, 'held native producer prefix ' + i);
      assert.deepEqual(wire(), prefix);
      assert(!sink.writableEnded);
    }
    gates[i].resolve();
  }
  if (pipeAt === gates.length) {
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
      assert(input.write(owned), "healthy input accepts the callback");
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

// The plan has a root-only callback followed by payload callbacks, a separate
// C callback and EOF. A pending read is serviced by the very next callback.
function* programs(fragments, capacities, next = 0, queue = [], done = false) {
  const close = fragments.length;
  const eof = close + 1;
  if (done && next > eof) {
    yield [];
    return;
  }
  if (next <= eof) {
    const queued = next < close ? [...queue, fragments[next]] : queue;
    for (const rest of programs(fragments, capacities, next + 1, queued, done)) {
      yield [{ feed: next }, ...rest];
    }
  }
  if (done) return;
  for (const capacity of capacities) {
    if (queue.length) {
      const remaining = [...queue];
      let count = remaining.shift();
      if (capacity) {
        while (count < capacity && remaining.length) count += remaining.shift();
        if (count > capacity) {
          remaining.unshift(count - capacity);
          count = capacity;
        }
      }
      for (const rest of programs(fragments, capacities, next, remaining)) {
        yield [{ capacity, count }, ...rest];
      }
    } else if (next > close) {
      for (const rest of programs(fragments, capacities, next, [], true)) {
        yield [{ capacity, count: 0 }, ...rest];
      }
    } else if (next < close || capacity === 0) {
      const count = fragments[next] ?? 0;
      const taken = capacity ? Math.min(capacity, count) : count;
      const remaining = taken < count ? [count - taken] : [];
      for (const rest of programs(fragments, capacities, next + 1, remaining, taken === 0)) {
        yield [{ capacity, count: taken, pending: true }, { feed: next }, ...rest];
      }
    }
  }
}

async function runProgram(wire, rootEnd, cuts, payload, program) {
  const feed = replay(wire);
  feed.write(rootEnd);
  let reader;
  let pending;
  let pos = 0;
  for (const step of program) {
    if (step.feed !== undefined) {
      if (step.feed === cuts.length) await feed.end();
      else feed.write(cuts[step.feed]);
      if (pending) {
        await pending;
        pending = undefined;
      }
      continue;
    }
    const { capacity, count } = step;
    if (!reader) {
      const stream = await feed.root;
      assert(stream instanceof ReadableStream);
      reader = capacity ? stream.getReader({ mode: 'byob' }) : stream.getReader();
    }
    const read = capacity ? reader.read(new Uint8Array(capacity), { min: 1 }) : reader.read();
    const expected = payload.slice(pos, pos + count);
    const check = count
      ? readData(reader, capacity, count, expected, read)
      : read.then(result => checkDone(result, capacity > 0));
    pos += count;
    if (step.pending) {
      let settled = false;
      read.then(() => { settled = true; });
      pending = check;
      await Promise.resolve();
      assert(!settled);
    } else {
      await check;
    }
  }
  assert.equal(pos, payload.length);
}

for (const windows of [
  [[145, 0, 10], [254, 58]],
  [[58], [0, 44, 255]],
  [[44, 0, 255, 10]],
  [[58], [0, 44, 255], [10, 145]],
]) {
  const headers = windows.map(w => text('1:b' + w.length.toString(16) + ','));
  const rows = [text('1:r\n'), text('0:"$1"\n'),
    ...windows.map((w, i) => Buffer.concat([headers[i], Buffer.from(w)])), text('1:C\n')];
  const word = await produce(windows, rows, 0);
  for (let pipeAt = 1; pipeAt <= windows.length + 1; pipeAt++) {
    assert.deepEqual(await produce(windows, rows, pipeAt), word);
  }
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
  if (windows.length === 2) {
    for (const byob of [false, true]) await liveReplay(word, rootEnd, ranges, payload, byob);
  }

  const counts = [0, 0];
  for (let mask = 0; mask < 2 ** interiors.length; mask++) {
    const endpoints = interiors.filter((_, i) => mask & (1 << i));
    const fragments = [];
    const callbacks = ranges.flatMap(([lo, hi]) => {
      const ends = [...endpoints.filter(end => lo < end && end < hi), hi];
      fragments.push(...ends.map((end, i) => end - (ends[i - 1] ?? lo)));
      return ends;
    });
    callbacks.push(word.length);
    for (const [mode, capacities] of [[0, [0]], [1, [2, 4]]]) {
      for (const program of programs(fragments, capacities)) {
        try {
          await runProgram(word, rootEnd, callbacks, payload, program);
        } catch (error) {
          throw new Error(JSON.stringify({ windows, callbacks, program }), { cause: error });
        }
        counts[mode]++;
      }
    }
  }
  console.log(windows.map(w => w.length).join('+'), word.length, 'wire bytes;',
    windows.length + 2, 'pipe positions;', cuts.size * 3, 'post-EOF cut controls;',
    windows.length === 2 ? 2 : 0, 'live controls;',
    counts[0], 'default programs;', counts[1], 'BYOB programs;', hash(word));
}
for (const side of ['server', 'client']) {
  const file = 'react-server-dom-webpack-' + side + '.node.production.js';
  console.log(file, hash(readFileSync(resolve(artifacts, 'source/build/node_modules/react-server-dom-webpack/cjs', file))));
}
clearTimeout(deadline);
