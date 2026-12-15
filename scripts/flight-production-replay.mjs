import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { compileFunction } from 'node:vm';
import { offlineEverystate, spawnConformance, writeTrace } from './check-report.mjs';
import { assertFlightHead, assertFlightStamps, flightBundlePath, readFlightPin } from './flight-node-artifacts.mjs';

export function loadProductionFlight(artifacts, probes) {
  assert.equal(process.env.NODE_ENV, 'production');
  return loadPinnedFlight(artifacts, probes);
}

export function loadPinnedFlight(artifacts, probes) {
  const mode = process.env.NODE_ENV;
  assert(['production', 'development'].includes(mode));
  if (probes) assert.equal(mode, 'production');
  const pin = readFlightPin();
  assertFlightStamps(pin, [resolve(artifacts, 'built.sha'), resolve(artifacts, 'flight.sha')]);
  const repo = resolve(artifacts, 'source');
  assertFlightHead(pin, repo);
  const load = createRequire(resolve(repo, 'build/node_modules'));
  function bundle(pkg, name, imports = {}, instrument, observe) {
    const file = flightBundlePath(load, pkg, name, mode);
    const require = createRequire(file);
    const module = { exports: {} };
    const body = readFileSync(file, 'utf8');
    compileFunction(instrument ? instrument(body) : body,
      ['exports', 'require', 'module', '__filename', '__dirname', 'observe'],
      { filename: file })(module.exports, id => Object.hasOwn(imports, id) ? imports[id] : require(id),
      module, file, dirname(file), observe);
    return module.exports;
  }
  const react = bundle('react', 'react.react-server');
  const reactDOM = bundle('react-dom', 'react-dom.react-server', { react });
  const { renderToPipeableStream } = bundle('react-server-dom-webpack',
    'react-server-dom-webpack-server.node', { react, 'react-dom': reactDOM }, probes?.server, probes?.serverObserver);
  const { createFromNodeStream } = probes
    ? bundle('react-server-dom-webpack', 'react-server-dom-webpack-client.node',
      {}, probes.client, probes.clientObserver)
    : load('react-server-dom-webpack/client.node');
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
  return { react, renderToPipeableStream, createFromNodeStream, manifest };
}

// The bounded alphabet is ordinary model lines, X, x, C, and 'o' (Uint8Array).
// An entire logical row may contain '\n' and ':' in its binary payload.
export function rows(bytes) {
  const out = [];
  for (let start = 0; start < bytes.length;) {
    const colon = bytes.indexOf(58, start);
    if (colon < 0) break;
    const id = Number.parseInt(bytes.toString('ascii', start, colon), 16);
    assert(Number.isSafeInteger(id));
    const binary = bytes[colon + 1] === 111;
    const sep = bytes.indexOf(binary ? 44 : 10, colon + 1);
    if (sep < 0) break;
    const end = sep + 1 + (binary ? Number.parseInt(bytes.toString('ascii', colon + 2, sep), 16) : 0);
    if (end > bytes.length) break;
    out.push({ id, binary, bytes: bytes.subarray(start, end),
      payload: binary ? bytes.subarray(sep + 1, end) : bytes.toString('utf8', colon + 1, sep) });
    start = end;
  }
  return out;
}

export async function until(ready, label) {
  const deadline = performance.now() + 1500;
  while (!ready()) {
    assert(performance.now() < deadline, label);
    await setImmediate();
  }
}

