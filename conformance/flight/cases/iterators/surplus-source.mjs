// @ref LLP 0179#b7
// @ref LLP 0178#b8
// @ref LLP 0176#b13
// @ref LLP 0155#b20
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import {
  openPinnedFlightNode,
  compileFlightNodeProbe,
  flightProductionNodeBundlePath,
} from '../../../../src/flight/shared/node-artifacts.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { load } = openPinnedFlightNode('.react');
const timeout = () => ({ signal: AbortSignal.timeout(5000) });
const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };
const native = process.argv[2] === 'stock';
let append, observe;
function probe(role) {
  const file = flightProductionNodeBundlePath(load, role);
  let text = readFileSync(file, 'utf8');
  function insert(snippet, code) {
    assert.equal(text.split(snippet).length, 2, snippet);
    text = text.replace(snippet, () => snippet + code);
  }
  if (role === 'server') {
    insert(
      'this.completedRegularChunks = [];',
      'observe(this.completedRegularChunks,NEXT_TWO_CHUNKS_ARE_ATOMIC);'
    );
    return compileFlightNodeProbe(file, text, (list, marker) => {
      list.push = function (...args) {
        const pair = args[0] === marker;
        assert.equal(args.length, pair ? 3 : 1);
        const result = Array.prototype.push.apply(this, args);
        append(Buffer.concat(args.slice(pair ? 1 : 0).map((x) => Buffer.from(x))), pair);
        return result;
      };
    });
  }
  insert(
    'function processFullBinaryRow(response, streamState, id, tag, buffer, chunk) {',
    'observe("row",id,tag);'
  );
  insert(
    'var nextReadIndex = 0;\n    return createIterator(function (arg) {',
    'observe("read",nextReadIndex,nextWriteIndex,buffer.length,closed);'
  );
  const start = text.indexOf('function startAsyncIterable(');
  const end = text.indexOf('\n}', start);
  let local = text.slice(start, end);
  for (const [name, snippet] of [
    ['item', 'enqueueModel: function (value) {'],
    ['close', 'close: function (value) {'],
  ]) {
    assert.equal(local.split(snippet).length, 2);
    local = local.replace(snippet, snippet + 'observe("' + name + '",nextWriteIndex,buffer.length,closed);');
  }
  text = text.slice(0, start) + local + text.slice(end);
  return compileFlightNodeProbe(file, text, (...args) => observe(...args));
}
const server = native ? load('react-server-dom-webpack/server.node') : probe('server');
const client = native ? load('react-server-dom-webpack/client.node') : probe('client');
const value = (i, width) =>
  Object.fromEntries(
    Array.from({ length: width }, (_, j) => [
      'k' + j,
      String.fromCharCode(97 + i + j).repeat(j ? 1025 : 4101),
    ])
  );
async function capture(widths, kind, pressure) {
  const rows = [],
    writes = [],
    returns = [],
    drains = [],
    boundaries = [];
  let size = 0,
    sent = 0;
  append = (payload, pair) => {
    rows.push({ payload, pair });
    size += payload.length;
  };
  const output = new Writable({
    highWaterMark: pressure ? 1024 : 65536,
    write(b, enc, cb) {
      writes.push(Buffer.from(b));
      setImmediate(cb);
    },
  });
  const write = output.write;
  output.write = function (...args) {
    sent += Buffer.byteLength(args[0]);
    boundaries.push([size, sent]);
    const result = write.apply(this, args);
    returns.push(result);
    return result;
  };
  output.on('drain', () => drains.push(writes.length));
  const done = finished(output, timeout());
  const items = widths.map((w, i) => value(i, w));
  const last = [42, { result: 42 }, 't'.repeat(4100), value(3, 2)][kind];
  async function* sequence() {
    yield* items;
    return last;
  }
  server
    .renderToPipeableStream({ sequence: sequence() }, {}, { onError: (e) => output.destroy(e) })
    .pipe(output);
  await done;
  const wire = Buffer.concat(writes);
  const stock = { bytes: wire.toString('base64'), sizes: writes.map((b) => b.length), returns, drains };
  if (!native) assert.deepEqual(Buffer.concat(rows.map((r) => r.payload)), wire);
  return { stock, rows, boundaries, returns, drains, items, last };
}
async function replay(t, mode) {
  const input = new PassThrough(),
    done = finished(input, timeout());
  const reads = [],
    atIssue = [],
    answers = [],
    controller = [],
    dispatch = [],
    prefix = [];
  observe = (name, ...args) => {
    if (name === 'row') dispatch.push(args);
    else if (name === 'read') reads.push(args);
    else controller.push([name, ...args]);
  };
  const response = client.createFromNodeStream(input, manifest);
  const values = t.items.concat([t.last, undefined, undefined]);
  const m = t.items.length;
  const fail = (e) => {
    throw e;
  };
  function demand() {
    response.then((root) => {
      const it = root.sequence[Symbol.asyncIterator]();
      function issue(i) {
        atIssue.push(answers.length);
        const cell = it.next();
        cell.then((answer) => {
          assert.equal(answer.done, i >= m);
          assert.deepEqual(answer.value, values[i]);
          answers.push([i, Object.hasOwn(answer, 'value')]);
          if ((mode === 1 && i === m) || (mode === 3 && i === 0)) {
            issue(m + 1);
            issue(m + 2);
          }
          if (mode === 4 && i === m + 1) issue(m + 2);
        }, fail);
      }
      const reserve = [m + 3, m + 1, m + 3, m + 1, m + 2][mode];
      for (let i = 0; i < reserve; i++) issue(i);
    }, fail);
  }
  if (mode !== 2) demand();
  for (const { payload } of t.rows) {
    input.write(payload.subarray(0, -1));
    await turn();
    prefix.push([dispatch.length, answers.length]);
    input.write(payload.subarray(-1));
    await turn();
  }
  input.end();
  await done;
  if (mode === 2) demand();
  await turn();
  return { reads, atIssue, answers, controller, dispatch, prefix };
}
function layout(rows) {
  let offset = 0;
  return rows.map(({ payload, pair }) => {
    const start = offset;
    offset += payload.length;
    const colon = payload.indexOf(58),
      id = parseInt(payload.toString('ascii', 0, colon), 16);
    const tag = String.fromCharCode(payload[colon + 1]);
    assert.equal(pair, tag === 'T');
    const refs = [];
    if (pair) {
      const comma = payload.indexOf(44);
      assert.equal(parseInt(payload.toString('ascii', colon + 2, comma), 16), payload.length - comma - 1);
    } else {
      assert.equal(payload.at(-1), 10);
      if (tag !== 'x' && id !== 0)
        for (const m of payload.toString().matchAll(/"\$([a-f0-9]+)"/g)) refs.push(parseInt(m[1], 16));
    }
    const role =
      tag === 'x' ? 'X' : id === 0 ? 'M0' : tag === 'T' ? 'T' : tag === 'C' ? 'C' : id === 1 ? 'Y' : 'W';
    return { start, end: offset, id, role, refs, pair };
  });
}
const cases = [];
for (const widths of [[1], [1, 2], [2, 1]])
  for (const kind of [0, 1, 2, 3])
    for (const pressure of [false, true]) cases.push({ widths, kind, pressure });
