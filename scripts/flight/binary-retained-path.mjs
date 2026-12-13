import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0293#b3
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { loadProductionFlight, until } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const checkout = realpathSync(resolve(process.argv[2]));
assert.equal(process.env.NODE_ENV, 'production');
assert(process.execArgv.includes('--conditions=react-server'));
const artifacts = join(checkout, '.react');
const bundles = realpathSync(join(artifacts, 'source/build/node_modules'));
const load = createRequire(join(bundles, 'resolver.cjs'));
const read = path => readFileSync(new URL(path, import.meta.url));
const pin = read('../../react.sha').toString().trim();
const manifest = JSON.parse(read('../../docs/support/flight-date-roundtrip/pin.json'));
assert.equal(manifest.pin, pin);
assert.equal(manifest.node, process.version);
assert.equal(manifest.platform, process.platform);
assert.equal(manifest.arch, process.arch);
assert.deepEqual(read('../../pnpm-lock.yaml'), readFileSync(join(checkout, 'pnpm-lock.yaml')));
const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
for (const [stem, hash] of Object.entries(manifest.artifacts)) {
  const files = stem.includes('/') ? [load.resolve(stem)] :
    Object.keys(load.cache).filter(file => file.endsWith('/cjs/' + stem + '.production.js'));
  assert.equal(files.length, 1, stem);
  assert(files[0].startsWith(bundles + '/'), files[0]);
  assert.equal(createHash('sha256').update(readFileSync(files[0])).digest('hex'), hash, stem);
}

const payload = [10, 44];
const rootRow = Buffer.from('0:{"first":"$@1","later":"$@2"}\n');
const binaryRow = Buffer.from('3:o2,\n,');
const firstRow = Buffer.from('1:{"nest":{"bytes":"$3"}}\n');
const laterRow = Buffer.from('2:{"alias":"$1:nest:bytes"}\n');
const rootEnd = rootRow.length;
const binaryEnd = rootEnd + binaryRow.length;
const firstEnd = binaryEnd + firstRow.length;
const expected = Buffer.concat([rootRow, binaryRow, firstRow, laterRow]);

async function capture(render) {
  const first = Promise.withResolvers();
  const later = Promise.withResolvers();
  const bytes = new Uint8Array(Uint8Array.of(238, 10, 44, 239).buffer, 1, 2);
  const sink = new PassThrough();
  const end = finished(sink);
  const chunks = [];
  let size = 0;
  sink.on('data', chunk => {
    chunks.push(Buffer.from(chunk));
    size += chunk.length;
  });
  render({ first: first.promise, later: later.promise }, {},
    { onError(error) { throw error; } }).pipe(sink);
  await until(() => size >= rootEnd, 'root batch');
  assert.deepEqual(Buffer.concat(chunks), rootRow);
  first.resolve({ nest: { bytes } });
  await until(() => size >= firstEnd, 'first result batch');
  assert.deepEqual(Buffer.concat(chunks), expected.subarray(0, firstEnd));
  later.resolve({ alias: bytes });
  await end;
  const word = Buffer.concat(chunks);
  assert.deepEqual(word, expected);
  return word;
}

function probe(body, statements) {
  for (const [site, statement] of statements) {
    assert.equal(body.split(site).length, 2, site);
    body = body.replace(site, () => site + '\n  ' + statement);
  }
  return body;
}

function observe(thenable) {
  const values = [];
  thenable.then(value => { values.push(value); }, error => { throw error; });
  return values;
}

