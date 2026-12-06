import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { Readable, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';

const [rootArg, target, output] = process.argv.slice(2);
assert.equal(process.env.NODE_ENV, 'production');
assert(process.execArgv.includes('--conditions=react-server'));
assert(['pin', 'release'].includes(target));
const root = resolve(rootArg);
const pin = readFileSync(join(root, 'react.sha'), 'utf8').trim();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
if (target === 'pin') {
  for (const stamp of ['built', 'flight']) {
    assert.equal(readFileSync(join(root, '.react', stamp + '.sha'), 'utf8').trim(), pin);
  }
}
const load = createRequire(join(root, target === 'pin'
  ? '.react/source/build/node_modules/resolver.cjs' : 'harness/resolver.cjs'));
const server = 'react-server-dom-webpack/server.node';
const client = 'react-server-dom-webpack/client.node';
const { renderToPipeableStream } = load(server);
const { createFromNodeStream } = load(client);
const versions = Object.fromEntries(['react', 'react-dom', 'react-server-dom-webpack']
  .map(pkg => [pkg, load(pkg + '/package.json').version]));
if (target === 'release') assert(Object.values(versions).every(v => v === '19.3.1'));
const artifacts = Object.fromEntries([
  ...[server, client].map(entry => [entry, load.resolve(entry)]),
  ...['react-server-dom-webpack-server.node', 'react-server-dom-webpack-client.node',
    'react.react-server', 'react-dom.react-server'].map(name => {
    const matches = Object.keys(load.cache).filter(file => file.endsWith('/cjs/' + name + '.production.js'));
    assert.equal(matches.length, 1, name);
    return [name, matches[0]];
  }),
].map(([name, file]) => {
  if (target === 'pin') assert(file.startsWith(join(root, '.react/source/build/node_modules/')));
  return [name, hash(readFileSync(file))];
}));

mkdirSync(output, { recursive: true });
const wire = {};
async function roundTrip(name, input) {
  const chunks = [];
  const errors = [];
  const sink = new Writable({ write(chunk, _, done) {
    chunks.push(Buffer.from(chunk));
    done();
  } });
  const produced = finished(sink);
  renderToPipeableStream(input, {}, { onError(error) { errors.push(error); } }).pipe(sink);
  await produced;
  assert.deepEqual(errors, []);
  const bytes = Buffer.concat(chunks);
  assert(bytes.length > 0);
  writeFileSync(join(output, name + '.bin'), bytes);
  wire[name] = { bytes: bytes.length, sha256: hash(bytes) };
  const delivery = Readable.from(chunks, { objectMode: false });
  const delivered = finished(delivery);
  const model = createFromNodeStream(delivery, {
    moduleMap: {}, serverModuleMap: null, moduleLoading: null,
  });
  const [decoded] = await Promise.all([model, delivered]);
  return decoded;
}

const epoch = 1712345678901;
const d = Object.freeze(new Date(epoch));
const e = Object.freeze(new Date(epoch));
const f = Object.freeze(new Date(epoch + 1));
const shared = Object.freeze({ date: d });
const input = Object.freeze({
  first: d, second: d, equal: e, changed: f,
  array: Object.freeze([d, d, e, f]),
  left: shared, right: shared,
  p: Promise.resolve(d), q: Promise.resolve(d),
  r: Promise.resolve(e), s: Promise.resolve(f),
});
const decoded = await roundTrip('slots', input);
const keys = value => Object.keys(value);
assert.deepEqual(keys(decoded), keys(input));
assert(Array.isArray(decoded.array));
assert.deepEqual(keys(decoded.array), keys(input.array));
assert.equal(decoded.array.length, input.array.length);
assert.deepEqual(keys(decoded.left), keys(shared));
assert.strictEqual(decoded.left, decoded.right);
assert.equal(new Set([decoded.p, decoded.q, decoded.r, decoded.s]).size, 4);

async function inspect(value) {
  return {
    'first': value.first, 'second': value.second, 'equal': value.equal, 'changed': value.changed,
    'array[0]': value.array[0], 'array[1]': value.array[1],
    'array[2]': value.array[2], 'array[3]': value.array[3],
    'left.date': value.left.date, 'right.date': value.right.date,
    'p': await value.p, 'q': await value.q, 'r': await value.r, 's': await value.s,
  };
}
function observe(sites) {
  const identities = new Map();
  return Object.entries(sites).map(([site, date]) => {
    assert(date instanceof Date, site);
    if (!identities.has(date)) identities.set(date, identities.size);
    return { site, kind: 'Date', epoch: Date.prototype.getTime.call(date), alias: identities.get(date) };
  });
}
const authored = observe(await inspect(input));
const revived = observe(await inspect(decoded));
assert.deepEqual(authored.map(x => x.alias), [0, 0, 1, 2, 0, 0, 1, 2, 0, 0, 0, 0, 1, 2]);
assert.deepEqual(revived.map(x => x.alias), [0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 9, 10, 11, 12]);
assert.deepEqual(revived.map(({ alias, ...site }) => site), authored.map(({ alias, ...site }) => site));
const bareRoot = observe({ root: await roundTrip('root', d) });
assert.deepEqual(bareRoot, [{ site: 'root', kind: 'Date', epoch, alias: 0 }]);
console.log(JSON.stringify({
  node: process.version, platform: process.platform, arch: process.arch,
  mode: process.env.NODE_ENV, target, pin: target === 'pin' ? pin : null,
  versions, artifacts, wire,
  sites: authored.map(x => x.site),
  authoredKinds: authored.map(x => x.kind),
  revivedKinds: revived.map(x => x.kind),
  authoredEpochs: authored.map(x => x.epoch),
  revivedEpochs: revived.map(x => x.epoch),
  authoredAliases: authored.map(x => x.alias),
  revivedAliases: revived.map(x => x.alias),
  bareRoot,
  controls: { orderedOwnSlots: true, sharedContainer: true, distinctPromiseHandles: true },
}, null, 2));
