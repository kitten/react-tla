// @ref LLP 0100#b2
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const [target, action, order] = process.argv.slice(2);
const mode = process.env.NODE_ENV;
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(mode));
const require = createRequire(target === 'pin'
  ? new URL('../.react/source/build/node_modules/react/package.json', import.meta.url)
  : import.meta.url);
const React = require('react');
if (target === 'release') assert.equal(React.version, '19.3.1');
function hash(bytes) { return createHash('sha256').update(bytes).digest('hex'); }
function bundles() {
  return Object.keys(require.cache).filter(file => /\/react-server-dom-webpack\//.test(file))
    .map(file => ({ name: file.split('/react-server-dom-webpack/').at(-1), sha256: hash(readFileSync(file)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function fixture() {
  const storage = Uint8Array.of(91, 92, 1, 2, 10, 255, 93, 94).buffer;
  const view = new DataView(storage, 2, 4);
  const twin = new DataView(storage.slice(2, 6));
  const text = 'é𝄞,\n$'.repeat(280);
  const blob = new Blob([Uint8Array.of(5, 10), 'é'], { type: 'X/TEST' });
  const form = new FormData();
  form.append('k', 'é');
  form.append('k', 'two');
  const mixed = { view, twin, map: new Map([[view, [text, blob, form]], [twin, 'twin']]),
    set: new Set([twin, view]), iterator: [text, 'end'].values() };
  const direct = [null, text, '', storage, new Uint16Array(storage, 2, 2), view, new Uint8Array()];
  return { mixed, direct };
}
function bytes(value) {
  return Buffer.from(value instanceof ArrayBuffer ? value :
    new Uint8Array(value.buffer, value.byteOffset, value.byteLength)).toString('hex');
}
function nativeBytes(actual, expected) {
  assert.equal(Object.getPrototypeOf(actual), Object.getPrototypeOf(expected));
  assert.equal(actual.byteLength, expected.byteLength);
  assert.equal(bytes(actual), bytes(expected));
}
async function checkMixed(actual, expected) {
  assert.equal(Object.getPrototypeOf(actual.map), Map.prototype);
  assert.equal(Object.getPrototypeOf(actual.set), Set.prototype);
  nativeBytes(actual.view, expected.view);
  nativeBytes(actual.twin, expected.twin);
  assert.notEqual(actual.view, actual.twin);
  assert.deepEqual([...actual.map.keys()].map(key => key === actual.view ? 'view' :
    key === actual.twin ? 'twin' : 'other'), ['view', 'twin']);
  assert.deepEqual([...actual.set].map(key => key === actual.view ? 'view' :
    key === actual.twin ? 'twin' : 'other'), ['twin', 'view']);
  const [text, blob, form] = actual.map.get(actual.view);
  const [wantText, wantBlob, wantForm] = expected.map.get(expected.view);
  assert.equal(actual.map.get(actual.twin), 'twin');
  assert.equal(text, wantText);
  assert.equal(Object.getPrototypeOf(blob), Blob.prototype);
  assert.equal(blob.type, wantBlob.type);
  assert.equal(bytes(await blob.arrayBuffer()), bytes(await wantBlob.arrayBuffer()));
  assert.equal(Object.getPrototypeOf(form), FormData.prototype);
  assert.deepEqual([...form], [...wantForm]);
  assert.deepEqual([...actual.iterator], [...expected.iterator]);
}

function scan(word, prefix = false) {
  const rows = [];
  for (let start = 0; start < word.length;) {
    const colon = word.indexOf(58, start);
    if (prefix && (colon < 0 || colon + 1 >= word.length)) break;
    assert(colon >= start);
    const id = word.toString('ascii', start, colon);
    const tag = String.fromCharCode(word[colon + 1]);
    assert.match(id, /^[0-9a-f]*$/);
    let end, payload;
    if ('TAOoUSsLlGgMmV'.includes(tag)) {
      const comma = word.indexOf(44, colon + 2);
      if (prefix && comma < 0) break;
      const size = word.toString('ascii', colon + 2, comma);
      assert.match(size, /^[0-9a-f]+$/);
      end = comma + 1 + parseInt(size, 16);
      if (prefix && end > word.length) break;
      assert(end <= word.length);
      payload = word.subarray(comma + 1, end);
    } else {
      end = word.indexOf(10, colon + 1) + 1;
      if (prefix && end === 0) break;
      assert(end > colon);
      payload = word.subarray(colon + 1, end - 1);
    }
    rows.push({ start, end, id, tag, payload });
    start = end;
  }
  return rows;
}
const captureOnly = action === 'capture';
if (captureOnly) {
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const { direct, mixed } = fixture();
  const resolvers = {};
  const later = id => new Promise(resolve => { resolvers[id] = resolve; });
  const model = { sequence: new ReadableStream({
    start(controller) {
      for (const value of direct) controller.enqueue(value);
      controller.close();
    },
  }), first: later('first'), second: later('second') };
  const destination = new PassThrough();
  const writes = [];
  destination.on('data', buffer => writes.push(Buffer.from(buffer).toString('base64')));
  const ended = once(destination, 'end');
  const finished = once(destination, 'finish');
  const received = () => scan(Buffer.concat(writes.map(write => Buffer.from(write, 'base64'))), true);
  async function waitForRow(predicate) {
    for (;;) {
      const row = received().find(predicate);
      if (row) return row;
      await once(destination, 'data');
    }
  }
  renderToPipeableStream(model, {}, { onError(error) { throw error; } }).pipe(destination);
  const root = await waitForRow(row => row.id === '0' && row.tag === '{');
  const id = JSON.parse(root.payload)[order].slice(2);
  await waitForRow(row => row.tag === 'C');
  const cuts = [writes.length];
  const values = { first: mixed, second: [42, '$hello', new Uint8Array()] };
  resolvers[order](values[order]);
  await waitForRow(row => row.id === id && ['{', '['].includes(row.tag));
  if (order === 'first') {
    const blob = await waitForRow(row => ['{', '['].includes(row.tag) &&
      /"\$B[0-9a-f]+"/.test(row.payload.toString()));
    const blobId = /"\$B([0-9a-f]+)"/.exec(blob.payload.toString())[1];
    await waitForRow(row => row.id === blobId && row.tag === '[');
  }
  cuts.push(writes.length);
  const other = order === 'first' ? 'second' : 'first';
  resolvers[other](values[other]);
  await Promise.all([ended, finished]);
  console.log(JSON.stringify({ writes, cuts, bundles: bundles() }));
} else {
  assert.equal(action, undefined);
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const replays = [];
  for (const first of ['first', 'second']) {
    const proc = spawnSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), target, 'capture', first], { encoding: 'utf8', timeout: 10000 });
    assert.equal(proc.status, 0, proc.error?.message ?? proc.stderr);
    const capture = JSON.parse(proc.stdout);
    const writes = capture.writes.map(write => Buffer.from(write, 'base64'));
    const [a, b] = capture.cuts;
    const groups = [writes.slice(0, a), writes.slice(a, b), writes.slice(b)];
    const wire = Buffer.concat(writes);
    const rows = scan(wire);
    const rootRow = rows.find(row => row.id === '0' && row.tag === '{');
    const mixedId = JSON.parse(rootRow.payload).first.slice(2);
    const mixedResult = rows.find(row => row.id === mixedId && row.tag === '{');
    const blobSite = rows.find(row => ['{', '['].includes(row.tag) &&
      /"\$B[0-9a-f]+"/.test(row.payload.toString()));
    const blobId = /"\$B([0-9a-f]+)"/.exec(blobSite.payload.toString())[1];
    const blobResult = rows.find(row => row.id === blobId && row.tag === '[');
    assert(mixedResult.end <= blobResult.start);
    const start = rows.find(row => row.tag === 'R');
    assert(start);
    const items = rows.filter(row => row.id === start.id && ['n','T','A','s','V','o','C'].includes(row.tag));
    assert.deepEqual(items.map(row => row.tag), ['n','T','T','A','s','V','o','C']);
    assert.equal(items[2].payload.length, 0);
    assert.equal(items[6].payload.length, 0);
    for (const tag of ['T', 'V', 'o']) assert(rows.some(row => row.tag === tag && row.id !== start.id));
    for (const partition of ['writes', 'byte', 'shifted']) {
      for (const demand of ['live', 'retained']) {
        const input = new PassThrough();
        const root = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
        const ended = once(input, 'end');
        let reading;
        const ready = [];
        function deliver(group) {
          const phase = Buffer.concat(group);
          if (partition === 'writes') {
            for (const write of group) input.write(Buffer.from(write));
          } else {
            const step = partition === 'byte' ? 1 : 17;
            for (let i = 0; i < phase.length; i += step) {
              // Copy into storage at a controlled offset, independent of Node pooling.
              const part = phase.subarray(i, i + step);
              const backing = Buffer.alloc(part.length + 1);
              part.copy(backing, 1);
              input.write(backing.subarray(1));
            }
          }
        }
        let offset = 0;
        let blockedAtModel = false;
        for (const [index, group] of groups.entries()) {
          const length = group.reduce((count, part) => count + part.length, 0);
          const cut = mixedResult.end - offset;
          if (demand === 'live' && cut > 0 && cut < length) {
            // Observe the completed model before delivery of its Blob outline.
            // Keep original writes except for a write bisected by this cut.
            const before = [], after = [];
            let remaining = cut;
            for (const part of group) {
              const take = Math.max(0, Math.min(part.length, remaining));
              if (take) before.push(part.subarray(0, take));
              if (take < part.length) after.push(part.subarray(take));
              remaining -= take;
            }
            deliver(before);
            await setImmediate();
            assert.equal(ready.includes('first'), false);
            blockedAtModel = true;
            deliver(after);
          } else deliver(group);
          offset += length;
          if (demand === 'live') {
            if (index === 0) {
              reading = await root;
              for (const key of ['first', 'second']) Promise.resolve(reading[key]).then(() => ready.push(key));
            }
            await setImmediate();
            assert.deepEqual(ready, [first, first === 'first' ? 'second' : 'first'].slice(0, index));
          }
        }
        assert.equal(blockedAtModel, demand === 'live');
        input.end();
        await ended;
        reading ??= await root;
        const expected = fixture();
        await checkMixed(await reading.first, expected.mixed);
        const other = await reading.second;
        assert.deepEqual(other.slice(0, 2), [42, '$hello']);
        nativeBytes(other[2], new Uint8Array());
        const reader = reading.sequence.getReader();
        for (const value of expected.direct) {
          const item = await reader.read();
          assert.equal(item.done, false);
          if (value === null || typeof value === 'string') assert.equal(item.value, value);
          else nativeBytes(item.value, value);
        }
        assert.deepEqual(await reader.read(), { value: undefined, done: true });
        replays.push({ first, partition, demand, ready, blockedAtModel });
      }
    }
    replays.push({ first, capture, wireSha256: hash(wire),
      rows: rows.map(({ start, end, id, tag }) => ({ start, end, id, tag })) });
  }
  console.log(JSON.stringify({ target, mode, version: React.version, node: process.version, bundles: bundles(), replays }));
}
