// @ref LLP 0192#b2
import {
  openPinnedFlightNode,
  compileFlightNodeProbe,
  flightProductionNodeBundlePath,
} from '../../../../src/flight/shared/node-artifacts.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
const { load } = openPinnedFlightNode('.react');
const React = load('react');
const stock = process.argv[2] === 'stock';
const file = flightProductionNodeBundlePath(load, 'server');
let js = readFileSync(file, 'utf8');
let log;
function edit(anchor, replacement) {
  assert.equal(js.split(anchor).length, 2, anchor);
  js = js.replace(anchor, () => replacement);
}
edit(
  'function createUnit(request, creator, id) {\n  return {',
  'function createUnit(request, creator, id) {\n  var unit = {'
);
edit(
  '    dirtyReferences: null\n  };\n}',
  '    dirtyReferences: null\n  };\n  observe("unit", unit);\n  return unit;\n}'
);
edit(
  '    completeWork(request);\n    flushCompletedChunks(request);',
  '    completeWork(request);\n    observe("jobs",pingedTasks);\n    flushCompletedChunks(request);'
);
const server = stock
  ? load('react-server-dom-webpack/server.node')
  : compileFlightNodeProbe(file, js, (...args) => log(...args));
const client = load('react-server-dom-webpack/client.node');
async function run(layout, bits, first, pad, pressure) {
  const vars = [Promise.withResolvers(), Promise.withResolvers()];
  const ledger = React.createBitLedger();
  const captures = [1, 0, 1].map((j) => React.captureLedgers(vars[j].promise, [ledger]));
  const fields = {
    d: captures.map((c) => c.data),
    p: vars.map((p) => p.promise),
    t: captures.map((c) => c.ledgers[0]),
  };
  const keys = (layout === 1 ? 'd1 d2 p1 p2 d3 t1 t2 t3' : 'p2 t3 d3 d2 d1 p1 t1 t2 t3').split(' ');
  const n = keys.length;
  if (pad) keys.push(...Array(800).fill('p2'));
  const author = keys.map(([key, i]) => fields[key][i - 1]);
  const input = new PassThrough();
  const root = client.createFromNodeStream(input, {
    moduleMap: {},
    serverModuleMap: null,
    moduleLoading: null,
  });
  const units = [],
    batches = [],
    bytes = [],
    answers = [],
    physical = [];
  log = (event, value) => (event === 'unit' ? units.push(value) : batches.push(value.map((job) => job.id)));
  let closed = false,
    drains = 0,
    count = 0,
    rootReady = false;
  const fail = (e) => {
    throw e;
  };
  root.then((result) => {
    assert.equal(result.length, keys.length);
    const handles = new Map();
    for (const [i, v] of result.entries()) {
      const owner = { d1: 'p2', d2: 'p1', d3: 'p2' }[keys[i]] ?? keys[i];
      if (handles.has(owner)) assert.equal(v, handles.get(owner));
      else handles.set(owner, v);
      v.then((value) => {
        assert.equal(closed, owner.startsWith('t'));
        if (owner === 'p1' || owner === 'p2') assert.equal(value, owner === 'p1' ? 'v0' : 'v1');
        assert(!Object.hasOwn(answers, i));
        answers[i] = value;
        count++;
      }, fail);
    }
    assert.equal(new Set(handles.values()).size, 5);
    rootReady = true;
  }, fail);
  const sink = new Writable({
    highWaterMark: pressure ? 1 : 65536,
    write(chunk, enc, cb) {
      bytes.push(Buffer.from(chunk));
      input.write(chunk);
      setImmediate(cb);
    },
  });
  const write = sink.write;
  sink.write = function (chunk) {
    const ret = write.call(this, chunk);
    physical.push([chunk.length, ret]);
    return ret;
  };
  sink.on('drain', () => drains++);
  const done = finished(sink);
  server.renderToPipeableStream(author, {}, { onError: fail }).pipe(sink);
  async function until(check) {
    const deadline = Date.now() + 5000;
    while (!check()) {
      assert(Date.now() < deadline, 'missing root, fulfillment or drain');
      await turn();
    }
  }
  await until(() => rootReady && (!pressure || drains === 1));
  for (const i of [first, 1 - first]) {
    function Write() {
      React.addToLedger(ledger);
      React.addToLedger(ledger);
      return 'v' + i;
    }
    vars[i].resolve(bits[i] ? React.createElement(Write) : 'v' + i);
    if (i === first)
      await until(() => answers[keys.indexOf('p' + (i + 1))] !== undefined && (!pressure || drains === 2));
  }
  await done;
  const eof = finished(input);
  closed = true;
  input.end();
  await eof;
  assert.equal(count, keys.length);
  const wire = Buffer.concat(bytes).toString();
  const rows = wire.trimEnd().split('\n');
  const rootRow = rows.find((line) => line.startsWith('0:['));
  const tokens = JSON.parse(rootRow.slice(2));
  assert.equal(tokens.length, keys.length);
  for (let i = n; i < tokens.length; i++) {
    assert.equal(tokens[i], tokens[keys.indexOf('p2')]);
    assert.equal(answers[i], 'v1');
  }
  const handles = tokens.slice(0, n);
  const reduce = (arr) => [1, 2, 3].map((i) => arr[keys.indexOf('t' + i)]);
  const totals = reduce(answers);
  const common = { wire, physical, drains, answers };
  const created = units
    .map((u) => [u.id, u.creator?.id ?? -1, u.totals?.[0] ?? 0])
    .sort((x, y) => x[0] - y[0]);
  assert(units.every((u) => (u.totals?.length ?? 0) <= 1));
  const trace = {
    layout,
    bits,
    first,
    pad,
    pressure,
    handles,
    totals,
    batches,
    created,
    drains,
    returns: physical.map((w) => w[1]),
    roles: rows.map((row) => (row === rootRow ? 'root' : row)),
  };
  return { common, trace };
}
const runs = [];
for (const layout of [1, 2])
  for (const a of [false, true])
    for (const b of [false, true])
      for (const first of [0, 1])
        for (const pad of [false, true])
          for (const pressure of [false, true]) runs.push(await run(layout, [a, b], first, pad, pressure));
