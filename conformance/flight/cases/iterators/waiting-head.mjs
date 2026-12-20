// @ref LLP 0163#b9
// @ref LLP 0108#b11
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight } from '../../../../src/flight/shared/production-replay.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight('.react');
const timeout = () => ({ signal: AbortSignal.timeout(5000) });
async function capture(n) {
  const parts = [],
    out = new PassThrough(),
    done = finished(out, timeout());
  out.on('data', (b) => parts.push(Buffer.from(b)));
  const stream = new ReadableStream({
    start(c) {
      c.enqueue({ head: new Blob([Uint8Array.of(61, 62)], { type: 'text/plain' }) });
      for (let i = 1; i <= n; i++) c.enqueue({ slot: i });
      c.close();
    },
  });
  renderToPipeableStream({ stream }, {}, { onError: (e) => out.destroy(e) }).pipe(out);
  await done;
  return Buffer.concat(parts);
}
async function replay(n, wire, limit, late) {
  const input = new PassThrough(),
    done = finished(input, timeout());
  const root = createFromNodeStream(input, manifest);
  const start = wire.indexOf('1:{"head"');
  const row = wire.indexOf('1:C');
  const body = wire.indexOf('2:[');
  const ends = [row, row + 4, body, wire.length - 1, wire.length];
  const cut = ends[limit - 1];
  input.write(wire.subarray(0, start));
  const { stream } = await root;
  const reader = stream.getReader();
  const seen = [],
    pending = [];
  const read = (i) =>
    pending.push(
      reader.read().then(
        async (value) => {
          seen.push([i, value.done ? 'done' : (value.value.slot ?? 0)]);
          if (!value.done && !value.value.slot) {
            assert.equal(value.value.head.type, 'text/plain');
            assert.deepEqual([...new Uint8Array(await value.value.head.arrayBuffer())], [61, 62]);
          }
        },
        (e) => seen.push([i, e.message])
      )
    );
  const issue = () => {
    for (let i = 0; i < n + 2; i++) read(i);
  };
  if (!late) issue();
  const samples = [];
  for (const end of ends) {
    if (end > cut) break;
    input.write(wire.subarray(samples.at(-1)?.[0] ?? start, end));
    if (late && end === cut) issue();
    await turn();
    samples.push([end, seen.length]);
  }
  input.end();
  await done;
  await turn();
  assert.equal(seen.length, n + 2);
  await Promise.all(pending);
  const last = await reader.read().then(
    (x) => (x.done ? 'done' : 'item'),
    (e) => e.message
  );
  reader.releaseLock();
  return { n, limit, samples: samples.map((x) => x[1]), seen, last };
}
const runs = [];
for (const n of [0, 1, 2, 3, 7, 20]) {
  const wire = await capture(n);
  const expected =
    '1:R\n0:{"stream":"$1"}\n1:{"head":"$B2"}\n' +
    Array.from({ length: n }, (_, i) => '1:{"slot":' + (i + 1) + '}\n').join('') +
    '1:C\n3:o2,=>2:["text/plain","$3"]\n';
  assert.deepEqual(wire, Buffer.from(expected));
  for (let limit = 1; limit <= 5; limit++)
    for (const late of [false, true]) runs.push(await replay(n, wire, limit, late));
}
const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url), 'TraceWaitingHead', []);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 520));
assert.equal(result.distinctStates, 60);
for (const [name, change] of [
  ['WaitOrder', (r) => (r[59].samples[1] = 1)],
  ['WaitOrder', (r) => (r[58].seen[1][1] = 2)],
  ['WaitOrder', (r) => (r[18].seen[1][1] = 2)],
  ['WaitOrder', (r) => r[48].seen.pop()],
  ['TransportDebt', (r) => (r[2].seen[0][1] = 'done')],
  ['TransportDebt', (r) => r[57].seen.pop()],
  ['TransportDebt', (r) => (r[36].last = 'done')],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log('PASS six waiting-head words, 60 delivery schedules and seven controls');
