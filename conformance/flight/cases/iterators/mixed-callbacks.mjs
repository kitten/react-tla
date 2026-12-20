// @ref LLP 0141#b14
// @ref LLP 0156#b48
// @ref LLP 0157#b30
// @ref LLP 0160#b12
// @ref LLP 0161#b30
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadPinnedFlight } from '../../../../src/flight/shared/production-replay.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { createFromNodeStream, renderToPipeableStream, manifest } = loadPinnedFlight('.react');
const options = () => ({ signal: AbortSignal.timeout(6000) });
async function author(reverse) {
  const output = new PassThrough(),
    end = finished(output, options()),
    parts = [];
  const gates = Array.from({ length: 5 }, () => Promise.withResolvers());
  const { promise } = gates[4],
    counts = [0, 0];
  let factories = 0;
  async function* seq(n) {
    await gates[n].promise;
    counts[n]++;
    yield { n, p: promise, blob: new Blob(['x']) };
    await gates[n + 2].promise;
    counts[n]++;
    return { end: n, p: promise };
  }
  const many = {
    [Symbol.asyncIterator]() {
      factories++;
      return seq(1);
    },
  };
  output.on('data', (b) => parts.push(Buffer.from(b)));
  renderToPipeableStream(
    {
      p: promise,
      map: new Map([
        ['key', promise],
        ['blob', new Blob(['m'])],
      ]),
      one: seq(0),
      many,
    },
    {},
    { onError: (e) => output.destroy(e) }
  ).pipe(output);
  const blocks = [];
  for (const i of [reverse ? 1 : 0, reverse ? 0 : 1, 4, reverse ? 2 : 3, reverse ? 3 : 2]) {
    for (let tick = 0; tick < 6; tick++) await turn();
    blocks.push(Buffer.concat(parts.splice(0)));
    gates[i].resolve(i === 4 ? { x: new Blob(['p']), y: new Blob(['q']) } : undefined);
  }
  await end;
  blocks.push(Buffer.concat(parts));
  return { blocks, counts, factories };
}
async function replay({ blocks, counts, factories }, reverse, readers) {
  const stream = new PassThrough(),
    end = finished(stream, options());
  const root = createFromNodeStream(stream, manifest);
  let at = 0,
    inline = false,
    model;
  const jobs = [],
    callbacks = [],
    roots = [],
    cells = [],
    pending = [],
    blobs = [];
  const fail = (e) => {
    throw e;
  };
  function read(target, id, grant) {
    const first = target.next();
    cells.push(first);
    first.then((item) => {
      assert.equal(item.value.p, model.p);
      assert.equal(item.done, false);
      blobs.push(item.value.blob.text().then((v) => assert.equal(v, 'x')));
      callbacks.push([id, 0, at, item.value.n]);
      first.then((same) => {
        assert.equal(same, item);
        callbacks.push([id, 1, at, same.value.n]);
      }, fail);
      const finish = () =>
        target.next().then((result) => {
          assert.equal(result.done, true);
          assert.equal(result.value.p, model.p);
          callbacks.push([id, 3, at, result.value.end]);
          target.next().then((last) => {
            assert.equal(last.done, true);
            assert.equal(last.value, undefined);
            callbacks.push([id, 4, at, result.value.end]);
          }, fail);
        }, fail);
      if (grant) finish();
      else pending.push(finish);
    }, fail);
    first.then((item) => callbacks.push([id, 2, at, item.value.n]), fail);
  }
  root.then((r) => {
    model = r;
    roots.push([0, at]);
    root.then((same) => {
      assert.equal(r, same);
      roots.push([1, at]);
    }, fail);
    const p = r.map.get('key');
    assert.equal(r.p, p);
    blobs.push(
      r.map
        .get('blob')
        .text()
        .then((v) => assert.equal(v, 'm'))
    );
    const listener = (v) => {
      roots.push([3, at]);
      blobs.push(Promise.all([v.x.text(), v.y.text()]).then((x) => assert.deepEqual(x, ['p', 'q'])));
    };
    p.then(listener, fail);
    r.p.then((v) => {
      roots.push([4, at]);
      r.p.then((w) => {
        assert.equal(w, v);
        roots.push([5, at]);
      }, fail);
    }, fail);
    p.then(listener, fail);
    p.then((v) => jobs.push([0, at, inline]), fail);
    Promise.resolve(r.p)
      .then(() => {
        jobs.push([1, at, inline]);
      })
      .then(() => jobs.push([2, at, inline]));
    read(r.one, 0, true);
    for (let i = 1; i <= readers; i++) read(r.many[Symbol.asyncIterator](), i, i === 1);
  }, fail);
  root.then((r) => {
    assert.equal(r, model);
    roots.push([2, at]);
  }, fail);
  const wire = Buffer.concat(blocks).toString();
  const dev = process.env.NODE_ENV === 'development';
  assert.equal(wire.startsWith(':N'), dev);
  const rows = wire.replace(/^:N[0-9.]+\n/, '').match(/(?:[\da-f]+:o1,.|[\da-f]+:[^\n]*\n)/g);
  assert.equal(rows.join(''), wire.replace(/^:N[0-9.]+\n/, ''));
  if (dev) stream.write(wire.slice(0, wire.indexOf('\n') + 1));
  for (const row of rows) {
    at++;
    inline = true;
    stream.write(row);
    inline = false;
    await turn();
  }
  stream.end();
  await end;
  at++;
  for (const call of pending) call();
  if (readers === 2) read(model.many[Symbol.asyncIterator](), 3, true);
  model.p.then(() => roots.push([6, at]), fail);
  await turn();
  await Promise.all(blobs);
  return {
    dev,
    reverse,
    readers,
    counts,
    factories,
    roots,
    jobs,
    callbacks,
    owners: cells.map((v) => cells.indexOf(v)),
    tags: rows.filter((r) => /^[45]:/.test(r)).map((r) => r.slice(0, 3)),
  };
}
const runs = [];
for (const reverse of [false, true]) {
  const a = await author(reverse);
  for (const count of [0, 1, 2]) runs.push(await replay(a, reverse, count));
}
const compare = traceCheck(
  new URL('../../../../tree/l4/flight-wire/', import.meta.url),
  'TraceMixedCallbacks',
  []
);
const good = await compare(runs);
assert.equal(good.status, 'success', JSON.stringify(good).slice(0, 500));
assert.equal(good.distinctStates, 6);
for (const [name, change] of [
  ['ServiceJobs', (r) => (r[1].jobs[2][2] = true)],
  ['ServiceJobs', (r) => r[0].jobs.pop()],
  ['HolderWake', (r) => r[2].roots[0][1]--],
  ['HolderWake', (r) => (r[4].roots[3][1] -= 2)],
  ['HolderWake', (r) => r[3].roots.splice(3, 1)],
  ['CellWake', (r) => r[1].callbacks.pop()],
  ['CellWake', (r) => r[2].callbacks.push(r[2].callbacks[0])],
  ['CellWake', (r) => (r[5].callbacks[0][0] = 0)],
  ['ControllerOrder', (r) => (r[0].tags[4] = '4:C')],
  ['ReaderOwners', (r) => (r[5].owners[2] = 2)],
  ['ReaderOwners', (r) => (r[0].counts[1] = 0)],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log(
  'PASS two producer orders, six callback histories and eleven controls in ' + process.env.NODE_ENV
);
