import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';

const [target, artifactCheckout] = process.argv.slice(2);
assert(['pin', 'release'].includes(target) && artifactCheckout,
  'usage: check-flight-action-result.mjs <pin|release> <artifact checkout>');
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

const { renderToPipeableStream } = load(binding + '/server.node');
const { createFromNodeStream } = load(binding + '/client.node');
const sha256 = data => createHash('sha256').update(data).digest('hex');
const artifacts = ['react.react-server', 'react-dom.react-server',
  binding + '-server.node', binding + '-client.node'].map(name => {
  const suffix = `/cjs/${name}.${process.env.NODE_ENV}.js`;
  const files = Object.keys(load.cache).filter(path => path.endsWith(suffix));
  assert.equal(files.length, 1, name);
  assert(files[0].startsWith(bundleRoot + '/'), files[0]);
  return { name, sha256: sha256(readFileSync(files[0])) };
});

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
