// R-100. These are decoder cuts over two authored words, not a general wire parser.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { PassThrough } from 'node:stream';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight, until } from '../../../../src/flight/shared/production-replay.mjs';

let expectedCallback;
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight('.react');
const { createFromNodeStream: observedClient } = loadProductionFlight('.react', {
  client(code) {
    const header = 'function processBinaryChunk(weakResponse, streamState, chunk) {';
    assert.equal(code.split(header).length, 2);
    return code.replace(header, header + 'observe(chunk);');
  },
  clientObserver(chunk) {
    assert.equal(chunk.buffer, expectedCallback);
    assert.equal(chunk.byteOffset, 0);
    assert.equal(chunk.byteLength, chunk.buffer.byteLength);
    expectedCallback = undefined;
  },
});
const view = [58, 10, 0, 128, 255];
const part = [255, 0, 10, 58];
const text = 'ready:🍐\n';
const type = 'text/x-object-stream';
const prefix = Buffer.from('1:r\n2:R\n0:{"byte":"$1","object":"$2"}\n');
const first = Buffer.from('1:b2,:\n');
const second = Buffer.from('1:b2,\0ÿ', 'latin1');
const binary = Buffer.concat([first, second, Buffer.from('1:C\n')]);
const head = Buffer.concat([
  Buffer.from('4:o5,'),
  Buffer.from(view),
  Buffer.from('2:{"blob":"$B3","view":"$4"}\n'),
]);
const tail = Buffer.from('2:Tb,' + text + '2:C\n');
const blob = Buffer.concat([
  Buffer.from('5:o4,'),
  Buffer.from(part),
  Buffer.from('3:["' + type + '","$5"]\n'),
]);

async function capture(byteFirst) {
  const sink = new PassThrough();
  const chunks = [];
  sink.on('data', chunk => chunks.push(Buffer.from(chunk)));
  const received = bytes => until(() => Buffer.concat(chunks).includes(bytes), 'waiting for authored group');
  const byte = new ReadableStream({
    type: 'bytes',
    async start(c) {
      if (!byteFirst) await received(tail);
      c.enqueue(Uint8Array.of(58, 10));
      c.enqueue(Uint8Array.of(0, 255));
      c.close();
    },
  });
  const object = new ReadableStream({
    async start(c) {
      if (byteFirst) await received(binary);
      c.enqueue({ blob: new Blob([Uint8Array.from(part)], { type }), view: Uint8Array.from(view) });
      if (!byteFirst) await received(blob);
      c.enqueue(text);
      c.close();
    },
  });
  const end = once(sink, 'end');
  renderToPipeableStream(
    { byte, object },
    {},
    {
      onError(e) {
        sink.destroy(e);
      },
    },
  ).pipe(sink);
  await end;
  const wire = Buffer.concat(chunks);
  const objects = byteFirst ? [head, tail, blob] : [head, blob, tail];
  assert.deepEqual(
    wire,
    Buffer.concat([prefix, ...(byteFirst ? [binary, ...objects] : [...objects, binary])]),
  );
  // FlightPairedDelivery offsets, derived independently from the captured rows.
  assert.equal(wire.indexOf(binary), byteFirst ? 38 : 138);
  assert.deepEqual([first.length, second.length], [7, 7]);
  return wire;
}

async function drain(stream) {
  const reader = stream.getReader();
  const values = [];
  for (;;) {
    const result = await reader.read();
    if (result.done) {
      assert.equal(result.value, undefined);
      await reader.closed;
      return values;
    }
    values.push(result.value);
  }
}

async function replay(client, wire, cut, late, isolate = true) {
  const source = new PassThrough();
  const root = client(source, manifest);
  const start = wire.indexOf(binary);
  // Split at both payload-frame starts. Every callback owns a fresh allocation,
  // including callbacks split inside a payload. Never read it again after write.
  const points = new Set([cut, wire.length]);
  if (isolate) {
    points.add(start);
    points.add(start + first.length);
  }
  const both = ({ byte, object }) => {
    assert.notEqual(byte, object);
    return Promise.all([drain(byte), drain(object)]);
  };
  const pending = late ? null : Promise.resolve(root).then(both);
  let offset = 0;
  for (const end of [...points].sort((a, b) => a - b)) {
    if (end > offset) {
      const data = Buffer.alloc(end - offset);
      wire.copy(data, 0, offset, end);
      if (client === observedClient) expectedCallback = data.buffer;
      source.write(data);
      assert.equal(expectedCallback, undefined);
      // Partial b payloads and exact ends transfer the input. With
      // any remaining suffix the client copies the offered window.
      const transfer = [start, start + 7].find(frame => end > frame + 5 && end <= frame + 7);
      assert.equal(data.buffer.detached, transfer !== undefined);
      if (isolate && transfer !== undefined) assert(offset >= transfer);
      offset = end;
    }
    if (end === cut) await turn();
  }
  const eof = once(source, 'end');
  source.end();
  await eof;
  const [windows, objects] = await (pending ?? both(await root));
  assert.deepEqual(Buffer.concat(windows), Buffer.from([58, 10, 0, 255]));
  assert.equal(objects.length, 2);
  assert.equal(objects[1], text);
  assert.equal(objects[0].blob.type, type);
  assert.deepEqual([...new Uint8Array(await objects[0].blob.arrayBuffer())], part);
  const retained = objects[0].view;
  assert(retained instanceof Uint8Array);
  if (!isolate) return assert.equal(retained.buffer.detached, true);
  assert.deepEqual([...retained], view);
}

let count = 0;
for (const byteFirst of [true, false]) {
  const wire = await capture(byteFirst);
  assert.equal(wire.length, 156);
  for (let cut = 0; cut <= wire.length; cut++) {
    for (const late of [false, true]) {
      await replay(createFromNodeStream, wire, cut, late);
      await replay(observedClient, wire, cut, late);
      count++;
    }
  }
  if (!byteFirst) {
    for (const cut of [144, 145]) {
      await replay(createFromNodeStream, wire, cut, false, false);
      await replay(observedClient, wire, cut, false, false);
    }
  }
}
assert.equal(count, 628);
console.log(
  'R-100: 628 isolated paired drains per client (public and observed), shared-storage controls detached the retained view',
);
