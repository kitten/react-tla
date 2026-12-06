// @ref LLP 0108#b8
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename } from 'node:path';
import { setImmediate as nextImmediate } from 'node:timers/promises';
import { PassThrough } from 'node:stream';

const [target] = process.argv.slice(2);
const mode = process.env.NODE_ENV;
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(mode));
const require = createRequire(target === 'pin'
  ? new URL('../.react/source/build/node_modules/react/package.json', import.meta.url)
  : import.meta.url);
const pin = 'f732f2ad70f3334c7631b4cf7da413b0471521ea';
if (target === 'pin') {
  for (const path of ['../react.sha', '../.react/flight.sha']) {
    assert.equal(readFileSync(new URL(path, import.meta.url), 'utf8').trim(), pin);
  }
}
const React = require('react');
const flightVersion = require('react-server-dom-webpack/package.json').version;
if (target === 'release') {
  assert.equal(React.version, '19.3.1');
  assert.equal(flightVersion, '19.3.1');
}
const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };
const literal = 'ordinary root';
const scalar = 42;
const digest = 'public-mixed-abort-fixture';
const watchdog = setTimeout(() => {
  console.error('Public mixed abort fixture did not finish');
  process.exit(1);
}, 10_000);

async function run(timing) {
  const producer = new PassThrough();
  const input = new PassThrough();
  // Forward every producer write unchanged. Hold back only the end signal.
  producer.pipe(input, { end: false });
  const outputEnd = once(producer, 'end');
  const decoded = createFromNodeStream(input, manifest);
  const inputEnd = once(input, 'end');
  const word = createHash('sha256');
  let bytes = 0;
  producer.on('data', piece => {
    bytes += piece.length;
    word.update(piece);
  });
  const reason = new Error('authored render abort');
  const errors = [];
  const child = Promise.withResolvers();
  const request = renderToPipeableStream({
    literal,
    child: child.promise,
    sibling: new Promise(() => {}),
  }, {}, {
    onError(error) {
      errors.push(error);
      return digest;
    },
  });

  // LLP 0108 B8 accounts for these turns using the pinned producer source.
  await Promise.resolve();
  child.resolve(scalar);
  await Promise.resolve();
  await nextImmediate();
  assert.equal(bytes, 0);
  assert.deepEqual(errors, []);
  request.abort(reason);
  assert.equal(errors.length, 1);
  assert.equal(errors[0], reason);
  assert.equal(bytes, 0);
  request.pipe(producer);

  const root = await decoded;
  await outputEnd;
  assert(bytes > 0);
  assert(producer.writableFinished);
  assert.equal(input.writableEnded, false);
  assert.equal(input.readableEnded, false);
  assert.equal(root.literal, literal);
  assert.notEqual(root.child, root.sibling);

  async function observe() {
    const [success, rejection] = await Promise.allSettled([root.child, root.sibling]);
    assert.deepEqual(success, { status: 'fulfilled', value: scalar });
    assert.equal(rejection.status, 'rejected');
    assert(rejection.reason instanceof Error);
    assert.equal(rejection.reason.digest, digest);
    if (mode === 'development') assert.equal(rejection.reason.message, reason.message);
    return { scalar: success.value, digest: rejection.reason.digest };
  }

  const open = timing === 'late-open' ? await observe() : null;
  assert.equal(input.writableEnded, false);
  assert.equal(input.readableEnded, false);
  input.end();
  await inputEnd;
  const closed = await observe();
  if (open !== null) assert.deepEqual(closed, open);
  assert.equal((await decoded).literal, literal);
  assert.equal(errors.length, 1);
  assert.equal(errors[0], reason);
  return { timing, bytes, wordSha256: word.digest('hex'), literal, open, closed };
}

try {
  const cases = [];
  for (const timing of ['late-open', 'late-closed']) cases.push(await run(timing));
  const bundles = Object.keys(require.cache)
    .filter(file => /[/]cjs[/]react-server-dom-webpack-(server|client)\.node\./.test(file))
    .sort().map(file => ({
      name: basename(file),
      sha256: createHash('sha256').update(readFileSync(file)).digest('hex'),
    }));
  assert.deepEqual(bundles.map(bundle => bundle.name), [
    `react-server-dom-webpack-client.node.${mode}.js`,
    `react-server-dom-webpack-server.node.${mode}.js`,
  ]);
  console.log(JSON.stringify({
    target, mode, pin: target === 'pin' ? pin : undefined, node: process.version,
    react: React.version, flightVersion, bundles, cases,
  }, null, 2));
} finally {
  clearTimeout(watchdog);
}
