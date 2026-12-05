import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';

// Real webpack Node rows only, including in the counterexample.
export async function checkWireScope({ renderToPipeableStream, createFromNodeStream, manifest, mode, serverReact, checkElement }) {
  async function capture(model, filterStackFrame, withDebug = false) {
    const chunks = [];
    const errors = [];
    const sink = new Writable({ write(bytes, _, done) { chunks.push(Buffer.from(bytes)); done(); } });
    const debug = [];
    const debugChannel = new Writable({ write(bytes, _, done) {
      if (withDebug) debug.push(Buffer.from(bytes));
      done();
    } });
    const end = finished(sink);
    const debugEnd = withDebug && mode === 'development' ? finished(debugChannel) : undefined;
    renderToPipeableStream(model, {}, { debugChannel, filterStackFrame, onError: error => errors.push(error) }).pipe(sink);
    await Promise.all([end, debugEnd]);
    assert.deepEqual(errors, []);
    const main = Buffer.concat(chunks);
    return withDebug ? { main, debug: debugEnd ? Buffer.concat(debug) : null } : main;
  }
  async function consume(bytes, split) {
    const stream = new PassThrough();
    const debug = bytes.debug == null ? undefined : new PassThrough();
    const result = Promise.resolve(createFromNodeStream(stream, manifest, { debugChannel: debug }));
    async function deliver(channel, word) {
      const end = finished(channel);
      // Keep byte order. Separate turns exercise incremental Node parser dispatch.
      if (split) {
        for (const byte of word) {
          channel.write(Buffer.of(byte));
          await setImmediate();
        }
        channel.end();
      } else channel.end(word);
      await end;
    }
    const delivered = [deliver(stream, bytes.main ?? bytes)];
    if (debug) delivered.push(deliver(debug, bytes.debug));
    const [value] = await Promise.all([result, ...delivered]);
    return value;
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
      if (mode === 'production') {
        assert.equal(Object.getPrototypeOf(fruit), Error.prototype);
        assert(!Object.hasOwn(fruit, 'digest'));
      }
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

  // Names, causes and aggregate entries are also content, not object identity.
  const detailed = new AggregateError([new Error('inner')], 'aggregate', { cause: { fruit: 'pear' } });
  detailed.name = 'HarvestError';
  detailed.environmentName = 'Orchard';
  const detailedBytes = await capture({ fruit: detailed });
  const errorDetails = [];
  for (const split of [false, true]) {
    const { fruit } = await consume(detailedBytes, split);
    assert(fruit instanceof Error);
    if (mode === 'development') {
      assert(fruit instanceof AggregateError);
      assert(fruit.errors[0] instanceof Error);
      const observation = {
        name: fruit.name, message: fruit.message, cause: fruit.cause,
        inner: fruit.errors.map(error => [error.name, error.message]),
        environmentName: fruit.environmentName,
      };
      assert.deepEqual(observation, {
        name: detailed.name, message: detailed.message, cause: detailed.cause,
        inner: detailed.errors.map(error => [error.name, error.message]),
        environmentName: detailed.environmentName,
      });
      errorDetails.push(observation);
    } else {
      assert.equal(Object.getPrototypeOf(fruit), Error.prototype);
      assert.equal(fruit.name, 'Error');
      assert.equal(fruit.message, errorValues[0].decoded[0].message);
      assert(!('cause' in fruit) && !('errors' in fruit) && !('environmentName' in fruit));
      assert(!Object.hasOwn(fruit, 'digest'));
      assert.equal(detailedBytes.toString('base64'), errorValues[0].wireBase64);
      errorDetails.push({ name: fruit.name, message: fruit.message });
    }
  }

  function makeOrchardError() {
    return new Error('pick');
  }
  const stackFilter = [];
  for (const keep of [true, false]) {
    const bytes = await capture({ fruit: makeOrchardError() }, () => keep);
    const { fruit } = await consume(bytes, true);
    assert(fruit instanceof Error);
    const hasFrame = fruit.stack.includes('makeOrchardError');
    assert.equal(hasFrame, keep && mode === 'development');
    stackFilter.push({ keep, hasFrame });
  }

  const missing = {};
  const present = { fruit: undefined };
  const emptyErrorBytes = await capture({ fruit: new Error('') });
  const emptyError = [];
  for (const split of [false, true]) {
    const { fruit } = await consume(emptyErrorBytes, split);
    assert(fruit instanceof Error);
    assert.equal(fruit.message, mode === 'development'
      ? 'An error occurred in the Server Components render but no message was provided'
      : errorValues[0].decoded[0].message);
    emptyError.push(fruit.message);
  }
  const undefinedField = [];
  for (const model of [missing, present]) {
    const bytes = await capture(model);
    const decoded = [];
    for (const split of [false, true]) {
      const result = await consume(bytes, split);
      assert.equal(result.fruit, undefined);
      decoded.push(Object.hasOwn(result, 'fruit'));
    }
    undefinedField.push({
      authored: Object.hasOwn(model, 'fruit'), decoded, wireBase64: bytes.toString('base64'),
    });
  }
  assert.notEqual(undefinedField[0].wireBase64, undefinedField[1].wireBase64);
  assert.deepEqual(undefinedField.map(entry => entry.decoded), [[false, false], [false, false]]);

  // Compare the authored projection to the actual decoded value while
  // retaining the presence/encoding witness above.
  const projectedUndefined = { record: { keep: 'pear' }, array: [undefined] };
  const projectedBytes = await capture({
    record: { drop: undefined, keep: 'pear' }, array: [undefined],
  });
  for (const split of [false, true]) {
    const decoded = await consume(projectedBytes, split);
    assert.deepEqual(decoded, projectedUndefined);
    assert.equal(Object.hasOwn(decoded.record, 'drop'), false);
    assert.equal(Object.hasOwn(decoded.array, 0), true);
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
  const typed = [
    Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array,
    Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array,
  ].map(Type => Type.of(Type.name.startsWith('Big') ? 10n : 10));
  const bytesIn = [10, 255, 0, 42];
  const blob = new Blob([Uint8Array.from(bytesIn)], { type: 'application/octet-stream' });
  const form = new FormData();
  form.append('fruit', 'pear');
  form.append('fruit', 'plum');
  const text = '$' + '🍐'.repeat(1024);
  const constructors = [];
  for (const split of [false, true]) {
    const model = {
      text, typed, blob, form, nil: null, bool: false, num: 42,
      iterable: new URLSearchParams([['fruit', 'pear'], ['fruit', 'plum']]),
      single: (function* () { yield 'pear'; yield 'plum'; })(),
      bytes: new ReadableStream({ type: 'bytes', start(controller) {
        controller.enqueue(Uint8Array.from(bytesIn));
        controller.close();
      } }),
      repeatable: { async *[Symbol.asyncIterator]() { yield 'pear'; return 'done'; } },
    };
    const bytes = await capture(model);
    const out = await consume(bytes, split);
    assert.equal(out.text, text);
    assert.deepEqual([out.nil, out.bool, out.num], [null, false, 42]);
    assert.deepEqual(out.typed, typed);
    assert(out.blob instanceof Blob && out.form instanceof FormData);
    assert.equal(out.blob.type, blob.type);
    assert.deepEqual([...new Uint8Array(await out.blob.arrayBuffer())], bytesIn);
    assert.deepEqual([...out.form], [...form]);
    assert.deepEqual(out.iterable, [...model.iterable]);
    assert.equal(out.single[Symbol.iterator](), out.single);
    assert.deepEqual([...out.single], ['pear', 'plum']);
    const received = [];
    const slices = [];
    const reader = out.bytes.getReader({ mode: 'byob' });
    for (;;) {
      const result = await reader.read(new Uint8Array(2));
      if (result.done) break;
      received.push(...result.value);
      slices.push(result.value.byteLength);
    }
    assert.deepEqual(received, bytesIn);
    assert.deepEqual(slices, [2, 2]);
    const first = out.repeatable[Symbol.asyncIterator]();
    const second = out.repeatable[Symbol.asyncIterator]();
    assert.notEqual(first, second);
    for (const iterator of [first, second]) {
      assert.deepEqual(await iterator.next(), { value: 'pear', done: false });
      assert.deepEqual(await iterator.next(), { value: 'done', done: true });
    }
    constructors.push({ typed: out.typed.map(value => value.constructor.name), bytes: received, slices,
      textLength: out.text.length, form: [...out.form], blobType: out.blob.type });
  }
  assert.deepEqual(constructors[0], constructors[1]);

  function Fruit() {
    return serverReact.createElement('span', { 'data-fruit': 'pear' }, '$pear');
  }
  const elements = [];
  for (const split of [false, true]) {
    const LazyFruit = serverReact.lazy(async () => ({ default: Fruit }));
    const model = serverReact.createElement('section', null,
      serverReact.createElement(LazyFruit, { key: 'fruit' }));
    elements.push(await checkElement(await consume(await capture(model, undefined, true), split)));
  }

  const traces = [await graphAndTrace(['first', 'second']), await graphAndTrace(['second', 'first'])];
  assert.notDeepEqual(traces[0].stream, traces[1].stream);
  return { binary, recordAlias, errorValues, errorDetails, emptyError, stackFilter, undefinedField, constructors, elements, traces };
}
