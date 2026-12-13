import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0244#b1
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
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

const [artifacts, profile] = process.argv.slice(2);
assert(artifacts && process.env.NODE_ENV === 'development',
  'usage: pnpm flight split-joint-source --mode development -- <stamped-.react-dir>');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
assert.equal(readFileSync(resolve(artifacts, 'flight.sha'), 'utf8').trim(), pin);
const require = createRequire(resolve(artifacts, 'source/build/node_modules/react/package.json'));
const React = require('react');
const marker = 'split joint service';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
function bundle(role) {
  const name = `react-server-dom-webpack-${role}.node.development.js`;
  const path = Object.keys(require.cache).find(path => path.endsWith('/cjs/' + name));
  assert(path, name);
  return { name, sha256: digest(readFileSync(path)) };
}

async function capture(profile) {
  console.log = () => {};
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const ledger = React.createBitLedger();
  const ordinary = Promise.withResolvers();
  const ordinaryFlushed = Promise.withResolvers();
  async function* sequence() {
    await ordinaryFlushed.promise;
    yield 'item';
    return 'return';
  }
  function Greeting() {
    if (profile === 'write') React.addToLedger(ledger);
    console.log(marker, new Uint8Array(0));
    return React.createElement('span', { ordinary: ordinary.promise, sequence: sequence() }, 'hello');
  }
  const { data, ledgers: [total] } = React.captureLedgers(React.createElement(Greeting), [ledger]);
  const parts = { main: [], debug: [] };
  const ends = [];
  function sink(channel) {
    return new Writable({
      write(chunk, _, done) {
        parts[channel].push(Buffer.from(chunk));
        if (channel === 'main' && Buffer.concat(parts.main).includes('{"value":"ordinary"}\n')) {
          ordinaryFlushed.resolve();
        }
        done();
      },
      final(done) { ends.push(channel); done(); },
    });
  }
  const main = sink('main');
  const debug = sink('debug');
  const completion = Promise.all([finished(main), finished(debug)]);
  renderToPipeableStream({ data, total }, {}, {
    debugChannel: debug, filterStackFrame: url => url === import.meta.url,
    onError(error) { throw error; },
  }).pipe(main);
  await setImmediate();
  ordinary.resolve({ value: 'ordinary' });
  await completion;
  return {
    words: Object.fromEntries(Object.entries(parts).map(([name, chunks]) =>
      [name, Buffer.concat(chunks).toString('base64')])),
    ends, server: bundle('server'),
  };
}

if (profile) {
  assert(['empty', 'write'].includes(profile));
  process.stdout.write(JSON.stringify(await capture(profile)));
}

