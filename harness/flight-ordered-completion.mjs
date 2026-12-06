// @ref LLP 0101#b1
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough, Writable } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const [target, action, kind, shape, capacity] = process.argv.slice(2);
const mode = process.env.NODE_ENV;
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(mode));
const require = createRequire(target === 'pin'
  ? new URL('../.react/source/build/node_modules/react/package.json', import.meta.url)
  : import.meta.url);
const React = require('react');
if (target === 'release') assert.equal(React.version, '19.3.1');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const bundles = () => Object.keys(require.cache).filter(file => /\/react-server-dom-webpack\//.test(file))
  .map(file => [file.split('/react-server-dom-webpack/').at(-1), hash(readFileSync(file))]).sort();
const mixed = () => ({ blob: new Blob(['é'], { type: 'text/plain' }), bytes: Uint8Array.from({ length: 4300 }, (_, i) => i % 7) });
const direct = shape => shape === 'empty' ? new Uint8Array() : 'é-following';
const result = () => ({ final: new Blob(['end'], { type: 'text/plain' }) });
const lengthTags = 'TAOoUSsLlGgMmV';

function scan(wire) {
  const rows = [];
  for (let start = 0; start < wire.length;) {
    const colon = wire.indexOf(58, start);
    assert(colon >= start);
    const id = wire.toString('ascii', start, colon);
    assert.match(id, /^[0-9a-f]*$/);
    const tag = String.fromCharCode(wire[colon + 1]);
    let begin = colon + 1, end;
    if (lengthTags.includes(tag)) {
      const comma = wire.indexOf(44, colon + 2);
      const size = wire.toString('ascii', colon + 2, comma);
      assert.match(size, /^[0-9a-f]*$/);
      begin = comma + 1;
      end = begin + parseInt(size, 16);
    } else {
      end = wire.indexOf(10, begin) + 1;
    }
    assert(end > start && end <= wire.length);
    rows.push({ start, end, id, tag, begin, size: end - begin });
    start = end;
  }
  return rows;
}

if (action === 'capture') {
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const sequence = kind === 'stream' ? new ReadableStream({
    start(controller) {
      controller.enqueue(mixed());
      controller.enqueue(direct(shape));
      controller.close();
    },
  }) : (async function* () {
    yield mixed();
    yield direct(shape);
    return result();
  })();
  const writes = [];
  let drains = 0;
  const sink = new Writable({
    highWaterMark: Number(capacity),
    write(buffer, encoding, callback) {
      writes.push(Buffer.from(buffer).toString('base64'));
      setImmediate().then(callback);
    },
  });
  sink.on('drain', () => drains++);
  const finish = once(sink, 'finish');
  renderToPipeableStream({ sequence }, {}, { onError(error) { throw error; } }).pipe(sink);
  await finish;
  console.log(JSON.stringify({ writes, drains, bundles: bundles() }));
} else {
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const captures = [];
  for (const kind of ['stream', 'iterator'])
    for (const shape of ['text', 'empty'])
      for (const capacity of [1, 65536]) {
        const proc = spawnSync(process.execPath, ['--conditions=react-server',
          fileURLToPath(import.meta.url), target, 'capture', kind, shape, capacity],
        { encoding: 'utf8', timeout: 10000 });
        assert.equal(proc.status, 0, proc.error?.message ?? proc.stderr);
        const capture = JSON.parse(proc.stdout);
        assert.equal(capture.drains > 0, capacity === 1);
        const writes = capture.writes.map(write => Buffer.from(write, 'base64'));
        const wire = Buffer.concat(writes);
        const rows = scan(wire);
        const payload = row => wire.toString('utf8', row.begin, row.end - 1);
        const rootRow = rows.find(row => row.id === '0' && row.tag === '{');
        const id = JSON.parse(payload(rootRow)).sequence.slice(1);
        const local = rows.filter(row => row.id === id && 'Rx{ToC'.includes(row.tag));
        assert.deepEqual(local.map(row => row.tag),
          [kind === 'stream' ? 'R' : 'x', '{', shape === 'empty' ? 'o' : 'T', 'C']);
        const [start, item, following, close] = local;
        assert(start.end <= rootRow.start && rootRow.end <= item.start);
        if (shape === 'empty') assert.equal(following.size, 0);
        const definition = (ref, tag) => {
          const sites = rows.filter(row => row.id === ref && row.tag === tag);
          assert.equal(sites.length, 1);
          return sites[0];
        };
        const blobInput = model => {
          const outline = definition(model.slice(2), '[');
          const [, ...parts] = JSON.parse(payload(outline));
          for (const part of parts) assert(definition(part.slice(1), 'o').end <= outline.start);
          return outline;
        };
        const model = JSON.parse(payload(item));
        assert(definition(model.bytes.slice(1), 'o').end <= item.start);
        const blob = blobInput(model.blob);
        assert(close.end <= blob.start);
        let returnBlob;
        if (kind === 'iterator') {
          const ret = definition(JSON.parse(payload({ ...close, begin: close.begin + 1 })).slice(1), '{');
          assert(ret.end <= close.start);
          returnBlob = blobInput(JSON.parse(payload(ret)).final);
          assert(close.end <= returnBlob.start);
        } else assert.equal(payload({ ...close, begin: close.begin + 1 }), '');
        const replays = [];
        for (const partition of ['writes', 'byte', 'row-cuts'])
          for (const demand of ['live', 'retained']) {
            const input = new PassThrough();
            const root = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
            const ended = once(input, 'end');
            const cuts = new Set([wire.length]);
            if (partition === 'writes') {
              let offset = 0;
              for (const write of writes) cuts.add(offset += write.length);
            } else if (partition === 'byte') {
              for (let i = 1; i < wire.length; i++) cuts.add(i);
            } else for (const row of rows) {
              cuts.add(row.begin);
              cuts.add(row.end);
            }
            if (demand === 'live') for (const cut of [rootRow.end, item.end, following.end, close.end, blob.end, returnBlob?.end]) {
              if (cut !== undefined) cuts.add(cut);
            }
            let reader, iterator, first, sequence;
            const slots = [], settled = [], checkpoints = [];
            function startReading() {
              if (kind === 'stream') {
                reader = sequence.getReader();
                first = reader.read().then(value => { settled.push(0); return value; });
              } else {
                iterator = sequence[Symbol.asyncIterator]();
                assert.equal(iterator, sequence);
                for (let n = 0; n < 4; n++) slots.push(Promise.resolve(iterator.next()).then(value => {
                  settled.push(n);
                  return value;
                }));
              }
            }
            let offset = 0;
            for (const cut of [...cuts].sort((a, b) => a - b)) {
              input.write(Buffer.from(wire.subarray(offset, cut)));
              offset = cut;
              if (demand === 'live' && cut === rootRow.end) {
                sequence = (await root).sequence;
                startReading();
              }
              if (demand === 'live' && [item.end, following.end, close.end, blob.end, returnBlob?.end].includes(cut)) {
                await setImmediate();
                assert.equal(settled.includes(0), cut >= blob.end);
                if (cut === following.end && !following.size) assert(!settled.includes(1));
                if (kind === 'iterator' && cut === returnBlob.end) assert(settled.includes(2));
                // A positive length item completes at its payload end. Empty requires
                // another nonempty parser slice when the cut is exactly at its comma.
                if (kind === 'iterator' && ((cut === following.end && following.size) || cut === close.end))
                  assert(settled.includes(1));
                if (kind === 'iterator' && cut === close.end) {
                  assert(settled.includes(3));
                  assert.equal(settled.includes(2), returnBlob.end <= cut);
                }
                checkpoints.push({ cut, settled: [...settled] });
              }
            }
            input.end();
            await ended;
            if (demand === 'retained') {
              sequence = (await root).sequence;
              startReading();
            }
            const a = await (reader ? first : slots[0]);
            assert.equal(a.done, false);
            const expected = mixed();
            assert.deepEqual(a.value.bytes, expected.bytes);
            assert.equal(Object.getPrototypeOf(a.value.blob), Blob.prototype);
            assert.equal(a.value.blob.type, expected.blob.type);
            assert.equal(await a.value.blob.text(), await expected.blob.text());
            const b = await (reader ? reader.read() : slots[1]);
            assert.equal(b.done, false);
            assert.deepEqual(b.value, direct(shape));
            const c = await (reader ? reader.read() : slots[2]);
            assert.equal(c.done, true);
            if (reader) assert.equal(c.value, undefined);
            else {
              assert.equal(Object.getPrototypeOf(c.value.final), Blob.prototype);
              assert.equal(c.value.final.type, result().final.type);
              assert.equal(await c.value.final.text(), await result().final.text());
              for (const done of [await slots[3], await iterator.next()]) {
                assert.equal(done.done, true);
                assert.equal(done.value, undefined);
              }
            }
            replays.push({ partition, demand, checkpoints, settled });
          }
        captures.push({ kind, shape, capacity, capture, wireSha256: hash(wire), rows, replays });
      }
  console.log(JSON.stringify({ target, mode, version: React.version, node: process.version, bundles: bundles(), captures }));
}
