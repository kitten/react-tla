import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PassThrough, Readable, Writable } from 'node:stream';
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
  const repeatedItems = [];
  for (const anchored of [false, true]) {
    const repeated = ['fig'];
    const copy = ['fig'];
    const last = ['plum'];
    const expected = [repeated, repeated, copy, last];
    const anchor = Promise.withResolvers();
    const written = Promise.withResolvers();
    let controller;
    const items = new ReadableStream({ start(c) { controller = c; } });
    const run = produce(anchored ? { anchor: anchor.promise, items } : { items }, chunks => {
      if (/^[a-f0-9]+:{"fruit":\["fig"\]}$/m.test(Buffer.concat(chunks).toString())) written.resolve();
    });
    // This authored walk either visits an ordinary fulfillment slot before
    // pumping any items, or has only the stream's top-level visits.
    if (anchored) {
      anchor.resolve({ fruit: repeated });
      await written.promise;
    }
    for (const item of expected) controller.enqueue(item);
    controller.close();
    await run.done;
    const result = await decode(run.buffers);
    const reader = result.items.getReader();
    const observed = [];
    for (const value of expected) {
      const item = await reader.read();
      assert.deepEqual(item, { value, done: false });
      observed.push(item.value);
    }
    assert.deepEqual(await reader.read(), { value: undefined, done: true });
    const authored = [...expected];
    if (anchored) {
      const branch = await result.anchor;
      assert.deepEqual(branch, { fruit: repeated });
      observed.push(branch.fruit);
      authored.push(repeated);
    }
    for (let i = 0; i < authored.length; i++) {
      for (let j = i; j < authored.length; j++) {
        // R-090 waives just this repeated, unaddressed item-root comparison.
        if (!anchored && i === 0 && j === 1) continue;
        assert.equal(observed[i] === observed[j], authored[i] === authored[j]);
      }
    }
    // Pin the actual loss separately from the public comparison.
    assert.equal(observed[0] === observed[1], anchored);
    repeatedItems.push({ anchored, alias: observed[0] === observed[1], rows: Buffer.concat(run.buffers).toString() });
  }

  const retry = Promise.withResolvers();
  const winner = Promise.withResolvers();
  const later = Promise.withResolvers();
  const shared = ['olive'];
  let probes = 0;
  // Suspend once during the thenable check on a data value, not on a node.
  // The non-enumerable probe does not change any authored array position.
  Object.defineProperty(shared, 'then', { get() {
    if (++probes === 1) throw retry.promise;
    return undefined;
  } });
  const transport = new PassThrough();
  const decoded = createFromNodeStream(transport, manifest);
  let rootSettled = false;
  const rootResult = Promise.resolve(decoded);
  rootResult.then(() => { rootSettled = true; }, () => { rootSettled = true; });
  const shell = Promise.withResolvers();
  const definition = Promise.withResolvers();
  const forwarded = Promise.withResolvers();
  const readRow = (wire, re) => wire.match(re)?.[1];
  let reservedID;
  let definitionID;
  const reservationRun = produce({
    nested: react.createElement(react.Fragment, null, shared), winner: winner.promise, later: later.promise,
  }, chunks => {
    transport.write(chunks.at(-1));
    const wire = Buffer.concat(chunks).toString();
    if (/^0:\{"nested":/m.test(wire)) shell.resolve(wire);
    if (/^[a-f0-9]+:{"fruit":\["olive"\]}$/m.test(wire)) definition.resolve(wire);
    if (reservedID && readRow(wire, new RegExp('^' + reservedID + ':(["\\[].*)$', 'm'))) forwarded.resolve(wire);
  });
  const shellWire = await shell.promise;
  const rootRow = JSON.parse(readRow(shellWire, /^0:(.*)$/m));
  reservedID = readRow(rootRow.nested, /^\$([a-f0-9]+)$/);
  definitionID = readRow(rootRow.winner, /^\$@([a-f0-9]+)$/);
  const laterID = readRow(rootRow.later, /^\$@([a-f0-9]+)$/);
  assert.equal(new Set(['0', reservedID, definitionID, laterID]).size, 4);
  assert(reservedID && definitionID && laterID, shellWire);
  assert.equal(probes, 1);
  winner.resolve({ fruit: shared });
  const afterDefinition = await definition.promise;
  const reservedPayload = new RegExp('^' + reservedID + ':(["\\[].*)$', 'm');
  assert.equal(readRow(afterDefinition, reservedPayload), undefined);
  assert.equal(readRow(afterDefinition, new RegExp('^' + definitionID + ':(\\{"fruit":.*)$', 'm')),
    '{"fruit":["olive"]}');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(rootSettled, false);
  retry.resolve();
  const afterForward = await forwarded.promise;
  assert.equal(readRow(afterForward, reservedPayload), JSON.stringify('$' + definitionID + ':fruit'));
  const reservationResult = await rootResult;
  assert.equal(reservationResult.nested, (await reservationResult.winner).fruit);
  assert.deepEqual(reservationResult.nested, ['olive']);
  later.resolve({ fruit: shared, copy: ['olive'] });
  await reservationRun.done;
  transport.end();
  const afterRetry = await reservationResult.later;
  assert.equal(afterRetry.fruit, reservationResult.nested);
  assert.deepEqual(afterRetry.copy, reservationResult.nested);
  assert.notEqual(afterRetry.copy, reservationResult.nested);
  const reservationRows = Buffer.concat(reservationRun.buffers).toString().split('\n');
  assert.deepEqual(reservationRows.filter(r => r.startsWith(reservedID + ':"')),
    [reservedID + ':"$' + definitionID + ':fruit"']);
  assert(reservationRows.includes(laterID + ':{"fruit":"$' + definitionID + ':fruit","copy":["olive"]}'));
  const reservation = { reservedID, definitionID, laterID, rows: reservationRows, blockedBeforeRetry: true,
    completedBeforeTransportEnd: true, aliases: true };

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
  return { runs, longText, repeatedItems, reservation,
    selfCycle: { rows: Buffer.concat(cyclic.buffers).toString(), backpatched: true } };
}

// Keep imports below the placement fixture whose source coordinates enter the development wire.
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

export function phaseStream() {
  const stream = new PassThrough();
  const writes = [];
  stream.on('data', (bytes) => writes.push(Buffer.from(bytes)));
  const ended = once(stream, 'end');
  const initialWrite = once(stream, 'data');
  const phases = [];
  const take = () => {
    assert(writes.length > 0, 'expected producer bytes in each phase');
    phases.push(Buffer.concat(writes.splice(0)).toString('base64'));
  };
  return { stream, initialWrite, ended, phases, take };
}

export function capturePhases(url, target, anchor, first) {
  const capture = spawnSync(process.execPath, [
    '--conditions=react-server', fileURLToPath(url), target, 'capture', anchor, first,
  ], { encoding: 'utf8', timeout: 10_000 });
  assert.equal(capture.status, 0, capture.error?.message ?? capture.stderr);
  return JSON.parse(capture.stdout);
}

export function holdProducerEnd(createFromNodeStream, manifest) {
  const producer = new PassThrough();
  const input = new PassThrough();
  // Forward every producer write unchanged. Hold back only the end signal.
  producer.pipe(input, { end: false });
  const outputEnd = once(producer, 'end');
  const decoded = createFromNodeStream(input, manifest);
  const inputEnd = once(input, 'end');
  const word = createHash('sha256');
  let bytes = 0;
  producer.on('data', piece => {
    bytes += piece.length;
    word.update(piece);
  });
  return { producer, input, outputEnd, decoded, inputEnd, word, bytes: () => bytes };
}
