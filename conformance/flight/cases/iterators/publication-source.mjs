// @ref LLP 0145#b11
// @ref LLP 0146#b10
// @ref LLP 0147#b11
// @ref LLP 0148#b14
// @ref LLP 0149#b15
// @ref LLP 0150#b11
// @ref LLP 0151#b15
// @ref LLP 0152#b15
// @ref LLP 0153#b15
// @ref LLP 0154#b12
import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { load } = openPinnedFlightNode('.react');
const { prefetchDNS } = load('react-dom');
const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };
const timeout = () => ({ signal: AbortSignal.timeout(5000) });
const record = (i) => ({
  kind: i,
  left: 'x'.repeat(4100),
  right: 'x'.repeat(4100),
  suffix: 'y'.repeat(1024),
});
const answers = [
  42,
  { plain: 42 },
  record(3),
  's'.repeat(1023),
  's'.repeat(1024),
  'x'.repeat(4097),
  's'.repeat(1023) + '\ud800',
];
async function capture(k, pressure) {
  const chunks = [],
    returns = [],
    drains = [];
  const out = new Writable({
    highWaterMark: pressure ? 1024 : 65536,
    write(b, enc, cb) {
      chunks.push(Buffer.from(b));
      setImmediate(cb);
    },
  });
  const write = out.write;
  out.write = function (...args) {
    const res = write.apply(this, args);
    returns.push(res);
    return res;
  };
  out.on('drain', () => drains.push(chunks.length));
  const done = finished(out, timeout());
  async function* sequence() {
    prefetchDNS('https://fixture.invalid');
    yield record(1);
    yield record(2);
    return answers[k];
  }
  renderToPipeableStream({ sequence: sequence() }, {}, { onError: (e) => out.destroy(e) }).pipe(out);
  await done;
  return { chunks, returns, drains };
}
function parse(word) {
  const rows = [];
  let offset = 0;
  while (offset < word.length) {
    const start = offset,
      colon = word.indexOf(58, start);
    assert(colon >= start);
    const id = word.toString('ascii', start, colon);
    const tag = String.fromCharCode(word[colon + 1]);
    const framed = tag === 'T';
    let value;
    if (framed) {
      const comma = word.indexOf(44, colon);
      assert(comma > colon);
      const length = parseInt(word.toString('ascii', colon + 2, comma), 16);
      offset = comma + 1 + length;
      value = word.toString('utf8', comma + 1, offset);
      assert.equal(Buffer.byteLength(value), length);
    } else {
      offset = word.indexOf(10, colon) + 1;
      assert(offset > start);
      const json = word.toString('utf8', colon + 1, offset - 1);
      value = tag === 'x' ? json : JSON.parse(json.slice(tag === 'H' ? 2 : tag === 'C' ? 1 : 0));
    }
    rows.push({ start, end: offset, id, tag, value });
  }
  return rows;
}
async function deliver(wire, rows, k, after) {
  const stream = new PassThrough(),
    done = finished(stream, timeout());
  const root = createFromNodeStream(stream, manifest),
    calls = [],
    seen = [];
  const fail = (e) => {
    throw e;
  };
  function demand() {
    root.then((r) => {
      const it = r.sequence[Symbol.asyncIterator]();
      for (let i = 0; i < 5; i++) {
        it.next().then((result) => {
          calls.push(i);
          assert.equal(result.done, i >= 2);
          assert.deepEqual(result.value, [record(1), record(2), answers[k], undefined, undefined][i]);
          seen[i] = result.value;
        }, fail);
      }
    }, fail);
  }
  if (!after) demand();
  const samples = [];
  for (const { start, end } of rows) {
    stream.write(wire.subarray(start, end - 1));
    await turn();
    const before = calls.length;
    stream.write(wire.subarray(end - 1, end));
    await turn();
    samples.push([before, calls.length]);
  }
  stream.end();
  await done;
  if (after) demand();
  await turn();
  assert.notEqual(seen[0], seen[1]);
  if (k === 2) {
    assert.notEqual(seen[2], seen[0]);
    assert.notEqual(seen[2], seen[1]);
  }
  return { calls, samples };
}
async function truncate(wire) {
  const stream = new PassThrough(),
    done = finished(stream, timeout());
  const root = createFromNodeStream(stream, manifest);
  const answers = [];
  root.then(
    (r) => {
      const reader = r.sequence[Symbol.asyncIterator]();
      for (let i = 0; i < 5; i++) {
        reader.next().then(
          (result) => answers.push([i, result.done]),
          (e) => answers.push([i, e.message])
        );
      }
    },
    (e) => {
      throw e;
    }
  );
  stream.write(wire.subarray(0, -1));
  await turn();
  assert.deepEqual(answers, [
    [0, false],
    [1, false],
  ]);
  stream.end();
  await done;
  await turn();
  assert.deepEqual(answers, [
    [0, false],
    [1, false],
    [2, 'Connection closed.'],
    [3, 'Connection closed.'],
    [4, 'Connection closed.'],
  ]);
}
function project(rows, k) {
  const [hint, open, root] = rows;
  assert.equal(hint.value, 'https://fixture.invalid');
  assert.equal(open.value, 'x');
  assert.deepEqual(root.value, { sequence: '$1' });
  const owner = rows.at(-2);
  const head = rows.slice(3, 11);
  const defs = rows.slice(11, -2);
  const refs = (r) => [r.value.left, r.value.right, r.value.suffix];
  for (const [i, block] of [
    head.slice(0, 4),
    head.slice(4),
    ...(k === 2 ? [[...defs, owner]] : []),
  ].entries()) {
    assert.equal(block.length, 4);
    const recordRow = block[3];
    assert.deepEqual(Object.keys(recordRow.value), ['kind', 'left', 'right', 'suffix']);
    assert.equal(recordRow.value.kind, i + 1);
    assert.deepEqual(
      block.slice(0, 3).map((r) => r.value),
      Object.values(record(i + 1)).slice(1)
    );
  }
  const shape =
    typeof owner.value === 'object' ? 'record' : typeof owner.value === 'number' ? 'scalar' : 'text';
  if (!defs.length) assert.deepEqual(owner.value, answers[k]);
  if (k === 4 || k === 5) {
    assert.equal(defs.length, 1);
    assert.equal(defs[0].value, answers[k]);
  }
  const last = rows.at(-1);
  assert.equal(last.tag, 'C');
  assert.equal(last.id, '1');
  return {
    prefix: rows.slice(0, 11).map((r) => r.id + r.tag),
    first: refs(head[3]),
    second: refs(head[7]),
    shape,
    definitions: defs.map((r) => r.id + r.tag),
    writer: owner.id,
    done: last.value,
    returnRefs: k === 2 ? refs(owner) : defs.length ? [owner.value] : [],
    scalar: k === 0 ? owner.value : 0,
    record: k === 1 ? owner.value.plain : 0,
  };
}
const runs = [];
for (const k of [0, 1, 2, 3, 4, 5, 6]) {
  let accepted;
  for (const pressure of [false, true]) {
    const { chunks, returns, drains } = await capture(k, pressure);
    const wire = Buffer.concat(chunks);
    if (pressure) assert.deepEqual(wire, accepted);
    else accepted = wire;
    const rows = parse(wire);
    const layout = project(rows, k);
    if (k >= 3) await truncate(wire);
    for (const after of [false, true]) {
      const { calls, samples } = await deliver(wire, rows, k, after);
      runs.push({
        k,
        pressure,
        after,
        returns,
        drains,
        sizes: chunks.map((b) => b.length),
        ...layout,
        calls,
        yieldCuts: samples.slice(0, 11),
        terminalCuts: samples.slice(11),
      });
    }
  }
}
const compare = traceCheck(
  new URL('../../../../tree/l4/flight-wire/', import.meta.url),
  'TracePublicationSource',
  []
);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 450));
assert.equal(result.distinctStates, 28);
for (const [name, change] of [
  ['Publication', (r) => r[0].prefix.splice(3, 1)],
  ['Publication', (r) => r[2].drains.shift()],
  ['ScalarOwner', (r) => (r[2].scalar = 0)],
  ['PlainRecord', (r) => (r[4].record = 0)],
  ['TextWriter', (r) => r[24].definitions.push('9T')],
  ['LongRecord', (r) => r[9].returnRefs.reverse()],
  ['FirstYield', (r) => (r[0].yieldCuts[5][1] = 1)],
  ['NextYield', (r) => (r[4].second[1] = '$3')],
  ['ScalarService', (r) => r[2].calls.pop()],
  ['RecordService', (r) => (r[8].terminalCuts[1][1] = 3)],
  ['TextService', (r) => (r[22].terminalCuts.at(-1)[1] = 2)],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log('PASS 14 producer captures, 28 publication replays and eleven controls');
