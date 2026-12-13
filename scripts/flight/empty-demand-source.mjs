import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0180#b8
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';

requireFlightRunner(import.meta.url);

const [artifacts, checker] = process.argv.slice(2);
assert(artifacts && checker, 'usage: pnpm flight empty-demand-source --mode production -- <local .react dir> <everystate>');
assert.equal(process.env.NODE_ENV, 'production');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
assert.equal(readFileSync(join(artifacts, 'built.sha'), 'utf8').trim(), pin);
assert.equal(execFileSync('git', ['-C', join(artifacts, 'source'), 'rev-parse', 'HEAD'],
  { encoding: 'utf8' }).trim(), pin);
const require = createRequire(resolve(artifacts, 'source/build/node_modules/react/package.json'));

async function capture(kind, count) {
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const generator = (async function* () {
    for (let i = 0; i < count; i++) yield new ArrayBuffer(0);
  })();
  const sequence = kind === 'x' ? generator : { [Symbol.asyncIterator]: () => generator };
  const sink = new PassThrough();
  const chunks = [];
  sink.on('data', chunk => chunks.push(Buffer.from(chunk)));
  const end = once(sink, 'end');
  renderToPipeableStream({ sequence }, {}, { onError(error) { throw error; } }).pipe(sink);
  await end;
  return Buffer.concat(chunks).toString('base64');
}

if (process.execArgv.includes('--conditions=react-server')) {
  console.log(await capture(process.argv[4], Number(process.argv[5])));
} else {
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const spec = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightEmptyItemDemand.tla', import.meta.url));
  const config = readFileSync(spec.replace(/\.tla$/, '.cfg'), 'utf8');
  const temporary = mkdtempSync(join(tmpdir(), 'empty-demand-'));
  let traces = 0;
  try {
    for (const count of [1, 2]) {
      const cfg = join(temporary, 'scope.cfg');
      writeFileSync(cfg, config.replace('Items = 2', 'Items = ' + count));
      for (const kind of ['x', 'X']) {
        const captured = execFileSync(process.execPath, ['--conditions=react-server',
          fileURLToPath(import.meta.url), artifacts, checker, kind, String(count)],
        { encoding: 'utf8', timeout: 10000 });
        const bytes = Buffer.from(captured.trim(), 'base64');
        const expected = Buffer.from('1:A0,'.repeat(count) + '1:C\n');
        const prefix = bytes.subarray(0, bytes.length - expected.length);
        const suffix = bytes.subarray(prefix.length);
        assert.deepEqual(suffix, expected);
        assert.equal(prefix.toString(), '1:' + kind + '\n0:{"sequence":"$1"}\n');

        const cuts = [[], ...Array.from({ length: suffix.length - 1 }, (_, i) => [i + 1]),
          Array.from({ length: suffix.length - 1 }, (_, i) => i + 1)];
        for (const partition of cuts) {
          for (const demand of ['early', 'late', 'mixed']) {
            const input = new PassThrough();
            const closed = once(input, 'end');
            const root = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
            input.write(prefix);
            const { sequence } = await root;
            const iterator = sequence[Symbol.asyncIterator]();
            assert.equal(iterator === sequence, kind === 'x');
            const arrayBuffers = new Set();
            const delivered = [];
            const trace = [{ state: { rows: 0, arrived: 0, calls: 0, delivered: [] } }];
            const observe = (action, state) =>
              trace.push({ action, state: { ...state, delivered: [...delivered] } });
            // Capture is complete before replay. Exactly one Emit per observed suffix row.
            for (let rows = 1; rows <= count + 1; rows++) observe('Emit', { rows });
            let calls = 0, previous = 0;
            const demandOne = () => {
              const ordinal = ++calls;
              iterator.next().then(({ value, done }) => {
                assert.equal(delivered.length, ordinal - 1);
                assert.equal(done, ordinal === count + 1);
                if (done) {
                  assert.equal(value, undefined);
                  delivered.push(['done', 'undefined']);
                } else {
                  assert.equal(Object.getPrototypeOf(value), ArrayBuffer.prototype);
                  assert.equal(value.byteLength, 0);
                  assert(!arrayBuffers.has(value));
                  arrayBuffers.add(value);
                  delivered.push(['ArrayBuffer', value.byteLength, ordinal]);
                }
              }, error => { throw error; });
              observe('Demand', { calls });
            };
            if (demand === 'early') while (calls < count + 1) demandOne();
            if (demand === 'mixed') demandOne();
            for (const n of [...partition, suffix.length]) {
              input.write(suffix.subarray(previous, n));
              previous = n;
              observe('Receive', { arrived: n });
              if (demand === 'mixed' && calls <= count) demandOne();
            }
            while (calls < count + 1) demandOne();
            assert.equal(delivered.length, count + 1);
            input.end();
            await closed;

            const file = join(temporary, 'source.jsonl');
            writeFileSync(file, trace.map(entry => JSON.stringify(entry)).join('\n') + '\n');
            try {
              execFileSync(checker, ['conform', '-config', cfg, '-trace', file, spec],
                { encoding: 'utf8', timeout: 2000 });
            } catch (error) {
              throw new Error(`Trace failed (items=${count}, ${kind}, ${partition}, ${demand}): ${error.stdout}`,
                { cause: error });
            }
            traces++;
          }
        }
      }
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
  console.log(`Pinned React ${pin}: ${traces} empty ArrayBuffer demand traces conform`);
}
