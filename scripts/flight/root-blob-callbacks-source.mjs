import { requireFlightRunner } from './worker.mjs';
// LLP 0159 B38. Check public callback arguments before projecting them into TLA+.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { loadProductionFlight } from '../flight-production-replay.mjs';
import { produceRootBlob, value } from '../flight-root-blob-fixture.mjs';

requireFlightRunner(import.meta.url);

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'usage: pnpm flight root-blob-callbacks-source --mode production -- <local .react directory>');
const flight = loadProductionFlight(artifacts);
const modelDir = fileURLToPath(new URL('../../tree/l4/flight-wire/', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'flight-root-blob-callbacks-'));
const labelsByOutcome = ['Y1', 'Y2', 'C'];

function conform(trace, expected = 0) {
  const file = join(scratch, 'trace.jsonl');
  writeFileSync(file, trace.map(event => JSON.stringify(event)).join('\n') + '\n');
  const result = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline', 'exec',
    'everystate', 'conform', '-hidden', '0', '-trace', file, 'FlightRootBlobCallbacks'],
  { cwd: modelDir, encoding: 'utf8', timeout: 10_000, killSignal: 'SIGKILL' });
  assert.ifError(result.error);
  assert.equal(result.status, expected, result.stdout + result.stderr);
}

async function replay({ emitted, blobs, labels }, mode) {
  const input = new PassThrough();
  const end = finished(input, { signal: AbortSignal.timeout(2000) });
  const trace = [{}], calls = [], rejected = [], seen = new Set();
  let root, reader, promised, resultBlob, first, selected, result, reaction;
  let issued = 0, directCalls = 0, eof = false;
  const reject = error => rejected.push(error);
  const snap = (action, params) => {
    const phase = selected ? { pending: 'pending', resolved_model: 'recipe', fulfilled: 'ready' }[selected.status] : 'absent';
    assert(phase, selected?.status);
    trace.push({ action, ...(params && { params }), state: {
      issued, eof, phase, granted: Boolean(root), calls: structuredClone(calls),
    } });
  };
  const rootHandle = flight.createFromNodeStream(input, flight.manifest);
  assert.equal(rootHandle.then(value => {
    assert.equal(root, undefined);
    root = value;
    assert.deepEqual(Object.keys(root), ['sequence', 'direct', 'result']);
    promised = root.result;
    assert.equal(typeof promised.then, 'function');
    assert(!(promised instanceof Blob));
    assert.equal(promised.then(value => { resultBlob = value; }, reject), undefined);
    reader = root.sequence[Symbol.asyncIterator]();
    assert.equal(reader, reader[Symbol.asyncIterator]());
  }, reject), undefined);

  function issue() {
    first = reader.next();
    issued++;
    snap('Demand');
    selected = reader.next();
    issued++;
    assert.notEqual(selected, first);
    snap('Demand');
  }

  function record(id, receiver, args) {
    assert.equal(receiver, undefined);
    assert.equal(args.length, 1);
    const actual = args[0];
    assert.deepEqual(actual, { done: false, value: value(1) });
    assert.deepEqual(Object.keys(actual), ['done', 'value']);
    result ??= actual;
    assert.equal(actual, result, 'every callback receives the same selected result');
    assert.equal(actual, selected.value);
    calls.push([id, 'n=1']);
  }

  function same(...args) {
    const id = ++directCalls;
    record(id, this, args);
    if (id === 1) {
      assert.equal(selected.then(function (...nested) { record(3, this, nested); }, reject), undefined);
      record(0, this, args);
    }
    return 'ignored';
  }
  const attach = (action, callback = same) => {
    assert.equal(selected.then(callback, reject), undefined);
    snap(action);
  };
  function attachRest() {
    attach('DirectMarker', function (...args) { record(6, this, args); });
    attach('DirectSecond');
  }
  async function subscribe() {
    reaction = Promise.resolve(selected).then(function (...args) {
      record(5, this, args);
      snap('RunReaction');
    });
    snap('QueueNative');
    await Promise.resolve();
    snap('RunAssimilation');
  }
  async function attachProgram() {
    attach('DirectFirst');
    if (mode !== 'split') attachRest();
    await subscribe();
  }

  try {
    for (const [i, row] of emitted.entries()) {
      const step = labels[i];
      const label = step === 'start' ? 'X' : typeof step === 'number' ? labelsByOutcome[step] :
        step === 'def' ? labels[i + 1] + '-def' : step;
      input.write(row.bytes);
      seen.add(label);
      assert.equal(Boolean(root), seen.has('direct'), 'the direct Blob model alone releases root');
      assert.equal(Boolean(resultBlob), Boolean(root) && seen.has('result'));
      snap('Receive', [label]);

      if (label === 'direct' && mode !== 'late') {
        issue();
        if (mode === 'blocked') await attachProgram();
      }
      if (label === 'Y1' && (mode === 'pending' || mode === 'split')) {
        assert.equal(selected.status, 'pending');
        await attachProgram();
        assert.deepEqual(calls, []);
      }
      if (label === 'Y2') {
        if (mode === 'recipe') {
          assert.equal(selected.status, 'resolved_model');
          assert.deepEqual(calls, []);
          await attachProgram();
        }
        if (mode === 'pending' || mode === 'split') {
          assert.deepEqual(calls.map(([id]) => id), mode === 'pending' ? [1, 3, 0, 6, 2] : [1, 3, 0]);
        }
        if (mode !== 'blocked' && mode !== 'late') {
          await reaction;
          assert.equal(resultBlob, undefined, 'selected reaction precedes the Promise-of-Blob result');
        }
        if (mode === 'split') attachRest();
      }
    }
    input.end();
    await end;
    eof = true;
    snap('EOFReceipt');
    if (mode === 'late') {
      issue();
      await subscribe();
      await reaction;
      attach('DirectFirst');
      attachRest();
    }
    await reaction;
    assert.deepEqual(rejected, []);
    assert.deepEqual(calls.map(([id]) => id).sort(), [0, 1, 2, 3, 5, 6]);
    const firstResult = await first;
    assert.notEqual(firstResult, result);
    assert.deepEqual(firstResult, { done: false, value: value(0) });
    assert.equal(root.result, promised);
    assert.equal(await promised, resultBlob);
    assert.notEqual(root.direct, resultBlob);
    for (const [i, decoded] of [root.direct, resultBlob].entries()) {
      assert(decoded instanceof Blob);
      assert.notEqual(decoded, blobs[i]);
      assert.equal(decoded.type, blobs[i].type);
      assert.deepEqual(await decoded.arrayBuffer(), await blobs[i].arrayBuffer());
    }
    return trace;
  } finally {
    input.destroy();
  }
}

try {
  const early = await produceRootBlob(flight, 2, 1, ['direct', 0, 1, 2, 'q', 'result']);
  const late = await produceRootBlob(flight, 2, 1, ['q', 'result', 0, 1, 2, 'direct']);
  const holder = await produceRootBlob(flight, 2, 1, ['direct', 0, 'q', 1, 2, 'result']);
  for (const [word, mode] of [
    [early, 'pending'], [early, 'split'], [early, 'recipe'],
    [late, 'blocked'], [late, 'late'], [holder, 'pending'],
  ]) {
    const trace = await replay(word, mode);
    conform(trace);
    if (word === early && mode === 'pending') {
      const premature = structuredClone(trace);
      premature.find(event => event.params?.[0] === 'direct-def').state.granted = true;
      conform(premature, 20);
      const reordered = structuredClone(trace);
      const wake = reordered.find(event => event.params?.[0] === 'Y2').state.calls;
      [wake[1], wake[2]] = [wake[2], wake[1]];
      conform(reordered, 20);
    }
  }
  console.log('Pinned production root Blob callbacks: six conforming traces and two rejected trace controls');
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