const histories = runs.map((r) => r.common);
if (stock) console.log(JSON.stringify(histories));
else {
  const baseline = JSON.parse(
    execFileSync(process.execPath, ['--conditions=react-server', fileURLToPath(import.meta.url), 'stock'], {
      encoding: 'utf8',
    })
  );
  assert.deepEqual(histories, baseline);
  const traces = runs.map((r) => r.trace);
  // Drop the 800 extra p2 reads while retaining the same capture units.
  // Layout 2 also loses one root reuse edge. The complete wire differs.
  for (let i = 0; i < traces.length; i += 4) {
    const projection = ({ created, handles, batches, totals }) => ({ created, handles, batches, totals });
    for (const trace of traces.slice(i + 1, i + 4))
      assert.deepEqual(projection(trace), projection(traces[i]));
  }
  const compare = traceCheck(
    new URL('../../../../tree/l4/flight-wire/', import.meta.url),
    'TraceCaptureOverlap',
    []
  );
  const result = await compare(traces);
  assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 530));
  assert.equal(result.distinctStates, 64);
  for (const [prop, i, change] of [
    ['CaptureOwners', 0, (t) => (t.created[2][1] = 0)],
    ['CaptureOwners', 32, (t) => (t.handles[4] = '$@7')],
    ['CaptureOwners', 8, (t) => (t.totals[2] = false)],
    ['CaptureOwners', 11, (t) => (t.totals[2] = false)],
    ['RetryOrder', 48, (t) => (t.batches[1][0] = 1)],
    ['RetryOrder', 31, (t) => t.roles.push('4:Z["1",1]')],
    ['RetryOrder', 35, (t) => (t.roles[9] = '0:F["7"]')],
    ['RetryOrder', 63, (t) => t.drains--],
  ]) {
    const bad = structuredClone(traces[i]);
    change(bad);
    const rejected = await compare([bad]);
    assert.equal(rejected.status, 'invariant-violation');
    assert.equal(rejected.violation.name, prop);
  }
  console.log('PASS 64 overlapping capture histories, three totals and eight controls');
}
