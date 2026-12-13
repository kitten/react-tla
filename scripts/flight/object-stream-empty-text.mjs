import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { scan } from '../flight-object-stream-rows.mjs';
import { loadPinnedFlight, until } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const [artifacts, checker, mode] = process.argv.slice(2);
assert(artifacts && checker && (mode === undefined || mode === '--timing'),
  'usage: pnpm flight object-stream-empty-text --mode <mode> -- <pinned .react directory> <everystate> [--timing]');
const timing = mode === '--timing';
const dev = process.env.NODE_ENV === 'development';
assert(!timing || dev);
assert.match(execFileSync(checker, ['-h'], { encoding: 'utf8' }), /^everystate 0\.4\.7 /);
const { renderToPipeableStream, createFromNodeStream, manifest } = loadPinnedFlight(artifacts);
const blobType = 'text/plain';
const blobText = 'head';
const text = 'successor:🍐\n';
const model = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightObjectStreamEmptyText.tla', import.meta.url));

async function capture(final, earlyBlob, highWaterMark) {
  const blob = new Blob([blobText], { type: blobType });
  const values = final ? [{ blob }, ''] : [{ blob }, '', text];
  const chunks = [];
  let index = 0;
  const authored = new ReadableStream({
    async pull(controller) {
      if (earlyBlob && index === 1) {
        await until(() => scan(Buffer.concat(chunks), dev).rows.some(row => row.tag === '['),
          'wait for the Blob input before authoring the empty item');
      }
      if (index < values.length) controller.enqueue(values[index++]);
      else controller.close();
    },
  });
  let pressure = false;
  let drained = false;
  const sink = new Writable({
    highWaterMark,
    write(chunk, encoding, callback) {
      chunks.push(Buffer.from(chunk));
      pressure ||= sink.writableNeedDrain;
      setImmediate().then(() => callback());
    },
  });
  sink.on('drain', () => { drained = true; });
  const finish = once(sink, 'finish');
  renderToPipeableStream({ stream: authored }, {}, { onError(error) { sink.destroy(error); } }).pipe(sink);
  await finish;
  assert.equal(dev ? pressure : drained, highWaterMark === 1);

  const wire = Buffer.concat(chunks);
  const { rows, offset } = scan(wire, dev);
  assert.equal(offset, wire.length);
  const prefix = [...(dev ? ['N'] : []), 'R', 'root', 'head'];
  const block = [...(timing ? ['D'] : []), 'part', 'blob'];
  const suffix = ['empty', ...(final ? [] : ['text']), 'C'];
  const word = earlyBlob ? [...prefix, ...block, ...suffix] : [...prefix, ...suffix, ...block];
  assert.equal(rows.length, word.length);
  const byRole = Object.fromEntries(word.map((role, i) => [role, rows[i]]));

  const { N, R, root, head, D, part, blob: outline, empty, text: next, C } = byRole;
  if (dev) {
    assert.equal(N.id, '');
    assert.equal(N.tag, 'N');
    assert(Number.isFinite(Number(N.payload.slice(1))));
  }
  assert.equal(R.payload, 'R');
  assert.equal(root.id, '0');
  assert.deepEqual(JSON.parse(root.payload), { stream: '$' + R.id });
  assert.equal(head.id, R.id);
  assert.deepEqual(JSON.parse(head.payload), { blob: '$B' + outline.id });
  assert.equal(new Set([R.id, root.id, outline.id, part.id]).size, 4);
  assert.deepEqual(JSON.parse(outline.payload), [blobType, '$' + part.id]);
  assert.equal(part.tag, 'o');
  assert.deepEqual(part.payload, Buffer.from(blobText));
  if (timing) {
    assert.equal(D.id, outline.id);
    assert.equal(D.tag, 'D');
    const debug = JSON.parse(D.payload.slice(1));
    assert.deepEqual(Object.keys(debug), ['time']);
    assert(Number.isFinite(debug.time));
  }
  assert.equal(empty.bytes.toString(), R.id + ':T0,');
  if (next) {
    assert.equal(next.id, R.id);
    assert.equal(next.tag, 'T');
    assert.deepEqual(next.payload, Buffer.from(text));
  }
  assert.equal(C.id, R.id);
  assert.equal(C.payload, 'C');
  return { rows, word, blob };
}

