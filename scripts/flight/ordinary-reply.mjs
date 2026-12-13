import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0294#b1
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

requireFlightRunner(import.meta.url);

const [artifactCheckout] = process.argv.slice(2);
assert(artifactCheckout, 'usage: pnpm flight ordinary-reply -- <artifact checkout>');
const checkout = realpathSync(artifactCheckout);
const source = join(checkout, '.react/source');
const bundles = realpathSync(join(source, 'build/node_modules'));
const read = path => readFileSync(new URL(path, import.meta.url));
const sha256 = value => createHash('sha256').update(value).digest('hex');
const pin = read('../../react.sha').toString().trim();
const manifest = JSON.parse(read('../../docs/support/flight-date-roundtrip/pin.json'));

assert.equal(process.env.NODE_ENV, 'production');
assert(process.execArgv.includes('--conditions=react-server'));
assert.equal(manifest.pin, pin);
assert.equal(manifest.node, process.version);
assert.equal(manifest.platform, process.platform);
assert.equal(manifest.arch, process.arch);
assert.deepEqual(read('../../pnpm-lock.yaml'), readFileSync(join(checkout, 'pnpm-lock.yaml')));
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(checkout, '.react', stamp), 'utf8').trim(), pin, stamp);
}
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);

const load = createRequire(join(bundles, 'resolver.cjs'));
const client = 'react-server-dom-webpack/client.node';
const server = 'react-server-dom-webpack/server.node';
for (const entry of [client, server]) {
  const wrapper = load.resolve(entry);
  assert(wrapper.startsWith(bundles + '/'), wrapper);
  assert.equal(sha256(readFileSync(wrapper)), manifest.artifacts[entry], entry);
}
const { encodeReply } = load(client);
const { decodeReply } = load(server);
for (const [stem, hash] of Object.entries(manifest.artifacts)) {
  if (stem.includes('/')) continue;
  const files = Object.keys(load.cache).filter(file => file.endsWith('/cjs/' + stem + '.production.js'));
  assert.equal(files.length, 1, stem);
  assert(files[0].startsWith(bundles + '/'), files[0]);
  assert.equal(sha256(readFileSync(files[0])), hash, stem);
}

function orderedEntries(value) {
  return value !== null && typeof value === 'object'
    ? Object.entries(value).map(([key, child]) => [key, orderedEntries(child)])
    : value;
}

const cases = [
  ['ready', 0, 66, 'e7f068a2e935d0d2fe99f193a9c52ee4f47c08073d55869b6a4c87c6e218a343'],
  ['ready', 7, 66, 'e3b342c9116d50222d2f6c61bb00c8662d2c0319da1e5490f7d283edd4afcb64'],
  ['$reply', 0, 68, 'fe7bffeda12422bf1b2603bf4ecce43936341a6027f60d3f79a937fd0083a058'],
  ['$reply', 7, 68, 'b390b9e9ca854263c1a143407ad5751820d1c010baae6b9f1da7311aa5e8274e'],
];
const emptyManifest = Object.freeze({});
for (const [label, count, bytes, hash] of cases) {
  const args = [label, { count, items: [true, { name: 'sample', note: null }] }];
  const expected = structuredClone(args);
  const projection = orderedEntries(expected);
  const body = await encodeReply(args);
  assert.equal(typeof body, 'string');
  assert.equal(Buffer.byteLength(body), bytes);
  assert.equal(sha256(body), hash);
  const results = await Promise.all([
    decodeReply(body, emptyManifest),
    decodeReply(body, emptyManifest),
  ]);
  for (const result of results) {
    assert.deepEqual(result, expected);
    assert.deepEqual(orderedEntries(result), projection);
  }
  console.log(JSON.stringify({ label, count, bytes, sha256: hash, completed: results.length }));
}
