import { requireFlightRunner } from './worker.mjs';
// Positive public Flight API. Compare original words, never mutate or reorder them.
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { createHash } from 'node:crypto';
import { loadProductionFlight, rows, until } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(process.argv[2]);
const wait = () => ({ signal: AbortSignal.timeout(3000) });
const get = thenable => new Promise((resolve, reject) => thenable.then(resolve, reject));

for (const kind of ['Map', 'Set']) {
  const tag = kind === 'Map' ? 'Q' : 'W';
  const list = kind === 'Map' ? [['a', 7], ['b', 7]] : ['b', 'a'];
  const prelude = '0:["$@1","$@2"]\n';
  for (const bareFirst of [true, false]) {
    const a = Promise.withResolvers(), b = Promise.withResolvers();
    const shared = kind === 'Map' ? new Map(list) : new Set(list);
    const output = new PassThrough();
    const end = finished(output, wait());
    let bytes = Buffer.alloc(0);
    output.on('data', data => { bytes = Buffer.concat([bytes, data]); });
    renderToPipeableStream([a.promise, b.promise], {}, {
      onError(error) { output.destroy(error); },
    }).pipe(output);
    await until(() => bytes.length >= prelude.length, 'root word');
    assert.equal(bytes.toString(), prelude);
    (bareFirst ? a : b).resolve(bareFirst ? shared : { collection: shared });
    const listRow = id => id + ':' + JSON.stringify(list) + '\n';
    const first = prelude + listRow(3) + (bareFirst
      ? '1:"$' + tag + '3"\n'
      : '2:{"collection":"$' + tag + '3"}\n');
    await until(() => bytes.length >= first.length, 'first result word');
    assert.equal(bytes.toString(), first);
    (bareFirst ? b : a).resolve(bareFirst ? { collection: shared } : shared);
    await end;
    assert.equal(bytes.toString(), first + (bareFirst
      ? listRow(4) + '2:{"collection":"$' + tag + '4"}\n'
      : '1:"$2:collection"\n'));

    for (const mode of ['row', 'byte', 'late']) {
      const source = new PassThrough();
      const response = createFromNodeStream(source, manifest);
      const drained = finished(source, wait());
      const grants = [];
      const demand = async () => {
        const [p, q] = await get(response);
        assert.notEqual(p, q);
        grants.push('root');
        return Promise.all([p, q].map((handle, i) => get(handle).then(value => {
          grants.push(i === 0 ? 'bare' : 'field');
          return value;
        })));
      };
      const early = mode !== 'late' ? demand() : null;
      const expected = [];
      for (const row of rows(bytes)) {
        if (mode === 'byte') {
          for (const byte of row.bytes.subarray(0, -1)) {
            source.write(Buffer.of(byte));
            await Promise.resolve();
            assert.deepEqual(grants, expected);
          }
          source.write(row.bytes.subarray(-1));
        } else source.write(row.bytes);
        if (early && row.id < 3) {
          expected.push(['root', 'bare', 'field'][row.id]);
          await until(() => grants.length === expected.length, 'public grant on row ' + row.id);
        }
        assert.deepEqual(grants, expected);
      }
      source.end();
      await drained;
      const [bare, field] = await (early ?? demand());
      assert.deepEqual([...grants].sort(), ['bare', 'field', 'root']);
      for (const value of [bare, field.collection]) {
        assert.equal(Object.getPrototypeOf(value), (kind === 'Map' ? Map : Set).prototype);
        assert.deepEqual([...value], list);
      }
      assert.equal(bare === field.collection, !bareFirst);
    }
    console.log(kind, bareFirst ? 'bare first (split)' : 'field first (shared)',
      bytes.length, createHash('sha256').update(bytes).digest('hex'), '3 completed replays');
  }
}
