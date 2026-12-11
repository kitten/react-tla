// LLP 0159 B37. Replay actual production bytes through the public Node client.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { loadProductionFlight, rows, until } from './flight-production-replay.mjs';

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'usage: NODE_ENV=production node scripts/check-flight-root-blob-source.mjs <local .react directory>');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const modelDir = fileURLToPath(new URL('../tree/l4/flight-wire/', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'flight-root-blob-'));
const deadline = performance.now() + 10 * 60_000;
const value = i => ({ n: i });
const roles = ['direct', 'result'];

async function produce(items, windows, order) {
  const blobs = roles.map((b, i) => new Blob([Uint8Array.of(58, 10, 0, 250 + i)], { type: 'text/x-' + b }));
  const parts = await Promise.all(blobs.map(async blob => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return windows === 1 ? [bytes] : [bytes.slice(0, 2), bytes.slice(2)];
  }));
  const gates = blobs.map(() => Promise.withResolvers());
  const promised = Promise.withResolvers();
  const outcomes = Array.from({ length: items + 1 }, () => Promise.withResolvers());
  const iterable = {
    async *[Symbol.asyncIterator]() {
      for (let i = 0; i < items; i++) {
        await outcomes[i].promise;
        yield value(i);
      }
      await outcomes[items].promise;
    },
  };
  const stream = Blob.prototype.stream;
  Blob.prototype.stream = function () {
    const i = blobs.indexOf(this);
    if (i < 0) return stream.call(this);
    let j = 0;
    return { getReader: () => ({ read: async () => {
      await gates[i].promise;
      return j < windows ? { done: false, value: parts[i][j++] } : { done: true };
    } }) };
  };
  const sink = new PassThrough();
  const buffers = [];
  sink.on('data', data => buffers.push(data));
  const end = finished(sink);
  const available = () => rows(Buffer.concat(buffers));
  try {
    renderToPipeableStream({ sequence: iterable, direct: blobs[0], result: promised.promise }, {}, {
      onError(error) { sink.destroy(error); },
    }).pipe(sink);
    await until(() => available().length === 2, 'root and start rows');
    for (const [j, step] of order.entries()) {
      const before = available().length;
      if (step === 'q') promised.resolve(blobs[1]);
      else if (roles.includes(step)) gates[roles.indexOf(step)].resolve();
      else outcomes[step].resolve();
      const count = roles.includes(step) ? windows + 1 : 1;
      await until(() => available().length === before + count, 'writer ' + step);
      if (j < order.length - 1) assert(!sink.writableEnded, 'close before the last owed writer');
    }
    await end;
    const emitted = available();
    assert.equal(emitted.reduce((n, row) => n + row.bytes.length, 0), Buffer.concat(buffers).length);
    const [start, root] = emitted;
    assert.deepEqual([start.id, start.payload, root.id, JSON.parse(root.payload)],
      [1, 'X', 0, { sequence: '$1', direct: '$B2', result: '$@3' }]);
    let cursor = 2;
    let nextId = 4;
    let resultId;
    const labels = ['start', 'root'];
    for (const step of order) {
      if (step === 'q') {
        const row = emitted[cursor++];
        resultId = nextId++;
        assert.deepEqual([row.id, JSON.parse(row.payload)], [3, '$B' + resultId.toString(16)]);
        labels.push('q');
      } else if (roles.includes(step)) {
        const i = roles.indexOf(step);
        const refs = [];
        for (const part of parts[i]) {
          const row = emitted[cursor++];
          assert.equal(row.id, nextId++);
          assert(row.binary);
          assert.deepEqual(new Uint8Array(row.payload), part);
          refs.push('$' + row.id.toString(16));
          labels.push('def');
        }
        const row = emitted[cursor++];
        assert.deepEqual([row.id, JSON.parse(row.payload)], [i === 0 ? 2 : resultId, [blobs[i].type, ...refs]]);
        labels.push(step);
      } else {
        const row = emitted[cursor++];
        assert.deepEqual([row.id, row.payload], [1, step === items ? 'C' : JSON.stringify(value(step))]);
        labels.push(step);
      }
    }
    assert.equal(cursor, emitted.length);
    return { emitted, blobs, labels };
  } finally {
    sink.destroy();
    Blob.prototype.stream = stream;
  }
}

function conform(trace, alternate, expected = 0) {
  const file = join(scratch, 'trace.jsonl');
  writeFileSync(file, trace.map(event => JSON.stringify(event)).join('\n') + '\n');
  const args = ['--config.verify-deps-before-run=false', '--offline', 'exec', 'everystate', 'conform',
    '-hidden', '0', '-stutter', '-trace', file];
  if (alternate) args.push('-config', 'FlightRootBlobOwed.alt.cfg');
  const checked = spawnSync('pnpm', [...args, 'FlightRootBlobOwed'],
    { cwd: modelDir, encoding: 'utf8', timeout: Math.min(15_000, Math.ceil(deadline - performance.now())) });
  assert.ifError(checked.error);
  assert.equal(checked.status, expected, checked.stdout + checked.stderr);
}

