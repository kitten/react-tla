import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0239#b1
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

requireFlightRunner(import.meta.url);

const [artifacts, capture] = process.argv.slice(2);
assert(artifacts && process.env.NODE_ENV === 'development',
  'usage: pnpm flight complete-endpoints-source --mode development -- <stamped-.react-dir>');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
assert.equal(readFileSync(resolve(artifacts, 'flight.sha'), 'utf8').trim(), pin);
const require = createRequire(resolve(artifacts, 'source/build/node_modules/react/package.json'));
const React = require('react');
const marker = 'complete endpoint greeting';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function bundle(role) {
  const name = `react-server-dom-webpack/cjs/react-server-dom-webpack-${role}.node.development.js`;
  const file = Object.keys(require.cache).find(path => path.endsWith('/' + name));
  assert(file, name);
  return { name, sha256: hash(readFileSync(file)) };
}

if (capture) {
  assert(['scalar', 'empty'].includes(capture));
  console.log = () => {};
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  function Greeting() {
    console.log(marker, ...(capture === 'empty' ? [new Uint8Array(0)] : []));
    return React.createElement('span', null, 'hello');
  }
  const parts = { main: [], debug: [] };
  const end = [];
  function sink(channel) {
    return new Writable({
      write(chunk, _, done) { parts[channel].push(Buffer.from(chunk)); done(); },
      final(done) { end.push(channel); done(); },
    });
  }
  const main = sink('main');
  const debug = sink('debug');
  const completion = Promise.all([finished(main), finished(debug)]);
  renderToPipeableStream(React.createElement(Greeting), {}, {
    debugChannel: debug, filterStackFrame: url => url === import.meta.url, onError(error) { throw error; },
  }).pipe(main);
  await completion;
  process.stdout.write(JSON.stringify({
    words: Object.fromEntries(Object.entries(parts).map(([c, chunks]) => [c, Buffer.concat(chunks).toString('base64')])),
    end, server: bundle('server'),
  }));
} else {
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };
  const projection = ['span', null, 'hello'];
  const evidence = [];
  for (const profile of ['scalar', 'empty']) {
    const child = spawnSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, profile], { encoding: 'utf8', timeout: 15_000 });
    assert.equal(child.status, 0, child.error?.message ?? child.stderr);
    const { words, end, server } = JSON.parse(child.stdout);
    assert.deepEqual(end, ['debug', 'main'], 'producer finalization');
    const main = Buffer.from(words.main, 'base64');
    const debug = Buffer.from(words.debug, 'base64');
    const [attachment, root, mainTail] = main.toString().split('\n');
    assert.equal(mainTail, '');
    const [, owner] = /^0:D"\$([0-9a-f]+)"$/.exec(attachment);
    assert(root.startsWith('0:'));
    const [tag, type, key, props, rootOwner, stack] = JSON.parse(root.slice(2));
    assert.deepEqual([tag, type, key, props, rootOwner], ['$', 'span', null, { children: 'hello' }, '$' + owner]);

    // This recognizer admits only the exact positive capture, not other wire shapes.
    const [origin, ownerRow, consoleStack, ...tail] = debug.toString().split('\n');
    assert(Number.isFinite(Number(origin.match(/^:N(.+)$/)?.[1])));
    assert(ownerRow.startsWith(owner + ':'));
    assert.equal(JSON.parse(ownerRow.slice(owner.length + 1)).name, 'Greeting');
    const [, c] = /^([0-9a-f]+):\[.*\]$/.exec(consoleStack);
    const [w, hostStack, debugTail] = tail.slice(profile === 'empty' ? 1 : 0);
    assert.equal(tail.length, profile === 'empty' ? 4 : 3);
    assert.equal(debugTail, '');
    assert(hostStack.startsWith(stack.slice(1) + ':'));
    assert.equal(JSON.parse(hostStack.slice(stack.length))[0][0], 'Greeting');
    assert(w.startsWith(':W'));
    const log = JSON.parse(w.slice(2));
    assert.deepEqual(log.slice(0, 5), ['log', '$' + c, '$' + owner, 'Server', marker]);
    assert.equal(new Set([owner, c, stack.slice(1)]).size, 3);
    let afterComma;
    if (profile === 'empty') {
      afterComma = Buffer.byteLength([origin, ownerRow, consoleStack, ''].join('\n') + tail[0].split(',')[0] + ',');
      const [, b, a, alias] = /^([0-9a-f]+):o0,([0-9a-f]+):"\$([0-9a-f]+)"$/.exec(tail[0]);
      assert.equal(alias, b);
      assert.deepEqual(log.slice(5), ['$' + a]);
      assert.equal(new Set([owner, c, stack.slice(1), a, b]).size, 5);
    } else assert.equal(log.length, 5);

    const beforeStack = debug.length - Buffer.byteLength(hostStack + '\n');
    const cases = [];
    for (const replay of [false, true]) for (const order of ['main-first', 'debug-first', 'late-read']) {
      const inputs = { main: new PassThrough(), debug: new PassThrough() };
      const logs = [];
      const original = console.log;
      console.log = (...args) => {
        if (args.some(arg => typeof arg === 'string' && arg.endsWith(marker))) logs.push(args);
      };
      try {
        const root = createFromNodeStream(inputs.main, manifest, { debugChannel: inputs.debug, replayConsoleLogs: replay });
        let raw;
        let error;
        root.then(value => { raw = value; }, reason => { error = reason; });
        const pushed = { main: [], debug: [] };
        const actions = [];
        const read = () => {
          assert.ifError(error);
          if (raw === undefined) return null;
          try {
            const elements = [];
            React.Children.forEach(raw, element => elements.push(element));
            assert.equal(elements.length, 1);
            const [el] = elements;
            return [el.type, el.key, el.props.children];
          } catch (reason) {
            if (typeof reason?.then !== 'function') throw reason;
            return null;
          }
        };
        async function send(channel, bytes) {
          pushed[channel].push(bytes);
          inputs[channel].write(bytes);
          actions.push([channel, bytes.length]);
          await setImmediate();
        }
        async function eof(channel) {
          const ended = once(inputs[channel], 'end');
          inputs[channel].end();
          await ended;
          actions.push([channel, 'EOF']);
        }
        if (order === 'debug-first') {
          await send('debug', debug);
          await eof('debug');
          assert.equal(read(), null);
          assert.equal(logs.length, Number(replay));
          await send('main', main);
        } else {
          await send('main', main);
          if (order === 'main-first') await eof('main');
          assert.equal(read(), null);
          assert.equal(logs.length, 0);
          let start = 0;
          if (order === 'late-read' && afterComma !== undefined) {
            await send('debug', debug.subarray(0, afterComma));
            assert.equal(read(), null);
            assert.equal(logs.length, 0);
            start = afterComma;
          }
          await send('debug', debug.subarray(start, beforeStack));
          assert.equal(read(), null, 'W does not supply host stack');
          assert.equal(logs.length, Number(replay), 'W before host stack');
          await send('debug', debug.subarray(beforeStack));
        }
        if (order !== 'late-read') assert.deepEqual(read(), projection, 'read before second EOF');
        if (!inputs.main.readableEnded) await eof('main');
        if (!inputs.debug.readableEnded) await eof('debug');
        assert.deepEqual(read(), projection, 'read after both EOFs');
        assert.deepEqual(Buffer.concat(pushed.main), main);
        assert.deepEqual(Buffer.concat(pushed.debug), debug);
        assert.equal(logs.length, Number(replay));
        if (replay && profile === 'empty') {
          const view = logs[0].at(-1);
          assert(view instanceof Uint8Array);
          assert.equal(view.length, 0);
        }
        cases.push({ order, replay, actions, projection, logs: logs.length });
      } finally {
        console.log = original;
        inputs.main.destroy();
        inputs.debug.destroy();
      }
    }
    evidence.push({ profile, server, end, words: [main, debug].map(bytes => ({ bytes: bytes.length, sha256: hash(bytes) })), cases });
  }
  console.log(JSON.stringify({ pin, node: process.version, client: bundle('client'), evidence }, null, 2));
}
