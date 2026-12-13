import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { loadFlightNodeArtifacts, sha256 } from '../flight-node-artifacts.mjs';

requireFlightRunner(import.meta.url);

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

async function replay(parts, expected) {
  const stream = new PassThrough();
  const end = finished(stream);
  const root = Promise.resolve(createFromNodeStream(stream,
    { moduleMap: {}, serverModuleMap: null, moduleLoading: null }));
  const received = [];
  stream.on('data', part => received.push(part));
  for (const part of parts) stream.write(part);
  stream.end();
  const [result] = await Promise.all([root, end]);
  assert.deepEqual(received, parts);
  assert.deepEqual(result, expected);
  assert.deepEqual(Object.keys(result), Object.keys(expected));
}

// The enclosing application has already selected this local callable.
async function action(receipt, amount) {
  return { receipt, total: amount + 2, accepted: true };
}

const captures = [];
for (const [receipt, amount, total] of [['pear 🍐', 3, 5], ['ready', 6, 8]]) {
  const result = await action(receipt, amount);
  const expected = { receipt, total, accepted: true };
  const bytes = await capture(result);
  assert(bytes.length > 0);
  await replay([bytes], expected);
  await replay(Array.from(bytes.keys(), offset => bytes.subarray(offset, offset + 1)), expected);
  captures.push({ receipt, bytes: bytes.length, sha256: sha256(bytes), replays: 2 });
}
console.log(JSON.stringify({ target, mode: process.env.NODE_ENV,
  pin: target === 'pin' ? pin : null, versions, artifacts, captures }));
