import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0251#b1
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

const [artifacts, channel, payload, bit] = process.argv.slice(2);
assert(artifacts && process.env.NODE_ENV === 'development');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['flight.sha', 'built.sha']) {
  assert.equal(readFileSync(resolve(artifacts, stamp), 'utf8').trim(), pin);
}
assert.equal(execFileSync('git', ['-C', resolve(artifacts, 'source'), 'rev-parse', 'HEAD'],
  { encoding: 'utf8', timeout: 3000 }).trim(), pin);
const require = createRequire(resolve(artifacts, 'source/build/node_modules/react/package.json'));
const React = require('react');
const marker = 'joint metadata ledger marker';
const hostWord = 'hello';
const resultWord = 'done';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function bundle(role) {
  const suffix = `/react-server-dom-webpack-${role}.node.development.js`;
  const file = Object.keys(require.cache).find(path => path.endsWith(suffix));
  assert(file, suffix);
  return hash(readFileSync(file));
}

async function capture() {
  console.log = () => {};
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const ledger = React.createBitLedger();
  const pending = Promise.withResolvers();
  const { data, ledgers: [total] } = React.captureLedgers(pending.promise, [ledger]);
  function Owner() {
    console.log(marker, new Uint8Array(payload === 'empty' ? [] : [65, 66]));
    return React.createElement('span', null, hostWord);
  }
  function Value() {
    if (bit === '1') React.addToLedger(ledger);
    return resultWord;
  }
  const rootWritten = Promise.withResolvers();
  const parts = { main: [], debug: [] };
  const ends = [];
  function sink(name) {
    return new Writable({
      write(bytes, _, done) {
        parts[name].push(Buffer.from(bytes));
        if (name === 'main' && bytes.includes(Buffer.from('\n0:{'))) rootWritten.resolve();
        done();
      },
      final(done) { ends.push(name); done(); },
    });
  }
  const main = sink('main');
  const debug = channel === 'split' ? sink('debug') : undefined;
  const completion = Promise.all([finished(main), ...(debug ? [finished(debug)] : [])]);
  renderToPipeableStream({ ui: React.createElement(Owner), p: pending.promise, data, total }, {}, {
    debugChannel: debug,
    filterStackFrame: () => false,
    onError(error) { throw error; },
  }).pipe(main);
  await rootWritten.promise;
  pending.resolve(React.createElement(Value));
  await completion;
  process.stdout.write(JSON.stringify({
    ends, server: bundle('server'),
    words: Object.fromEntries(Object.entries(parts).map(([name, chunks]) => [name, Buffer.concat(chunks).toString('base64')])),
  }));
}

// The inventory follows the fixed authored traversal, including the private
// binary definition at 5 and its consuming alias at 4.
function inventory(split, empty, write) {
  const owner = '2:{"name":"Owner","key":null,"env":"Server","stack":[],"props":{}}\n';
  const value = 'b:{"name":"Value","key":null,"env":"Server","stack":[],"props":{}}\n';
  const start = ['8:K0\n', '9:Y8\n', '0:Q[null,[]]\n', '1:Q["0",[]]\n',
    '1:F["2","6"]\n', 'a:Q["0",["9"]]\n', 'a:F["7"]\n'];
  const diagnostic = [owner, '3:[]\n', empty ? '5:o0,' : '5:o2,AB', '4:"$5"\n',
    ':W' + JSON.stringify(['log', '$3', '$2', 'Server', marker, '$4']) + '\n', '6:[]\n'];
  const root = ['1:D"$2"\n', '1:["$","span",null,{"children":"hello"},"$2","$6",1]\n',
    '0:{"ui":"$1","p":"$@7","data":"$@7","total":"$y9"}\n'];
  const entry = write ? ['7:Q["0",[]]\n', '7:Z["8",1]\n'] : [];
  const result = ['7:D"$b"\n', '7:"done"\n'];
  return split
    ? { main: [...start, ...root, ...entry, ...result], debug: ['origin', ...diagnostic, value] }
    : { main: ['origin', ...start, ...diagnostic, ...root, ...entry, value, ...result], debug: [] };
}

const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };

