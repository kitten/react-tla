import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { rows, until } from '../../../../../src/flight/shared/production-replay.mjs';

export const value = i => ({ n: i });
const roles = ['direct', 'result'];

export const profiles = [[1, 2], [2, 1]];

export function sourceOrders(items) {
  const ys = Array.from({ length: items }, (_, i) => i);
  return [
    ['direct', ...ys, items, 'q', 'result'],
    [...ys, 'q', items, 'direct', 'result'],
    ['q', 'result', ...ys, 'direct', items],
  ];
}

export async function produceRootBlob({ renderToPipeableStream }, items, windows, order) {
  const blobs = roles.map((b, i) => new Blob([Uint8Array.of(58, 10, 0, 250 + i)], { type: 'text/x-' + b }));
  const parts = await Promise.all(blobs.map(async blob => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return windows === 1 ? [bytes] : [bytes.slice(0, 2), bytes.slice(2)];
  }));
  const gates = blobs.map(() => Promise.withResolvers());
  const promised = Promise.withResolvers();
  const outcomes = Array.from({ length: items + 1 }, () => Promise.withResolvers());
  const iterable = {
    async *[Symbol.asyncIterator]() {
      for (let i = 0; i < items; i++) {
        await outcomes[i].promise;
        yield value(i);
      }
      await outcomes[items].promise;
    },
  };
  const stream = Blob.prototype.stream;
  Blob.prototype.stream = function () {
    const i = blobs.indexOf(this);
    if (i < 0) return stream.call(this);
    let j = 0;
    return { getReader: () => ({ read: async () => {
      await gates[i].promise;
      return j < windows ? { done: false, value: parts[i][j++] } : { done: true };
    } }) };
  };
  const sink = new PassThrough();
  const buffers = [];
  sink.on('data', data => buffers.push(data));
  const end = finished(sink, { signal: AbortSignal.timeout(10_000) });
  const available = () => rows(Buffer.concat(buffers));
  try {
    renderToPipeableStream({ sequence: iterable, direct: blobs[0], result: promised.promise }, {}, {
      onError(error) { sink.destroy(error); },
    }).pipe(sink);
    await until(() => available().length === 2, 'root and start rows');
    for (const [j, step] of order.entries()) {
      const before = available().length;
      if (step === 'q') promised.resolve(blobs[1]);
      else if (roles.includes(step)) gates[roles.indexOf(step)].resolve();
      else outcomes[step].resolve();
      const count = roles.includes(step) ? windows + 1 : 1;
      await until(() => available().length === before + count, 'writer ' + step);
      if (j < order.length - 1) assert(!sink.writableEnded, 'close before the last owed writer');
    }
    await end;
    const emitted = available();
    assert.equal(emitted.reduce((n, row) => n + row.bytes.length, 0), Buffer.concat(buffers).length);
    const [start, root] = emitted;
    assert.deepEqual([start.id, start.payload, root.id, root.payload],
      [1, 'X', 0, '{"sequence":"$1","direct":"$B2","result":"$@3"}']);
    let cursor = 2;
    let nextId = 4;
    let resultId;
    const labels = ['start', 'root'];
    for (const step of order) {
      if (step === 'q') {
        const row = emitted[cursor++];
        resultId = nextId++;
        assert.deepEqual([row.id, row.payload], [3, JSON.stringify('$B' + resultId.toString(16))]);
        labels.push('q');
      } else if (roles.includes(step)) {
        const i = roles.indexOf(step);
        const refs = [];
        for (const part of parts[i]) {
          const row = emitted[cursor++];
          assert.equal(row.id, nextId++);
          assert(row.binary);
          assert.deepEqual(new Uint8Array(row.payload), part);
          refs.push('$' + row.id.toString(16));
          labels.push('def');
        }
        const row = emitted[cursor++];
        assert.deepEqual([row.id, row.payload], [i === 0 ? 2 : resultId, JSON.stringify([blobs[i].type, ...refs])]);
        labels.push(step);
      } else {
        const row = emitted[cursor++];
        assert.deepEqual([row.id, row.payload], [1, step === items ? 'C' : JSON.stringify(value(step))]);
        labels.push(step);
      }
    }
    assert.equal(cursor, emitted.length);
    const bytes = Buffer.concat(buffers);
    const canonical = Buffer.concat(emitted.flatMap(({ id, binary, payload }) => binary
      ? [Buffer.from(id.toString(16) + ':o' + payload.length.toString(16) + ','), payload]
      : [Buffer.from(id.toString(16) + ':' + payload + '\n')]));
    assert.deepEqual(bytes, canonical);
    return { emitted, blobs, labels, bytes };
  } finally {
    sink.destroy();
    Blob.prototype.stream = stream;
  }
}
