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
import { loadProductionFlight } from './flight-production-replay.mjs';
import { produceRootBlob, value } from './flight-root-blob-fixture.mjs';

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'usage: NODE_ENV=production node scripts/check-flight-root-blob-source.mjs <local .react directory>');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const modelDir = fileURLToPath(new URL('../tree/l4/flight-wire/', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'flight-root-blob-'));
const deadline = performance.now() + 10 * 60_000;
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
      const produced = await produceRootBlob({ renderToPipeableStream }, items, windows, order);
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
