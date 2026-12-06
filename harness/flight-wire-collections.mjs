// @ref LLP 0096#b1
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const [target, action, anchor, first] = process.argv.slice(2);
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(process.env.NODE_ENV));
const require = createRequire(target === 'pin'
  ? new URL('../.react/source/build/node_modules/react/package.json', import.meta.url)
  : import.meta.url);
const React = require('react');
if (target === 'release') assert.equal(React.version, '19.3.1');
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
function bundles() {
  return Object.keys(require.cache).flatMap((path) => {
    const match = path.match(/\/node_modules\/((?:react(?:-dom|-server-dom-webpack)?|scheduler)\/.*\.js)$/);
    return match ? [{ file: match[1], sha256: digest(readFileSync(path)) }] : [];
  }).sort((a, b) => a.file.localeCompare(b.file));
}

if (action === 'capture') {
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const a = ['fruit', 7];
  const b = ['fruit', 7];
  const map = new Map([[a, 'first'], [b, 'second']]);
  const set = new Set([b, a]);
  const outputs = {
    map: { collection: map, path: a, empty: new Map() },
    set: { collection: set, path: b, empty: new Set() },
  };
  const settlers = {};
  const root = {
    ...(anchor === 'root' ? { a, b } : {}),
    map: new Promise((resolve) => { settlers.map = resolve; }),
    set: new Promise((resolve) => { settlers.set = resolve; }),
  };
  const stream = new PassThrough();
  const writes = [];
  stream.on('data', (bytes) => writes.push(Buffer.from(bytes)));
  const ended = once(stream, 'end');
  const initialWrite = once(stream, 'data');
  renderToPipeableStream(root, {}).pipe(stream);

  const phases = [];
  const take = () => {
    assert(writes.length > 0, 'expected producer bytes in each phase');
    phases.push(Buffer.concat(writes.splice(0)).toString('base64'));
  };
  await initialWrite;
  assert(!stream.readableEnded);
  take();
  const firstWrite = once(stream, 'data');
  settlers[first](outputs[first]);
  await firstWrite;
  assert(!stream.readableEnded);
  take();
  const second = first === 'map' ? 'set' : 'map';
  settlers[second](outputs[second]);
  await ended;
  take();
  process.stdout.write(JSON.stringify({ phases, bundles: bundles() }));
} else {
  assert.equal(action, undefined);
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const results = [];
  for (const anchor of ['root', 'collection']) {
    for (const first of ['map', 'set']) {
      const capture = spawnSync(process.execPath, [
        '--conditions=react-server', fileURLToPath(import.meta.url), target, 'capture', anchor, first,
      ], { encoding: 'utf8', timeout: 10_000 });
      assert.equal(capture.status, 0, capture.error?.message ?? capture.stderr);
      const report = JSON.parse(capture.stdout);
      const phases = report.phases.map((bytes) => Buffer.from(bytes, 'base64'));
      const schedules = [];
      for (const schedule of ['live-phase', 'live-byte', 'retained']) {
        const stream = new PassThrough();
        const root = createFromNodeStream(stream, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
        const values = {};
        const demand = async () => {
          const model = await root;
          const pending = Promise.all(['map', 'set'].map(async (name) => {
            values[name] = await model[name];
          }));
          return { model, pending };
        };
        const send = async (bytes) => {
          if (schedule === 'live-byte') {
            for (const byte of bytes) {
              stream.write(Buffer.from([byte]));
              await setImmediate();
            }
          } else {
            stream.write(bytes);
          }
          await setImmediate();
        };

        let reading;
        if (schedule === 'retained') {
          await send(Buffer.concat(phases));
        } else {
          const initial = demand();
          await send(phases[0]);
          reading = await initial;
          assert.deepEqual(Object.keys(values), []);
          await send(phases[1]);
          assert.deepEqual(Object.keys(values), [first]);
          await send(phases[2]);
        }
        const ended = once(stream, 'end');
        stream.end();
        await ended;
        reading ??= await demand();
        await reading.pending;

        const { map, set } = values;
        assert.equal(Object.getPrototypeOf(map.collection), Map.prototype);
        assert.equal(Object.getPrototypeOf(set.collection), Set.prototype);
        assert.equal(Object.getPrototypeOf(map.empty), Map.prototype);
        assert.equal(Object.getPrototypeOf(set.empty), Set.prototype);
        assert.equal(map.empty.size, 0);
        assert.equal(set.empty.size, 0);

        const entries = [...map.collection];
        const members = [...set.collection];
        assert.deepEqual(entries, [[['fruit', 7], 'first'], [['fruit', 7], 'second']]);
        assert.deepEqual(members, [['fruit', 7], ['fruit', 7]]);
        const [[a], [b]] = entries;
        assert.notEqual(a, b);
        assert.equal(a, map.path);
        assert.equal(b, set.path);
        assert.equal(members[0], b);
        assert.equal(members[1], a);
        if (anchor === 'root') {
          assert.equal(reading.model.a, a);
          assert.equal(reading.model.b, b);
        }
        schedules.push(schedule);
      }
      results.push({ anchor, first, schedules, sha256: digest(Buffer.concat(phases)), ...report });
    }
  }
  process.stdout.write(JSON.stringify({ target, version: React.version, mode: process.env.NODE_ENV, bundles: bundles(), results }) + '\n');
}