async function replay(createFromNodeStream, rows, replayConsoleLogs, order, bytewise, late, bit, empty) {
  const main = new PassThrough();
  const debug = rows.debug.length ? new PassThrough() : undefined;
  const streams = { main, debug };
  const original = console.log;
  const logs = [];
  console.log = (...args) => { if (args.some(arg => typeof arg === 'string' && arg.endsWith(marker))) logs.push(args); };
  let rootValue, result, total, failure;
  let mainEnded = false;

  const root = createFromNodeStream(main, manifest, { debugChannel: debug, replayConsoleLogs });
  function demand() {
    root.then(value => {
      rootValue = value;
      assert.equal(value.p, value.data);
      assert.notEqual(value.p, value.total);
      value.p.then(value => { result = value; }, error => { failure = error; });
      value.total.then(value => { total = value; }, error => { failure = error; });
    }, error => { failure = error; });
  }
  function host() {
    if (!rootValue) return;
    try {
      let value;
      React.Children.forEach(rootValue.ui, element => {
        assert.equal(element._owner.name, 'Owner');
        value = [element.type, element.key, element.props.children];
      });
      return value;
    } catch (reason) {
      if (typeof reason?.then !== 'function') throw reason;
    }
  }
  async function send(name, bytes) {
    if (bytewise) for (const byte of bytes) streams[name].write(Buffer.from([byte]));
    else streams[name].write(bytes);
    await setImmediate();
    assert.ifError(failure);
  }
  async function end(name) {
    const ended = once(streams[name], 'end');
    streams[name].end();
    if (name === 'main') mainEnded = true;
    await ended;
    await setImmediate();
    assert.ifError(failure);
  }
  try {
    if (!late) demand();
    const channels = debug ? (order === 'debug-first' ? ['debug', 'main'] : ['main', 'debug']) : ['main'];
    for (const name of channels) {
      for (const row of rows[name]) {
        await send(name, row);
        if (row.toString().startsWith('5:o')) assert.equal(logs.length, 0, 'view alone does not replay');
        if (row.toString().startsWith(':W')) {
          assert.equal(logs.length, Number(replayConsoleLogs), 'W replays with its argument installed');
          assert.equal(host(), undefined, 'W precedes the host stack');
        }
        if (debug && order === 'main-first' && !late && row.toString() === '6:[]\n') {
          assert.deepEqual(host(), ['span', null, hostWord]);
          assert.equal(total, bit, 'late total demand sees the closed main ledger');
          assert.equal(result, undefined, 'result waits for its own metadata');
        }
        if (!mainEnded) assert.equal(total, undefined, 'total before main EOF');
      }
      if (name === channels[0] && debug && !late) {
        assert.equal(host(), undefined, 'host needs both endpoints');
        assert.equal(logs.length, Number(replayConsoleLogs && name === 'debug'));
      }
      if (order !== 'both-words') {
        await end(name);
        if (name === 'main' && debug && !late && order === 'main-first') {
          assert.equal(total, undefined, 'the blocked root has not exposed the total handle');
          assert.equal(host(), undefined);
        }
      }
    }
    if (order === 'both-words') {
      if (!late) {
        assert.deepEqual(host(), ['span', null, hostWord]);
        assert.equal(result, resultWord);
      }
      if (debug) await end('debug');
      assert.equal(total, undefined, 'debug EOF cannot settle a total');
      await end('main');
    }
    if (late) demand();
    await setImmediate();
    assert.ifError(failure);
    assert.deepEqual(host(), ['span', null, hostWord]);
    assert.equal(result, resultWord);
    assert.equal(total, bit);
    assert.equal(await root, rootValue);
    assert.equal(await rootValue.data, resultWord);
    assert.equal(logs.length, Number(replayConsoleLogs));
    if (replayConsoleLogs) {
      assert(logs[0].at(-1) instanceof Uint8Array);
      assert.deepEqual([...logs[0].at(-1)], empty ? [] : [65, 66]);
    }
  } finally {
    console.log = original;
    main.destroy();
    debug?.destroy();
  }
}

if (channel) {
  await capture();
} else {
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const captures = [];
  for (const channel of ['inline', 'split']) for (const payload of ['empty', 'nonempty']) for (const bit of [false, true]) {
    const { words, ends, server } = JSON.parse(execFileSync(process.execPath, [
      '--conditions=react-server', fileURLToPath(import.meta.url), artifacts, channel, payload, String(+bit),
    ], { encoding: 'utf8', timeout: 10000 }));
    const split = channel === 'split';
    const empty = payload === 'empty';
    assert.deepEqual(ends, split ? ['debug', 'main'] : ['main']);
    const rows = inventory(split, empty, bit);
    const lengths = {};
    for (const name of ['main', 'debug']) {
      const bytes = Buffer.from(words[name], 'base64');
      if (rows[name][0] === 'origin') {
        const origin = bytes.subarray(0, bytes.indexOf(10) + 1).toString();
        assert.match(origin, /^:N\d+(\.\d+)?\n$/);
        rows[name][0] = origin;
      }
      assert.deepEqual(bytes, Buffer.from(rows[name].join('')), name + ' inventory');
      lengths[name] = bytes.length;
      rows[name] = rows[name].map(row => Buffer.from(row));
    }
    let cases = 0;
    for (const replayLogs of [false, true]) for (const bytewise of [false, true]) for (const late of [false, true]) {
      for (const order of split ? ['main-first', 'debug-first', 'both-words'] : ['both-words']) {
        await replay(createFromNodeStream, rows, replayLogs, order, bytewise, late, bit, empty);
        cases++;
      }
    }
    captures.push({ channel, payload, bit, cases, lengths, server });
  }
  console.log(JSON.stringify({ pin, node: process.version, client: bundle('client'), captures }, null, 2));
}
