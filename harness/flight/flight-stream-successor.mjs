// @ref LLP 0102#b8
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { PassThrough, Writable } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import {
  assertFlightStamps, readFlightPin, harnessFlightRequire, loadHarnessReact, sha256 as hash, webpackBundleEntries,
} from '../../src/flight/shared/node-artifacts.mjs';

const [target, order] = process.argv.slice(2);
const pin = target === 'pin' ? readFlightPin() : undefined;
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(process.env.NODE_ENV));
const require = harnessFlightRequire(target, import.meta.url);
const React = loadHarnessReact(target, require);
if (target === 'pin') assertFlightStamps(pin, [
  new URL('../../.react/built.sha', import.meta.url),
  new URL('../../.react/flight.sha', import.meta.url),
]);
const bundles = () => webpackBundleEntries(require).sort();

const orders = { first: [0, 'direct', 1], second: [1, 'direct', 0], paid: [0, 1, 'direct'] };
const names = ['first', 'second'];
const type = n => 'application/x-successor-' + names[n];
const contents = n => 'payload ' + names[n];
const direct = 'independent-direct-✓';
function rowsOf(wire) {
  const rows = [];
  for (let start = 0; start < wire.length;) {
    const colon = wire.indexOf(58, start);
    if (colon < 0 || colon + 1 === wire.length) break;
    const id = wire.toString('ascii', start, colon);
    assert.match(id, /^[0-9a-f]*$/);
    const tag = String.fromCharCode(wire[colon + 1]);
    let begin = colon + 1, end;
    if ('TAOoUSsLlGgMmV'.includes(tag)) {
      const comma = wire.indexOf(44, colon + 2);
      if (comma < 0) break;
      end = (begin = comma + 1) + parseInt(wire.toString('ascii', colon + 2, comma), 16);
    } else {
      const newline = wire.indexOf(10, begin);
      if (newline < 0) break;
      end = newline + 1;
    }
    if (end > wire.length) break;
    assert(end > start);
    rows.push({ start, end, id, tag });
    start = end;
  }
  return rows;
}

const payload = (wire, row) => wire.toString('utf8', wire.indexOf(58, row.start) + 1, row.end - 1);
function sites(wire, rows) {
  const root = rows.find(row => row.id === '0' && row.tag === '{');
  const id = root && JSON.parse(payload(wire, root)).sequence.slice(1);
  const items = rows.filter(row => row.id === id && row.tag === '{');
  const writers = items.map(item => {
    const blob = JSON.parse(payload(wire, item)).blob;
    assert(blob.startsWith('$B'));
    return rows.find(row => row.id === blob.slice(2) && row.tag === '[');
  });
  return { root, items, writers, direct: rows.find(row => row.id === id && row.tag === 'T'),
    close: rows.find(row => row.id === id && row.tag === 'C') };
}

