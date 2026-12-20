// @ref LLP 0094#b7
// @ref LLP 0110#b7
// @ref LLP 0126#b16
// @ref LLP 0129#b6
import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight, until } from '../../../../src/flight/shared/production-replay.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight('.react');
const timeout = () => ({ signal: AbortSignal.timeout(5000) });
async function capture(n, first, pressure, fail) {
  const gates = [Promise.withResolvers(), Promise.withResolvers()];
  const calls = [],
    writes = [],
    returns = [],
    drains = [];
  const out = new Writable({
    highWaterMark: pressure ? 1 : 65536,
    write(b, enc, cb) {
      writes.push(Buffer.from(b));
      setImmediate(cb);
    },
  });
  const write = out.write;
  out.write = function (...args) {
    const res = write.apply(this, args);
    returns.push(res);
    return res;
  };
  out.on('drain', () => drains.push(writes.length));
  const done = finished(out, timeout());
  let i = 0;
  const bytes = new ReadableStream({
    type: 'bytes',
    async pull(c) {
      await gates[0].promise;
      if (i < 2) {
        const window = Uint8Array.from(i++ ? [88, 4, 5, 99] : [88, 1, 2, 3, 99]);
        c.enqueue(window.subarray(1, window.length - 1));
        return;
      }
      if (fail) c.error(new Error('byte error'));
      else c.close();
    },
  });
  async function* items() {
    await gates[1].promise;
    for (let j = 1; j <= n; j++) {
      calls.push(j);
      yield { slot: j, data: Uint8Array.of(j) };
    }
    calls.push(0);
    return { end: n };
  }
  renderToPipeableStream(
    { bytes, items: items() },
    {},
    {
      onError: (e) => {
        assert.equal(e.message, 'byte error');
        return 'byte-digest';
      },
    }
  ).pipe(out);
  for (const side of [first, 1 - first]) {
    const need = side === first ? 1 : 2;
    await until(() => writes.length >= need && (!pressure || drains.length >= need), 'batch before gate');
    gates[side].resolve();
  }
  await done;
  return { writes, returns, drains, calls };
}
async function replay(t, n, first, mode, after) {
  const input = new PassThrough(),
    done = finished(input, timeout());
  const response = createFromNodeStream(input, manifest);
  const byob = mode === 'byob';
  const sent = Promise.withResolvers();
  const batches = t.writes.map((b) => Buffer.from(b));
  async function sendBytes(b) {
    // The native byte controller may transfer its input. Use isolated buffers.
    for (const [left, right] of [
      [0, 6],
      [6, 8],
      [8, 14],
      [14, 15],
      [15, b.length],
    ]) {
      input.write(Uint8Array.from(b.subarray(left, right)));
      await turn();
    }
    sent.resolve();
  }
  input.write(batches[0]);
  if (after) {
    for (let i = 1; i <= 2; i++)
      if (i === first + 1) await sendBytes(batches[i]);
      else input.write(batches[i]);
    input.end();
    await done;
  }
  const { bytes, items } = await response;
  const reader = bytes.getReader(byob ? { mode: 'byob' } : undefined);
  const it = items[Symbol.asyncIterator]();
  assert.equal(it, items);
  const seen = [],
    samples = [],
    stages = [],
    lengths = [],
    data = [];
  let terminal;
  async function consume() {
    try {
      for (;;) {
        // A pending BYOB request at close lies outside this profile.
        if (byob && data.length === 5) await sent.promise;
        const view = new Uint8Array(new ArrayBuffer(7), 2, 2);
        const { value, done } = await (byob ? reader.read(view) : reader.read());
        if (done) {
          if (byob) assert.equal(value.length, 0);
          terminal = 'done';
          break;
        }
        if (byob) {
          assert.equal(value.byteOffset, 2);
          assert(value.length <= 2);
        }
        data.push(...value);
        lengths.push(value.length);
        if (mode === 'cancel') {
          await reader.cancel();
          assert((await reader.read()).done);
          terminal = 'cancel';
          break;
        }
      }
    } catch (e) {
      assert.equal(e.digest, 'byte-digest');
      terminal = 'error';
    }
  }
  const promises = Array.from({ length: n + 2 }, (_, i) =>
    Promise.resolve(it.next()).then((r) => {
      if (!r.done) {
        assert.deepEqual(r.value.data, Uint8Array.of(i + 1));
        seen.push([i, r.value.slot]);
      } else seen.push([i, r.value?.end ?? -1]);
    })
  );
  const reading = consume();
  if (!after) {
    for (const [i, b] of batches.entries()) {
      if (i === 0) continue;
      if (i === first + 1) {
        await sendBytes(b);
      } else {
        const cut = b.indexOf(10);
        input.write(b.subarray(0, cut));
        await turn();
        samples.push(seen.length);
        input.write(b.subarray(cut));
      }
      await turn();
      stages.push(seen.length);
    }
    input.end();
    await done;
  }
  await Promise.all([reading, ...promises]);
  reader.releaseLock();
  return { seen, samples, stages, lengths, data, terminal };
}
const runs = [];
for (const n of [0, 1, 2, 5, 8])
  for (const first of [0, 1])
    for (const pressure of [false, true])
      for (const fail of [false, true]) {
        const trace = await capture(n, first, pressure, fail);
        const { calls, writes, returns, drains } = trace;
        const header = '1:r\n2:x\n0:{"bytes":"$1","items":"$2"}\n';
        const bytes = '1:b3,\x01\x02\x031:b2,\x04\x05' + (fail ? '1:E{"digest":"byte-digest"}\n' : '1:C\n');
        const items = Array.from({ length: n }, (_, i) => {
          const id = (i + 3).toString(16);
          return (
            id + ':o1,' + String.fromCharCode(i + 1) + '2:{"slot":' + (i + 1) + ',"data":"$' + id + '"}\n'
          );
        }).join('');
        const end = (n + 3).toString(16);
        const iterator = items + end + ':{"end":' + n + '}\n2:C"$' + end + '"\n';
        const expected = first ? [header, iterator, bytes] : [header, bytes, iterator];
        assert.deepEqual(
          writes,
          expected.map((s) => Buffer.from(s))
        );
        const order = writes.slice(1).map((b) => (b[0] === 49 ? 'bytes' : 'iterator'));
        for (const mode of ['read', 'byob', 'cancel'])
          for (const after of [false, true]) {
            if (mode === 'cancel' && (fail || !after)) continue;
            const result = await replay(trace, n, first, mode, after);
            runs.push({ n, first, pressure, fail, calls, returns, drains, order, mode, after, ...result });
          }
      }
const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url), 'TraceJointDrains', []);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 550));
assert.equal(result.distinctStates, 180);
for (const [name, change] of [
  ['ChainWrites', (r) => r[9].drains.pop()],
  ['ChainWrites', (r) => r[110].calls.shift()],
  ['ChainWrites', (r) => r[110].order.reverse()],
  ['CellService', (r) => (r[72].samples[0] = 1)],
  ['CellService', (r) => r[73].seen.pop()],
  ['CellService', (r) => (r[86].seen[0][1] = 2)],
  ['SiblingService', (r) => (r[72].stages[0] = 1)],
  ['SiblingService', (r) => (r[76].seen = [])],
  ['ByteReads', (r) => r[0].data.shift()],
  ['ByteReads', (r) => r[3].lengths.reverse()],
  ['ByteReads', (r) => (r[6].terminal = 'done')],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log('PASS 40 joint producer captures, 180 deliveries and eleven controls');
