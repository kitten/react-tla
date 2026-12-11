import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const [artifacts, capture] = process.argv.slice(2);
assert(artifacts, 'usage: check-flight-mixed-owed-source.mjs <pinned .react dir>');
assert.equal(process.env.NODE_ENV, 'production');
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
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
  },
};

if (capture) {
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  const { root, rest, jobs } = profiles[capture];
  const gates = jobs.map(() => Promise.withResolvers());
  const author = Object.fromEntries(jobs.map(([items, ret], h) => {
    async function* gen() {
      await gates[h].promise;
      yield* items;
      return ret;
    }
    return ['f' + (h + 1), capture === 'repeat' && h === 0 ? { [Symbol.asyncIterator]: gen } : gen()];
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
  for (const [profile, { root, rest, program, values, surplus }] of Object.entries(profiles)) {
    const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, profile], { encoding: 'utf8', timeout: 8000 }), 'base64');
    for (const mode of ['reserved', 'late']) {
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
      const { f1, f2, f3 } = await decoded;
      const readers = profile === 'repeat'
        ? [f1[Symbol.asyncIterator](), f1[Symbol.asyncIterator](), f2]
        : [f1, f2, f3];
      if (profile === 'repeat') assert.notEqual(readers[0], readers[1]);
      let chunks;
      const results = Array(program.length);
      const attach = j => chunks[j].then(value => { results[j] = value; }, error => { throw error; });
      const issue = () => program.map(r => readers[r].next());
      if (mode === 'reserved') {
        chunks = issue();
        assert(chunks.every(chunk => chunk.status === 'pending'));
        attach(0);
        assert.equal(results[0], undefined);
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
      if (mode === 'late') chunks = issue();
      else assert.deepEqual([results[0].done, results[0].value], values[0]);
      const lazy = profile === 'repeat' ? 2 : 3;
      assert.equal(chunks[lazy].status, 'resolved_model');
      assert.equal(results[lazy], undefined);
      if (profile === 'repeat') assert.equal(chunks[0], chunks[4]);
      for (const j of surplus) assert.equal(chunks[j].status,
        mode === 'late' ? 'fulfilled' : 'resolved_model');
      for (let j = mode === 'reserved' ? 1 : 0; j < program.length; j++) attach(j);
      for (const [j, chunk] of chunks.entries()) {
        assert.equal(chunk.status, 'fulfilled');
        assert.deepEqual([results[j].done, results[j].value], values[j]);
      }
      for (const j of surplus) assert.equal(Object.hasOwn(results[j], 'value'), mode === 'late');
      if (profile === 'repeat') assert.equal(results[0], results[4]);
      console.log(profile, mode, 'pinned writable finish, EOF and initialized owed results');
    }
  }
}
