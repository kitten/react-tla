// @ref LLP 0096#b1
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const [target, action, anchor, first] = process.argv.slice(2);
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(process.env.NODE_ENV));
const artifacts = process.env.FLIGHT_ARTIFACTS;
const bounded = process.env.FLIGHT_COLLECTION_BOUND === '1';
if (bounded) assert(target === 'pin' && process.env.NODE_ENV === 'production' && artifacts);
if (target === 'pin' && artifacts) {
  const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
  for (const stamp of ['built.sha', 'flight.sha']) {
    assert.equal(readFileSync(resolve(artifacts, stamp), 'utf8').trim(), pin);
  }
  assert.equal(spawnSync('git', ['-C', resolve(artifacts, 'source'), 'rev-parse', 'HEAD'],
    { encoding: 'utf8', timeout: 3000 }).stdout.trim(), pin);
}
const pinEntry = artifacts
  ? resolve(artifacts, 'source/build/node_modules/react/package.json')
  : new URL('../.react/source/build/node_modules/react/package.json', import.meta.url);
const require = createRequire(target === 'pin' ? pinEntry : import.meta.url);
const React = require('react');
if (target === 'release') assert.equal(React.version, '19.3.1');
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
function bundles() {
  return Object.keys(require.cache).flatMap((path) => {
    const match = path.match(/\/node_modules\/((?:react(?:-dom|-server-dom-webpack)?|scheduler)\/.*\.js)$/);
    return match ? [{ file: match[1], sha256: digest(readFileSync(path)) }] : [];
  }).sort((a, b) => a.file.localeCompare(b.file));
}

function assertProductionBundle(files, role) {
  assert(files.some(({ file }) =>
    file === 'react-server-dom-webpack/cjs/react-server-dom-webpack-' + role + '.node.production.js'));
}

// LLP 0096 B3. These eight row recipes also define the model's FIFO word.
function assertBoundWord(phases, anchor, first) {
  const root = anchor === 'root';
  const mapFirst = first === 'map';
  const literal = ['fruit', 7];
  const [a, b] = root ? ['$0:a', '$0:b'] : mapFirst ? ['$4:0:0', '$4:1:0'] : ['$4:1', '$4:0'];
  const early = root ? [a, b] : [literal, literal];
  const row = (id, data) => id + ':' + JSON.stringify(data) + '\n';
  const batch = (isMap, isFirst) => {
    const id = isFirst ? 4 : 6;
    const [x, y] = isFirst ? early : [a, b];
    const kind = isMap ? '$Q' : '$W';
    const list = isMap ? [[x, 'first'], [y, 'second']] : [y, x];
    return row(id, list) + row(id + 1, []) +
      row(isMap ? 1 : 2, { collection: kind + id, path: isMap ? a : b, empty: kind + (id + 1) });
  };
  const expected = [
    row(0, { ...(root ? { a: literal, b: literal } : {}), map: '$@1', set: '$@2', aliases: '$@3' }),
    batch(mapFirst, true),
    batch(!mapFirst, false),
    row(3, { map: '$1:collection', set: '$2:collection', emptyMap: '$1:empty', emptySet: '$2:empty' }),
  ];
  assert.deepEqual(phases, expected.map(word => Buffer.from(word)));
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
  outputs.aliases = { map, set, emptyMap: outputs.map.empty, emptySet: outputs.set.empty };
  const settlers = {};
  const root = {
    ...(anchor === 'root' ? { a, b } : {}),
    map: new Promise((resolve) => { settlers.map = resolve; }),
    set: new Promise((resolve) => { settlers.set = resolve; }),
    ...(bounded ? { aliases: new Promise((resolve) => { settlers.aliases = resolve; }) } : {}),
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
  const secondWrite = bounded && once(stream, 'data');
  settlers[second](outputs[second]);
  if (bounded) {
    await secondWrite;
    assert(!stream.readableEnded);
    take();
    settlers.aliases(outputs.aliases);
  }
  await ended;
  take();
  process.stdout.write(JSON.stringify({ phases, bundles: bundles() }));
} else {
  assert.equal(action, undefined);
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  if (bounded) assertProductionBundle(bundles(), 'client');
  const results = [];
  for (const anchor of ['root', 'collection']) {
    for (const first of ['map', 'set']) {
      const capture = spawnSync(process.execPath, [
        '--conditions=react-server', fileURLToPath(import.meta.url), target, 'capture', anchor, first,
      ], { encoding: 'utf8', timeout: 10_000 });
      assert.equal(capture.status, 0, capture.error?.message ?? capture.stderr);
      const report = JSON.parse(capture.stdout);
      const phases = report.phases.map((bytes) => Buffer.from(bytes, 'base64'));
      if (bounded) {
        assertProductionBundle(report.bundles, 'server');
        assertBoundWord(phases, anchor, first);
      }
      const schedules = [];
      const deliveries = ['live-phase', 'live-byte', 'retained', ...(bounded ? ['alias-first'] : [])];
      for (const schedule of deliveries) {
        const stream = new PassThrough();
        const root = createFromNodeStream(stream, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
        const values = {};
        const demand = async () => {
          const model = await root;
          const names = bounded && !Object.hasOwn(values, 'aliases') ? ['map', 'set', 'aliases'] : ['map', 'set'];
          const pending = Promise.all(names.map(async (name) => {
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
        if (schedule === 'retained' || schedule === 'alias-first') {
          await send(Buffer.concat(phases));
        } else {
          const initial = demand();
          await send(phases[0]);
          reading = await initial;
          assert.deepEqual(Object.keys(values), []);
          await send(phases[1]);
          assert.deepEqual(Object.keys(values), [first]);
          await send(phases[2]);
          if (bounded) {
            assert.deepEqual(Object.keys(values), [first, first === 'map' ? 'set' : 'map']);
            await send(phases[3]);
          }
        }
        const ended = once(stream, 'end');
        stream.end();
        await ended;
        if (schedule === 'alias-first') {
          const model = await root;
          values.aliases = await model.aliases;
        }
        reading ??= await demand();
        await reading.pending;

        const { map, set } = values;
        if (bounded) {
          assert.equal(new Set([reading.model.map, reading.model.set, reading.model.aliases]).size, 3);
          assert.deepEqual(Object.keys(values.aliases), ['map', 'set', 'emptyMap', 'emptySet']);
          assert.equal(values.aliases.map, map.collection);
          assert.equal(values.aliases.set, set.collection);
          assert.equal(values.aliases.emptyMap, map.empty);
          assert.equal(values.aliases.emptySet, set.empty);
          assert.notEqual(map.collection, map.empty);
          assert.notEqual(set.collection, set.empty);
        }
        assert.notEqual(reading.model.map, reading.model.set);
        assert.equal(await reading.model.map, map);
        assert.equal(await reading.model.set, set);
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
