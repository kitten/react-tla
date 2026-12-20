// R-101. Observe registration and effect separately, including a blocked successor.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { PassThrough } from 'node:stream';
import { setImmediate as turn } from 'node:timers/promises';
import { loadPinnedFlight } from '../../../../src/flight/shared/production-replay.mjs';
import { scan } from './fixtures/object-stream-rows.mjs';

const dev = process.env.NODE_ENV === 'development';
let trace;
const { renderToPipeableStream, createFromNodeStream, manifest } = loadPinnedFlight('.react', {
  client(source) {
    // Assert unique insertion points on both pinned builds. Keep real initialization,
    // stream effects and demand. The observer never reads an unresolved model.
    const start = source.indexOf('function startReadableStream(');
    const end = source.indexOf('function startAsyncIterable(', start);
    assert(start > 0 && end > start);
    const stream = source.slice(start, end);
    const owner = 'enqueueModel: function (json) {';
    assert.equal(stream.split(owner).length, 2);
    const instrumented = stream
      .replace(owner, owner + 'observe("owner", json, response._chunks);')
      .replaceAll(
        /controller\.enqueue\((value|chunk\.value|v)\)/g,
        '(observe("enqueue", $1), controller.enqueue($1))',
      );
    assert.equal(instrumented.split('observe("enqueue"').length, 6);
    const code = source.slice(0, start) + instrumented + source.slice(end);
    const registration = /function resolveBuffer\(response, id, buffer(?:, streamState)?\) \{/;
    assert.equal(code.split(registration).length, 2);
    return code.replace(registration, '$& observe("define", id, buffer);');
  },
  clientObserver(kind, arg, value) {
    if (kind === 'define' && arg === trace.id) {
      assert.equal(trace.definition, undefined);
      assert(value instanceof Uint8Array && value.length === 0);
      trace.definition = value;
    }
    if (kind === 'owner' && arg === trace.owner) {
      const entry = value.get(trace.id);
      assert.equal(entry.status, 'fulfilled');
      assert.equal(entry.value, trace.definition);
      assert(entry.value instanceof Uint8Array);
      trace.owners++;
    }
    if (kind === 'enqueue') trace.effects.push(arg);
  },
});

async function capture(successor) {
  const empty = new Uint8Array(0);
  const values = [
    { before: successor ? Uint8Array.of(1) : empty },
    {
      blob: new Blob([Uint8Array.of(255, 0, 10, 58)], { type: 'text/x-object-stream' }),
      view: Uint8Array.of(58, 10, 0, 128, 255),
    },
    'ready:🍐\n',
    ...(dev ? [] : [{ slots: [null, true, 7, '🍐'.repeat(512), successor ? empty : Uint8Array.of(2, 10)] }]),
    Uint8Array.of(58, 10, 0, 128, 255),
    ...(dev ? [] : [{ last: Uint8Array.of(3), name: 'last' }]),
  ];
  const stream = new ReadableStream({
    start(c) {
      for (const item of values) c.enqueue(item);
      c.close();
    },
  });
  const sink = new PassThrough();
  const chunks = [];
  sink.on('data', chunk => chunks.push(Buffer.from(chunk)));
  const end = once(sink, 'end');
  renderToPipeableStream(
    { stream },
    {},
    {
      onError(e) {
        sink.destroy(e);
      },
    },
  ).pipe(sink);
  await end;
  const wire = Buffer.concat(chunks);
  const { rows, offset } = scan(wire, dev);
  assert.equal(offset, wire.length);
  const defs = rows.filter(r => r.tag === 'o' && !r.payload.length);
  assert.equal(defs.length, 1);
  const [def] = defs;
  assert.equal(rows.filter(r => r.id === def.id).length, 1);
  const owner = rows[rows.indexOf(def) + 1];
  const field = record => (successor ? record.slots[4] : record.before);
  assert.equal(field(JSON.parse(owner.payload)), '$' + def.id);
  assert.equal(owner.id, rows.find(r => r.tag === 'R').id);
  assert(rows.findIndex(r => r.tag === '[') > rows.findIndex(r => r.tag === 'C'));
  const after = row => row.bytes.byteOffset + row.bytes.length - wire.byteOffset;
  return {
    wire,
    values,
    field,
    id: parseInt(def.id, 16),
    owner: owner.payload,
    rootEnd: after(rows.find(r => r.id === '0')),
    headerEnd: after(def),
    ownerEnd: after(owner),
  };
}

async function drain(reader, values, field, index) {
  const results = [];
  for (const value of values) {
    const result = await reader.read();
    assert.equal(result.done, false);
    const actual = result.value;
    assert.equal(actual, trace.effects[results.length]);
    if (value.blob) {
      assert.equal(actual.blob.type, value.blob.type);
      assert.deepEqual(await actual.blob.arrayBuffer(), await value.blob.arrayBuffer());
      assert.deepEqual([...actual.view], [...value.view]);
    } else if (value instanceof Uint8Array) assert.deepEqual([...actual], [...value]);
    else assert.deepEqual(JSON.stringify(actual), JSON.stringify(value));
    results.push(actual);
  }
  assert.deepEqual(await reader.read(), { done: true, value: undefined });
  await reader.closed;
  assert.equal(trace.effects.length, values.length);
  assert.equal(field(results[index]), trace.definition);
  assert.notEqual(trace.definition, results[1].view);
}

let count = 0;
for (const successor of dev ? [false] : [false, true]) {
  const { wire, values, field, id, owner, rootEnd, headerEnd, ownerEnd } = await capture(successor);
  for (const cut of [false, true])
    for (const late of [false, true]) {
      trace = { id, owner, owners: 0, effects: [] };
      const source = new PassThrough();
      const root = createFromNodeStream(source, manifest);
      source.write(wire.subarray(0, rootEnd));
      const { stream } = await root;
      const read = () => drain(stream.getReader(), values, field, successor ? 3 : 0);
      const pending = late ? null : read();
      if (cut) {
        source.write(wire.subarray(rootEnd, headerEnd));
        await turn();
        assert.equal(trace.definition, undefined);
        assert.equal(trace.owners, 0);
      }
      source.write(wire.subarray(cut ? headerEnd : rootEnd, ownerEnd));
      assert.equal(trace.owners, 1);
      assert.equal(trace.effects.length, 1);
      const end = once(source, 'end');
      source.end(wire.subarray(ownerEnd));
      await end;
      await (pending ?? read());
      count++;
    }
}
assert.equal(count, dev ? 4 : 8);
console.log('R-101:', process.env.NODE_ENV, count, 'ordered installations and drains');