export function startLedgerCapture(load, writing, mode, text, order) {
  const React = load('react');
  const serverPath = load.resolve('react-server-dom-webpack/server.node');
  const { renderToPipeableStream } = load(serverPath);
  const ledger = React.createBitLedger();
  let writes = 0;
  function W() {
    writes++;
    React.addToLedger(ledger);
    return text;
  }
  const outcome = writing ? React.createElement(W) : text;
  const { promise: p, resolve: settle } = Promise.withResolvers();
  const events = [];
  const chunks = [];
  globalThis.__rtlaFlight = (...event) => events.push(event);
  if (mode === 'settled') settle(outcome);
  const { data: d, ledgers: [t] } = React.captureLedgers(p, [ledger]);
  const stream = new PassThrough();
  const end = finished(stream, { signal: AbortSignal.timeout(3000) });
  stream.on('data', bytes => chunks.push(bytes.toString('base64')));
  const request = renderToPipeableStream(order(d, p, t), {}, {
    onError(error) { stream.destroy(error); },
  });
  return { chunks, events, request, stream, end, settle: () => settle(outcome), writes: () => writes };
}

export function readLedgerCapture(here, artifacts, timing, writing) {
  return JSON.parse(execFileSync(process.execPath, [
    '--conditions=react-server', here, artifacts, 'capture', timing, String(writing),
  ], { encoding: 'utf8', timeout: 5000 }));
}

export function ledgerConformance(scratch, model) {
  return function conform(label, trace, reject = false) {
    const path = join(scratch, label + '.jsonl');
    writeTrace(path, trace);
    const run = spawnConformance(offlineEverystate, ['-trace', path, model], { timeout: 10_000 });
    assert.ifError(run.error);
    assert.equal(run.status, reject ? 20 : 0, label + '\n' + run.stdout + run.stderr);
    console.log(label + ' ' + (run.stdout || run.stderr).trim().split('\n')[0]);
  };
}

export const ledgerSchedules = [['early', 'early'], ['late', 'mixed'], ['settled', 'after-eof']];

export function ledgerTrace(rows, writing, chunks, batches, length) {
  const encoder = ids => Buffer.from(ids.map(id => rows[id] + '\n').join(''));
  const bytes = chunks.map(chunk => Buffer.from(chunk, 'base64'));
  assert.deepEqual(bytes, batches.map(encoder));
  const word = batches.flat();
  assert.equal(Buffer.concat(bytes).length, length);
  const trace = [{ state: { writing } }];
  const log = (action, state = {}, params = []) =>
    trace.push({ action, state, ...(params.length ? { params } : {}) });
  return { trace, log, word, bytes, encoder };
}

export function feedLedgerWord({ log, word, bytes, encoder }, { createFromNodeStream, manifest, rows,
  demand, timing, writing, text, rootRow, handles }) {
  const stream = new PassThrough();
  const observed = ['', '', ''];
  let ended = false, root, r = 0, cursor = 0, closed = 0;
  globalThis.__rtlaFlightClient = (event, id, tag, body) => {
    if (event === 'row') {
      const row = word[r++];
      assert.equal(id.toString(16) + ':' + (tag ? String.fromCharCode(tag) : '') + body, rows[row]);
      log('Dispatch', { dispatched: r }, [row]);
    } else if (event === 'close') {
      assert(ended);
      closed++;
      log('End', { eof: true });
    }
  };
  const response = createFromNodeStream(stream, manifest);
  const errors = [];
  const reject = error => errors.push(error);
  function demandRoot() {
    log('Demand', {}, [0]);
    response.then(result => {
      assert(Array.isArray(result));
      assert.equal(result.length, 3);
      assert.equal(result[0], result[1]);
      assert.notEqual(result[0], result[2]);
      assert.equal(typeof result[0].then, 'function');
      assert.equal(typeof result[2].then, 'function');
      root = result;
      log('ReadRoot', { handles });
    }, reject);
  }
  function demandSlot(i) {
    log('Demand', {}, [i]);
    root[i - 1].then(value => {
      assert.equal(value, i === 3 ? writing : text);
      if (i === 3) assert.equal(closed, 1, 'total must wait for normal EOF');
      observed[i - 1] = i === 3 ? String(value) : value;
      log('Serve', { observed: [...observed] }, [i]);
    }, reject);
  }
  const feed = chunk => {
    cursor += chunk.length;
    log('Receive', { cursor }, [cursor]);
    stream.write(chunk);
  };

  if (demand !== 'after-eof') demandRoot();
  if (demand === 'after-eof') feed(Buffer.concat(bytes));
  else {
    for (const row of word) {
      const line = encoder([row]);
      for (const byte of line) feed(Buffer.from([byte]));
      if (row === rootRow) {
        assert(root);
        demandSlot(3);
        demandSlot(1);
        if (demand === 'early') demandSlot(2);
        if (timing === 'early') {
          assert.deepEqual(observed, ['', '', '']);
          log('RetryBatch');
          log('Flush', { wire: word, pending: 0 });
        }
      }
    }
    assert.deepEqual(observed, [text, demand === 'early' ? text : '', '']);
  }
  ended = true;
  stream.end();
  return function checkEnd() {
    assert.equal(closed, 1);
    if (demand === 'after-eof') {
      demandRoot();
      demandSlot(3);
      demandSlot(1);
    }
    if (demand !== 'early') demandSlot(2);
    assert.equal(r, word.length);
    assert.deepEqual(errors, []);
    assert.deepEqual(observed, [text, text, String(writing)]);
  };
}

