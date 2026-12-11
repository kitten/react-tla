// @ref LLP 0264#b2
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
const productionMessage =
  'An error occurred in the Server Components render. The specific message is omitted in ' +
  'production builds to avoid leaking sensitive details. A digest property is included on ' +
  'this error instance which may provide additional details about the nature of the error.';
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
    left: new Promise(() => {}),
    right: new Promise(() => {}),
  }, {}, {
    onError(error) {
      errors.push(error);
      return digest;
    },
  });

  request.pipe(producer);
  const root = await decoded;
  assert.equal(root.literal, literal);
  const sites = [root.child, root.left, root.right];
  assert.equal(new Set(sites).size, 3);

  const observations = [];
  function subscribe() {
    return Promise.all(sites.map((site, index) => new Promise(resolve => {
      function record(result) {
        observations[index] = result;
        resolve(result);
      }
      site.then(
        value => record({ status: 'fulfilled', value }),
        reason => record({ status: 'rejected', reason }),
      );
    })));
  }

  let results;
  if (timing === 'pending') {
    results = subscribe();
    assert.equal(observations.length, 0);
  }

  // After the root pass, service only the scalar's notification and retry.
  // Both other native Promises stay unresolved through the accepted cut.
  child.resolve(scalar);
  await Promise.resolve();
  await nextImmediate();
  assert.deepEqual(errors, []);
  if (timing === 'pending') {
    assert.deepEqual(observations, [{ status: 'fulfilled', value: scalar }]);
  }
  request.abort(reason);
  await outputEnd;
  assert(bytes > 0);
  assert(producer.writableFinished);
  assert.equal(input.writableEnded, false);
  assert.equal(input.readableEnded, false);
  assert.equal(errors.length, 1);
  assert.equal(errors[0], reason);

  function observe([success, left, right]) {
    assert.deepEqual(success, { status: 'fulfilled', value: scalar });
    for (const rejection of [left, right]) {
      assert.equal(rejection.status, 'rejected');
      assert(rejection.reason instanceof Error);
      assert.equal(rejection.reason.digest, digest);
      assert.equal(rejection.reason.message,
        mode === 'development' ? reason.message : productionMessage);
    }
    assert.equal(left.reason, right.reason);
    return { scalar: success.value, digest: left.reason.digest, message: left.reason.message };
  }

  if (timing === 'late-open') results = subscribe();
  const beforeEnd = results === undefined ? null : await results;
  const open = beforeEnd === null ? null : observe(beforeEnd);
  assert.equal(input.writableEnded, false);
  assert.equal(input.readableEnded, false);
  input.end();
  await inputEnd;
  // Fresh subscription after close checks retention, or first demand in late-closed.
  const afterEnd = await subscribe();
  const closed = observe(afterEnd);
  if (beforeEnd !== null) {
    assert.deepEqual(closed, open);
    assert.equal(afterEnd[1].reason, beforeEnd[1].reason);
  }
  assert.equal((await decoded).literal, literal);
  assert.equal(errors.length, 1);
  assert.equal(errors[0], reason);
  return { timing, bytes, wordSha256: word.digest('hex'), literal, open, closed };
}

try {
  const cases = [];
  for (const timing of ['pending', 'late-open', 'late-closed']) cases.push(await run(timing));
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
