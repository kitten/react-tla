import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { loadProductionFlight, rows } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'pass the stamped .react directory');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const io = () => {
  const stream = new PassThrough();
  return [stream, finished(stream, { signal: AbortSignal.timeout(3000) })];
};
const blobType = 'application/octet-stream', fileType = 'text/plain';
const fileParts = [Buffer.from([4, 10]), Buffer.from([5])];

function makeForm() {
  const form = new FormData();
  form.append('dup', 'α');
  form.append('other', '');
  form.append('dup', new File(fileParts, 'authored.txt', { type: fileType, lastModified: 123 }));
  form.append('dup', 'ω');
  return form;
}

async function capture(author) {
  const [output, end] = io();
  const chunks = [];
  output.on('data', chunk => chunks.push(chunk));
  renderToPipeableStream(author, {}, {
    onError(error) { output.destroy(error); },
  }).pipe(output);
  await end;
  return Buffer.concat(chunks);
}

for (const blobParts of [[Buffer.from([1, 58]), Buffer.from([2, 44])], []]) {
  const a = new Blob(blobParts, { type: blobType });
  const b = new Blob(blobParts, { type: blobType });
  const form = makeForm();
  const wire = await capture([a, b, form]), word = rows(wire);
  assert.deepEqual(Buffer.concat(word.map(row => row.bytes)), wire);
  const byId = new Map(word.map(row => [row.id, row]));
  assert.equal(byId.size, word.length);
  const ref = (token, tag) => {
    assert.match(token, new RegExp('^\\$' + tag + '[0-9a-f]+$'));
    const row = byId.get(Number.parseInt(token.slice(1 + tag.length), 16));
    assert(row, token);
    return row;
  };
  const rootRow = byId.get(0);
  const root = JSON.parse(rootRow.payload);
  assert.equal(root.length, 3);
  const formRow = ref(root[2], 'K');
  const recipe = JSON.parse(formRow.payload);
  assert.deepEqual(recipe, [['dup', 'α'], ['other', ''], ['dup', recipe[2][1]], ['dup', 'ω']]);
  const prelude = [formRow, rootRow];
  assert.deepEqual(word.slice(0, 2), prelude);
  const used = new Set(prelude);
  for (const [token, type, parts] of [
    [root[0], blobType, blobParts], [root[1], blobType, blobParts], [recipe[2][1], fileType, fileParts],
  ]) {
    const holder = ref(token, 'B');
    const [mime, ...inputs] = JSON.parse(holder.payload);
    assert.equal(mime, type);
    assert.equal(inputs.length, parts.length);
    const definitions = inputs.map((input, i) => {
      const definition = ref(input, '');
      assert(definition.binary);
      assert.deepEqual(definition.payload, parts[i]);
      return definition;
    });
    const batch = [...definitions, holder];
    const stop = word.indexOf(holder) + 1;
    assert.deepEqual(word.slice(stop - batch.length, stop), batch);
    for (const row of batch) {
      assert(!used.has(row));
      used.add(row);
    }
  }
  assert.equal(used.size, word.length);

  for (const cuts of [
    [wire.length],
    word.map((row, i) => word.slice(0, i + 1).reduce((n, r) => n + r.bytes.length, 0)),
    Array.from(wire, (_, i) => i + 1),
  ]) {
    for (const early of [false, true]) {
      const [source, closed] = io();
      const response = createFromNodeStream(source, manifest);
      let calls = 0, result, failure;
      const demand = () => response.then(value => { calls++; result = value; }, error => { failure = error; });
      if (early) demand();
      let cursor = 0;
      for (const cut of cuts) {
        source.write(wire.subarray(cursor, cut));
        cursor = cut;
        assert.ifError(failure);
        assert.equal(calls, Number(early && cursor === wire.length));
      }
      source.end();
      await closed;
      if (!early) demand();
      assert.ifError(failure);
      assert.equal(calls, 1);
      assert(Array.isArray(result));
      assert.equal(result.length, 3);
      const [x, y, decoded] = result;
      assert.notEqual(x, y);
      for (const value of [x, y]) {
        assert.equal(Object.getPrototypeOf(value), Blob.prototype);
        assert.equal(value.type, blobType);
        assert.deepEqual(Buffer.from(await value.arrayBuffer()), Buffer.concat(blobParts));
      }
      assert.equal(Object.getPrototypeOf(decoded), FormData.prototype);
      const entries = [...decoded];
      const file = entries[2][1];
      assert.deepEqual(entries, [['dup', 'α'], ['other', ''], ['dup', file], ['dup', 'ω']]);
      assert.equal(Object.getPrototypeOf(file), File.prototype);
      assert.equal(file.type, fileType);
      assert.deepEqual(Buffer.from(await file.arrayBuffer()), Buffer.concat(fileParts));
      assert.equal(file.name, 'blob');
    }
  }
  console.log(`native parts ${blobParts.length}: ${word.length} rows, ${wire.length} bytes, 6 replays`);
}

// Excluded shared-identity control: inspect rather than repair the pin's result.
const a = new Blob([Buffer.from([1, 58]), Buffer.from([2, 44])], { type: blobType });
const b = new Blob([Buffer.from([1, 58]), Buffer.from([2, 44])], { type: blobType });
const form = makeForm();
const wire = await capture([a, a, b, form, form]);
const root = rows(wire).find(row => row.id === 0);
assert.equal(JSON.parse(root.payload)[1], '$0:0');
for (const early of [false, true]) {
  const [source, closed] = io();
  const response = createFromNodeStream(source, manifest);
  let shared;
  if (early) response.then(value => { shared = value; }, error => { throw error; });
  source.end(wire);
  await closed;
  if (!early) shared = await response;
  assert.equal(Object.getPrototypeOf(shared[0]), Blob.prototype);
  assert.equal(shared[1], early ? null : shared[0]);
}
console.log('excluded shared Blob: early demand reads null, post-EOF demand preserves the alias');
