// @ref LLP 0106#b1
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';

const [target] = process.argv.slice(2);
const mode = process.env.NODE_ENV;
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(mode));
const require = createRequire(target === 'pin'
  ? new URL('../.react/source/build/node_modules/react/package.json', import.meta.url)
  : import.meta.url);
const React = require('react');
const flightVersion = require('react-server-dom-webpack/package.json').version;
if (target === 'release') {
  assert.equal(React.version, '19.3.1');
  assert.equal(flightVersion, '19.3.1');
}
const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

// Observe rows in genuine output only. These fixtures need only T length rows
// and newline rows (including incidental development diagnostics).
function scan(word) {
  const rows = [];
  for (let start = 0; start < word.length;) {
    const colon = word.indexOf(58, start);
    assert(colon >= start);
    const id = word.toString('ascii', start, colon);
    assert.match(id, /^[0-9a-f]*$/);
    const tag = String.fromCharCode(word[colon + 1]);
    let from = colon + 1;
    let end;
    if (tag === 'T') {
      const comma = word.indexOf(44, from);
      assert(comma > from);
      const size = word.toString('ascii', from + 1, comma);
      assert.match(size, /^[0-9a-f]+$/);
      from = comma + 1;
      end = from + parseInt(size, 16);
      assert(end <= word.length);
    } else {
      const newline = word.indexOf(10, from);
      assert(newline >= from);
      end = newline + 1;
    }
    const payload = word.toString('utf8', from, tag === 'T' ? end : end - 1);
    const kind = /^[A-Z]$/.test(tag) ? tag : 'model';
    rows.push({ id, kind, payload, start, end });
    start = end;
  }
  return rows;
}

async function capture(model) {
  const output = new PassThrough();
  const writes = [];
  output.on('data', piece => writes.push(Buffer.from(piece)));
  const ended = once(output, 'end');
  const errors = [];
  renderToPipeableStream(model, {}, { onError: error => errors.push(error) }).pipe(output);
  await ended;
  assert.deepEqual(errors, []);
  assert(output.writableFinished);
  return Buffer.concat(writes);
}

function publicReader(root, placement, text, onDemand = () => {}, onItem = () => {}) {
  return Promise.resolve(root).then(async value => {
    if (placement === 'root') return assert.equal(value, text);
    onDemand();
    if (placement === 'promise') return assert.equal(await value.result, text);
    const reader = value.getReader();
    assert.deepEqual(await reader.read(), { value: text, done: false });
    onItem();
    assert.deepEqual(await reader.read(), { value: undefined, done: true });
  });
}

const results = [];
for (const [size, text] of [['short', 'café music 𝄞'], ['long', 'café music 𝄞'.repeat(100)]]) {
  assert.equal(text.length >= 1024, size === 'long');
  for (const placement of ['root', 'promise', ...(size === 'short' ? ['stream'] : [])]) {
    const model = placement === 'root' ? text : placement === 'promise' ? { result: Promise.resolve(text) }
      : new ReadableStream({ start(controller) { controller.enqueue(text); controller.close(); } });
    const word = await capture(model);
    const rows = scan(word);
    const ordinary = rows.filter(row => ['model', 'T', 'R', 'C'].includes(row.kind));
    const signature = ordinary.map(({ id, kind }) => [id, kind]);
    const root = ordinary.find(row => row.id === '0' && row.kind === 'model');
    let owner, prefix;
    if (placement === 'stream') {
      const item = ordinary.find(row => row.kind === 'T');
      const open = ordinary.find(row => row.kind === 'R');
      assert(root && open && item);
      assert.equal(JSON.parse(root.payload), '$' + open.id);
      assert.equal(ordinary.length, 4);
      assert(open.end <= root.start && root.end <= item.start);
      assert.deepEqual(ordinary.filter(row => row.id === open.id).map(row => row.kind), ['R', 'T', 'C']);
      assert.equal(item.payload, text);
      owner = item;
      prefix = item.end - 1;
    } else {
      assert(root);
      let resultId = '0';
      if (placement === 'promise') {
        const marker = JSON.parse(root.payload).result;
        assert.match(marker, /^\$@[0-9a-f]+$/);
        resultId = marker.slice(2);
      }
      const resultRows = ordinary.filter(row => row.id === resultId);
      assert.deepEqual(resultRows.map(row => row.kind), ['model']);
      [owner] = resultRows;
      const payload = JSON.parse(owner.payload);
      if (size === 'long') {
        assert.match(payload, /^\$[0-9a-f]+$/);
        const definition = ordinary.filter(row => row.id === payload.slice(1));
        assert.deepEqual(definition.map(row => row.kind), ['T']);
        assert.equal(definition[0].payload, text);
        assert(definition[0].end <= owner.start);
      } else {
        assert.equal(payload, text);
        assert(!ordinary.some(row => row.kind === 'T'));
      }
      assert.equal(ordinary.length, 1 + Number(placement === 'promise') + Number(size === 'long'));
      prefix = owner.end - 1;
      if (placement === 'promise') assert(root.end <= prefix);
    }

    for (const demand of ['early', 'late']) {
      const input = new PassThrough();
      const decoded = createFromNodeStream(input, manifest);
      const ended = once(input, 'end');
      if (demand === 'early') {
        let settled = false;
        let demanded = false;
        const item = Promise.withResolvers();
        const reading = publicReader(decoded, placement, text, () => { demanded = true; }, item.resolve)
          .finally(() => { settled = true; });
        // Mark the reader handled while leaving its original result observable.
        reading.catch(() => {});
        for (const byte of word.subarray(0, prefix)) input.write(Buffer.of(byte));
        // Let root initialization and thenable subscription run before the
        // remaining bytes. Nothing is dropped or delivered out of order.
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(settled, false);
        if (placement !== 'root') assert.equal(demanded, true);
        if (placement === 'stream') {
          input.write(word.subarray(prefix, owner.end));
          await Promise.race([item.promise, reading]);
          assert.equal(settled, false);
          input.write(word.subarray(owner.end));
        } else {
          input.write(word.subarray(prefix));
        }
        await reading;
      } else {
        input.write(word);
      }
      input.end();
      await ended;
      if (demand === 'late' || placement !== 'stream') await publicReader(decoded, placement, text);
    }
    results.push({ size, placement, signature, valueRow: [owner.id, owner.kind, owner.start],
      bytes: word.length, base64: word.toString('base64'), sha256: hash(word), demand: ['early-before-completion', 'late-after-end'] });
  }
}
const bundles = Object.keys(require.cache)
  .filter(path => /\/(react|react-server-dom-webpack)\//.test(path))
  .sort()
  .map(path => ({ name: path.match(/\/(react|react-server-dom-webpack)\/.*$/)[0].slice(1),
    sha256: hash(readFileSync(path)) }));
console.log(JSON.stringify({ target, mode, node: process.version, reactVersion: React.version,
  flightVersion, bundles, results }, null, 2));
