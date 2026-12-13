import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0274#b5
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
assert(artifacts && checker, 'usage: pnpm flight binary-owners --mode production -- <local .react dir> <native-everystate>');
assert.equal(process.env.NODE_ENV, 'production');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
assert.equal(readFileSync(join(artifacts, 'built.sha'), 'utf8').trim(), pin);
assert.equal(readFileSync(join(artifacts, 'flight.sha'), 'utf8').trim(), pin);
assert.equal(execFileSync('git', ['-C', join(artifacts, 'source'), 'rev-parse', 'HEAD'],
  { encoding: 'utf8' }).trim(), pin);
const packages = resolve(artifacts, 'source/build/node_modules');
const require = createRequire(join(packages, 'react/package.json'));

const tags = {
  ArrayBuffer: 'A', DataView: 'V', Int8Array: 'O', Uint8Array: 'o', Uint8ClampedArray: 'U',
  Int16Array: 'S', Uint16Array: 's', Int32Array: 'L', Uint32Array: 'l',
  Float32Array: 'G', Float64Array: 'g', BigInt64Array: 'M', BigUint64Array: 'm',
};
const width = kind => globalThis[kind].BYTES_PER_ELEMENT ?? 1;
const payload = kind => Uint8Array.of(10, 44, 0, 58, 1, 2, 3, 4).slice(0, width(kind));
function make(kind) {
  const bytes = payload(kind);
  if (kind === 'ArrayBuffer') return bytes.buffer;
  const start = width(kind);
  const backing = new Uint8Array(start + bytes.length + 1).fill(238);
  backing.set(bytes, start);
  return new globalThis[kind](backing.buffer, start, 1);
}

function flight(side) {
  const name = 'react-server-dom-webpack/' + side + '.node';
  assert(require.resolve(name).startsWith(packages + '/'));
  return require(name);
}

function expected(kind) {
  const definition = id => Buffer.concat([
    Buffer.from(id + ':' + tags[kind] + width(kind) + ','), payload(kind),
  ]);
  return [
    definition(1), definition(2), Buffer.from('3:X\n'),
    Buffer.from('0:{"a":"$1","b":"$2","again":"$0:a","seq":"$3"}\n'),
    definition(5), Buffer.from('4:"$5"\n'), Buffer.from('3:C"$4"\n'),
  ];
}

async function capture(kind) {
  assert(Object.hasOwn(tags, kind));
  const a = make(kind);
  const gate = Promise.withResolvers();
  const root = { a, b: make(kind), again: a, seq: { async *[Symbol.asyncIterator]() {
    await gate.promise;
    return make(kind);
  } } };
  const sink = new PassThrough();
  const chunks = [];
  sink.on('data', chunk => chunks.push(Buffer.from(chunk)));
  const end = once(sink, 'end');
  const first = once(sink, 'data');
  flight('server').renderToPipeableStream(root, {},
    { onError(error) { throw error; } }).pipe(sink);
  await first;
  assert.deepEqual(Buffer.concat(chunks), Buffer.concat(expected(kind).slice(0, 4)));
  assert.equal(sink.writableEnded, false);
  gate.resolve();
  await end;
  return Buffer.concat(chunks).toString('base64');
}

if (childKind) {
  assert(process.execArgv.includes('--conditions=react-server'));
  console.log(await capture(childKind));
} else {
  assert.match(execFileSync(checker, ['-h'], { encoding: 'utf8', timeout: 2000 }),
    /^everystate 0\.4\.7 /);
  const { createFromNodeStream } = flight('client');
  const spec = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightBinaryOwners.tla', import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), 'binary-owners-'));
  const traceFile = join(dir, 'trace.jsonl');
  let traces = 0;
  try {
    for (const kind of Object.keys(tags)) {
      const captureText = execFileSync(process.execPath, ['--conditions=react-server',
        fileURLToPath(import.meta.url), artifacts, checker, kind],
      { encoding: 'utf8', timeout: 10000 });
      const bytes = Buffer.from(captureText.trim(), 'base64');
      const word = expected(kind);
      assert.deepEqual(bytes, Buffer.concat(word), kind);
      let offset = 0;
      const boundaries = word.flatMap((row, i) => {
        const cuts = [0, 1, 4].includes(i) ? [offset + 5, offset + row.length] : [offset + row.length];
        offset += row.length;
        return cuts;
      }).slice(0, -1);
      const singles = Array.from({ length: bytes.length - 1 }, (_, i) => i + 1);
      for (const cuts of [[], ...singles.map(n => [n]), singles, boundaries]) {
        for (const schedule of ['early', 'after-receive', 'after-close']) {
          const input = new PassThrough();
          const ended = once(input, 'end');
          const handle = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
          const reject = error => { throw error; };
          const roles = new WeakMap();
          const trace = [];
          let arrived = 0, rootDemand = false, nextDemand = false, closed = false;
          let model, iterator, terminal;

          function value(native, role) {
            assert.equal(Object.getPrototypeOf(native), globalThis[kind].prototype);
            if (!roles.has(native)) roles.set(native, role);
            const window = kind === 'ArrayBuffer' ? new Uint8Array(native)
              : new Uint8Array(native.buffer, native.byteOffset, native.byteLength);
            return [kind, roles.get(native), [...window]];
          }
          function observe(action) {
            trace.push({ ...(action ? { action } : {}), state: {
              kind, arrived, rootDemand, nextDemand, closed,
              root: model ? [value(model.a, 'a'), value(model.b, 'b'),
                value(model.again, 'unexpected'), 'sequence'] : [],
              result: terminal ? [terminal.done, value(terminal.value, 'return')] : [],
            } });
          }
          function demandRoot() {
            rootDemand = true;
            handle.then(result => {
              assert.equal(model, undefined);
              assert.deepEqual(Object.keys(result), ['a', 'b', 'again', 'seq']);
              model = result;
              iterator = model.seq[Symbol.asyncIterator]();
              assert.notEqual(iterator, model.seq);
            }, reject);
            observe('DemandRoot');
          }
          function demandNext() {
            nextDemand = true;
            iterator.next().then(result => {
              assert.equal(terminal, undefined);
              terminal = result;
            }, reject);
            observe('DemandNext');
          }

          observe();
          for (const _row of word) observe('Emit');
          if (schedule === 'early') demandRoot();
          for (const end of [...cuts, bytes.length]) {
            input.write(Uint8Array.from(bytes.subarray(arrived, end)));
            arrived = end;
            observe('Receive');
            if (schedule === 'early' && model && !nextDemand) demandNext();
          }
          if (schedule === 'after-receive') {
            demandRoot();
            demandNext();
          }
          input.end();
          await ended;
          closed = true;
          observe('Close');
          if (schedule === 'after-close') {
            demandRoot();
            demandNext();
          }
          assert(model && terminal);
          writeFileSync(traceFile, trace.map(entry => JSON.stringify(entry)).join('\n') + '\n');
          try {
            execFileSync(checker, ['conform', '-hidden', '0', '-config', spec.replace(/\.tla$/, '.cfg'),
              '-trace', traceFile, spec], { encoding: 'utf8', timeout: 3000 });
          } catch (error) {
            throw new Error(`Trace failed (${kind}, cuts=${cuts}, ${schedule}): ${error.stdout}`, { cause: error });
          }
          traces++;
        }
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(`Pinned React ${pin}: ${traces} binary owner traces conform`);
}