async function replay(create, word, cuts, schedule, afterWrite = () => {}) {
  const input = new PassThrough();
  const end = finished(input);
  const handle = create(input, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
  let root, first, later;
  const demandRoot = () => { root = observe(handle); };
  const demandResults = () => {
    assert.deepEqual(Object.keys(root[0]), ['first', 'later']);
    assert.notEqual(root[0].first, root[0].later);
    later = observe(root[0].later);
    if (schedule === 'eager') first = observe(root[0].first);
  };
  if (schedule !== 'after-eof') demandRoot();
  let start = 0;
  for (const stop of [...cuts, word.length]) {
    input.write(Uint8Array.from(word.subarray(start, stop)));
    start = stop;
    afterWrite(stop);
    if (root) {
      assert.equal(root.length, Number(stop >= rootEnd), 'root readiness');
      if (root.length && !later) demandResults();
    }
    if (first) assert.equal(first.length, Number(stop >= firstEnd), 'owner readiness');
    if (later) assert.equal(later.length, Number(stop === word.length), 'alias readiness');
  }
  input.end();
  await end;
  if (schedule === 'after-eof') {
    demandRoot();
    demandResults();
  }
  assert.equal(later.length, 1);
  if (!first) first = observe(root[0].first);
  assert.equal(first.length, 1);
  assert.deepEqual(Object.keys(first[0]), ['nest']);
  assert.deepEqual(Object.keys(first[0].nest), ['bytes']);
  assert.deepEqual(Object.keys(later[0]), ['alias']);
  const value = later[0].alias;
  assert.equal(value, first[0].nest.bytes);
  assert.equal(Object.getPrototypeOf(value), Uint8Array.prototype);
  assert.deepEqual([...value], payload);
}

const word = await capture(renderToPipeableStream);
const singles = Array.from({ length: word.length - 1 }, (_, i) => i + 1);
const boundaries = [rootEnd, rootEnd + 5, binaryEnd, firstEnd];
let replays = 0;
for (const cuts of [[], ...singles.map(cut => [cut]), singles, boundaries]) {
  for (const schedule of ['eager', 'alias-first', 'after-eof']) {
    await replay(createFromNodeStream, word, cuts, schedule);
    replays++;
  }
}

const writer = [];
const reader = [];
const traced = loadProductionFlight(artifacts, {
  server: body => probe(body, [
    ['request.writtenObjects.set(value, id);', 'observe("register", id.id, id.reference);'],
    ['emitTypedArrayChunk(request, bufferId, tag, typedArray, !1);', 'observe("define", bufferId, tag);'],
  ]),
  client: body => probe(body, [
    ['function getChunk(response, id) {', 'observe("lookup", id, response._chunks.get(id)?.status);'],
    ['function getOutlinedModel(response, reference, parentObject, key, map) {',
      'observe("reference", reference);'],
    ['function resolveBuffer(response, id, buffer) {',
      'observe("install", id, response._chunks.get(id)?.status);'],
  ]),
  serverObserver: (...event) => writer.push(event),
  clientObserver: (...event) => reader.push(event),
});
assert.deepEqual(await capture(traced.renderToPipeableStream), word);
assert.deepEqual(writer.filter(([event, id]) =>
  event === 'define' || id === 1 || id === 2), [
  ['register', 1, '$1'], ['register', 1, '$@1'],
  ['register', 2, '$2'], ['register', 2, '$@2'],
  ['register', 1, '$1'], ['register', 1, '$1:nest'],
  ['register', 1, '$1:nest:bytes'], ['define', 3, 'o'],
  ['register', 2, '$2'],
]);
assert(writer.every(([event, id]) => event !== 'register' || id !== 3));

const install = ['install', 3, undefined];
const definitionRead = [['reference', '3'], ['lookup', 3, 'fulfilled']];
const retainedRead = status => [['reference', '1:nest:bytes'], ['lookup', 1, status]];
const rootLookup = ['lookup', 0, undefined];
const earlyHandles = [['lookup', 1, undefined], ['lookup', 2, undefined]];
const expectedReads = {
  eager: [rootLookup, ...earlyHandles, install, ...definitionRead, ...retainedRead('fulfilled')],
  'alias-first': [rootLookup, ...earlyHandles, install, ...retainedRead('resolved_model'), ...definitionRead],
  'after-eof': [rootLookup, install, ['lookup', 1, 'resolved_model'], ['lookup', 2, 'resolved_model'],
    ...retainedRead('resolved_model'), ...definitionRead],
};
for (const schedule of Object.keys(expectedReads)) {
  reader.length = 0;
  await replay(traced.createFromNodeStream, word, boundaries, schedule, stop => {
    assert.equal(reader.filter(([event]) => event === 'install').length, Number(stop >= binaryEnd));
  });
  assert.deepEqual(reader, expectedReads[schedule], schedule);
}
console.log(`Pinned Flight: ${word.length} bytes, ${replays} stock replays and 3 instrumented replays`);
