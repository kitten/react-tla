// @ref LLP 0127#b6
// @ref LLP 0128#b6
// @ref LLP 0158#b38
// @ref LLP 0159#b40
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight } from '../../../../src/flight/shared/production-replay.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight('.react');
const timeout = () => ({ signal: AbortSignal.timeout(5000) });
const blob = (i) => new Blob([Uint8Array.of(63 + i, 65)], { type: 'test/blob' });
async function capture(first, alias) {
  const output = new PassThrough(),
    done = finished(output, timeout()),
    chunks = [];
  output.on('data', (b) => chunks.push(Buffer.from(b)));
  const job = Promise.withResolvers(),
    arm = Promise.withResolvers();
  const field = (i) => {
    const a = blob(i);
    return { a, b: alias ? a : blob(i) };
  };
  async function* sequence() {
    await arm.promise;
    yield field(2);
    yield { ready: 1 };
    return field(3);
  }
  const base = blob(0),
    nested = blob(1);
  renderToPipeableStream(
    { base, echo: alias ? base : blob(0), promise: job.promise, sequence: sequence() },
    {},
    { onError: (e) => output.destroy(e) }
  ).pipe(output);
  await turn();
  await turn();
  const settle = [() => job.resolve({ nested, echo: alias ? nested : blob(1) }), () => arm.resolve()];
  settle[first]();
  await turn();
  await turn();
  settle[1 - first]();
  await done;
  return chunks.map((b) => b.toString());
}
async function replay(writes, late, split) {
  const stream = new PassThrough(),
    done = finished(stream, timeout());
  const handle = createFromNodeStream(stream, manifest);
  const reads = [],
    values = {};
  let at = 0;
  function store(name, value) {
    values[name] = value;
    reads.push([name, at]);
  }
  const fail = (e) => {
    throw e;
  };
  function issue() {
    handle.then((r) => {
      store('base', r.base);
      values.first = r.echo;
      r.promise.then((p) => {
        store('promise', p.nested);
        values.second = p.echo;
      }, fail);
      const it = r.sequence[Symbol.asyncIterator]();
      for (const name of ['yield', 'ready', 'return', 'done']) {
        it.next().then((item) => store(name, item), fail);
      }
    }, fail);
  }
  if (!late) issue();
  const rows = writes.join('').match(/(?:[\da-f]+:o2,..|[\da-f]+:[^\n]*\n)/g);
  assert.equal(rows.join(''), writes.join(''));
  for (const row of rows) {
    at++;
    if (split) {
      stream.write(row.slice(0, -1));
      await turn();
      assert(!reads.some(([, i]) => i === at));
      stream.write(row.slice(-1));
    } else stream.write(row);
    await turn();
  }
  stream.end();
  await done;
  if (late) {
    at++;
    issue();
    await turn();
  }
  const { base, promise, ready } = values;
  assert.deepEqual(ready, { done: false, value: { ready: 1 } });
  assert.equal(values.yield.done, false);
  assert.equal(values.return.done, true);
  assert.equal(values.done.done, true);
  assert.equal(values.done.value, undefined);
  const sites = [
    base,
    promise,
    values.yield.value.a,
    values.yield.value.b,
    values.return.value.a,
    values.return.value.b,
    values.first,
    values.second,
  ];
  const bytes = await Promise.all(
    sites.map(async (v) => {
      if (v === null) return [];
      assert(v instanceof Blob);
      assert.equal(v.type, 'test/blob');
      return [...new Uint8Array(await v.arrayBuffer())];
    })
  );
  const owners = sites.map((v) => (v === null ? 0 : sites.indexOf(v) + 1));
  const order = rows.map((r) => r.slice(0, 3));
  assert.equal(reads.length, 6);
  return { order, bytes, owners, reads: Object.fromEntries(reads) };
}

const runs = [];
for (const first of [0, 1])
  for (const alias of [false, true]) {
    const parts = await capture(first, alias);
    for (const late of [false, true])
      for (const split of [false, true]) {
        const result = await replay(parts, late, split);
        runs.push({ first, alias, late, ...result });
      }
  }
const a = new Blob(['x']);
async function* seq() {
  return { a, b: a };
}
const out = new PassThrough(),
  done = finished(out, timeout()),
  chunks = [];
out.on('data', (b) => chunks.push(Buffer.from(b)));
renderToPipeableStream({ seq: seq() }, {}).pipe(out);
await done;
const wire = Buffer.concat(chunks);
assert.equal(wire.toString(), '1:x\n0:{"seq":"$1"}\n2:{"a":"$B3","b":"$2:a"}\n1:C"$2"\n4:o1,x3:["","$4"]\n');
for (const early of [true, false]) {
  const stream = new PassThrough(),
    end = finished(stream, timeout());
  const root = createFromNodeStream(stream, manifest);
  const read = () => new Promise((ok, fail) => root.then((r) => r.seq.next().then(ok, fail), fail));
  const before = early ? read() : null;
  stream.end(wire);
  await end;
  const result = await (before ?? read());
  assert.equal(result.done, true);
  assert.equal(await result.value.a.text(), 'x');
  assert.equal(result.value.b, early ? null : result.value.a);
}
const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url), 'TraceMixedBlobs', []);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 480));
assert.equal(result.distinctStates, 16);
for (const [name, change] of [
  ['BlobHolders', (r) => (r[0].reads.promise = 5)],
  ['BlobHolders', (r) => (r[8].reads.base = 2)],
  ['YieldLeaves', (r) => r[0].reads.yield--],
  ['YieldLeaves', (r) => (r[1].bytes[2] = [66, 65])],
  ['ReturnLeaves', (r) => (r[8].reads.return = 6)],
  ['ReturnLeaves', (r) => r[10].bytes[4].pop()],
  ['AliasSites', (r) => (r[4].owners[5] = 5)],
  ['AliasSites', (r) => (r[6].owners[5] = 0)],
  ['AliasSites', (r) => (r[7].owners[3] = 3)],
  ['AliasSites', (r) => (r[4].owners[6] = 1)],
  ['AliasSites', (r) => (r[15].owners[7] = 0)],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log('PASS sixteen mixed Blob reads, a minimal shared-return pair and eleven controls');