if (order) {
  const steps = orders[order];
  assert(steps);
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const gates = names.map(() => Promise.withResolvers());
  // Delay native Blob reads without changing the Blob's type, bytes or chunk boundaries.
  class DeferredBlob extends Blob {
    constructor(n) {
      super([contents(n)], { type: type(n) });
      this.ready = gates[n].promise;
    }
    stream() {
      const reader = super.stream().getReader();
      const ready = this.ready;
      return new ReadableStream({
        async pull(controller) {
          await ready;
          const { done, value } = await reader.read();
          if (done) controller.close();
          else controller.enqueue(value);
        },
      });
    }
  }
  let controller;
  const sequence = new ReadableStream({ start(c) { controller = c; } });
  for (const n of [0, 1]) controller.enqueue({ name: names[n], blob: new DeferredBlob(n) });
  const writes = [];
  let outstanding, next = 0, closed = false;
  function advance() {
    const wire = Buffer.concat(writes);
    const s = sites(wire, rowsOf(wire));
    if (s.items.length !== 2 || closed) return;
    if (outstanding !== undefined && !(outstanding === 'direct' ? s.direct : s.writers[outstanding])) return;
    outstanding = steps[next++];
    if (outstanding === undefined) {
      closed = true;
      controller.close();
    } else if (outstanding === 'direct') controller.enqueue(direct);
    else gates[outstanding].resolve();
  }
  const sink = new Writable({
    write(buffer, encoding, callback) {
      writes.push(Buffer.from(buffer));
      setImmediate().then(() => {
        advance();
        callback();
      });
    },
  });
  const finish = once(sink, 'finish');
  renderToPipeableStream({ sequence }, {}, { onError(error) { throw error; } }).pipe(sink);
  await finish;
  assert(closed);
  console.log(JSON.stringify({ writes: writes.map(write => write.toString('base64')), bundles: bundles() }));
} else {
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const authored = names.map((name, n) => ({ name, type: type(n), text: contents(n) })).concat(direct);
  async function observe(value) {
    if (typeof value === 'string') return value;
    assert.equal(Object.getPrototypeOf(value.blob), Blob.prototype);
    return { name: value.name, type: value.blob.type, text: await value.blob.text() };
  }
  const captures = [];
  for (const [label, steps] of Object.entries(orders)) {
    const proc = spawnSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), target, label], { encoding: 'utf8', timeout: 10000 });
    assert.equal(proc.status, 0, proc.error?.message ?? proc.stderr);
    const capture = JSON.parse(proc.stdout);
    const writes = capture.writes.map(write => Buffer.from(write, 'base64'));
    const wire = Buffer.concat(writes);
    const rows = rowsOf(wire);
    assert.equal(rows.at(-1).end, wire.length);
    const s = sites(wire, rows);
    assert.equal(s.items.length, 2);
    const [, second] = s.items;
    let offset = second.end;
    for (const step of steps) {
      const row = step === 'direct' ? s.direct : s.writers[step];
      assert(offset <= row.start);
      offset = row.end;
    }
    assert(offset <= s.close.start);
    // Check each prefix before the next write can hide an early or late effect.
    const prefixes = {
      first: [['first'], ['first', direct], ['first', direct, 'second']],
      second: [[], [], ['first', 'second', direct]],
      paid: [['first'], ['first', 'second'], ['first', 'second', direct]],
    }[label];
    const liveCuts = [s.root, ...s.items,
      ...steps.map(step => step === 'direct' ? s.direct : s.writers[step]), s.close];
    const expected = [[], [], [], ...prefixes, [...prefixes[2], 'done']]
      .map((seen, index) => ({ cut: liveCuts[index].end, seen }));
    const replays = [];
    for (const partition of ['writes', 'bytes', 'rows']) {
      for (const demand of ['live', 'retained']) {
        const input = new PassThrough();
        const ended = once(input, 'end');
        const root = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
        const cuts = new Set();
        let offset = 0;
        if (partition === 'writes') for (const write of writes) cuts.add(offset += write.length);
        if (partition === 'bytes') for (let i = 1; i <= wire.length; i++) cuts.add(i);
        if (partition === 'rows') for (const row of rows) cuts.add(row.end);
        const seen = [];
        let reads;
        function start(sequence) {
          const reader = sequence.getReader();
          reads = Array.from({ length: 4 }, () => reader.read().then(result => {
            seen.push(result.done ? 'done' : result.value.name ?? result.value);
            return result;
          }));
        }
        const checkpoints = [s.root, ...s.items, ...s.writers, s.direct, s.close].map(row => row.end);
        if (demand === 'live') for (const cut of checkpoints) cuts.add(cut);
        const observations = [];
        offset = 0;
        for (const cut of [...cuts].sort((a, b) => a - b)) {
          input.write(Buffer.from(wire.subarray(offset, cut)));
          offset = cut;
          if (demand === 'live' && cut === s.root.end) start((await root).sequence);
          if (demand === 'live' && checkpoints.includes(cut)) {
            await setImmediate();
            observations.push({ cut, seen: [...seen] });
          }
        }
        assert.deepEqual(observations, demand === 'live' ? expected : [],
          `${target}/${process.env.NODE_ENV}/${label}/${partition}/${demand}/checkpoints`);
        input.end();
        await ended;
        if (demand === 'retained') start((await root).sequence);
        const results = await Promise.all(reads);
        assert.deepEqual(results.map(result => result.done), [false, false, false, true]);
        assert.equal(results.at(-1).value, undefined);
        const observed = await Promise.all(results.slice(0, -1).map(result => observe(result.value)));
        const bypasses = label === 'first'
          && (demand === 'live' || process.env.NODE_ENV === 'production');
        assert.deepEqual(observed, bypasses
          ? [authored[0], authored[2], authored[1]]
          : authored, `${target}/${process.env.NODE_ENV}/${label}/${partition}/${demand}`);
        replays.push({ partition, demand, observations, observed });
      }
    }
    captures.push({ label, capture, wireSha256: hash(wire), sites: s, replays });
  }
  console.log(JSON.stringify({ target, pin, mode: process.env.NODE_ENV, version: React.version,
    node: process.version, bundles: bundles(), authored, captures }));
}
