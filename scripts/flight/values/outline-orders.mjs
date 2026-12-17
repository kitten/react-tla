// @ref LLP 0096#b4
// @ref LLP 0117#b5
// @ref LLP 0125#b5
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight, until } from '../shared/production-replay.mjs';
import { traceCheck } from '../../model/trace-check.mjs';
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight('.react');
const read = (handle) => new Promise((resolve, reject) => handle.then(resolve, reject));
const timeout = () => ({ signal: AbortSignal.timeout(5000) });

async function capture(kind, first) {
  const p = Promise.withResolvers(),
    q = Promise.withResolvers();
  const nested = kind === 'nested';
  const root = [p.promise, q.promise];
  const x = [7],
    y = [7],
    s = new Set([x, y]),
    t = new Set([y, x]);
  const m = new Map([
    ['set', s],
    [x, 'x'],
    [y, 'y'],
  ]);
  const shared =
    kind === 'Map'
      ? new Map([
          ['a', 7],
          ['b', 7],
        ])
      : new Set(['b', 'a']);
  const values = nested ? [m, { t, s }] : [shared, { collection: shared }];
  const output = new PassThrough(),
    done = finished(output, timeout()),
    writes = [];
  output.on('data', (b) => writes.push(Buffer.from(b)));
  renderToPipeableStream(nested ? root.concat(root) : root, {}, { onError: (e) => output.destroy(e) }).pipe(
    output
  );
  await until(() => writes.length, 'root');
  assert.equal(writes.length, 1);
  await turn();
  for (const index of [first, 3 - first]) {
    [p, q][index - 1].resolve(values[index - 1]);
    if (!nested && index === first) await until(() => writes.length === 2, 'first result');
  }
  await done;
  assert.equal(writes.length, nested ? 2 : 3);
  const lines = Buffer.concat(writes).toString().split('\n');
  assert.equal(lines.pop(), '');
  return lines;
}

async function deliver(kind, first, lines, mode) {
  const input = new PassThrough(),
    done = finished(input, timeout());
  const root = createFromNodeStream(input, manifest);
  const nested = kind === 'nested';
  async function demand() {
    const handles = await read(root);
    assert.equal(handles.length, nested ? 4 : 2);
    assert.notEqual(handles[0], handles[1]);
    if (nested) {
      assert.equal(handles[0], handles[2]);
      assert.equal(handles[1], handles[3]);
    }
    return Promise.all(handles.slice(0, 2).map(read));
  }
  const early = mode === 'late' ? null : demand();
  for (const line of lines) {
    const b = Buffer.from(line + '\n');
    if (mode === 'byte')
      for (let i = 0; i < b.length; i++) {
        input.write(b.subarray(i, i + 1));
        await turn();
      }
    else input.write(b);
  }
  input.end();
  await done;
  const [a, b] = await (early ?? demand());
  const rows = lines.map((l) => Number(l[0]));
  const models = Object.fromEntries(lines.map((l) => [l[0], JSON.parse(l.slice(2))]));
  if (!nested) {
    assert.deepEqual(Object.keys(b), ['collection']);
    const tag = kind === 'Map' ? 'Q' : 'W';
    const list =
      kind === 'Map'
        ? [
            ['a', 7],
            ['b', 7],
          ]
        : ['b', 'a'];
    for (const v of [a, b.collection]) {
      assert(v instanceof (kind === 'Map' ? Map : Set));
      assert.deepEqual([...v], list);
    }
    assert.deepEqual(models[0], ['$@1', '$@2']);
    assert.deepEqual(models[3], list);
    if (first === 1) assert.deepEqual(models[4], list);
    return {
      kind,
      first,
      rows,
      paths: [models[1], models[2].collection],
      same: a === b.collection,
      aliases: [],
    };
  }
  assert(a instanceof Map && b.t instanceof Set && b.s instanceof Set);
  assert.deepEqual(Object.keys(b), ['t', 's']);
  assert.deepEqual([...a.values()].slice(1), ['x', 'y']);
  assert.equal(a.size, 3);
  assert.equal(b.t.size, 2);
  assert.equal(b.s.size, 2);
  const [key, x, y] = a.keys();
  assert.equal(key, 'set');
  for (const v of [x, y]) assert.deepEqual(v, [7]);
  const [sx, sy] = b.s,
    [ty, tx] = b.t;
  const aliases = [x !== y, b.s !== b.t, sx === x, sy === y, ty === y, tx === x];
  const list = models[first === 1 ? 3 : 5];
  const ref = first === 1 ? models[5] : models[4];
  return {
    kind,
    first,
    rows,
    paths: [models[1], list[0][1], list[1][0], list[2][0], models[2].t, models[2].s, ...ref],
    same: a.get('set') === b.s,
    aliases,
  };
}

const runs = [];
for (const kind of ['nested', 'Map', 'Set'])
  for (const first of [1, 2]) {
    const lines = await capture(kind, first);
    if (kind === 'nested')
      assert.deepEqual(
        lines,
        first === 1
          ? [
              '0:["$@1","$@2","$@1","$@2"]',
              '4:[[7],[7]]',
              '3:[["set","$W4"],["$4:0","x"],["$4:1","y"]]',
              '1:"$Q3"',
              '5:["$4:1","$4:0"]',
              '2:{"t":"$W5","s":"$3:0:1"}',
            ]
          : [
              '0:["$@1","$@2","$@1","$@2"]',
              '3:[[7],[7]]',
              '4:["$3:1","$3:0"]',
              '2:{"t":"$W3","s":"$W4"}',
              '5:[["set","$2:s"],["$3:1","x"],["$3:0","y"]]',
              '1:"$Q5"',
            ]
      );
    for (const mode of ['row', 'byte', 'late']) runs.push(await deliver(kind, first, lines, mode));
  }

const compare = traceCheck(
  new URL('../../../tree/l4/flight-wire/', import.meta.url),
  'TraceOutlineOrders',
  []
);
const ok = await compare(runs);
assert.equal(ok.status, 'success', JSON.stringify(ok).slice(0, 500));
assert.equal(ok.distinctStates, 18);
for (const [name, change] of [
  // Preserve B's model ID order but reuse A's constructor tokens and paths.
  ['TwoWriters', (r) => (r[3].paths = r[0].paths)],
  ['TwoWriters', (r) => r[0].rows.reverse()],
  ['NestedIdentity', (r) => (r[1].same = false)],
  ['NestedIdentity', (r) => (r[4].aliases[0] = false)],
  ['NestedIdentity', (r) => r[5].aliases.splice(4, 2, false, false)],
  ['ConstructorHome', (r) => (r[6].same = true)],
  ['ConstructorHome', (r) => (r[12].same = true)],
  ['ConstructorHome', (r) => (r[9].paths[0] = '$Q3')],
  ['ConstructorHome', (r) => (r[17].same = false)],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation');
  assert.equal(failure.violation.name, name);
}
console.log('PASS six producer captures, 18 collection deliveries and nine controls');
