// @ref LLP 0130#b18
// @ref LLP 0136#b8
// @ref LLP 0138#b9
// @ref LLP 0139#b8
// @ref LLP 0140#b8
import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight } from '../../../../src/flight/shared/production-replay.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight('.react');
const timeout = () => ({ signal: AbortSignal.timeout(5000) });
const text = '€'.repeat(1360);
async function capture(last, late, mark, extra = false) {
  const writes = [],
    returns = [],
    drains = [],
    events = [];
  const output = new Writable({
    highWaterMark: mark,
    write(chunk, enc, callback) {
      writes.push(Buffer.from(chunk));
      setImmediate(callback);
    },
  });
  output.on('drain', () => drains.push(writes.length));
  const write = output.write;
  output.write = function (...args) {
    const result = write.apply(this, args);
    returns.push(result);
    return result;
  };
  const done = finished(output, timeout());
  const sequence = {
    async *[Symbol.asyncIterator]() {
      if (last === 'one') yield 1;
      else {
        yield text;
        yield last === 'empty' ? '' : null;
      }
      throw new Error('fixed failure');
    },
  };
  const tail = Promise.withResolvers();
  const request = renderToPipeableStream(
    extra ? { sequence, tail: tail.promise } : { sequence },
    {},
    {
      onError: () => {
        events.push('error');
        return 'fixed-digest';
      },
    }
  );
  if (late) await turn();
  events.push('pipe');
  request.pipe(output);
  if (extra) {
    const timeoutSignal = AbortSignal.timeout(3000);
    while (!Buffer.concat(writes).toString().endsWith('1:T0,')) {
      timeoutSignal.throwIfAborted();
      await turn();
    }
    tail.resolve(42);
  }
  await done;
  return { events, returns, drains, writes: writes.map((b) => b.length), wire: Buffer.concat(writes) };
}
import { instrument } from '../values/length-frame-probe.mjs';
import { openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';
let observe;
const probe = instrument(openPinnedFlightNode('.react').load, (...args) => observe(...args));
async function replay(wire, n, cut, probed) {
  const input = new PassThrough(),
    done = finished(input, timeout());
  const rows = [];
  let residue;
  observe = (event, ...args) => {
    if (event === 'row')
      rows.push([args[0], args[1], args[2].reduce((n, p) => n + p.length, args[3].length)]);
    if (event === 'save') {
      const s = args[0];
      residue = [s._rowState, s._rowID, s._rowTag, s._rowLength];
    }
  };
  const source = (probed ? probe.createFromNodeStream : createFromNodeStream)(input, manifest);
  const slots = [[], []];
  const answer = (cell) =>
    Promise.resolve(cell).then(
      (r) =>
        r.done
          ? 'done'
          : r.value === text
            ? 'text'
            : r.value === null
              ? 'null'
              : r.value === ''
                ? 'empty'
                : String(r.value),
      (e) => {
        assert.equal(e.digest, 'fixed-digest');
        return 'error';
      }
    );
  const calls = (reader, count, i) =>
    Array.from({ length: count }, () => {
      const cell = reader.next();
      slots[i].push(cell);
      return answer(cell);
    });
  let a, b, first;
  async function issue() {
    const root = await source;
    a = root.sequence[Symbol.asyncIterator]();
    b = root.sequence[Symbol.asyncIterator]();
    assert.notEqual(a, b);
    first = calls(a, n, 0);
    await turn();
  }
  if (cut < wire.length) {
    input.write(wire.subarray(0, cut));
    await issue();
  }
  input.end(wire.subarray(cut < wire.length ? cut : 0));
  await done;
  if (cut === wire.length) await issue();
  const x = await Promise.all(first),
    y = await Promise.all(calls(b, n + 1, 1));
  const z = await Promise.all(calls(a, 1, 0));
  // Subscribe again to exactly the same cells after both readers advance.
  for (const [i, expected] of [
    [0, x.concat(z)],
    [1, y],
  ]) {
    const retained = await Promise.all(slots[i].map(answer));
    assert.deepEqual(retained, expected);
  }
  const same = slots[0].map((v, i) => v === slots[1][i]);
  return { rows, residue, x, y, z, same };
}
const runs = [];
for (const kind of ['one', 'null', 'empty', 'extra']) {
  for (const late of [false, true])
    for (const pressure of [false, true]) {
      if (kind === 'extra' && (!late || !pressure)) continue;
      if (kind === 'one' && (late || pressure)) continue;
      const extra = kind === 'extra';
      const { wire, ...producer } = await capture(
        extra ? 'empty' : kind,
        late,
        pressure ? 1024 : 65536,
        extra
      );
      const prefix = '1:X\n0:{"sequence":"$1"' + (extra ? ',"tail":"$@2"' : '') + '}\n';
      const item = kind === 'null' ? '1:null\n' : '1:T0,';
      const error = '1:E{"digest":"fixed-digest"}\n';
      const expected =
        prefix +
        (kind === 'one'
          ? '1:1\n' + error
          : '1:Tff0,' + text + (late && pressure ? error + item : item + error)) +
        (extra ? '2:42\n' : '');
      assert.deepEqual(wire, Buffer.from(expected));
      const count = kind === 'one' ? 3 : 4;
      for (const [index, cut] of [prefix.length, wire.indexOf('1:E'), wire.length].entries()) {
        const { rows, residue, ...reads } = await replay(wire, count, cut, true);
        const { rows: unused, residue: ignore, ...stock } = await replay(wire, count, cut, false);
        assert.deepEqual(stock, reads);
        runs.push({ kind, pressure, late, index, rows, residue, ...producer, ...reads });
      }
    }
}
const compare = traceCheck(
  new URL('../../../../tree/l4/flight-wire/', import.meta.url),
  'TraceRejectionCuts',
  []
);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 680));
assert.equal(result.distinctStates, 30);
for (const [name, change] of [
  ['Submission', (r) => (r[12].returns[0] = true)],
  ['Submission', (r) => (r[12].drains = [])],
  ['Submission', (r) => (r[27].writes[0] = 4096)],
  ['PipeOrder', (r) => (r[14].x[1] = 'null')],
  ['PipeOrder', (r) => (r[8].x[1] = 'error')],
  ['ReaderCells', (r) => (r[0].same[2] = false)],
  ['ReaderCells', (r) => (r[2].y[2] = 'error')],
  ['ReservedSuffix', (r) => (r[0].x[2] = 'done')],
  ['ReservedSuffix', (r) => (r[29].x[2] = 'done')],
  ['ReservedSuffix', (r) => (r[27].z[0] = 'done')],
  ['EmptyResidue', (r) => r[24].rows.push([1, 84, 0])],
  ['EmptyResidue', (r) => (r[26].residue = [0, 0, 0, 0])],
  ['EmptyResidue', (r) => r[28].rows.splice(4, 1)],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log('PASS ten rejecting producers, 30 paired deliveries and thirteen controls');
