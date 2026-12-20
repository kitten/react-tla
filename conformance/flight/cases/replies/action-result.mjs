import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
import { loadFlightNodeArtifacts, sha256 } from '../../../../src/flight/shared/node-artifacts.mjs';

const [target, artifactCheckout] = process.argv.slice(2);
assert(['pin', 'release'].includes(target) && artifactCheckout,
  'usage: pnpm flight action-result --mode <development|production> -- <pin|release> <artifact checkout>');
const { server, client, pin, versions, artifacts } = loadFlightNodeArtifacts(target, artifactCheckout);
const { renderToPipeableStream } = server;
const { createFromNodeStream } = client;

async function capture(result) {
  const parts = [];
  const errors = [];
  const sink = new Writable({
    write(bytes, _encoding, done) {
      parts.push(Buffer.from(bytes));
      done();
    },
  });
  const end = finished(sink);
  renderToPipeableStream(result, {}, { onError(error) { errors.push(error); } }).pipe(sink);
  await end;
  assert.deepEqual(errors, []);
  return Buffer.concat(parts);
}

// @ref LLP 0300#b5
// @ref LLP 0300#b6
const runs = [];
async function replay(bytes, author, expected, schedule, cut = 0) {
  const stream = new PassThrough();
  const chunks = [];
  const original = Buffer.from(bytes);
  let clock = 0;
  const sample = { author, schedule, cut, size: bytes.length, chunks };
  const end = finished(stream).then(() => { sample.eof = ++clock; });
  const root = Promise.resolve(createFromNodeStream(stream,
    { moduleMap: {}, serverModuleMap: null, moduleLoading: null })).then(value => {
    sample.root = ++clock;
    return value;
  });
  stream.on('data', part => {
    assert.equal(part.buffer, bytes.buffer);
    const start = part.byteOffset - bytes.byteOffset;
    assert.deepEqual(part, original.subarray(start, start + part.length));
    chunks.push(Array.from(part.keys(), i => start + i + 1));
    sample.lastWrite = ++clock;
  });
  if (schedule === 'whole') stream.write(bytes);
  else if (schedule === 'one-byte') {
    for (let i = 0; i < bytes.length; i++) stream.write(bytes.subarray(i, i + 1));
  } else {
    stream.write(bytes.subarray(0, cut));
    stream.write(bytes.subarray(cut));
  }
  stream.end();
  const [result] = await Promise.all([root, end]);
  sample.observed = ++clock;
  assert.deepEqual(result, expected);
  sample.fields = Object.entries(result);
  assert.deepEqual(sample.fields, Object.entries(expected));
  runs.push(sample);
}

// The application has already selected this local callable.
async function action(receipt, amount) {
  if (amount === 0) return { accepted: false, note: 'café ☕', count: amount, receipt };
  return { receipt, total: amount + 2, accepted: true };
}

const captures = [];
for (const [author, receipt, amount, expected] of [
  ['pear', 'pear 🍐', 3, { receipt: 'pear 🍐', total: 5, accepted: true }],
  ['ready', 'ready', 6, { receipt: 'ready', total: 8, accepted: true }],
  ['note', 'new 🌿', 0, { accepted: false, note: 'café ☕', count: 0, receipt: 'new 🌿' }],
]) {
  const bytes = await capture(await action(receipt, amount));
  // Each continuation byte identifies a split inside a UTF-8 code point.
  const cuts = [...bytes.keys()].filter(i => (bytes[i] & 0xc0) === 0x80);
  assert.equal(cuts.length, { pear: 3, ready: 0, note: 6 }[author]);
  await replay(bytes, author, expected, 'whole');
  await replay(bytes, author, expected, 'one-byte');
  for (const cut of cuts) await replay(bytes, author, expected, 'split', cut);
  captures.push({ receipt, bytes: bytes.length, sha256: sha256(bytes), cuts, replays: cuts.length + 2 });
}
const compare = traceCheck(new URL('../../../../tree/l4/flight-action-result/', import.meta.url),
  'TraceActionResult', ['FlightActionResult']);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 800));
assert.equal(result.distinctStates, runs.reduce((n, sample) => n + sample.chunks.length + 3, 0));
for (const [property, edit] of [
  ['IndexedReceipt', sample => sample.chunks[1][0]++],
  ['JointResult', sample => sample.eof = sample.observed],
  ['JointResult', sample => sample.root = sample.observed],
  ['JointResult', sample => sample.fields.reverse()],
]) {
  const bad = structuredClone(runs.find(sample => sample.schedule === 'one-byte'));
  edit(bad);
  const verdict = await compare([bad]);
  assert.equal(verdict.status, 'invariant-violation');
  assert.equal(verdict.violation.name, property);
}
console.log(JSON.stringify({ target, mode: process.env.NODE_ENV,
  pin: target === 'pin' ? pin : null, versions, artifacts, captures, states: result.distinctStates }));
