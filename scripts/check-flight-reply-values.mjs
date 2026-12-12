// @ref LLP 0298#b1
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const [target, artifactCheckout, profile] = process.argv.slice(2);
assert(['pin', 'release'].includes(target) && artifactCheckout && profile,
  'usage: check-flight-reply-values.mjs <pin|release> <artifact checkout> <profile>');
assert(['development', 'production'].includes(process.env.NODE_ENV));
assert(process.execArgv.includes('--conditions=react-server'));

const checkout = realpathSync(artifactCheckout);
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
assert.deepEqual(readFileSync(join(checkout, 'pnpm-lock.yaml')),
  readFileSync(new URL('../pnpm-lock.yaml', import.meta.url)));
const source = join(checkout, '.react/source');
const bundleRoot = target === 'pin'
  ? realpathSync(join(source, 'build/node_modules'))
  : realpathSync(join(checkout, 'node_modules/.pnpm'));
if (target === 'pin') {
  assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
  for (const stamp of ['built.sha', 'flight.sha']) {
    assert.equal(readFileSync(join(checkout, '.react', stamp), 'utf8').trim(), pin);
  }
}
const load = createRequire(target === 'pin'
  ? join(bundleRoot, 'resolver.cjs')
  : join(checkout, 'harness/package.json'));
const binding = 'react-server-dom-webpack';
const versions = Object.fromEntries([binding, 'react', 'react-dom'].map(pkg => {
  const path = load.resolve(pkg + '/package.json');
  assert(path.startsWith(bundleRoot + '/'), path);
  return [pkg, load(path).version];
}));
if (target === 'release') assert(Object.values(versions).every(version => version === '19.3.1'));

const { decodeReply } = load(binding + '/server.node');
const { encodeReply } = load(binding + '/client.node');
const sha256 = data => createHash('sha256').update(data).digest('hex');
const artifacts = ['react.react-server', 'react-dom.react-server',
  binding + '-server.node', binding + '-client.node'].map(name => {
  const suffix = `/cjs/${name}.${process.env.NODE_ENV}.js`;
  const files = Object.keys(load.cache).filter(path => path.endsWith(suffix));
  assert.equal(files.length, 1, name);
  assert(files[0].startsWith(bundleRoot + '/'), files[0]);
  return { name, sha256: sha256(readFileSync(files[0])) };
});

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