async function replay(fixture, final, live, split) {
  const { rows, word, blob } = fixture;
  const input = new PassThrough();
  const root = createFromNodeStream(input, manifest);
  const trace = [{ state: { dev, timing, final } }, { state: { word, cursor: 0, pending: false } }];
  const expected = ['head', 'empty', ...(final ? [] : ['text']), 'C'];
  const dispatched = new Set();
  const reads = [];
  let cursor = 0;
  let reader;
  let request;

  function receive(bytes, role) {
    input.write(bytes);
    trace.push({ action: 'Receive', state: { cursor: ++cursor } });
    if (role) dispatched.add(role);
  }

  function demand() {
    const current = {};
    request = current;
    reader.read().then(result => { current.result = result; }, error => { current.error = error; });
    trace.push({ action: 'Demand', state: { cursor, pending: true } });
  }

  async function observe() {
    while (request) {
      await setImmediate();
      if (request.error) throw request.error;
      const role = expected[reads.length];
      const ready = dispatched.has('blob') && dispatched.has(role);
      assert.equal(Boolean(request.result), ready, `read ${role}, after ${[...dispatched]}`);
      if (!ready) return;
      const result = request.result;
      if (role === 'C') assert.deepEqual(result, { done: true, value: undefined });
      else {
        assert.equal(result.done, false);
        if (role === 'head') {
          assert.notEqual(result.value.blob, blob);
          assert.equal(result.value.blob.constructor, Blob);
          assert.equal(result.value.blob.type, blobType);
          assert.equal(await result.value.blob.text(), blobText);
        } else assert.equal(result.value, role === 'empty' ? '' : text);
      }
      reads.push(role);
      trace.push({ action: 'Read', state: { cursor, pending: false, reads: [...reads] } });
      request = undefined;
      if (reads.length < expected.length) demand();
    }
  }

  for (const [i, { bytes }] of rows.entries()) {
    const followsEmpty = word[i-1] === 'empty';
    const cut = followsEmpty || split ? 1 : 0;
    if (cut) {
      receive(bytes.subarray(0, cut), followsEmpty ? 'empty' : undefined);
      await observe();
    } else trace.push({ action: 'Receive', state: { cursor: ++cursor } });
    receive(bytes.subarray(cut), word[i] === 'empty' ? undefined : word[i]);
    if (word[i] === 'root') {
      const { stream } = await root;
      assert(stream instanceof ReadableStream);
      if (live) {
        reader = stream.getReader();
        demand();
      }
    }
    await observe();
  }
  if (live) assert.deepEqual(reads, expected);
  const end = once(input, 'end');
  input.end();
  await end;
  trace.push({ action: 'End', state: { cursor, eof: true } });
  if (!live) {
    const { stream } = await root;
    reader = stream.getReader();
    demand();
    await observe();
  }
  assert.deepEqual(reads, expected);
  assert.deepEqual(await reader.read(), { done: true, value: undefined });
  reader.releaseLock();
  return trace;
}

const scratch = mkdtempSync(join(tmpdir(), 'flight-object-stream-empty-text-'));
try {
  let captures = 0;
  let replays = 0;
  const traceFile = join(scratch, 'trace.jsonl');
  for (const final of [false, true]) {
    for (const earlyBlob of [true, false]) {
      for (const highWaterMark of [1, 65536]) {
        const fixture = await capture(final, earlyBlob, highWaterMark);
        captures++;
        for (const live of [true, false]) {
          for (const split of [false, true]) {
            const trace = await replay(fixture, final, live, split);
            writeFileSync(traceFile, trace.map(item => JSON.stringify(item)).join('\n') + '\n');
            execFileSync(checker, ['conform', '-hidden', '10', '-trace', traceFile, model], { timeout: 10_000, encoding: 'utf8' });
            replays++;
          }
        }
      }
    }
  }
  console.log(`${process.env.NODE_ENV} (timing ${timing ? 'on' : 'off'}): ${captures} captures, ${replays} conforming reader replays`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
