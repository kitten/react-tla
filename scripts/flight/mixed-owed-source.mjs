import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { fixture, profiles as mixed } from '../flight-mixed-iterator-fixture.mjs';

requireFlightRunner(import.meta.url);

const [artifacts, capture] = process.argv.slice(2);
assert(artifacts, 'usage: pnpm flight mixed-owed-source -- <pinned .react dir>');
assert.equal(process.env.NODE_ENV, 'production');
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 3000 }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));
const A = '$' + 'a'.repeat(1365);
const L = 'é'.repeat(1366);
const profiles = {
  single: {
    jobs: [[[{ leaf: A }], undefined], [[], L], [[''], undefined]],
    root: ['1:x\n', '2:x\n', '3:x\n', '0:{"f1":"$1","f2":"$2","f3":"$3"}\n'],
    rest: [`4:T556,${A}`, '1:{"leaf":"$4"}\n', '1:C\n',
      `6:Taac,${L}`, '5:"$6"\n', '2:C"$5"\n', '3:T0,', '3:C\n'],
    program: [0, 0, 0, 1, 1, 2, 2],
    values: [[false, { leaf: A }], [true, undefined], [true, undefined],
      [true, L], [true, undefined], [false, ''], [true, undefined]],
    surplus: [2, 4],
  },
  repeat: {
    jobs: [[[11, 12], 13], [[], undefined]],
    root: ['1:X\n', '2:x\n', '0:{"f1":"$1","f2":"$2"}\n'],
    rest: ['1:11\n', '1:12\n', '3:13\n', '1:C"$3"\n', '2:C\n'],
    program: [0, 0, 0, 0, 1, 2, 2],
    values: [[false, 11], [false, 12], [true, 13], [true, undefined],
      [false, 11], [true, undefined], [true, undefined]],
    surplus: [3, 6],
    readers: [0, 0, 1],
  },
};

for (const name of ['x-main', 'X-main']) {
  const handles = mixed[name];
  const { rows, rootLength } = fixture(handles);
  const program = [], values = [], surplus = [], readers = [];
  for (const [h, { items, ret, calls }] of handles.entries()) {
    for (const n of calls) {
      const r = readers.length;
      readers.push(h);
      for (let k = 0; k < n; k++) {
        if (k > items.length) surplus.push(program.length);
        program.push(r);
        values.push([k >= items.length, k < items.length ? items[k] : k === items.length ? ret : undefined]);
      }
    }
  }
  profiles[name] = {
    jobs: handles.map(({ items, ret }) => [items, ret]),
    root: rows.slice(0, rootLength).map(row => row.bytes.toString()),
    rest: rows.slice(rootLength).map(row => row.bytes.toString()),
    program, values, surplus, readers,
  };
}