async function replay({ emitted, blobs, labels }, items, windows, mode, fragment) {
  assert(performance.now() < deadline, 'replay deadline elapsed');
  const sink = new PassThrough();
  const errors = [];
  let root, result, reader;
  let issued = 0;
  let reservedExtra = false;
  const settled = [];
  const seen = new Set();
  const trace = [{ action: 'RootJob' }];
  const fail = error => errors.push(error);
  createFromNodeStream(sink, manifest).then(value => {
    root = value;
    reader = root.sequence[Symbol.asyncIterator]();
    root.result.then(value => { result = value; }, fail);
  }, fail);
  const observe = () => {
    assert.deepEqual(errors, []);
    assert.equal(Boolean(root), seen.has('direct'), 'only the direct Blob gates observed root');
    assert.equal(Boolean(result), Boolean(root) && seen.has('result'), 'Promise result follows its own Blob');
    for (let i = 0; i < issued; i++) {
      const ready = seen.has(Math.min(i, items));
      assert.equal(Boolean(settled[i]), ready, 'result readiness at ordinal ' + i);
      if (ready) {
        const { value: actual, done } = settled[i];
        assert.equal(done, i >= items);
        assert.deepEqual(actual, i < items ? value(i) : undefined);
      }
    }
  };
  const demand = async limit => {
    while (issued < limit) {
      const i = issued++;
      reader.next().then(result => { settled[i] = result; }, fail);
      const buffered = Math.min(issued, items + (reservedExtra ? 2 : 1));
      const cell = i < buffered ? i : -1;
      trace.push({ action: 'Demand', state: { qroot: true, qsites: [
        ...Array.from({ length: issued - 1 }, () => ({ '...': 0 })), { '...': 0, cell },
      ] } });
      if (cell >= 0) trace.push({ action: 'Attach', params: [issued] });
    }
    await setImmediate();
    observe();
  };
  for (const [i, row] of emitted.entries()) {
    if (labels[i] === 'def' && labels[i - 1] !== 'def') {
      const b = labels[i + windows];
      for (let r = 0; r <= windows; r++) trace.push({ action: 'ReadBlob', params: [b] });
      trace.push({ action: 'RetryBlob', params: [b] });
    }
    if (labels[i] === 'q') trace.push({ action: 'Fulfill' }, { action: 'RetryPromise' });
    if (typeof labels[i] === 'number') trace.push({ action: 'ProduceIterator' });
    trace.push({ action: 'Flush', state: { sent: i + 1 } });
    const label = labels[i];
    if (fragment) {
      for (const byte of row.bytes.subarray(0, -1)) {
        sink.write(Buffer.from([byte]));
        observe();
      }
      sink.write(row.bytes.subarray(-1));
    } else sink.write(row.bytes);
    seen.add(label);
    await setImmediate();
    observe();
    trace.push({ action: 'Receive', state: { received: i + 1, qroot: Boolean(root), qlatch: seen.has(items) } });
    if (typeof label === 'number' && label < issued) trace.push({ action: 'EndWake' });
    if (label === items && reservedExtra) trace.push({ action: 'Loop' }, { action: 'EndWake' });
    if (mode === 'mixed' && root) {
      if (!seen.has(items)) reservedExtra = true;
      await demand(seen.has(items) ? items + 3 : items + 2);
    }
  }
  sink.end();
  await finished(sink);
  trace.push({ action: 'CloseWritable' });
  trace.push({ action: 'ReceiveEOF', state: { eof: true } });
  if (mode === 'eof') await demand(items + 3);
  observe();
  assert.equal(issued, items + 3);
  assert.equal(new Set(settled).size, issued, 'each ordinal gets its own result object');
  assert.notEqual(root.direct, result);
  for (const [i, decoded] of [root.direct, result].entries()) {
    assert(decoded instanceof Blob);
    assert.notEqual(decoded, blobs[i]);
    assert.equal(decoded.type, blobs[i].type);
    assert.deepEqual(await decoded.arrayBuffer(), await blobs[i].arrayBuffer());
  }
  const buffered = items + (reservedExtra ? 2 : 1);
  assert.equal(settled.filter(Boolean).length, issued);
  trace.push({ state: {
    eof: true,
    qsites: Array.from({ length: issued }, (_, i) => ({ '...': 0, cell: i < buffered ? i : -1 })),
    qbuf: Array.from({ length: buffered }, () => ({ '...': 0, st: 'init' })),
  } });
  return trace;
}

try {
  let replays = 0;
  let traces = 0;
  let control;
  for (const [items, windows] of [[1, 2], [2, 1]]) {
    const ys = Array.from({ length: items }, (_, i) => i);
    for (const order of [
      ['direct', ...ys, items, 'q', 'result'],
      [...ys, 'q', items, 'direct', 'result'],
      ['q', 'result', ...ys, 'direct', items],
    ]) {
      const produced = await produce(items, windows, order);
      for (const mode of ['mixed', 'eof']) for (const fragment of [false, true]) {
        const trace = await replay(produced, items, windows, mode, fragment);
        replays++;
        if (fragment) {
          conform(trace, items === 2);
          traces++;
          if (!control && mode === 'mixed') control = trace;
        }
      }
    }
  }
  const earlyGrant = structuredClone(control);
  earlyGrant.find(event => event.state?.received === 2).state.qroot = true;
  conform(earlyGrant, false, 20);
  console.log(`Pinned production root Blobs: ${replays} replays, ${traces} conforming traces, one rejected early-grant control`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
