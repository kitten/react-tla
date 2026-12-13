import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0181#b4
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

const [artifacts, checker, childKind] = process.argv.slice(2);
assert(artifacts && checker, 'usage: pnpm flight binary-definition-source --mode production -- <local .react dir> <everystate>');
assert.equal(process.env.NODE_ENV, 'production');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
assert.equal(readFileSync(join(artifacts, 'built.sha'), 'utf8').trim(), pin);
assert.equal(execFileSync('git', ['-C', join(artifacts, 'source'), 'rev-parse', 'HEAD'],
  { encoding: 'utf8' }).trim(), pin);
const require = createRequire(resolve(artifacts, 'source/build/node_modules/react/package.json'));
const packages = resolve(artifacts, 'source/build/node_modules');
assert(require.resolve('react-server-dom-webpack/server.node').startsWith(packages + '/'));
assert(require.resolve('react-server-dom-webpack/client.node').startsWith(packages + '/'));

const tags = { ArrayBuffer: 'A', Uint8Array: 'o', Uint16Array: 's', DataView: 'V' };
function make(kind) {
  const backing = Uint8Array.of(238, 238, 10, 44, 239).buffer;
  return kind === 'ArrayBuffer' ? backing.slice(2, 4)
    : new globalThis[kind](backing, 2, kind === 'Uint16Array' ? 1 : 2);
}

async function capture(kind) {
  assert(Object.hasOwn(tags, kind));
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const a = make(kind), b = make(kind);
  const sink = new PassThrough();
  const chunks = [];
  sink.on('data', chunk => chunks.push(Buffer.from(chunk)));
  const end = once(sink, 'end');
  renderToPipeableStream({ a, b, again: a, late: Promise.resolve(a) }, {},
    { onError(error) { throw error; } }).pipe(sink);
  await end;
  return Buffer.concat(chunks).toString('base64');
}

if (childKind) {
  assert(process.execArgv.includes('--conditions=react-server'));
  console.log(await capture(childKind));
} else {
  assert.match(execFileSync(checker, ['-h'], { encoding: 'utf8', timeout: 2000 }),
    /^everystate 0\.4\.7 /);
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const spec = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightBinaryDefinitionAlias.tla', import.meta.url));
  const cfg = spec.replace(/\.tla$/, '.cfg');
  const temporary = mkdtempSync(join(tmpdir(), 'binary-definition-alias-'));
  const file = join(temporary, 'source.jsonl');
  let traces = 0;
  try {
    for (const [kind, tag] of Object.entries(tags)) {
      const captured = execFileSync(process.execPath, ['--conditions=react-server',
        fileURLToPath(import.meta.url), artifacts, checker, kind],
      { encoding: 'utf8', timeout: 10000 });
      const bytes = Buffer.from(captured.trim(), 'base64');
      const word = Buffer.from('1:' + tag + '2,\n,2:' + tag + '2,\n,' +
        '0:{"a":"$1","b":"$2","again":"$0:a","late":"$@3"}\n3:"$0:a"\n');
      assert.deepEqual(bytes, word);
      assert.equal(bytes.length, 73);
      const cuts = [[], ...Array.from({ length: bytes.length - 1 }, (_, i) => [i + 1]),
        Array.from({ length: bytes.length - 1 }, (_, i) => i + 1), [5, 7, 12, 14, 64]];
      for (const partition of cuts) {
        for (const demand of ['early', 'retained', 'after-close']) {
          const input = new PassThrough();
          const handle = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
          const ended = once(input, 'end');
          const reject = error => { throw error; };
          const ids = new WeakMap();
          let nextID = 1, model, alias, closed = false, rootDemand = false, lateDemand = false;
          let rows = 0, arrived = 0;
          function value(native) {
            assert.equal(Object.getPrototypeOf(native), globalThis[kind].prototype);
            if (!ids.has(native)) ids.set(native, nextID++);
            const window = kind === 'ArrayBuffer' ? new Uint8Array(native)
              : new Uint8Array(native.buffer, native.byteOffset, native.byteLength);
            return [kind, ids.get(native), [...window]];
          }
          const trace = [];
          const observe = action => trace.push({
            ...(action ? { action } : {}),
            state: {
              kind, rows, arrived, closed, rootDemand, lateDemand,
              root: model ? [value(model.a), value(model.b), value(model.again)] : [],
              late: alias ? value(alias) : [],
            },
          });
          const demandRoot = () => {
            rootDemand = true;
            handle.then(result => {
              assert.equal(model, undefined);
              assert.deepEqual(Object.keys(result), ['a', 'b', 'again', 'late']);
              assert.equal(typeof result.late.then, 'function');
              model = result;
            }, reject);
            observe('DemandRoot');
          };
          const demandAlias = () => {
            lateDemand = true;
            model.late.then(result => {
              assert.equal(alias, undefined);
              alias = result;
            }, reject);
            observe('DemandAlias');
          };

          observe();
          // Capture already completed. Replay publication of its exact row prefix.
          while (rows < 4) {
            rows++;
            observe('Emit');
          }
          if (demand === 'early') demandRoot();
          for (const end of [...partition, bytes.length]) {
            input.write(bytes.subarray(arrived, end));
            arrived = end;
            observe('Receive');
            if (demand === 'early' && model && !lateDemand) demandAlias();
          }
          if (demand === 'retained') {
            demandRoot();
            demandAlias();
          }
          input.end();
          await ended;
          closed = true;
          observe('Close');
          if (demand === 'after-close') {
            demandRoot();
            demandAlias();
          }
          assert(model && alias, 'complete probe must observe both results');
          writeFileSync(file, trace.map(entry => JSON.stringify(entry)).join('\n') + '\n');
          try {
            execFileSync(checker, ['conform', '-hidden', '0', '-config', cfg, '-trace', file, spec],
              { encoding: 'utf8', timeout: 3000 });
          } catch (error) {
            throw new Error(`Trace failed (${kind}, cuts=${partition}, ${demand}): ${error.stdout}`,
              { cause: error });
          }
          traces++;
        }
      }
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
  console.log(`Pinned React ${pin}: ${traces} binary definition and retained alias traces conform`);
}
