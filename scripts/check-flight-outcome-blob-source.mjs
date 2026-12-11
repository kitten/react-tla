// LLP 0158 B35. Replay production bytes through the public Node client.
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
assert(artifacts, 'usage: NODE_ENV=production node scripts/check-flight-outcome-blob-source.mjs <local .react>');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const modelDir = fileURLToPath(new URL('../tree/l4/flight-wire/', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'flight-outcome-blob-'));
const owners = ['Y', 'U'];

async function produce(windows, order) {
  const blobs = Object.fromEntries(owners.map((owner, i) =>
    [owner, new Blob([Uint8Array.of(58, 10, 0, 250 + i)], { type: 'text/x-' + owner })]));
  const parts = {};
  for (const b of owners) {
    const bytes = new Uint8Array(await blobs[b].arrayBuffer());
    parts[b] = windows === 1 ? [bytes] : [bytes.slice(0, 2), bytes.slice(2)];
  }
  const gates = Object.fromEntries([...owners, 'Yield', 'Return'].map(key => [key, Promise.withResolvers()]));
  async function* sequence() {
    await gates.Yield.promise;
    yield blobs.Y;
    await gates.Return.promise;
    return blobs.U;
  }
  // Replay-only scheduling of the host reads. Authored generator and its
  // values are ordinary public objects and do not call any React API.
  const stream = Blob.prototype.stream;
  Blob.prototype.stream = function () {
    const b = owners.find(owner => this === blobs[owner]);
    if (!b) return stream.call(this);
    let index = 0;
    return { getReader: () => ({ read: async () => {
      await gates[b].promise;
      return index < windows ? { done: false, value: parts[b][index++] } : { done: true };
    } }) };
  };
  const sink = new PassThrough();
  const buffers = [];
  sink.on('data', bytes => buffers.push(bytes));
  const end = finished(sink);
  // The wait for a writer is by complete rows, not by Node data callbacks.
  const available = () => rows(Buffer.concat(buffers));
  try {
    renderToPipeableStream({ sequence: sequence() }, {}, {
      onError(error) { sink.destroy(error); },
    }).pipe(sink);
    await until(() => available().length === 2, 'start and root');
    for (const [i, step] of order.entries()) {
      const before = available().length;
      gates[step].resolve();
      const count = step === 'Yield' ? 1 : step === 'Return' ? 2 : windows + 1;
      await until(() => available().length === before + count, 'writer ' + step);
      if (i < order.length - 1) assert(!sink.writableEnded, 'premature close');
    }
    await end;
    const emitted = available();
    assert.equal(emitted.reduce((n, row) => n + row.bytes.length, 0), Buffer.concat(buffers).length);
    const [start, root] = emitted;
    assert.deepEqual([start.id, start.payload, root.id, JSON.parse(root.payload)],
      [1, 'x', 0, { sequence: '$1' }]);
    const labels = ['start', 'root'];
    let cursor = 2;
    let nextId = 2;
    const blobId = {};
    const hex = id => id.toString(16);
    for (const step of order) {
      if (step === 'Yield') {
        blobId.Y = nextId++;
        const row = emitted[cursor++];
        assert.deepEqual([row.id, JSON.parse(row.payload)], [1, '$B' + hex(blobId.Y)]);
        labels.push(step);
      } else if (step === 'Return') {
        const outline = nextId++;
        blobId.U = nextId++;
        const [writer, close] = emitted.slice(cursor, cursor + 2);
        cursor += 2;
        assert.deepEqual([writer.id, JSON.parse(writer.payload), close.id, close.payload],
          [outline, '$B' + hex(blobId.U), 1, 'C"$' + hex(outline) + '"']);
        labels.push(step, 'C');
      } else {
        const refs = [];
        for (const part of parts[step]) {
          const row = emitted[cursor++];
          assert.equal(row.id, nextId++);
          assert(row.binary);
          assert.deepEqual(new Uint8Array(row.payload), part);
          refs.push('$' + hex(row.id));
          labels.push('def');
        }
        const row = emitted[cursor++];
        assert.deepEqual([row.id, JSON.parse(row.payload)], [blobId[step], [blobs[step].type, ...refs]]);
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

async function replay({ emitted, blobs, labels }, windows, mode, fragment) {
  const input = new PassThrough();
  const errors = [];
  const seen = new Set();
  const calls = [], attached = [], actual = [];
  const trace = [{ action: 'RootJob' }];
  let iterator;
  const fail = error => errors.push(error);
  createFromNodeStream(input, manifest).then(root => { iterator = root.sequence; }, fail);
  const observe = () => {
    assert.deepEqual(errors, []);
    assert.equal(Boolean(iterator), seen.has('root'));
    for (let i = 0; i < calls.length; i++) {
      const ready = attached[i] && (i === 0 ? seen.has('Y') : i === 1 ? seen.has('U') : seen.has('C'));
      assert.equal(Boolean(actual[i]), Boolean(ready), 'settlement at ordinal ' + (i + 1));
      if (ready) {
        assert.equal(actual[i].done, i !== 0);
        if (i < 2) assert(actual[i].value instanceof Blob);
        else assert.equal(actual[i].value, undefined);
      }
    }
  };
  const demand = limit => {
    while (calls.length < limit) {
      calls.push(iterator.next());
      trace.push({ action: 'Demand' });
    }
  };
  const attach = i => {
    attached[i] = true;
    calls[i].then(value => { actual[i] = value; }, fail);
    // The fast chunk needs no model attachment action.
    if (i < 2 || mode === 'early' || (i === 2 && mode !== 'late')) {
      trace.push({ action: 'Attach', params: [i + 1] });
    }
  };
  const attachAll = () => {
    for (let i = 0; i < calls.length; i++) if (!attached[i]) attach(i);
    observe();
  };
  for (const [i, row] of emitted.entries()) {
    const label = labels[i];
    if (label === 'def' && labels[i - 1] !== 'def') {
      const b = labels[i + windows];
      for (let n = 0; n <= windows; n++) trace.push({ action: 'Read', params: [b] });
      trace.push({ action: 'Retry', params: [b] });
    }
    if (label === 'Yield' || label === 'Return') trace.push({ action: label });
    trace.push({ action: 'Flush', state: { sent: i + 1 } });
    if (fragment) {
      for (const byte of row.bytes.subarray(0, -1)) {
        input.write(Buffer.from([byte]));
        observe();
      }
      input.write(row.bytes.subarray(-1));
    } else input.write(row.bytes);
    seen.add(label);
    await setImmediate();
    observe();
    const cells = Array.from({ length: Math.max(calls.length - (mode === 'mixed' && calls.length === 4 ? 1 : 0),
      seen.has('C') ? 2 : seen.has('Yield') ? 1 : 0) }, (_, k) => {
      const holder = seen.has(k === 0 ? 'Yield' : 'C');
      const ready = seen.has(k === 0 ? 'Y' : k === 1 ? 'U' : 'C');
      return { '...': 0, st: !holder ? 'pending' : !attached[k] ? 'resolved' : ready ? 'init' : 'blocked' };
    });
    trace.push({ action: 'Receive', state: { received: i + 1, cells } });
    if (label === 'root' && mode !== 'late') {
      demand(mode === 'early' ? 4 : 3);
      if (mode === 'deferred') { attach(0); attach(1); observe(); }
      else attachAll();
    }
    if (label === 'C' && mode === 'mixed') { demand(4); attachAll(); }
  }
  input.end();
  await finished(input);
  trace.push({ action: 'CloseWritable' }, { action: 'EOF', state: { eof: true } });
  if (mode === 'late' || mode === 'deferred') { demand(4); attachAll(); }
  observe();
  assert.equal(actual.length, 4);
  assert.equal(new Set(actual).size, 4);
  assert.notEqual(actual[0].value, actual[1].value);
  for (const [i, b] of owners.entries()) {
    const decoded = actual[i].value;
    assert.notEqual(decoded, blobs[b]);
    assert.equal(decoded.type, blobs[b].type);
    assert.deepEqual(await decoded.arrayBuffer(), await blobs[b].arrayBuffer());
  }
  const finalCells = mode === 'early' ? 4 : mode === 'late' ? 2 : 3;
  trace.push({ state: {
    eof: true,
    cells: Array.from({ length: finalCells }, () => ({ '...': 0, st: 'init' })),
    sites: mode === 'late' ? ['buffered', 'buffered', 'fast', 'fast']
      : [...Array(finalCells).fill('reserved'), ...Array(4 - finalCells).fill('fast')],
  } });
  return trace;
}

function conform(trace, windows, expected = 0) {
  const file = join(scratch, 'trace.jsonl');
  writeFileSync(file, trace.map(event => JSON.stringify(event)).join('\n') + '\n');
  const config = windows === 1 ? 'FlightOutcomeBlobOwed.cfg' : 'FlightOutcomeBlobOwed.alt.cfg';
  const checked = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline', 'exec', 'everystate',
    'conform', '-hidden', '0', '-stutter', '-trace', file, '-config', config, 'FlightOutcomeBlobOwed'],
  { cwd: modelDir, encoding: 'utf8', timeout: 15_000 });
  assert.ifError(checked.error);
  assert.equal(checked.status, expected, checked.stdout + checked.stderr);
}

try {
  let replays = 0, conforming = 0;
  let control;
  for (const windows of [1, 2]) for (const order of [
    ['Yield', 'Y', 'Return', 'U'],
    ['Yield', 'Return', 'Y', 'U'],
    ['Yield', 'Return', 'U', 'Y'],
  ]) {
    const produced = await produce(windows, order);
    for (const mode of ['early', 'mixed', 'deferred', 'late']) for (const fragment of [false, true]) {
      const trace = await replay(produced, windows, mode, fragment);
      replays++;
      if (fragment) {
        conform(trace, windows);
        conforming++;
        if (windows === 1 && mode === 'mixed' && order[2] === 'U') control = trace;
      }
    }
  }
  const premature = structuredClone(control);
  const blocked = premature.find(event => event.state?.cells?.[0]?.st === 'blocked');
  blocked.state.cells[0].st = 'init';
  conform(premature, 1, 20);
  console.log(`Pinned production outcome Blobs: ${replays} replays, ${conforming} conforming traces, one rejected premature-result control`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
