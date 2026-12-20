// @ref LLP 0131#b7
// @ref LLP 0132#b6
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight } from '../../../../src/flight/shared/production-replay.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight('.react');
const timeout = () => ({ signal: AbortSignal.timeout(5000) });
async function capture(self, n, late) {
  const a = { x: 1 },
    b = { x: 1 };
  const items = Array.from({ length: n }, (_, i) => [a, undefined, b, a][i % 4]);
  const calls = [];
  function cursor() {
    let k = 0;
    return {
      [Symbol.iterator]() {
        calls.push('iterator');
        return this;
      },
      next() {
        calls.push('next');
        if (k < n) return { value: items[k++], done: false };
        return {
          done: true,
          get value() {
            throw new Error('read return');
          },
        };
      },
    };
  }
  const seq = self
    ? cursor()
    : {
        [Symbol.iterator]() {
          calls.push('factory');
          return cursor();
        },
      };
  const root = { a, b, seq, nested: { alias: seq }, again: seq };
  const out = new PassThrough(),
    done = finished(out, timeout()),
    buf = [];
  out.on('data', (b) => buf.push(Buffer.from(b)));
  const req = renderToPipeableStream(root, {}, { onError: (e) => out.destroy(e) });
  if (late) await turn();
  const before = calls.length;
  req.pipe(out);
  await done;
  return { wire: Buffer.concat(buf), calls, before };
}
async function replay(self, n, late, after, { wire, calls, before }) {
  const recipe = Array.from({ length: n }, (_, i) => ['$0:a', '$undefined', '$0:b', '$0:a'][i % 4]);
  const model = {
    a: { x: 1 },
    b: { x: 1 },
    seq: self ? '$i1' : recipe,
    nested: { alias: '$0:seq' },
    again: '$0:seq',
  };
  assert.equal(
    wire.toString(),
    (self ? '1:' + JSON.stringify(recipe) + '\n' : '') + '0:' + JSON.stringify(model) + '\n'
  );
  const input = new PassThrough(),
    done = finished(input, timeout());
  const root = createFromNodeStream(input, manifest);
  const demand = () => new Promise((ok, fail) => root.then(ok, fail));
  const value = after ? null : demand();
  for (let i = 0; i < wire.length; i++) input.write(wire.subarray(i, i + 1));
  input.end();
  await done;
  const r = await (value ?? demand());
  assert.deepEqual(r.a, { x: 1 });
  assert.deepEqual(r.b, { x: 1 });
  assert.notEqual(r.a, r.b);
  assert.equal(r.seq, r.nested.alias);
  assert.equal(r.seq, r.again);
  assert.equal(Array.isArray(r.seq), !self);
  const a = r.seq[Symbol.iterator](),
    b = r.nested.alias[Symbol.iterator]();
  const get = (it) => {
    const { done, value } = it.next();
    if (done) {
      assert.equal(value, undefined);
      return 'end';
    }
    if (value === r.a) return 'a';
    if (value === r.b) return 'b';
    assert.equal(value, undefined);
    return 'u';
  };
  const first = get(a);
  function drain(it) {
    const result = [];
    for (let i = 0; i <= n; i++) {
      const v = get(it);
      if (v === 'end') return result;
      result.push(v);
    }
    throw new Error('unterminated cursor');
  }
  const other = drain(b),
    rest = drain(a);
  assert.equal(get(b), 'end');
  assert.equal(get(a), 'end');
  const again = drain(r.again[Symbol.iterator]());
  return { self, n, late, before, calls, common: a === b, first, other, rest, again };
}
const runs = [];
for (const self of [true, false])
  for (const n of [0, 1, 2, 3, 4, 7, 16])
    for (const late of [false, true]) {
      const trace = await capture(self, n, late);
      for (const after of [false, true]) runs.push(await replay(self, n, late, after, trace));
    }
const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url), 'TraceSyncDrains', []);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 500));
assert.equal(result.distinctStates, 56);
for (const [name, change] of [
  ['SelfCursor', (r) => r[4].again.push('a')],
  ['SelfCursor', (r) => r[25].other.unshift('a')],
  ['SelfCursor', (r) => (r[27].before = 0)],
  ['DistinctCursor', (r) => r[29].calls.shift()],
  ['DistinctCursor', (r) => (r[55].common = true)],
  ['DistinctCursor', (r) => r[53].rest.pop()],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation');
  assert.equal(failure.violation.name, name);
}
console.log('PASS 28 synchronous producer captures, 56 cursor schedules and six controls');
