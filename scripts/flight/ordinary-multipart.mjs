import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0296#b1
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

requireFlightRunner(import.meta.url);

const checkout = realpathSync(resolve(process.argv[2] ?? '.'));
assert.equal(process.env.NODE_ENV, 'production');
assert(process.execArgv.includes('--conditions=react-server'));
const lockfile = readFileSync(new URL('../../pnpm-lock.yaml', import.meta.url));
assert.deepEqual(readFileSync(join(checkout, 'pnpm-lock.yaml')), lockfile);
const load = createRequire(join(checkout, 'harness/package.json'));
const name = 'react-server-dom-webpack';
const manifest = load.resolve(name + '/package.json');
const bundleRoot = realpathSync(join(checkout, 'node_modules/.pnpm')) + '/';
assert(manifest.startsWith(bundleRoot));
const artifact = createRequire(manifest);
const release = JSON.parse(readFileSync(new URL('../../docs/support/flight-date-roundtrip/release.json', import.meta.url)));
for (const [pkg, version] of Object.entries(release.versions)) {
  const path = artifact.resolve(pkg + '/package.json');
  assert(path.startsWith(bundleRoot), path);
  assert.equal(artifact(path).version, version, pkg);
}
const { encodeReply } = load(name + '/client.node');
const { decodeReply } = load(name + '/server.node');
for (const [entry, hash] of Object.entries(release.artifacts)) {
  const files = entry.includes('/') ? [load.resolve(entry)] :
    Object.keys(load.cache).filter(file => file.endsWith('/cjs/' + entry + '.production.js'));
  assert.equal(files.length, 1, entry);
  assert(files[0].startsWith(bundleRoot), files[0]);
  assert.equal(createHash('sha256').update(readFileSync(files[0])).digest('hex'), hash, entry);
}

const bytes = Uint8Array.of(104, 101, 108, 108, 111);
const data = new Blob([bytes], { type: 'text/plain' });
const body = await encodeReply({ label: 'sample', data });
assert(body instanceof FormData);
const parts = [...body.values()];
assert.equal(parts.length, 2);
assert.equal(parts.filter(part => typeof part === 'string').length, 1);
assert.equal(parts.filter(part => part instanceof Blob && part.size === bytes.length).length, 1);

const result = await decodeReply(body, {});
assert.deepEqual(Object.keys(result).sort(), ['data', 'label']);
assert.equal(result.label, 'sample');
assert(result.data instanceof Blob);
assert.equal(result.data.type, data.type);
assert.equal(result.data.size, bytes.length);
assert.deepEqual(new Uint8Array(await result.data.arrayBuffer()), bytes);
console.log('Ordinary multipart reply completed with its label, media type and five bytes');
