// @ref LLP 0095#b4
// @ref LLP 0119#b6
// @ref LLP 0120#b6
// @ref LLP 0121#b6
// @ref LLP 0122#b6
// @ref LLP 0123#b6
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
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
console.log = (...a) => warnings.push(a);
let observer;
let body = readFileSync(file, 'utf8');
const add = (s, repl) => {
  assert.equal(body.split(s).length, 2, s);
  body = body.replace(s, repl);
};
add('function flushCompletedChunks(request) {', '$& observe("flush",request);');
add('function emitDebugHaltChunk(request, id) {', '$& observe("halt",request,id);');
const { renderToPipeableStream } = compileFlightNodeProbe(file, body, (...args) => observer(...args));
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
async function author(pressure, halt, large, delay) {
  const data = Promise.withResolvers(),
    events = [],
    parts = [[], []],
    outcomes = [[], []];
  let request;
  function capture(kind) {
    events.push([
      kind,
      request.pendingChunks,
      request.pendingDebugChunks,
      request.destination !== null,
      request.debugDestination !== null,
    ]);
  }
  observer = (event, value) => {
    request = value;
    capture(event);
  };
  function Greeting() {
    if (!halt) data.resolve('answer');
    console.log('signal', data.promise);
    if (halt) queueMicrotask(() => data.resolve('answer'));
    return React.createElement('span', { pad: large ? 'a'.repeat(5000) : '' }, 'hello');
  }
  function sink(i) {
    const out = new Writable({
      highWaterMark: pressure === i ? 1 : 65536,
      write(b, _, done) {
        parts[i].push(Buffer.from(b));
        if (delay && i === 0) setImmediate(() => setImmediate(done));
        else queueMicrotask(done);
      },
    });
    const end = out.end.bind(out);
    out.end = () => {
      capture('end' + i);
      return end();
    };
    const write = out.write.bind(out);
    out.write = (b) => {
      const ok = write(b);
      outcomes[i].push(ok);
      return ok;
    };
    out.on('drain', () => capture('drain' + i));
    return out;
  }
  const main = sink(0),
    debug = sink(1),
    done = Promise.all([finished(main, options()), finished(debug, options())]);
  renderToPipeableStream(
    React.createElement(Greeting),
    {},
    { debugChannel: debug, filterStackFrame: () => false, onError: (e) => main.destroy(e) }
  ).pipe(main);
  await done;
  await turn();
  const [m, d] = parts.map((p) => Buffer.concat(p).toString());
  assert.equal(await data.promise, 'answer');
  assert(d.endsWith(halt ? '3:\n' : '3:"answer"\n'));
  assert(d.includes(':W["log","$2","$1","Server","signal","$@3"]\n'));
  assert.equal(m.includes('5:T1388,'), large);
  assert.equal(m.includes(':W'), false);
  assert.equal(d.includes('span'), false);
  // An already scheduled flush can run after both ends, with zero debt.
  const transport = events.filter((e) => e[0] !== 'flush' || e[1] + e[2] !== 0);
  return { m, d, transport, outcomes };
}
async function replay({ m, d }, first, late, buffered) {
  const main = new PassThrough(),
    debug = new PassThrough(),
    done = Promise.all([finished(main, options()), finished(debug, options())]);
  warnings.length = 0;
  let root, backlog;
  const listeners = [];
  for (const [id, input] of [
    [0, main],
    [1, debug],
  ])
    input.on('newListener', (name) => {
      if (name === 'data') listeners.push(id);
    });
  let observed, handle;
  const reads = [],
    callbacks = [],
    logs = [];
  let at = 0;
  const read = () =>
    root.then(
      (r) => {
        observed = r;
        reads.push(at);
      },
      (e) => {
        throw e;
      }
    );
  function connect() {
    backlog = [main.readableLength > 0, debug.readableLength > 0];
    root = createFromNodeStream(main, manifest, { debugChannel: debug, replayConsoleLogs: true });
    if (!late) read();
  }
  if (!buffered) connect();
  for (const f of [
    [0, 1, 2],
    [1, 0, 2],
    [1, 2, 0],
  ][first]) {
    at++;
    if (f === 0) main.end(m);
    if (f === 1) debug.write(d.slice(0, d.indexOf('3:')));
    if (f === 2) debug.end(d.slice(d.indexOf('3:')));
    if (!root) {
      await turn();
      assert.equal(warnings.length, 0);
      connect();
    }
    await turn();
    if (!handle && warnings.length) {
      assert(warnings[0][0].endsWith('signal'));
      logs.push(at);
      handle = warnings[0].at(-1);
      handle.then(
        (v) => callbacks.push([at, v]),
        (e) => callbacks.push([at, e.message])
      );
    }
  }
  await done;
  at++;
  if (late) read();
  handle.then(
    (v) => callbacks.push([at, v]),
    (e) => callbacks.push([at, e.message])
  );
  await turn();
  assert.equal(warnings.length, 1);
  let host;
  React.Children.forEach(observed, (element) => (host = element));
  assert.equal(host.type, 'span');
  assert.equal(host.props.children, 'hello');
  assert.equal(host.props.pad, m.includes('5:T1388,') ? 'a'.repeat(5000) : '');
  return { first, late, buffered, backlog, listeners, reads, callbacks, logs, status: handle.status };
}
const runs = [];
for (const halt of [true, false])
  for (const [pressure, large, delay] of [
    [-1, false, false],
    [0, false, false],
    [0, true, false],
    [0, true, true],
    [1, true, false],
  ]) {
    const c = await author(pressure, halt, large, delay);
    for (const buffered of [false, true])
      for (const first of [0, 1, 2])
        for (const late of [false, true]) {
          const result = await replay(c, first, late, buffered);
          runs.push({
            ...result,
            halt,
            large,
            delay,
            pressure: pressure + 1,
            transport: c.transport,
            outcomes: c.outcomes,
          });
        }
  }
const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url), 'TraceSplitSource', []);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 520));
assert.equal(result.distinctStates, 120);
for (const [name, change] of [
  ['EndpointDebt', (r) => r[0].transport[2][2]--],
  ['EndpointDebt', (r) => (r[0].transport[0][3] = true)],
  ['GreetingRead', (r) => (r[6].backlog[0] = false)],
  ['GreetingRead', (r) => r[3].listeners.reverse()],
  ['GreetingRead', (r) => r[4].reads[0]--],
  ['GreetingRead', (r) => (r[0].logs = [])],
  ['WriterReturns', (r) => (r[13].outcomes[0][0] = true)],
  ['WriterReturns', (r) => r[49].outcomes[1].pop()],
  ['LateValue', (r) => r[60].callbacks.shift()],
  ['LateValue', (r) => (r[64].callbacks[0][0] = 1)],
  ['HaltRead', (r) => r[3].callbacks.push([3, 'answer'])],
  ['HaltRead', (r) => (r[11].status = 'rejected')],
  ['DrainOrder', (r) => r[25].transport.splice(4, 1)],
  ['DrainOrder', (r) => (r[37].transport[5][2] = 1)],
  ['DrainOrder', (r) => r[0].transport.splice(4, 0, ['drain0', 0, 1, false, true])],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
// The unmodified server needs its own process because React allows one RSC renderer.
execFileSync(
  process.execPath,
  ['--conditions=react-server', fileURLToPath(new URL('./main-eof-resolver.mjs', import.meta.url))],
  { stdio: 'inherit' }
);

process.stdout.write(
  'PASS ten split captures, 120 reader histories, fifteen controls and a live main EOF resolver\n'
);
