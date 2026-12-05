import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';

// Real webpack Node rows only, including in the counterexample.
export async function checkWireScope({ renderToPipeableStream, createFromNodeStream, manifest, mode }) {
  async function capture(model) {
    const chunks = [];
    const errors = [];
    const sink = new Writable({ write(bytes, _, done) { chunks.push(Buffer.from(bytes)); done(); } });
    const debugChannel = new Writable({ write(_, __, done) { done(); } });
    const end = finished(sink);
    renderToPipeableStream(model, {}, { debugChannel, onError: error => errors.push(error) }).pipe(sink);
    await end;
    assert.deepEqual(errors, []);
    return Buffer.concat(chunks);
  }
  async function consume(bytes, split) {
    const stream = new PassThrough();
    const result = Promise.resolve(createFromNodeStream(stream, manifest));
    // Keep byte order. Separate turns exercise incremental Node parser dispatch.
    if (split) {
      for (const byte of bytes) {
        stream.write(Buffer.of(byte));
        await setImmediate();
      }
      stream.end();
    } else stream.end(bytes);
    return result;
  }

  function binaryValue(backing, last = 255) {
    const buffer = Uint8Array.of(10, last).buffer;
    // The detached control has the same type, offset, length and bytes.
    return { buffer, view: new DataView(backing ? buffer : buffer.slice(0)) };
  }
  function observeBinary({ buffer, view }) {
    assert(buffer instanceof ArrayBuffer && view instanceof DataView);
    const bytes = [...new Uint8Array(buffer)];
    const viewBytes = Array.from({ length: view.byteLength }, (_, i) => view.getUint8(i));
    const sharesBacking = buffer === view.buffer;
    new Uint8Array(buffer)[0] ^= 1;
    return { bytes, viewBytes, sharesBacking, seesWrite: view.getUint8(0) !== viewBytes[0] };
  }
  const binary = [];
  for (const [name, backing, last] of [['shared', true, 255], ['detached', false, 255], ['changed-byte', true, 254]]) {
    const authored = observeBinary(binaryValue(backing, last));
    assert.deepEqual(authored, {
      bytes: [10, last], viewBytes: [10, last], sharesBacking: backing, seesWrite: backing,
    });
    const bytes = await capture(binaryValue(backing, last));
    // Both payloads contain a literal LF. It is data, not a row terminator.
    for (const tag of ['A', 'V']) {
      assert(bytes.includes(Buffer.concat([Buffer.from(':' + tag + '2,'), Buffer.of(10, last)])));
    }
    const decoded = [];
    for (const split of [false, true]) {
      const view = observeBinary(await consume(bytes, split));
      assert.deepEqual(view, { ...authored, sharesBacking: false, seesWrite: false });
      decoded.push(view);
    }
    binary.push({ name, authored, decoded, wireBase64: bytes.toString('base64') });
  }
  assert.notDeepEqual(binary[0].authored, binary[1].authored);
  assert.equal(binary[0].wireBase64, binary[1].wireBase64);
  assert.notEqual(binary[0].wireBase64, binary[2].wireBase64);
  assert.deepEqual(binary[0].decoded, binary[1].decoded);
  assert.notDeepEqual(binary[0].decoded, binary[2].decoded);

  const recordAlias = [];
  for (const [name, shared, label] of [['shared', true, 'pear'], ['separate', false, 'pear'],
    ['changed-field', false, 'plum']]) {
    const node = { label: 'pear' };
    const model = { 'left:fruit': node, 'right:fruit': shared ? node : { label } };
    const bytes = await capture(model);
    const decoded = [];
    for (const split of [false, true]) {
      const value = await consume(bytes, split);
      const left = value['left:fruit'];
      const right = value['right:fruit'];
      assert.deepEqual([left.label, right.label], ['pear', label]);
      assert.notEqual(left, right);
      decoded.push({ shared: left === right, labels: [left.label, right.label] });
    }
    recordAlias.push({ name, authoredShared: shared, decoded, wireBase64: bytes.toString('base64') });
  }
  assert.equal(recordAlias[0].wireBase64, recordAlias[1].wireBase64);
  assert.notEqual(recordAlias[0].wireBase64, recordAlias[2].wireBase64);
  assert.notDeepEqual(recordAlias[0].decoded, recordAlias[2].decoded);

  const errorValues = [];
  for (const message of ['pear', 'plum']) {
    // Pass Error as data, not a thrown exception or rejected thenable.
    const bytes = await capture({ fruit: new Error(message) });
    const decoded = [];
    for (const split of [false, true]) {
      const { fruit } = await consume(bytes, split);
      assert(fruit instanceof Error);
      decoded.push({ name: fruit.name, message: fruit.message });
    }
    assert.deepEqual(decoded[0], decoded[1]);
    assert.equal(decoded[0].name, 'Error');
    if (mode === 'development') {
      assert.equal(decoded[0].message, message);
    } else {
      assert.equal(bytes.toString('utf8'), '0:{"fruit":"$Z"}\n');
      assert.match(decoded[0].message, /specific message is omitted in production/);
    }
    errorValues.push({ authoredMessage: message, decoded, wireBase64: bytes.toString('base64') });
  }
  if (mode === 'production') {
    assert.equal(errorValues[0].wireBase64, errorValues[1].wireBase64);
    assert.deepEqual(errorValues[0].decoded, errorValues[1].decoded);
  } else {
    assert.notEqual(errorValues[0].wireBase64, errorValues[1].wireBase64);
    assert.notDeepEqual(errorValues[0].decoded, errorValues[1].decoded);
  }

  async function graphAndTrace(values) {
    const node = { label: '$pear' };
    node.self = node;
    const fixture = {
      left: node, right: node, equalButFresh: { label: '$pear' },
      scalars: [-0, NaN, Infinity, -Infinity, undefined, 9007199254740993n, Symbol.for('flight')],
      date: new Date('2024-02-29T00:00:00.000Z'),
      map: new Map([[node, '$pear']]), set: new Set([node]), thenable: Promise.resolve(node),
      stream: new ReadableStream({ start(controller) {
        for (const value of values) controller.enqueue(value);
        controller.close();
      } }),
      iterator: (async function* () { yield* values; return 'done'; })(),
    };
    const bytes = await capture(fixture);
    const decoded = await consume(bytes, true);
    assert.equal(decoded.left, decoded.right);
    assert.equal(decoded.left, decoded.left.self);
    assert.notEqual(decoded.left, decoded.equalButFresh);
    assert.equal(decoded.left.label, '$pear');
    assert.deepEqual(decoded.scalars, fixture.scalars);
    assert.equal(decoded.date.toISOString(), fixture.date.toISOString());
    assert.deepEqual([...decoded.map], [[decoded.left, '$pear']]);
    assert.equal([...decoded.map.keys()][0], decoded.left);
    assert.deepEqual([...decoded.set], [decoded.left]);
    assert.equal([...decoded.set][0], decoded.left);
    assert.equal(await decoded.thenable, decoded.left);
    const stream = [];
    for await (const item of decoded.stream) stream.push(item);
    assert.deepEqual(stream, values);
    const iterator = decoded.iterator[Symbol.asyncIterator]();
    for (const value of values) assert.deepEqual(await iterator.next(), { value, done: false });
    assert.deepEqual(await iterator.next(), { value: 'done', done: true });
    return { stream, iteratorReturn: 'done', bytes: bytes.length };
  }
  const traces = [await graphAndTrace(['first', 'second']), await graphAndTrace(['second', 'first'])];
  assert.notDeepEqual(traces[0].stream, traces[1].stream);
  return { binary, recordAlias, errorValues, traces };
}
