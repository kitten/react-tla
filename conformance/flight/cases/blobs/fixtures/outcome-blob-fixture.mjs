import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { rows, until } from '../../../../../src/flight/shared/production-replay.mjs';

export const owners = ['Y', 'U'];
export const orders = [
  ['Yield', 'Y', 'Return', 'U'],
  ['Yield', 'Return', 'Y', 'U'],
  ['Yield', 'Return', 'U', 'Y'],
];

export async function produceOutcomeBlobs(renderToPipeableStream, windows, order) {
  const blobs = Object.fromEntries(owners.map((owner, i) =>
    [owner, new Blob([Uint8Array.of(58, 10, 0, 250 + i)], { type: 'text/x-' + owner })]));
  const parts = {};
  for (const b of owners) {
    const bytes = new Uint8Array(await blobs[b].arrayBuffer());
    parts[b] = windows === 1 ? [bytes] : [bytes.slice(0, 2), bytes.slice(2)];
  }
  const gates = Object.fromEntries([...owners, 'Yield', 'Return'].map(key => [key, Promise.withResolvers()]));
  async function* sequence() {
    await gates.Yield.promise;
    yield blobs.Y;
    await gates.Return.promise;
    return blobs.U;
  }
  // Replay-only scheduling of the host reads. Authored generator and its
  // values are ordinary public objects and do not call any React API.
  const stream = Blob.prototype.stream;
  Blob.prototype.stream = function () {
    const b = owners.find(owner => this === blobs[owner]);
    if (!b) return stream.call(this);
    let index = 0;
    return { getReader: () => ({ read: async () => {
      await gates[b].promise;
      return index < windows ? { done: false, value: parts[b][index++] } : { done: true };
    } }) };
  };
  const sink = new PassThrough();
  const buffers = [];
  sink.on('data', bytes => buffers.push(bytes));
  const end = finished(sink, { signal: AbortSignal.timeout(8000) });
  void end.catch(() => {});
  // The wait for a writer is by complete rows, not by Node data callbacks.
  const available = () => rows(Buffer.concat(buffers));
  try {
    renderToPipeableStream({ sequence: sequence() }, {}, {
      onError(error) { sink.destroy(error); },
    }).pipe(sink);
    await until(() => available().length === 2, 'start and root');
    for (const [i, step] of order.entries()) {
      const before = available().length;
      gates[step].resolve();
      const count = step === 'Yield' ? 1 : step === 'Return' ? 2 : windows + 1;
      await until(() => available().length === before + count, 'writer ' + step);
      if (i < order.length - 1) assert(!sink.writableEnded, 'premature close');
    }
    await end;
    const emitted = available();
    assert.equal(emitted.reduce((n, row) => n + row.bytes.length, 0), Buffer.concat(buffers).length);
    const [start, root] = emitted;
    assert.deepEqual([start.id, start.payload, root.id, JSON.parse(root.payload)],
      [1, 'x', 0, { sequence: '$1' }]);
    const labels = ['start', 'root'];
    let cursor = 2;
    let nextId = 2;
    const blobId = {};
    const hex = id => id.toString(16);
    for (const step of order) {
      if (step === 'Yield') {
        blobId.Y = nextId++;
        const row = emitted[cursor++];
        assert.deepEqual([row.id, JSON.parse(row.payload)], [1, '$B' + hex(blobId.Y)]);
        labels.push(step);
      } else if (step === 'Return') {
        const outline = nextId++;
        blobId.U = nextId++;
        const [writer, close] = emitted.slice(cursor, cursor + 2);
        cursor += 2;
        assert.deepEqual([writer.id, JSON.parse(writer.payload), close.id, close.payload],
          [outline, '$B' + hex(blobId.U), 1, 'C"$' + hex(outline) + '"']);
        labels.push(step, 'C');
      } else {
        const refs = [];
        for (const part of parts[step]) {
          const row = emitted[cursor++];
          assert.equal(row.id, nextId++);
          assert(row.binary);
          assert.deepEqual(new Uint8Array(row.payload), part);
          refs.push('$' + hex(row.id));
          labels.push('def');
        }
        const row = emitted[cursor++];
        assert.deepEqual([row.id, JSON.parse(row.payload)], [blobId[step], [blobs[step].type, ...refs]]);
        labels.push(step);
      }
    }
    assert.equal(cursor, emitted.length);
    return { emitted, blobs, labels };
  } finally {
    sink.destroy();
    Blob.prototype.stream = stream;
  }
}