function cuts(words, written) {
  const main = Buffer.from(words.main, 'base64');
  const debug = Buffer.from(words.debug, 'base64');
  const [kind, declaration, parent, capture, ...models] = main.toString().trimEnd().split('\n');
  const [, type] = /^([0-9a-f]+):K0$/.exec(kind);
  const [, total] = /^([0-9a-f]+):Y[0-9a-f]+$/.exec(declaration);
  assert.equal(declaration, `${total}:Y${type}`);
  assert.equal(parent, '0:Q[null,[]]');
  const [, unit] = /^([0-9a-f]+):Q/.exec(capture);
  assert.equal(capture, `${unit}:Q["0",["${total}"]]`);
  if (written) assert.equal(models.shift(), `${unit}:Z["${type}",1]`);
  const [refs, attachment, start, host, root, ordinary, item, terminal] = models;
  assert.equal(models.length, 8);
  const [, owner] = /^[0-9a-f]+:D"\$([0-9a-f]+)"$/.exec(attachment);
  assert.equal(attachment, `${unit}:D"$${owner}"`);
  const [, iterator] = /^([0-9a-f]+):x$/.exec(start);
  assert(host.startsWith(unit + ':'));
  const [tag, name, key, props, ownerRef, stack, validated] = JSON.parse(host.slice(unit.length + 1));
  const [, promise] = /^\$@([0-9a-f]+)$/.exec(props.ordinary);
  assert.deepEqual([tag, name, key, props, ownerRef, validated],
    ['$', 'span', null, { ordinary: '$@' + promise, sequence: '$' + iterator, children: 'hello' }, '$' + owner, 1]);
  const stackId = stack.slice(1);
  assert.equal(refs, `${unit}:F["${owner}","${stackId}"]`);
  assert.deepEqual(JSON.parse(root.slice(2)), { data: '$' + unit, total: '$y' + total });
  assert(root.startsWith('0:'));
  assert.equal(ordinary, `${promise}:{"value":"ordinary"}`);
  const [, result] = new RegExp(`^${iterator}:T4,item([0-9a-f]+):"return"$`).exec(item);
  assert.equal(terminal, `${iterator}:C"$${result}"`);

  const [origin, ownerRow, consoleStack, frameAlias, replay, hostStack, tail] = debug.toString().split('\n');
  assert.equal(tail, '');
  assert(Number.isFinite(Number(/^:N(.+)$/.exec(origin)[1])));
  assert(ownerRow.startsWith(owner + ':'));
  assert.equal(JSON.parse(ownerRow.slice(owner.length + 1)).name, 'Greeting');
  const [, consoleId] = /^([0-9a-f]+):\[/.exec(consoleStack);
  assert.equal(JSON.parse(consoleStack.slice(consoleId.length + 1))[0][0], 'Greeting');
  const [, frame, alias, target] = /^([0-9a-f]+):o0,([0-9a-f]+):"\$([0-9a-f]+)"$/.exec(frameAlias);
  assert.equal(frame, target);
  assert.equal(replay, `:W["log","$${consoleId}","$${owner}","Server","${marker}","$${alias}"]`);
  assert(hostStack.startsWith(stackId + ':'));
  assert.equal(JSON.parse(hostStack.slice(stackId.length + 1))[0][0], 'Greeting');
  const ids = ['0', type, total, unit, owner, stackId, promise, iterator, result, consoleId, frame, alias];
  assert.equal(new Set(ids).size, ids.length);

  function partition(word, suffixes) {
    const first = word.length - suffixes.reduce((sum, part) => sum + part.length, 0);
    const parts = [word.subarray(0, first), ...suffixes];
    assert.deepEqual(Buffer.concat(parts), word);
    return parts;
  }
  return {
    main: partition(main, [ordinary + '\n', `${iterator}:T4,it`, 'em', `${result}:"return"\n`, terminal + '\n'].map(s => Buffer.from(s))),
    debug: partition(debug, [frameAlias.split(',')[1] + '\n', replay + '\n', hostStack + '\n'].map(s => Buffer.from(s))),
  };
}

function* schedules(main, debug, prefix = []) {
  if (main === 0 && debug === 0) yield prefix;
  if (main > 0) yield* schedules(main - 1, debug, [...prefix, 'main']);
  if (debug > 0) yield* schedules(main, debug - 1, [...prefix, 'debug']);
}

function observe(thenable) {
  const state = { ready: false, value: undefined };
  thenable.then(value => { state.ready = true; state.value = value; }, error => { state.error = error; });
  return state;
}

async function decode(createFromNodeStream, parts, order, replay, written, late = false) {
  const inputs = { main: new PassThrough(), debug: new PassThrough() };
  const logs = [];
  const original = console.log;
  console.log = (...args) => {
    if (args.some(arg => typeof arg === 'string' && arg.endsWith(marker))) logs.push(args);
  };
  try {
    const root = observe(createFromNodeStream(inputs.main,
      { moduleMap: {}, serverModuleMap: {}, moduleLoading: null },
      { debugChannel: inputs.debug, replayConsoleLogs: replay }));
    let ordinary, item, terminal, surplus, total, reservedSurplus;
    const delivered = { main: 0, debug: 0 };

    async function check() {
      const { main, debug } = delivered;
      const itemComplete = main >= 4;
      const sequenceClosed = main >= parts.main.length;
      const mainEnded = main > parts.main.length;
      assert.ifError(root.error);
      assert.equal(logs.length, Number(replay && debug >= 3));
      if (logs.length) {
        assert(logs[0].at(-1) instanceof Uint8Array);
        assert.equal(logs[0].at(-1).length, 0);
      }
      let host;
      if (root.ready) {
        try {
          React.Children.forEach(root.value.data, element => { host = element; });
        } catch (error) {
          assert.equal(typeof error?.then, 'function');
        }
      }
      assert.equal(Boolean(host), main >= 1 && debug >= 4, 'host traversal');
      if (!host) return;
      assert.deepEqual([host.type, host.key, host.props.children], ['span', null, 'hello']);
      if (!ordinary) {
        ordinary = observe(host.props.ordinary);
        total = observe(root.value.total);
        const iterator = host.props.sequence[Symbol.asyncIterator]();
        item = observe(iterator.next());
        terminal = observe(iterator.next());
        reservedSurplus = !sequenceClosed;
        surplus = observe(iterator.next());
      }
      await setImmediate();
      for (const [state, ready, value] of [
        [ordinary, main >= 2, { value: 'ordinary' }],
        [item, itemComplete, { done: false, value: 'item' }],
        [terminal, sequenceClosed, { done: true, value: 'return' }],
        [surplus, sequenceClosed, reservedSurplus ? { done: true } : { done: true, value: undefined }],
        [total, mainEnded, written],
      ]) {
        assert.ifError(state.error);
        assert.equal(state.ready, ready, JSON.stringify({ main, debug, value, order, replay }));
        if (ready) assert.deepEqual(state.value, value);
      }
    }

    for (const channel of order) {
      const part = parts[channel][delivered[channel]++];
      if (part) inputs[channel].write(part);
      else {
        const end = once(inputs[channel], 'end');
        inputs[channel].end();
        await end;
      }
      await setImmediate();
      if (!late) await check();
    }
    assert.deepEqual(delivered, { main: parts.main.length + 1, debug: parts.debug.length + 1 });
    await check();
  } finally {
    console.log = original;
    inputs.main.destroy();
    inputs.debug.destroy();
  }
}

if (!profile) {
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const evidence = [];
  for (const author of ['empty', 'write']) {
    const capture = JSON.parse(execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, author], { encoding: 'utf8', timeout: 15000 }));
    assert.deepEqual(capture.ends, ['debug', 'main']);
    const parts = cuts(capture.words, author === 'write');
    let deliveries = 0;
    for (const replay of [false, true]) {
      for (const order of schedules(parts.main.length + 1, parts.debug.length + 1)) {
        await decode(createFromNodeStream, parts, order, replay, author === 'write');
        deliveries++;
      }
      for (const first of ['main', 'debug']) {
        const other = first === 'main' ? 'debug' : 'main';
        const order = [first, other].flatMap(channel => Array(parts[channel].length + 1).fill(channel));
        await decode(createFromNodeStream, parts, order, replay, author === 'write', true);
        deliveries++;
      }
    }
    evidence.push({ author, deliveries, server: capture.server, ends: capture.ends,
      endpoints: Object.fromEntries(Object.entries(parts).map(([channel, segments]) => {
        const word = Buffer.concat(segments);
        return [channel, { bytes: word.length, sha256: digest(word), cuts: segments.map(s => s.length) }];
      })),
    });
  }
  console.log(JSON.stringify({ pin, node: process.version, client: bundle('client'), evidence }, null, 2));
}
