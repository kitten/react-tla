// @ref LLP 0109#b4
// @ref LLP 0113#b5
// @ref LLP 0115#b5
// @ref LLP 0116#b4
// @ref LLP 0118#b6
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import { openPinnedFlightNode, flightBundlePath, compileFlightNodeProbe } from '../../../../src/flight/shared/node-artifacts.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
assert.equal(process.env.NODE_ENV, 'development');
const { load } = openPinnedFlightNode('.react');
const React = load('react');
const file = flightBundlePath(
  load,
  'react-server-dom-webpack',
  'react-server-dom-webpack-server.node',
  'development'
);

const options = () => ({ signal: AbortSignal.timeout(5000) });
const warnings = [];
console.error = (...args) => warnings.push(args);

let observer,
  now = 10;
let body = readFileSync(file, 'utf8');
const add = (s, repl) => {
  assert.equal(body.split(s).length, 2, s);
  body = body.replace(s, repl);
};
add('function flushCompletedChunks(request) {', '$& observe("flush",request);');
add('function getAsyncSequenceFromPromise(promise) {', '$& return observe("lookup",promise);');
add(
  'var sequence = pendingOperations.get(async_hooks.executionAsyncId());',
  'var sequence = observe("context",task);'
);
add('function markOperationEndTime(request, task, timestamp) {', '$& observe("time",task,timestamp);');
body = body.replaceAll('performance.now()', 'observe("clock")');
const { renderToPipeableStream } = compileFlightNodeProbe(file, body, (...args) =>
  args[0] === 'clock' ? now : observer(...args)
);
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
async function ordinary(warn, io, ledger) {
  const data = Promise.withResolvers(),
    shared = { n: 5 };
  if (warn) Object.defineProperty(shared, Symbol('hidden'), { value: 1 });
  const input = { shared, echo: shared, data: data.promise };
  const wrapper = ledger ? React.captureLedgers(input, [React.createBitLedger()]) : null;
  const root = ledger ? { data: wrapper.data, total: wrapper.ledgers[0] } : input;
  const output = new PassThrough(),
    done = finished(output, options()),
    parts = [],
    events = [],
    times = [];
  output.on('data', (b) => parts.push(Buffer.from(b)));
  let request;
  observer = (event, value, stamp) => {
    if (event === 'time') times.push([value.id, value.time, stamp]);
    else if (event === 'flush') {
      request = value;
      events.push([request.nextChunkId, request.pendingChunks, request.pendingDebugChunks]);
    } else if (event === 'context' || event === 'lookup') {
      assert.equal(event, 'context');
      if (io)
        return {
          tag: 0,
          start: 11,
          end: 17,
          name: 'fixture',
          stack: null,
          owner: null,
          previous: null,
          promise: null,
        };
    }
    return null;
  };
  now = 10;
  warnings.length = 0;
  renderToPipeableStream(root, {}, { filterStackFrame: () => false, onError: (e) => output.destroy(e) }).pipe(
    output
  );
  await turn();
  now = 20;
  data.resolve(41);
  await done;
  const lines = Buffer.concat(parts).toString().trimEnd().split('\n');
  const origin = lines.shift();
  assert(origin.startsWith(':N'));
  assert.equal(Number(origin.slice(2)), performance.timeOrigin + 10);
  const base = ledger ? 3 : 0;
  const row = lines.find((l) => l.startsWith(base + ':{"shared":'));
  const model = JSON.parse(row.slice(2));
  assert.match(model.data, /^\$@[0-9]$/);
  const child = Number(model.data.slice(2));
  const w = lines.filter((l) => l.startsWith(':W')).map((l) => JSON.parse(l.slice(2)));
  assert.equal(w.length, Number(warn));
  assert.equal(warnings.length, Number(warn));
  if (warn) {
    assert.deepEqual(w[0].slice(0, 4), ['error', '$' + (base + 2), '$' + (base + 1), 'Server']);
    assert.deepEqual(w[0].slice(4), warnings[0]);
    assert.match(w[0][4], /symbol properties/);
    assert.equal(w[0][5], 'hidden');
  }
  const diagnostic = lines.filter((l) => l[2] === 'J' || l[2] === 'D');
  if (io)
    assert.deepEqual(diagnostic, [
      child + 1 + ':J{"name":"","start":1,"end":7,"env":"Server"}',
      child + ':D{"awaited":"$' + (child + 1) + '","env":"Server"}',
    ]);
  else assert.deepEqual(diagnostic, []);
  assert.equal(lines.at(-1), child + ':41');
  if (io) assert.deepEqual(lines.slice(-3, -1), diagnostic);
  assert.equal(model.echo, '$' + base + ':shared');
  const debt = [request.pendingChunks, request.pendingDebugChunks];
  return { parts, events, w, child, times, debt };
}
async function decode(capture, warn, io, ledger, replay, late) {
  const { parts, events, w, child, times, debt } = capture;
  const source = new PassThrough(),
    end = finished(source, options());
  warnings.length = 0;
  const reply = createFromNodeStream(source, manifest, { replayConsoleLogs: replay });
  let alias = false,
    report = [],
    at = 0,
    total;
  const fail = (e) => {
    throw e;
  };
  const read = () =>
    reply.then((r) => {
      const obj = ledger ? r.data : r;
      alias = obj.shared === obj.echo;
      assert.deepEqual(obj.shared, { n: 5 });
      if (ledger) r.total.then((t) => (total = t), fail);
      obj.data.then((v) => report.push([at, v]), fail);
    }, fail);
  if (!late) read();
  const rows = Buffer.concat(parts).toString().trimEnd().split('\n');
  let job = 0,
    diag = [];
  for (const row of rows) {
    if (row === child + ':41') at = 1;
    source.write(row + '\n');
    await turn();
    if (row.startsWith(':W')) job = warnings.length;
  }
  source.end();
  await end;
  await turn();
  if (late) {
    at = 2;
    read();
    await turn();
  }
  const r = await reply;
  const info = (ledger ? r.data : r).data._debugInfo ?? [];
  for (const e of info) if (e.awaited?.name === '') diag.push([e.awaited.start, e.awaited.end]);
  if (ledger) assert.equal(total, false);
  if (warnings.length) {
    assert(warnings[0][0].endsWith(w[0][4]));
    assert.equal(warnings[0][2].trim(), 'Server');
    assert.deepEqual(warnings[0].slice(4), w[0].slice(5));
  }
  return {
    warn,
    io,
    ledger,
    replay,
    late,
    events,
    child,
    times,
    debt,
    alias,
    report,
    diag,
    logs: [job, warnings.length],
  };
}
const runs = [];
for (const ledger of [false, true])
  for (const io of [false, true])
    for (const warn of [false, true]) {
      const c = await ordinary(warn, io, ledger);
      for (const replay of [false, true])
        for (const late of [false, true]) runs.push(await decode(c, warn, io, ledger, replay, late));
    }
const compare = traceCheck(
  new URL('../../../../tree/l4/flight-wire/', import.meta.url),
  'TraceDevelopmentSource',
  []
);
const good = await compare(runs);
assert.equal(good.status, 'success', JSON.stringify(good).slice(0, 410));
assert.equal(good.distinctStates, 32);
for (const [name, change] of [
  ['PendingWork', (r) => r[30].events[1][2]++],
  ['PendingWork', (r) => r[0].debt[0]++],
  ['PendingWork', (r) => r[28].events[2][0]--],
  ['OrdinaryWarning', (r) => (r[4].alias = false)],
  ['OrdinaryWarning', (r) => r[10].child++],
  ['OrdinaryWarning', (r) => (r[13].report[0][0] = 0)],
  ['ReplayCalls', (r) => (r[6].logs[0] = 0)],
  ['ReplayCalls', (r) => r[31].logs[1]++],
  ['TaskClock', (r) => r[7].times.pop()],
  ['TaskClock', (r) => r[24].times.reverse()],
  ['ForwardedIO', (r) => r[27].diag.pop()],
  ['ForwardedIO', (r) => (r[30].diag[0][1] = 10)],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log('PASS eight inline captures, 32 readers and twelve controls');
