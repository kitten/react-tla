// @ref LLP 0293#b3
import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { checkRetainedPath } from './check-retained-path.mjs';
import { assertPinnedFlightManifest, assertProductionDigest } from '../../../../src/flight/shared/node-artifacts.mjs';

const checkout = realpathSync(resolve(process.argv[2]));
assert.equal(process.env.NODE_ENV, 'production');
assert(process.execArgv.includes('--conditions=react-server'));
const artifacts = join(checkout, '.react');
const bundles = realpathSync(join(artifacts, 'source/build/node_modules'));
const load = createRequire(join(bundles, 'resolver.cjs'));
const read = path => readFileSync(new URL(path, import.meta.url));
const pin = read('../../../../react.sha').toString().trim();
const manifest = JSON.parse(read('../../../../conformance/flight/flight-date-roundtrip/pin.json'));
assertPinnedFlightManifest(manifest, pin, checkout);
const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
for (const [stem, hash] of Object.entries(manifest.artifacts)) {
  assertProductionDigest(load, bundles + '/', stem, hash);
}

await checkRetainedPath(artifacts, renderToPipeableStream, createFromNodeStream);
