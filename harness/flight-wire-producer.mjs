import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Readable, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';

export async function checkProducerPlacement({ renderToPipeableStream, createFromNodeStream, manifest, react }) {
  const decode = buffers => createFromNodeStream(Readable.from(buffers), manifest);
  function produce(model, onBytes = () => {}) {
    const errors = [];
    const buffers = [];
    const sink = new Writable({ write(bytes, _, done) { buffers.push(Buffer.from(bytes)); onBytes(buffers); done(); } });
    const done = finished(sink).then(() => assert.deepEqual(errors, []));
    renderToPipeableStream(model, {}, { onError: e => errors.push(e) }).pipe(sink);
    return { buffers, done };
  }
  const runs = [];
  for (const first of ['left', 'right']) {
    const second = first === 'left' ? 'right' : 'left';
    const gates = [Promise.withResolvers(), Promise.withResolvers()];
    const entered = gates.map(() => Promise.withResolvers());
    const attempts = [];
    const shared = ['$🍐', undefined, -0, NaN, 23n];
    const copy = [...shared];
    const branches = { left: { fruit: shared }, right: { fruit: shared } };
    const settlements = { left: Promise.withResolvers(), right: Promise.withResolvers() };
    let controller;
    const items = new ReadableStream({ start(c) { controller = c; } });
    const empty = new ReadableStream({ start(c) { c.close(); } });
    const streams = first === 'left' ? { items, empty } : { empty, items };
    const authored = { left: settlements.left.promise, right: settlements.right.promise,
      ...streams, absent: undefined };
    function Model() {
      attempts.push('enter');
      for (const [i, gate] of gates.entries()) {
        entered[i].resolve();
        react.use(gate.promise);
        attempts.push(i);
      }
      return authored;
    }
    const shellWritten = Promise.withResolvers();
    const firstWritten = Promise.withResolvers();
    const { buffers, done: produced } = produce(react.createElement(Model), chunks => {
      const wire = Buffer.concat(chunks).toString();
      if (/^0:\{.*\}\n/m.test(wire)) shellWritten.resolve();
      if (/^[a-f0-9]+:\{"fruit":\[.*\}\n/m.test(wire)) firstWritten.resolve();
    });
    for (const [i, gate] of gates.entries()) {
      await entered[i].promise;
      assert.doesNotMatch(Buffer.concat(buffers).toString(), /^0:\{/m);
      gate.resolve();
    }
    await shellWritten.promise;
    settlements[first].resolve(branches[first]);
    await firstWritten.promise;
    settlements[second].resolve(branches[second]);
    controller.enqueue(shared);
    controller.enqueue(copy);
    controller.close();
    await produced;
    assert.deepEqual(attempts, ['enter', 'enter', 0, 'enter', 0, 1]);

    const bytes = Buffer.concat(buffers);
    const rows = bytes.toString('utf8').match(/[^\n]*\n/g);
    assert.equal(rows.join(''), bytes.toString('utf8'));
    const rootRows = rows.filter(row => /^0:\{/.test(row));
    assert.equal(rootRows.length, 1);
    const root = JSON.parse(rootRows[0].slice(2));
    const tokens = ['$$🍐', '$undefined', '$-0', '$NaN', '$n23'];
    assert.equal(root.absent, '$undefined');
    const [, itemID] = /^\$([a-f0-9]+)$/.exec(root.items);
    const [, emptyID] = /^\$([a-f0-9]+)$/.exec(root.empty);
    const [, firstID] = /^\$@([a-f0-9]+)$/.exec(root[first]);
    const [, secondID] = /^\$@([a-f0-9]+)$/.exec(root[second]);
    assert.equal(new Set([itemID, emptyID, firstID, secondID]).size, 4);
    const forID = id => rows.filter(row => row.startsWith(id + ':')).map(row => row.slice(id.length + 1, -1));
    const model = id => {
      const data = forID(id).filter(row => row.startsWith('{'));
      assert.equal(data.length, 1);
      return JSON.parse(data[0]);
    };
    const outline = '$' + firstID + ':fruit';
    assert.deepEqual(model(firstID), { fruit: tokens });
    assert.deepEqual(model(secondID), { fruit: outline });
    assert.deepEqual(forID(itemID), ['R', JSON.stringify(outline), JSON.stringify(tokens), 'C']);
    assert.deepEqual(forID(emptyID), ['R', 'C']);

    // Feed the untouched producer byte sequence. Do not use reordering or
    // the row checks to define the expected public observation.
    const result = await decode(buffers);
    assert.deepEqual(Object.keys(result).sort(), ['empty', 'items', 'left', 'right']);
    const [left, right] = await Promise.all([result.left, result.right]);
    assert.deepEqual(left, branches.left);
    assert.deepEqual(right, branches.right);
    const reader = result.items.getReader();
    const firstItem = await reader.read();
    const secondItem = await reader.read();
    assert.deepEqual(firstItem, { value: shared, done: false });
    assert.deepEqual(secondItem, { value: copy, done: false });
    const done = { done: true, value: undefined };
    assert.deepEqual(await reader.read(), done);
    assert.deepEqual(await result.empty.getReader().read(), done);
    assert.notEqual(result.items, result.empty);
    const authoredPaths = [shared, shared, shared, copy];
    const decodedPaths = [left.fruit, right.fruit, firstItem.value, secondItem.value];
    const aliases = decodedPaths.map(a => decodedPaths.map(b => a === b));
    assert.deepEqual(aliases, authoredPaths.map(a => authoredPaths.map(b => a === b)));
    runs.push({ first, attempts, itemID, emptyID, firstID, secondID, rows, aliases, ordered: true, omitted: true });
  }
  assert.equal(runs[0].firstID, runs[1].secondID);
  assert.equal(runs[1].firstID, runs[0].secondID);
  assert.equal(runs[0].itemID, runs[1].emptyID);
  assert.equal(runs[0].emptyID, runs[1].itemID);
  // R-090. A fresh stream item's top-level array has no address to
  // register: the stream ID names its handle, not that item occurrence.
  const repeated = ['fig'];
  const unanchored = produce({ items: new ReadableStream({ start(c) {
    c.enqueue(repeated);
    c.enqueue(repeated);
    c.close();
  } }) });
  await unanchored.done;
  const stream = (await decode(unanchored.buffers)).items.getReader();
  const [a, b, end] = await Promise.all([stream.read(), stream.read(), stream.read()]);
  assert.deepEqual([a, b, end], [
    { value: repeated, done: false }, { value: repeated, done: false }, { value: undefined, done: true },
  ]);
  assert.notEqual(a.value, b.value);

  // One benign backpatch smoke test, outside the acyclic theorem.
  const knot = [];
  knot.push(knot);
  const cyclic = produce({ knot, alias: knot });
  await cyclic.done;
  const result = await decode(cyclic.buffers);
  assert.equal(result.knot.length, 1);
  assert.equal(result.knot[0], result.knot);
  assert.equal(result.alias, result.knot);
  // One additional scalar constructor, a length-framed text target.
  const text = '$🍐\n"'.repeat(300);
  const large = produce({ text });
  await large.done;
  const textWire = Buffer.concat(large.buffers);
  const header = /(?:^|\n)([a-f0-9]+):T([a-f0-9]+),/.exec(textWire.toString('latin1'));
  assert(header);
  const offset = header.index + header[0].length;
  const length = Number.parseInt(header[2], 16);
  assert.equal(length, Buffer.byteLength(text));
  assert.deepEqual(textWire.subarray(offset, offset + length), Buffer.from(text));
  const root = JSON.parse(textWire.subarray(offset + length).toString().match(/^0:(.*)\n/m)[1]);
  assert.deepEqual(root, { text: '$' + header[1] });
  const fragments = [textWire.subarray(0, offset + 2), textWire.subarray(offset + 2)];
  assert.deepEqual(await decode(large.buffers), { text });
  assert.deepEqual(await decode(fragments), { text });
  const longText = { length, payloadSHA256: createHash('sha256').update(text).digest('hex') };
  return { runs, longText, unanchored: { rows: Buffer.concat(unanchored.buffers).toString(), alias: false },
    selfCycle: { rows: Buffer.concat(cyclic.buffers).toString(), backpatched: true } };
}
