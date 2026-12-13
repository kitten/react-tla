import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0298#b1
import assert from 'node:assert/strict';
import { loadFlightNodeArtifacts } from '../flight-node-artifacts.mjs';

requireFlightRunner(import.meta.url);

const [target, artifactCheckout, profile] = process.argv.slice(2);
assert(['pin', 'release'].includes(target) && artifactCheckout && profile,
  'usage: pnpm flight reply-values --mode <development|production> -- <pin|release> <artifact checkout> <profile>');
const { server, client, pin, versions, artifacts } = loadFlightNodeArtifacts(target, artifactCheckout);
const { decodeReply } = server;
const { encodeReply } = client;

const date = 1712345678901;
const map = [['z', 7], ['a', 0]];
const set = ['z', 'a'];
const form = [['tag', 'first'], ['note', 'middle'], ['tag', 'last']];
const fulfilled = ['done', 7];

const profiles = {
  date: {
    author: () => new Date(date),
    project: value => Date.prototype.getTime.call(value),
    expected: date,
  },
  map: {
    author: () => new Map(map),
    project: value => Array.from(Map.prototype.entries.call(value)),
    expected: map,
  },
  set: {
    author: () => new Set(set),
    project: value => Array.from(Set.prototype.values.call(value)),
    expected: set,
  },
  form: {
    author: () => {
      const fields = new FormData();
      for (const [key, value] of form) fields.append(key, value);
      return fields;
    },
    project: value => Array.from(FormData.prototype.entries.call(value)),
    expected: form,
  },
  promise: {
    author: () => Promise.resolve([...fulfilled]),
    project: async value => {
      assert.equal(typeof value?.then, 'function');
      return await value;
    },
    expected: fulfilled,
  },
};
assert(Object.hasOwn(profiles, profile), 'expected date, map, set, form, or promise');
const { author, project, expected } = profiles[profile];
const body = await encodeReply(['reply', author()]);
const result = await decodeReply(body, Object.freeze({}));
assert(Array.isArray(result));
assert.equal(result.length, 2);
assert.deepEqual(Object.keys(result), ['0', '1']);
assert.equal(result[0], 'reply');
const projection = await project(result[1]);
assert.deepEqual(projection, expected);
console.log(JSON.stringify({
  target, mode: process.env.NODE_ENV, profile, pin: target === 'pin' ? pin : null,
  node: process.version, platform: process.platform, arch: process.arch, versions, artifacts,
  body: typeof body === 'string' ? 'string' : body.constructor.name,
  projection,
}));
