import { requireFlightRunner } from './worker.mjs';
// LLP 0159 B38. Replay pinned production bytes at the model's landmarks.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { loadProductionFlight } from '../flight-production-replay.mjs';
import { produceRootBlob, profiles, sourceOrders } from '../flight-root-blob-fixture.mjs';

requireFlightRunner(import.meta.url);

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'usage: pnpm flight root-blob-slices-source -- <local .react dir>');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const modelDir = fileURLToPath(new URL('../../tree/l4/flight-wire/', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'root-blob-slices-'));

function landmarks(emitted) {
  const cuts = [0];
  let end = 0;
  const ends = emitted.map(row => {
    const start = end;
    end += row.bytes.length;
    if (row.binary || row.bytes.length === 4) {
      for (let i = start + 1; i <= end; i++) cuts.push(i);
    } else {
      cuts.push(start + 1, start + 2, start + 3, end - 2, end - 1, end);
    }
    return end;
  });
  assert(cuts.every((cut, i) => i === 0 || cuts[i - 1] < cut));
  return { cuts, ends, end };
}

async function replay({ emitted, bytes, blobs, labels, ends, end }, offsets) {
  const input = new PassThrough();
  const pending = [];
  const errors = [];
  const knownDefs = emitted.filter(row => row.binary);
  let stages, root, result;
  let closes = 0;
  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'row') pending.push(args);
    if (event === 'stages') [stages] = args;
    if (event === 'close') closes++;
  };
  try {
    const fail = error => errors.push(error);
    createFromNodeStream(input, manifest).then(value => {
      root = value;
      root.result.then(value => { result = value; }, fail);
    }, fail);
    assert.equal(typeof stages, 'function');
    let from = 0;
    for (const to of offsets) {
      input.write(Buffer.from(bytes.subarray(from, to)));
      await setImmediate();
      assert.deepEqual(errors, []);
      const dispatches = emitted.filter((row, i) => !row.binary && from < ends[i] && ends[i] <= to);
      assert.deepEqual(pending.splice(0), dispatches.map(({ id, payload }) =>
        [id, /^[XC]$/.test(payload) ? payload.charCodeAt(0) : 0, /^[XC]$/.test(payload) ? '' : payload]));
      for (const def of knownDefs) {
        const available = ends[emitted.indexOf(def)] <= to;
        assert.equal(stages(def.id), available ? 'fulfilled' : 'absent', 'definition ' + def.id + ' at ' + to);
      }
      assert.equal(Boolean(root), ends[labels.indexOf('direct')] <= to, 'direct model grants root');
      assert.equal(Boolean(result), Boolean(root) && ends[labels.indexOf('result')] <= to,
        'Promise subscribes after root and waits on its own model');
      assert.equal(closes, 0);
      from = to;
    }
    assert.equal(from, end);
    const drained = finished(input, { signal: AbortSignal.timeout(3000) });
    input.end();
    await drained;
    assert.deepEqual(errors, []);
    assert.equal(closes, 1);
    assert.deepEqual(pending, []);
    assert.notEqual(root.direct, result);
    for (const [i, blob] of [root.direct, result].entries()) {
      assert(blob instanceof Blob);
      assert.notEqual(blob, blobs[i]);
      assert.equal(blob.type, blobs[i].type);
      assert.deepEqual(await blob.arrayBuffer(), await blobs[i].arrayBuffer());
    }
  } finally {
    delete globalThis.__rtlaFlightClient;
    input.destroy();
  }
}

function conform({ emitted, labels, cuts, ends }, items, windows, offsets) {
  const trace = [];
  const state = [];
  for (const [i, row] of emitted.entries()) {
    const label = labels[i];
    const role = label === 'start' ? 'X' : label === items ? 'C' : typeof label === 'number' ? 'Y' : label;
    const tag = row.binary ? 111 : role === 'X' || role === 'C' ? role.charCodeAt(0) : 0;
    state.push([role, row.id, tag, tag && !row.binary ? 0 : row.payload.length]);
    if (role !== 'X' && role !== 'def') trace.push({ action: 'Publish', state: { queued: [...state] } });
    if (role === 'direct' || role === 'result') {
      assert.equal(labels.slice(i - windows, i).join(','), Array(windows).fill('def').join(','));
    }
  }
  emitted.forEach((_, i) => trace.push({ action: 'Flush', state: { sent: i + 1 } }));
  const stops = new Set(offsets);
  let received = 0;
  let at = 0;
  for (const to of cuts.slice(1)) {
    if (to === ends[received]) { received++; at = 0; } else at++;
    trace.push({ action: 'Consume', state: { received, at,
      rootGrant: ends[labels.indexOf('direct')] <= to,
      resultReady: ends[labels.indexOf('result')] <= to } });
    if (stops.has(to)) trace.push({ action: 'Cut' });
  }
  trace.push({ action: 'Finish', state: { eof: true } });
  const path = join(scratch, 'trace.jsonl');
  writeFileSync(path, trace.map(event => JSON.stringify(event)).join('\n') + '\n');
  execFileSync('pnpm', ['--config.verify-deps-before-run=false', '--offline', 'exec', 'everystate', 'conform',
    '-hidden', '0', '-stutter', '-trace', path, '-config',
    items === 1 ? 'FlightRootBlobSlices.cfg' : 'FlightRootBlobSlices.alt.cfg', 'FlightRootBlobSlices'],
  { cwd: modelDir, timeout: 5000, encoding: 'utf8' });
}

try {
  for (const [items, windows] of profiles) {
    let index = 0;
    for (const order of sourceOrders(items)) {
      const captured = await produceRootBlob({ renderToPipeableStream }, items, windows, order);
      const layout = { ...captured, ...landmarks(captured.emitted) };
      const { cuts, end } = layout;
      let edges = 0;
      for (const [i, from] of cuts.entries()) {
        for (const to of cuts.slice(i + 1)) {
          await replay(layout, [from, to, end].filter((p, j, list) => p && p !== list[j - 1]));
          edges++;
        }
      }
      const everyCut = cuts.slice(1);
      await replay(layout, everyCut);
      conform(layout, items, windows, everyCut);
      conform(layout, items, windows, [end]);
      console.log(`${items}/${windows} order ${++index}: ${end} bytes, ${cuts.length} landmarks, ${edges} edge replays, all-cuts replay and two conforming traces`);
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
