import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { loadProductionFlight, until } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'usage: pnpm flight addressable-dag-source --mode production -- <stamped-.react-dir>');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const leaf = () => ({ value: '$🍐' });
const token = { value: '$$🍐' };
const row = (id, value) => Buffer.from(id + ':' + JSON.stringify(value) + '\n');
const handles = ['$@1', '$@1', '$@2', '$@2'];
const roles = ['p', 'p', 'q', 'q'];
const result = (id, items) => ({ label: id === 1 ? 'p' : 'q', items });
const root = (rooted, hs, ns) => rooted ? [hs, ns] : { handles: hs, nodes: ns };

function expected(rooted, order) {
  const local = rooted ? '$0:1:0' : '$0:nodes:0';
  const shared = rooted ? '$0:1:2' : '$' + order[0] + ':items:0';
  return [
    row(0, root(rooted, handles, rooted ? [token, local, token] : [token, local])),
    ...order.map((id, i) => row(id, result(id, [!rooted && i === 0 ? token : shared, shared]))),
  ];
}

const stream = () => {
  const io = new PassThrough();
  return [io, finished(io, { signal: AbortSignal.timeout(3000) })];
};

async function produce(rooted, order, latePipe, rows) {
  const ps = Array.from({ length: 2 }, () => Promise.withResolvers());
  const local = leaf(), shared = leaf();
  const nodes = rooted ? [local, local, shared] : [local, local];
  const [sink, end] = stream();
  const chunks = [];
  const wire = () => Buffer.concat(chunks);
  sink.on('data', chunk => chunks.push(chunk));
  const [p, q] = ps.map(slot => slot.promise);
  const request = renderToPipeableStream(root(rooted, [p, p, q, q], nodes), {}, {
    onError(error) { sink.destroy(error); },
  });
  await setImmediate();
  if (!latePipe) {
    request.pipe(sink);
    await until(() => wire().length > 0, 'root flush');
    assert.deepEqual(wire(), rows[0]);
  }
  for (const [i, id] of order.entries()) {
    ps[id - 1].resolve(result(id, [shared, shared]));
    await setImmediate();
    if (!latePipe) {
      const prefix = Buffer.concat(rows.slice(0, i + 2));
      await until(() => wire().length >= prefix.length, 'result flush');
      assert.deepEqual(wire(), prefix);
      if (i === 0) assert(!sink.writableEnded, 'held result prevents normal end');
    }
  }
  if (latePipe) request.pipe(sink);
  await end;
  assert.deepEqual(wire(), Buffer.concat(rows));
  return wire();
}

async function replay(rooted, order, rows, word, cuts, timing) {
  const [source, end] = stream();
  const decoded = createFromNodeStream(source, manifest);
  const ends = new Map([[0, rows[0].length]]);
  for (const [i, id] of order.entries()) ends.set(id, ends.get(i ? order[0] : 0) + rows[i + 1].length);
  let cursor = 0, rootCalls = 0, hs, local, shared;
  const observed = new Map();
  const reject = error => { throw error; };
  const role = i => i < 2 ? 1 : 2;
  const early = timing === 'early' ? [3, 1, 2, 0] : timing === 'mixed' ? [2, 0] : [];
  const subscribe = i => hs[i].then(value => {
    assert(!observed.has(i), 'one callback per designated subscription');
    observed.set(i, value);
    assert(cursor >= ends.get(role(i)), 'callback needs its complete role row');
    assert.deepEqual(value, result(role(i), [leaf(), leaf()]));
    assert.equal(value.items[0], value.items[1]);
    assert.notEqual(value.items[0], local);
    shared ??= value.items[0];
    assert.equal(value.items[0], shared);
  }, reject);
  const demandRoot = () => decoded.then(value => {
    assert(cursor >= ends.get(0));
    rootCalls++;
    hs = rooted ? value[0] : value.handles;
    const nodes = rooted ? value[1] : value.nodes;
    assert.deepEqual(Reflect.ownKeys(value), rooted ? ['0', '1', 'length'] : ['handles', 'nodes']);
    assert.deepEqual(nodes, rooted ? [leaf(), leaf(), leaf()] : [leaf(), leaf()]);
    [local] = nodes;
    assert.equal(nodes[1], local);
    if (rooted) {
      shared = nodes[2];
      assert.notEqual(shared, local);
    }
    assert(Array.isArray(hs));
    assert.deepEqual(Reflect.ownKeys(hs), ['0', '1', '2', '3', 'length']);
    for (const [i, h] of hs.entries()) {
      assert.equal(typeof h.then, 'function');
      for (const [j, other] of hs.entries()) assert.equal(h === other, roles[i] === roles[j]);
    }
    for (const i of early) subscribe(i);
  }, reject);
  if (timing !== 'late') demandRoot();
  for (const next of cuts) {
    const start = cursor;
    cursor = next;
    source.write(word.subarray(start, next));
    assert.equal(rootCalls, Number(timing !== 'late' && cursor >= ends.get(0)));
    assert.equal(observed.size, early.filter(i => cursor >= ends.get(role(i))).length);
  }
  source.end();
  await end;
  if (timing === 'late') demandRoot();
  for (const i of timing === 'late' ? [0, 2, 1, 3] : timing === 'mixed' ? [1, 3] : []) subscribe(i);
  assert.equal(rootCalls, 1);
  assert.equal(observed.size, 4);
  assert.equal(observed.get(0), observed.get(1));
  assert.equal(observed.get(2), observed.get(3));
  assert.notEqual(observed.get(0), observed.get(2));
}

for (const rooted of [false, true]) {
  for (const order of [[1, 2], [2, 1]]) {
    const rows = expected(rooted, order);
    const word = await produce(rooted, order, false, rows);
    assert.deepEqual(await produce(rooted, order, true, rows), word);
    for (let cut = 1; cut < word.length; cut++) {
      await replay(rooted, order, rows, word, [cut, word.length], 'mixed');
    }
    await replay(rooted, order, rows, word, Array.from(word, (_, i) => i + 1), 'early');
    await replay(rooted, order, rows, word, [word.length], 'early');
    await replay(rooted, order, rows, word, [word.length], 'late');
    console.log(rooted ? 'rooted' : 'floating', order.join(''), rows.map(r => r.length).join('+'),
      word.length + 2, 'replays', createHash('sha256').update(word).digest('hex'));
  }
}
for (const side of ['server', 'client']) {
  const file = 'react-server-dom-webpack-' + side + '.node.production.js';
  const bytes = readFileSync(resolve(artifacts, 'source/build/node_modules/react-server-dom-webpack/cjs', file));
  console.log(file, createHash('sha256').update(bytes).digest('hex'));
}