if (capture) {
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  const { root, rest, jobs, readers } = profiles[capture];
  const gates = jobs.map(() => Promise.withResolvers());
  const author = Object.fromEntries(jobs.map(([items, ret], h) => {
    async function* gen() {
      await gates[h].promise;
      yield* items;
      return ret;
    }
    return ['f' + (h + 1), readers?.[1] === 0 && h === 0 ? { [Symbol.asyncIterator]: gen } : gen()];
  }));
  const chunks = [];
  let released = 0;
  const writable = new Writable({
    highWaterMark: 65536,
    write(bytes, _encoding, cb) {
      chunks.push(Buffer.from(bytes));
      const word = Buffer.concat(chunks).toString();
      if (released === 0 && word.startsWith(root.join(''))) gates[released++].resolve();
      else if (released < jobs.length && word.includes(released + ':C')) gates[released++].resolve();
      cb();
    },
  });
  const done = finished(writable, { signal: AbortSignal.timeout(3000) });
  renderToPipeableStream(author, {}, { onError(error) { writable.destroy(error); } }).pipe(writable);
  await done;
  assert(writable.writableFinished && writable.closed && !writable.writableNeedDrain);
  const bytes = Buffer.concat(chunks);
  assert(bytes.length < writable.writableHighWaterMark);
  assert.deepEqual(bytes, Buffer.from(root.concat(rest).join('')));
  process.stdout.write(bytes.toString('base64'));
} else {
  const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
  for (const [profile, { root, rest, program, values, surplus, readers: owners }] of Object.entries(profiles)) {
    const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, profile], { encoding: 'utf8', timeout: 8000 }), 'base64');
    for (const mode of ['reserved', 'late', ...(profile.endsWith('-main') ? ['early'] : []), ...(profile === 'X-main' ? ['retained'] : [])]) {
      const input = new PassThrough();
      let closeCount = 0;
      let rowCount = 0;
      globalThis.__rtlaFlightClient = event => {
        if (event === 'close') closeCount++;
        if (event === 'row') rowCount++;
      };
      const decoded = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: null, moduleLoading: null });
      let offset = 0;
      const feed = frames => {
        for (const frame of frames) {
          const next = offset + Buffer.byteLength(frame);
          assert(input.write(bytes.subarray(offset, next)));
          offset = next;
        }
      };
      feed(root);
      const rootValue = await decoded;
      const fields = Object.values(rootValue);
      assert.deepEqual(Object.keys(rootValue), Array.from({ length: root.length - 1 }, (_, i) => 'f' + (i + 1)));
      const readers = (owners ?? fields.map((_, i) => i)).map(h => fields[h][Symbol.asyncIterator]());
      const repeat = owners?.[1] === 0;
      if (repeat) assert.equal(new Set(readers).size, readers.length);
      const chunks = [];
      const results = Array(program.length);
      const delivered = Array(program.length).fill(0);
      const attach = j => assert.equal(chunks[j].then(value => {
        delivered[j]++;
        results[j] = value;
      }, error => { throw error; }), undefined);
      const issue = until => {
        while (chunks.length < until) chunks.push(readers[program[chunks.length]].next());
      };
      if (mode !== 'late') {
        issue(mode === 'retained' ? 3 : program.length);
        assert(chunks.every(chunk => chunk.status === 'pending'));
        for (let j = 0; j < (mode === 'early' ? program.length : 1); j++) attach(j);
        assert(delivered.every(n => n === 0));
      }

      feed(rest);
      assert.equal(offset, bytes.length);
      const end = finished(input, { signal: AbortSignal.timeout(3000) });
      input.end();
      await end;
      assert(input.writableFinished && input.readableEnded);
      assert.equal(closeCount, 1);
      assert.equal(rowCount, root.length + rest.length);
      delete globalThis.__rtlaFlightClient;
      issue(program.length);
      if (mode !== 'late') assert.deepEqual([results[0].done, results[0].value], values[0]);
      const lazy = profile === 'repeat' || profile === 'x-main' ? 2 : profile === 'X-main' ? 1 : 3;
      assert(chunks.every(chunk => chunk.status !== 'pending'));
      if (mode !== 'early') {
        assert.equal(chunks[lazy].status, 'resolved_model');
        assert.equal(results[lazy], undefined);
      }
      const fast = j => surplus.includes(j) && (mode === 'late' || (mode === 'retained' && j === 9));
      for (const j of surplus) assert.equal(chunks[j].status, fast(j) || mode === 'early' ? 'fulfilled' : 'resolved_model');
      for (let j = mode === 'late' ? 0 : mode === 'early' ? program.length : 1; j < program.length; j++) attach(j);
      for (const [j, chunk] of chunks.entries()) {
        assert.equal(chunk.status, 'fulfilled');
        assert.deepEqual([results[j].done, results[j].value], values[j]);
      }
      assert.deepEqual(delivered, Array(program.length).fill(1));
      const ordinals = program.map((r, j) => program.slice(0, j + 1).filter(i => i === r).length);
      for (const [j, result] of results.entries()) {
        if (surplus.includes(j)) assert.equal(Object.hasOwn(result, 'value'), fast(j));
        for (let i = 0; i < j; i++) {
          const shared = !fast(i) && !fast(j) &&
            (owners?.[program[i]] ?? program[i]) === (owners?.[program[j]] ?? program[j]) &&
            ordinals[i] === ordinals[j];
          assert.equal(chunks[i] === chunks[j], shared);
          assert.equal(results[i] === result, shared);
        }
      }
      console.log(profile, mode, 'pinned writable finish, EOF and initialized owed results');
    }
  }
}