export function rejectLedgerEdits(conform, trace, wrongHandles, rootRow) {
  const swapped = structuredClone(trace);
  swapped.find(o => o.action === 'ReadRoot').state.handles = wrongHandles;
  conform('reject-split-alias', swapped, true);
  const early = structuredClone(trace);
  const serveTotal = early.findIndex(o => o.action === 'Serve' && o.params[0] === 3);
  const eof = early.findIndex(o => o.action === 'End');
  early.splice(eof, 0, ...early.splice(serveTotal, 1));
  conform('reject-total-before-close', early, true);
  const partial = structuredClone(trace);
  const root = partial.findIndex(o => o.action === 'Dispatch' && o.params[0] === rootRow);
  [partial[root - 1], partial[root]] = [partial[root], partial[root - 1]];
  conform('reject-model-before-lf', partial, true);
}

export function* sliceEdges(cuts, end) {
  for (const [i, from] of cuts.entries()) {
    for (const to of cuts.slice(i + 1)) {
      yield [from, to, end].filter((p, j, list) => p && p !== list[j - 1]);
    }
  }
}

export function finishSlices(input, from, end) {
  assert.equal(from, end);
  const drained = finished(input, { signal: AbortSignal.timeout(3000) });
  input.end();
  return drained;
}

export function captureSequence(renderToPipeableStream, React, Hint, authored) {
  const stream = new PassThrough();
  const chunks = [];
  stream.on('data', bytes => chunks.push(bytes));
  const end = finished(stream, { signal: AbortSignal.timeout(3000) });
  renderToPipeableStream({ h: React.createElement(Hint), sequence: authored() }, {}, {
    onError(error) { stream.destroy(error); },
  }).pipe(stream);
  return { chunks, end };
}

export function replayStream() {
  const input = new PassThrough();
  return [input, finished(input, { signal: AbortSignal.timeout(3000) })];
}

export function startProfile(renderToPipeableStream, profile, mode, root, value) {
  const { promise, resolve } = Promise.withResolvers();
  const [sink, end] = replayStream();
  const chunks = [];
  const rootWritten = Promise.withResolvers();
  let size = 0;
  sink.on('data', bytes => {
    chunks.push(bytes);
    size += bytes.length;
    if (size >= root.length) rootWritten.resolve();
  });
  const settle = () => resolve(value);
  if (mode === 'settled') settle();
  const request = renderToPipeableStream(profile.author(promise), {}, {
    onError(error) { sink.destroy(error); },
  });
  return { request, settle, sink, end, chunks, rootWritten };
}

export function* profileCuts(length, bytewise) {
  for (let cut = 1; cut < length; cut++) {
    yield [[cut, length], 'early'];
    yield [[cut, length], 'late', 'late'];
  }
  yield [bytewise, 'early'];
  yield [[length], 'early'];
  yield [[length], 'late', 'late'];
}
