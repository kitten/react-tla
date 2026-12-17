import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {
  flightNodePairHashes, loadHarnessPair, openPinnedFlightNode,
} from '../../../scripts/flight/shared/node-artifacts.mjs';

export const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
export const pin = source === 'main', dev = mode === 'development';

export function openFlight() {
  const load = pin
    ? openPinnedFlightNode(fileURLToPath(new URL('../../../.react/', import.meta.url))).load
    : createRequire(new URL('../../../harness/package.json', import.meta.url));
  assert(load.resolve('react').endsWith('/react.react-server.js'));
  const pair = loadHarnessPair(pin ? 'pin' : 'release', load);
  flightNodePairHashes(load, mode);
  return {...pair, load, manifest: {moduleMap: {}, serverModuleMap: null, moduleLoading: null}};
}
