// @ref LLP 0133#b9
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight, until } from '../../../../src/flight/shared/production-replay.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight('.react');
const timeout = () => ({ signal: AbortSignal.timeout(5000) });
const read = (h) => new Promise((resolve, reject) => h.then(resolve, reject));
async function capture(first) {
  const [p, q] = [Promise.withResolvers(), Promise.withResolvers()];
  const base = new Date(0),
    other = new Date('+010000-01-01T00:00:00.123Z');
  const a = Symbol.for('å'),
    b = Symbol.for('b');
  const author = { base, repeat: base, key: a, p: p.promise, q: q.promise };
  const values = [{ date: base, other, key: a, late: b }, [other, b, a]];
  const output = new PassThrough(),
    done = finished(output, timeout()),
    writes = [];
  output.on('data', (b) => writes.push(Buffer.from(b)));
  renderToPipeableStream(author, {}, { onError: (e) => output.destroy(e) }).pipe(output);
  await until(() => writes.length, 'root');
  for (const index of [first, 3 - first]) {
    [p, q][index - 1].resolve(values[index - 1]);
    if (index === first) await until(() => writes.length === 2, 'first result');
  }
  await done;
  assert.equal(writes.length, 3);
  return Buffer.concat(writes);
}
const epoch = '1970-01-01T00:00:00.000Z',
  future = '+010000-01-01T00:00:00.123Z';
async function replay(first, wire, single, late) {
  const lines = wire.toString().trimEnd().split('\n');
  const rows = lines.map((line) => Number(line[0]));
  const models = Object.fromEntries(lines.map((line) => [line[0], JSON.parse(line.slice(2))]));
  assert.deepEqual(models, {
    0: { base: '$D' + epoch, repeat: '$D' + epoch, key: '$1', p: '$@2', q: '$@3' },
    1: '$Så',
    2: { date: '$D' + epoch, other: '$D' + future, key: '$1', late: '$4' },
    3: ['$D' + future, '$4', '$1'],
    4: '$Sb',
  });
  const input = new PassThrough(),
    done = finished(input, timeout());
  const root = createFromNodeStream(input, manifest);
  const demand = async () => {
    const r = await read(root);
    const [a, b] = await Promise.all([read(r.p), read(r.q)]);
    assert.equal(await read(r.p), a);
    assert.equal(await read(r.q), b);
    assert.deepEqual(Object.keys(r), ['base', 'repeat', 'key', 'p', 'q']);
    assert.deepEqual(Object.keys(a), ['date', 'other', 'key', 'late']);
    assert(Array.isArray(b) && b.length === 3);
    const dates = [r.base, r.repeat, a.date, a.other, b[0]];
    const keys = [r.key, a.key, b[2], a.late, b[1]];
    for (const d of dates) assert(d instanceof Date);
    for (const k of keys) assert.equal(Symbol.for(Symbol.keyFor(k)), k);
    return {
      first,
      rows,
      dates: dates.map((d) => d.toISOString()),
      distinct: new Set(dates).size,
      keys: keys.map((k) => Symbol.keyFor(k)),
      imports: [models[1], models[4]],
    };
  };
  const value = late ? null : demand();
  if (single)
    for (let i = 0; i < wire.length; i++) {
      input.write(wire.subarray(i, i + 1));
      await turn();
    }
  else input.write(wire);
  input.end();
  await done;
  return value ?? demand();
}
const runs = [];
for (const first of [1, 2]) {
  const wire = await capture(first);
  for (const single of [false, true])
    for (const late of [false, true]) runs.push(await replay(first, wire, single, late));
}
const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url), 'TraceDateKeys', []);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 500));
assert.equal(result.distinctStates, 8);
for (const [name, change] of [
  ['SlotDates', (r) => r[0].distinct--],
  ['SlotDates', (r) => (r[7].dates[4] = epoch)],
  ['SymbolUses', (r) => r[0].rows.splice(2, 2, 2, 4)],
  ['SymbolUses', (r) => (r[4].keys[2] = 'b')],
  ['SymbolUses', (r) => r[3].imports.pop()],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation');
  assert.equal(failure.violation.name, name);
}
console.log('PASS two symbol import orders, eight Date deliveries and five controls');
