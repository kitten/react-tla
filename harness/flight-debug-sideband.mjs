// @ref LLP 0095#b1
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough, Writable } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const [target, action] = process.argv.slice(2);
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(process.env.NODE_ENV));
const dev = process.env.NODE_ENV === 'development';
const pin = target === 'pin';
const require = pin
  ? createRequire(new URL('../.react/source/build/node_modules/react/package.json', import.meta.url))
  : createRequire(import.meta.url);
const marker = 'Flight sideband greeting';

function loadedBundles() {
  const entries = Object.keys(require.cache).flatMap((file) => {
    const match = file.match(/\/node_modules\/((?:react(?:-dom|-server-dom-webpack)?|scheduler)\/.*\.js)$/);
    return match ? [{ file: match[1], sha256: createHash('sha256').update(readFileSync(file)).digest('hex') }] : [];
  });
  return entries.sort((a, b) => a.file.localeCompare(b.file) || a.sha256.localeCompare(b.sha256));
}

if (action === 'capture') {
  const React = require('react');
  // Keep the authored server log off the capture output.
  console.log = () => {};
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const main = new PassThrough();
  const parts = [[], []];
  main.on('data', (chunk) => parts[0].push(chunk));
  const debug = new Writable({
    write(chunk, encoding, done) {
      parts[1].push(Buffer.from(chunk));
      done();
    },
  });
  const mainEnd = once(main, 'end');
  const debugEnd = once(debug, 'finish');
  function Greeting() {
    console.log(marker);
    return React.createElement('span', null, 'hello');
  }
  renderToPipeableStream(React.createElement(Greeting), {}, {
    ...(process.argv[4] === 'split' ? { debugChannel: debug } : {}),
  }).pipe(main);
  await mainEnd;
  if (dev && process.argv[4] === 'split') await debugEnd;
  process.stdout.write(JSON.stringify({
    bytes: parts.map((chunks) => Buffer.concat(chunks).toString('base64')),
    bundles: loadedBundles(),
  }));
} else {
  const React = require('react');
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  function capture(placement) {
    const result = spawnSync(process.execPath, [
      '--conditions=react-server', fileURLToPath(import.meta.url), target, 'capture', placement,
    ], { encoding: 'utf8', timeout: 10_000 });
    assert.equal(result.status, 0, result.error?.message ?? result.stderr);
    const { bytes, bundles } = JSON.parse(result.stdout);
    assert(bundles.some(({ file }) => file.startsWith('react-server-dom-webpack/cjs/')));
    return { bytes: bytes.map((entry) => Buffer.from(entry, 'base64')), bundles };
  }

  const { bytes: split, bundles: splitBundles } = capture('split');
  const { bytes: inline, bundles: inlineBundles } = capture('inline');
  assert.deepEqual(splitBundles, inlineBundles);
  assert.equal(split[1].length > 0, dev);
  assert.equal(inline[1].length, 0);

  async function replay(name, [mainBytes, debugBytes], useDebug, order, replayConsoleLogs = true) {
    const main = new PassThrough();
    const debug = new PassThrough();
    const logs = [];
    const original = console.log;
    console.log = (...args) => {
      if (args.some((arg) => typeof arg === 'string' && arg.includes(marker))) logs.push(marker);
    };
    const snapshots = [];
    let outcome = 'pending';
    let rootValue;
    try {
      const result = createFromNodeStream(main, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null }, {
        ...(useDebug ? { debugChannel: debug } : {}), replayConsoleLogs,
      });
      const listensToSide = debug.listenerCount('data') > 0;
      assert.equal(listensToSide, dev && useDebug);
      const root = Promise.resolve(result).then(
        (value) => { rootValue = value; },
        (error) => { outcome = ['error', error.message]; },
      );
      for (const step of order) {
        if (step === 'main-data') main.write(mainBytes);
        if (step === 'debug-data') debug.write(debugBytes);
        if (step === 'main-end') {
          const end = once(main, 'end');
          main.end();
          await end;
        }
        if (step === 'debug-end') {
          const end = once(debug, 'end');
          debug.resume();
          debug.end();
          await end;
        }
        await setImmediate();
        if (rootValue !== undefined && outcome === 'pending') {
          try {
            const [element] = React.Children.toArray(rootValue);
            outcome = [element.type, element.props.children];
          } catch (error) {
            if (typeof error?.then !== 'function') throw error;
          }
        }
        snapshots.push({ step, outcome, logs: logs.length });
      }
      assert.deepEqual(outcome, ['span', 'hello'], name);
      await root;
      return { name, listensToSide, snapshots };
    } finally {
      console.log = original;
      main.destroy();
      debug.destroy();
    }
  }

  const mainFirst = ['main-data', 'main-end', 'debug-data', 'debug-end'];
  const debugFirst = ['debug-data', 'debug-end', 'main-data', 'main-end'];
  const cases = [
    await replay('inline', inline, false, ['main-data', 'main-end']),
    await replay('omitted', split, false, ['main-data', 'main-end']),
    await replay('main-first', split, true, mainFirst),
    await replay('debug-first', split, true, debugFirst),
    await replay('replay-disabled', split, true, mainFirst, false),
  ];
  const [inlineCase, omitted, main, debug, disabled] = cases;
  const final = (test) => test.snapshots.at(-1);
  assert.equal(final(inlineCase).logs, Number(dev));
  assert.equal(final(omitted).logs, 0);
  assert.equal(final(main).logs, Number(dev));
  assert.equal(final(debug).logs, Number(dev));
  assert.equal(final(disabled).logs, 0);
  assert.deepEqual(disabled.snapshots.map(({ outcome }) => outcome),
    main.snapshots.map(({ outcome }) => outcome));
  assert.equal(debug.snapshots[1].outcome, 'pending');
  assert.deepEqual(main.snapshots[1].outcome, dev ? 'pending' : ['span', 'hello']);
  assert.deepEqual(main.snapshots[2].outcome, ['span', 'hello']);
  assert.equal(main.snapshots[1].logs, 0);
  assert.equal(debug.snapshots[1].logs, Number(dev));
  const flightVersion = require('react-server-dom-webpack/package.json').version;
  if (!pin) {
    assert.equal(React.version, '19.3.1');
    assert.equal(flightVersion, '19.3.1');
  }
  const clientBundles = loadedBundles();
  assert(clientBundles.some(({ file }) => file.startsWith('react-server-dom-webpack/cjs/')));
  console.log(JSON.stringify({
    target, flightVersion, reactVersion: React.version, mode: process.env.NODE_ENV, node: process.version,
    bundles: { server: splitBundles, client: clientBundles }, cases,
  }, null, 2));
}
