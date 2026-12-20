// @ref LLP 0107#b4
// @ref LLP 0112#b16
import { openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import assert from 'node:assert/strict';
const { load } = openPinnedFlightNode('.react');
const server = load('react-server-dom-webpack/server.node');
const client = load('react-server-dom-webpack/client.node');
const data = new Uint8Array([43, 44, 45]);
const text = 'v'.repeat(1200);
// A separate consumer receives a prefix with both references, then EOF
// without the last model. No producer failure is attributed to this cut.
async function omitChild(outputs) {
  const input = new PassThrough();
  const root = client.createFromNodeStream(input, {
    moduleMap: {},
    serverModuleMap: {},
    moduleLoading: null,
  });
  const answers = [];
  const fail = (e) => {
    throw e;
  };
  root.then((r) => {
    r.a.then(
      (v) =>
        v.nested.shared.child.then(
          () => answers.push('value'),
          (e) => answers.push(e.message)
        ),
      fail
    );
    r.b.then(
      (v) =>
        v.items[0].child.then(
          () => answers.push('value'),
          (e) => answers.push(e.message)
        ),
      fail
    );
  }, fail);
  for (const part of outputs.slice(0, -1)) input.write(part);
  await turn();
  assert.deepEqual(answers, []);
  const eof = finished(input);
  input.end();
  await eof;
  assert.deepEqual(answers, ['Connection closed.', 'Connection closed.']);
}
async function run(first, pressure, single) {
  const jobs = Array.from({ length: 3 }, () => Promise.withResolvers());
  const [a, b, child] = jobs.map((x) => x.promise);
  const root = { a, b, again: a };
  const shared = { data, text, child, missing: undefined };
  const results = [
    { prefix: new Uint8Array([33]), nested: { shared } },
    { items: [shared, undefined] },
    { value: 42 },
  ];
  const input = new PassThrough();
  const target = client.createFromNodeStream(input, {
    moduleMap: {},
    serverModuleMap: {},
    moduleLoading: null,
  });
  let view;
  const values = [],
    calls = [],
    children = [],
    outputs = [],
    returns = [];
  const fail = (e) => {
    throw e;
  };
  target.then((r) => {
    view = r;
    calls.push(0);
    assert.deepEqual(Object.keys(r), ['a', 'b', 'again']);
    assert.equal(r.a, r.again);
    assert.notEqual(r.a, r.b);
    for (const [i, p] of [r.a, r.b].entries())
      p.then((x) => {
        values[i] = x;
        const item = i === 0 ? x.nested.shared : x.items[0];
        calls.push(i + 1);
        item.child.then((v) => {
          calls.push(i + 3);
          children[i] = v;
        }, fail);
      }, fail);
  }, fail);
  const sink = new Writable({
    highWaterMark: pressure ? 1 : 65536,
    write(bytes, enc, cb) {
      outputs.push(Buffer.from(bytes));
      if (single) for (const byte of bytes) input.write(Buffer.from([byte]));
      else input.write(bytes);
      setImmediate(cb);
    },
  });
  let drained = 0;
  sink.on('drain', () => drained++);
  const write = sink.write;
  sink.write = function (bytes) {
    const result = write.call(this, bytes);
    returns.push(result);
    return result;
  };
  const done = finished(sink);
  const stages = [];
  server.renderToPipeableStream(root, {}, { onError: fail }).pipe(sink);
  const order = [first, 3 - first, 3];
  for (const [i, job] of [0, ...order].entries()) {
    if (job) jobs[job - 1].resolve(results[job - 1]);
    // Advance only after this result reaches the writable and any required
    // drain has resumed the writer. The timeout is a harness failure.
    const deadline = Date.now() + 5000;
    while (outputs.length < i + 1 || (pressure && i < 3 && drained < i + 1)) {
      assert(Date.now() < deadline, 'missing result or drain');
      await turn();
    }
    await turn();
    assert.equal(outputs.length, i + 1);
    stages.push([...calls]);
  }
  await done;
  const end = finished(input);
  input.end();
  await end;
  assert.deepEqual(calls, stages.at(-1));
  assert.equal(outputs.length, 4);
  await omitChild(outputs);
  assert.equal(returns.length, 4);
  // Parse the observed IDs and paths separately from the expected author.
  // Each write contains zero or more length-framed rows and one model row.
  const rows = [],
    models = {};
  for (const output of outputs) {
    let rest = output;
    while (rest.length) {
      const colon = rest.indexOf(58);
      assert.equal(colon, 1);
      const id = parseInt(rest.subarray(0, colon).toString(), 16);
      const tag = String.fromCharCode(rest[colon + 1]);
      if (tag === '{') {
        assert.equal(rest.indexOf(10), rest.length - 1);
        models[id] = JSON.parse(rest.subarray(colon + 1).toString());
        rows.push([id, 'model']);
        break;
      }
      assert(['T', 'o'].includes(tag));
      const comma = rest.indexOf(44);
      const length = parseInt(rest.subarray(colon + 2, comma).toString(), 16);
      assert(length > 0);
      const bytes = rest.subarray(comma + 1, comma + 1 + length);
      const name = tag === 'T' ? 'text' : length === 1 ? 'prefix' : 'data';
      assert.deepEqual(bytes, Buffer.from({ text, data, prefix: results[0].prefix }[name]));
      rows.push([id, name]);
      rest = rest.subarray(comma + 1 + length);
    }
  }
  assert.deepEqual(models[0], { a: '$@1', b: '$@2', again: '$@1' });
  const home = first === 1 ? models[1].nested.shared : models[2].items[0];
  const ref = first === 1 ? models[2].items[0] : models[1].nested.shared;
  assert.equal(models[2].items[1], '$undefined');
  assert.equal(home.missing, '$undefined');
  assert.deepEqual(Object.keys(home), ['data', 'text', 'child', 'missing']);
  const childId = Number(home.child.slice(2));
  assert.deepEqual(models[childId], results[2]);
  const [left, right] = values;
  const item = left.nested.shared;
  assert.deepEqual(Object.keys(left), ['prefix', 'nested']);
  assert.deepEqual(Object.keys(left.nested), ['shared']);
  assert.deepEqual(Object.keys(right), ['items']);
  assert.deepEqual(Object.keys(right.items), ['0', '1']);
  assert.deepEqual(Object.keys(item), ['data', 'text', 'child']);
  assert.deepEqual(left.prefix, results[0].prefix);
  assert.deepEqual(item.data, data);
  assert.equal(item.text, text);
  assert(Array.isArray(right.items));
  assert.equal(right.items[1], undefined);
  assert.deepEqual(children, [results[2], results[2]]);
  const aliases = [
    view.a === view.again,
    view.a !== view.b,
    item === right.items[0],
    item.child === right.items[0].child,
    children[0] === children[1],
    item.data !== left.prefix,
  ];
  const paths = [models[1].prefix, home.data, home.text, home.child, ref];
  const observation = [...aliases, left.prefix[0], ...item.data, item.text, children[0].value];
  return { observation, trace: { first, pressure, rows, paths, returns, drained, stages, aliases } };
}
const runs = [];
for (const first of [1, 2])
  for (const pressure of [false, true])
    for (const single of [false, true]) runs.push(await run(first, pressure, single));
for (const run of runs) assert.deepEqual(run.observation, runs[0].observation);
const traces = runs.map((r) => r.trace);
const compare = traceCheck(
  new URL('../../../../tree/l4/flight-wire/', import.meta.url),
  'TraceOrdinarySource',
  []
);
const result = await compare(traces);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 350));
assert.equal(result.distinctStates, 8);
for (const [name, change] of [
  ['OrdinaryOwner', (r) => r[0].rows.splice(1, 1)],
  ['OrdinaryOwner', (r) => (r[4].paths[3] = '$@6')],
  ['OrdinaryOwner', (r) => (r[4].paths[4] = '$1:nested:shared')],
  ['OrdinaryService', (r) => r.forEach((t) => (t.aliases[2] = false))],
  ['OrdinaryService', (r) => r[2].drained--],
  ['OrdinaryService', (r) => r[7].stages.at(-1).pop()],
  ['OrdinaryService', (r) => r[1].stages[1].push(3)],
]) {
  const bad = structuredClone(traces);
  change(bad);
  const rejected = await compare(bad);
  assert.equal(rejected.status, 'invariant-violation');
  assert.equal(rejected.violation.name, name);
}
console.log('PASS eight ordinary deliveries, two first visitors and seven controls');
