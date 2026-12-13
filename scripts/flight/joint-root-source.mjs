import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate, setTimeout } from 'node:timers/promises';
import { loadProductionFlight, until } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'usage: pnpm flight joint-root-source --mode production -- <stamped-.react-dir>');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const name = 'q69.joint';
const symbol = Symbol.for(name);
const iso = '2001-02-03T04:05:06.000Z';
const row = (id, value) => id + ':' + JSON.stringify(value) + '\n';
const prefix = [
  row(1, '$S' + name), row(2, [[7], [7]]),
  row(3, [['$2:1', 'right'], ['$2:0', 'left']]), '5:x\n',
  row(0, { symbol: '$1', date: '$D' + iso, set: '$W2', map: '$Q3',
    dag: ['$2:0', '$2:0'], p: '$@4', again: '$@4', sequence: '$5' }),
];
const suffix = {
  result: [row(4, { symbol: '$1', date: '$D' + iso, set: '$0:set', map: '$0:map', node: '$2:0' })],
  item: [row(5, { value: '$$🍐' })],
  terminal: [row(6, 'done'), '5:C"$6"\n'],
};
const orders = [
  ['result', 'item', 'terminal'],
  ['item', 'result', 'terminal'],
  ['item', 'terminal', 'result'],
];
const stream = () => {
  const io = new PassThrough();
  return [io, finished(io, { signal: AbortSignal.timeout(3000) })];
};

async function produce(order, expected, late) {
  const p = Promise.withResolvers(), item = Promise.withResolvers(), terminal = Promise.withResolvers();
  const symbol = Symbol.for(name), date = new Date(iso), x = [7], y = [7];
  const set = new Set([x, y]), map = new Map([[y, 'right'], [x, 'left']]);
  async function* generate() {
    await item.promise;
    yield { value: '$🍐' };
    await terminal.promise;
    return 'done';
  }
  const [sink, end] = stream();
  const chunks = [];
  sink.on('data', chunk => chunks.push(chunk));
  const output = () => Buffer.concat(chunks).toString('utf8');
  const request = renderToPipeableStream(
    { symbol, date, set, map, dag: [x, x], p: p.promise, again: p.promise, sequence: generate() },
    {}, { onError(error) { sink.destroy(error); } },
  );
  await setImmediate();
  let count = prefix.length;
  async function checkPrefix() {
    const want = expected.slice(0, count).join('');
    await until(() => output().length >= want.length, 'publication prefix');
    assert.equal(output(), want);
  }
  if (!late) {
    request.pipe(sink);
    await checkPrefix();
  }
  for (const kind of order) {
    if (kind === 'result') p.resolve({ symbol, date: new Date(iso), set, map, node: x });
    else if (kind === 'item') item.resolve();
    else terminal.resolve();
    // Give each isolated release its own production turn.
    await setImmediate();
    await setImmediate();
    count += suffix[kind].length;
    if (!late) {
      await checkPrefix();
      if (count < expected.length) assert(!sink.writableEnded);
    }
  }
  if (late) request.pipe(sink);
  await end;
  const wire = Buffer.concat(chunks);
  assert.deepEqual(wire, Buffer.from(expected.join('')));
  return wire;
}

const keys = (value, names) => assert.deepEqual(Object.keys(value), names.split(' '));
async function replay(wire, offsets, cuts, program) {
  const [source, end] = stream();
  const root = createFromNodeStream(source, manifest);
  let cursor = 0, value, fulfilled = 0;
  const yielded = [];
  const expected = [
    { done: false, value: { value: '$🍐' } },
    { done: true, value: 'done' },
    { done: true, value: undefined },
  ];
  const pending = [];
  const fail = error => { throw error; };
  function results() {
    let owner;
    for (const p of [value.p, value.again]) p.then(output => {
      assert(cursor >= offsets.result);
      keys(output, 'symbol date set map node');
      for (const key of ['symbol', 'set', 'map']) assert.equal(output[key], value[key]);
      assert(output.date instanceof Date);
      assert.notEqual(output.date, value.date);
      assert.equal(output.date.toISOString(), iso);
      assert.equal(output.node, value.dag[0]);
      owner ??= output;
      assert.equal(owner, output);
      fulfilled++;
    }, fail);
  }
  function calls() {
    for (const [i, want] of expected.entries()) {
      pending.push(Promise.resolve(value.sequence.next()).then(result => {
        assert(cursor >= (i === 0 ? offsets.item : offsets.terminal));
        assert.deepEqual({ done: result.done, value: result.value }, want);
        yielded.push(i);
      }));
    }
  }
  function rootDemand() {
    root.then(output => {
      assert(cursor >= offsets.root);
      assert.equal(value, undefined);
      value = output;
      keys(value, 'symbol date set map dag p again sequence');
      assert.equal(value.symbol, symbol);
      assert(value.date instanceof Date);
      assert.equal(value.date.toISOString(), iso);
      assert(value.set instanceof Set);
      assert(value.map instanceof Map);
      const [x, y] = value.set;
      assert.equal(value.set.size, 2);
      assert.deepEqual([x, y], [[7], [7]]);
      assert.notEqual(x, y);
      assert.deepEqual([...value.map.values()], ['right', 'left']);
      const [right, left] = value.map.keys();
      assert.equal(right, y);
      assert.equal(left, x);
      assert.deepEqual(value.dag, [[7], [7]]);
      for (const node of value.dag) assert.equal(node, x);
      assert.equal(typeof value.p.then, 'function');
      assert.equal(value.p, value.again);
      assert.equal(value.sequence[Symbol.asyncIterator](), value.sequence);
      if (program === 'calls early') calls();
      if (program === 'result early') results();
    }, fail);
  }
  if (program !== 'all late') rootDemand();
  for (const next of cuts) {
    const start = cursor;
    cursor = next;
    source.write(wire.subarray(start, next));
    await setImmediate();
    assert.equal(Boolean(value), program !== 'all late' && cursor >= offsets.root);
    assert.equal(fulfilled, program === 'result early' && cursor >= offsets.result ? 2 : 0);
    assert.equal(yielded.length, program === 'calls early'
      ? cursor >= offsets.terminal ? 3 : cursor >= offsets.item ? 1 : 0 : 0);
  }
  source.end();
  await end;
  if (program === 'all late') rootDemand();
  assert(value);
  if (program !== 'calls early') calls();
  if (program !== 'result early') results();
  const timeout = new AbortController();
  try {
    await Promise.race([Promise.all(pending), setTimeout(1500, undefined, { signal: timeout.signal })
      .then(() => { throw new Error('iterator observations did not drain'); })]);
  } finally {
    timeout.abort();
  }
  assert.equal(fulfilled, 2);
  assert.deepEqual(yielded.toSorted(), [0, 1, 2]);
}

for (const order of orders) {
  const expected = [...prefix, ...order.flatMap(kind => suffix[kind])];
  const wire = await produce(order, expected, false);
  await produce(order, expected, true);
  const offsets = { root: Buffer.byteLength(prefix.join('')) };
  const rowCuts = [];
  let n = 0;
  for (const text of expected) rowCuts.push(n += Buffer.byteLength(text));
  n = offsets.root;
  for (const kind of order) offsets[kind] = n += Buffer.byteLength(suffix[kind].join(''));
  for (const program of ['calls early', 'result early', 'all late']) {
    for (const cuts of [[wire.length], rowCuts, Array.from(wire, (_, i) => i + 1)]) {
      await replay(wire, offsets, cuts, program);
    }
  }
  console.log(order.join(' '), expected.length, 'rows', wire.length, 'bytes, 9 replays');
}