async function run(spec) {
  const { widths, kind, pressure } = spec;
  const t = await capture(widths, kind, pressure);
  if (native) {
    const expected = { ...t, rows: layoutForStock(t.stock) };
    const results = [];
    for (const mode of [0, 1, 2, 3, 4]) results.push((await replay(expected, mode)).answers);
    return { ...t.stock, results };
  }
  const entries = layout(t.rows);
  const { results, ...baseline } = stock.shift();
  assert.deepEqual(t.stock, baseline);
  for (const mode of [0, 1, 2, 3, 4]) {
    const clientRun = await replay(t, mode);
    assert.deepEqual(clientRun.answers, results[mode]);
    runs.push({
      ...spec,
      mode,
      entries,
      bounds: t.boundaries,
      returns: t.returns,
      drains: t.drains,
      ...clientRun,
    });
  }
}
function layoutForStock({ bytes }) {
  const w = Buffer.from(bytes, 'base64');
  const rows = [];
  for (let i = 0; i < w.length; ) {
    const start = i,
      colon = w.indexOf(58, start);
    if (w[colon + 1] === 84) {
      const comma = w.indexOf(44, colon);
      i = comma + 1 + parseInt(w.toString('ascii', colon + 2, comma), 16);
    } else i = w.indexOf(10, colon) + 1;
    assert(i > start && i <= w.length);
    rows.push({ payload: w.subarray(start, i) });
  }
  return rows;
}
let stock;
const runs = [];
if (native) {
  const results = [];
  for (const spec of cases) results.push(await run(spec));
  process.stdout.write(JSON.stringify(results));
} else {
  const stockOutput = execFileSync(process.execPath, [
    '--conditions=react-server',
    fileURLToPath(import.meta.url),
    'stock',
  ]);
  stock = JSON.parse(stockOutput);
  for (const spec of cases) await run(spec);
  const compare = traceCheck(
    new URL('../../../../tree/l4/flight-wire/', import.meta.url),
    'TraceSurplusSource',
    ['FlightItemLayout', 'FlightSurplusEntryRows']
  );
  const result = await compare(runs);
  assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 650));
  assert.equal(result.distinctStates, 120);
  for (const [name, change] of [
    ['LayoutMatch', (r) => r[0].entries[2].start++],
    ['LayoutMatch', (r) => (r[40].entries[6].refs[0] = 2)],
    ['SentPrefix', (r) => r[0].bounds[0][1]++],
    ['SentPrefix', (r) => r[45].drains.pop()],
    ['SentPrefix', (r) => r[80].dispatch.reverse()],
    ['Controller', (r) => r[5].controller.shift()],
    ['Controller', (r) => r[6].reads.at(-1)[1]++],
    ['Controller', (r) => r[77].prefix[0][0]++],
    ['Controller', (r) => (r[2].prefix.at(-1)[1] = 1)],
    ['Surplus', (r) => (r[40].answers.at(-1)[1] = true)],
    ['Surplus', (r) => r[41].answers.pop()],
    ['Surplus', (r) => r[43].atIssue.pop()],
    ['Surplus', (r) => (r[44].answers.at(-1)[1] = false)],
    ['Controller', (r) => r[4].reads.at(-1)[1]--],
  ]) {
    const bad = structuredClone(runs);
    change(bad);
    const failure = await compare(bad);
    assert.equal(failure.status, 'invariant-violation', name);
    assert.equal(failure.violation.name, name);
  }
  console.log('PASS 24 producer layouts, 120 paired consumer programs and fourteen controls');
}
