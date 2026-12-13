import { requireFlightRunner } from './worker.mjs';
// @ref LLP 0242#b4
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

const [artifacts, checker, childKind, childPlacement] = process.argv.slice(2);
assert(artifacts && checker, 'usage: pnpm flight binary-window-bound --mode production -- <local .react dir> <native-everystate>');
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
function make(kind, empty) {
  const bytes = empty ? [] : payload(kind);
  if (kind === 'ArrayBuffer') return Uint8Array.from(bytes).buffer;
  const start = width(kind);
  const backing = new Uint8Array(start + bytes.length + 1).fill(238);
  backing.set(bytes, start);
  return new globalThis[kind](backing.buffer, start, empty ? 0 : 1);
}

function flight(side) {
  const name = 'react-server-dom-webpack/' + side + '.node';
  assert(require.resolve(name).startsWith(packages + '/'));
  return require(name);
}

async function capture(kind, placement) {
  assert(Object.hasOwn(tags, kind));
  const a = make(kind, false);
  assert(['promise', 'iterator'].includes(placement));
  const promise = placement === 'promise';
  const late = promise ? Promise.withResolvers() : undefined;
  const root = promise ? { late: late.promise }
    : { a, b: make(kind, false), again: a, seq: { async *[Symbol.asyncIterator]() {
      yield make(kind, true);
      yield make(kind, true);
    } } };
  const sink = new PassThrough();
  const chunks = [];
  sink.on('data', chunk => chunks.push(Buffer.from(chunk)));
  const end = once(sink, 'end');
  const first = promise ? once(sink, 'data') : undefined;
  flight('server').renderToPipeableStream(root, {},
    { onError(error) { throw error; } }).pipe(sink);
  if (promise) {
    await first;
    late.resolve(a);
  }
  await end;
  return Buffer.concat(chunks).toString('base64');
}

if (childKind) {
  assert(process.execArgv.includes('--conditions=react-server'));
  console.log(await capture(childKind, childPlacement));
} else {
  assert.match(execFileSync(checker, ['-h'], { encoding: 'utf8', timeout: 2000 }),
    /^everystate 0\.4\.7 /);
  const { createFromNodeStream } = flight('client');
  const spec = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightBinaryWindowBound.tla', import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), 'binary-window-bound-'));
  const traceFile = join(dir, 'trace.jsonl');
  const traces = { iterator: 0, promise: 0 };
  try {
    const profiles = Object.entries(tags).flatMap(([kind, tag]) =>
      ['iterator', 'promise'].map(placement => ({ kind, tag, placement })));
    for (const { kind, tag, placement } of profiles) {
      const promise = placement === 'promise';
      const lastRow = promise ? 3 : 7;
      const demandLimit = promise ? 1 : 3;
      const captureText = execFileSync(process.execPath, ['--conditions=react-server',
        fileURLToPath(import.meta.url), artifacts, checker, kind, placement],
      { encoding: 'utf8', timeout: 10000 });
      const bytes = Buffer.from(captureText.trim(), 'base64');
      const w = width(kind);
      const definition = id => [Buffer.from(id + ':' + tag + w + ','), payload(kind)];
      const word = Buffer.concat(promise ? [
        Buffer.from('0:{"late":"$@1"}\n'), ...definition(2), Buffer.from('1:"$2"\n'),
      ] : [
        ...definition(1), ...definition(2),
        Buffer.from('3:X\n0:{"a":"$1","b":"$2","again":"$0:a","seq":"$3"}\n' +
          ('3:' + tag + '0,').repeat(2) + '3:C\n'),
      ]);
      assert.deepEqual(bytes, word, `${kind} ${placement}`);
      const singles = Array.from({ length: bytes.length - 1 }, (_, i) => i + 1);
      const boundaries = promise ? [17, 22, 22 + w]
        : [5, 5 + w, 10 + w, 10 + 2 * w, 14 + 2 * w, 62 + 2 * w, 67 + 2 * w, 72 + 2 * w];
      const partitions = [[], ...singles.map(n => [n]), singles, boundaries];
      for (const cuts of partitions) {
        for (const schedule of ['early', 'after-receive', 'after-close']) {
          const input = new PassThrough();
          const ended = once(input, 'end');
          const handle = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
          const reject = error => { throw error; };
          const ids = new WeakMap();
          const trace = [];
          const delivered = [];
          let rows = 0, arrived = 0, rootDemand = false, calls = 0, closed = false;
          let nextID = 1, model, iterator;
          function value(native) {
            assert.equal(Object.getPrototypeOf(native), globalThis[kind].prototype);
            if (!ids.has(native)) ids.set(native, nextID++);
            const window = kind === 'ArrayBuffer' ? new Uint8Array(native)
              : new Uint8Array(native.buffer, native.byteOffset, native.byteLength);
            return [kind, ids.get(native), [...window]];
          }
          function observe(action) {
            const root = model
              ? (promise ? ['promise'] : [value(model.a), value(model.b), value(model.again)])
              : [];
            trace.push({ ...(action ? { action } : {}), state: {
              placement, kind, rows, arrived, rootDemand, calls, closed,
              root,
              delivered: [...delivered],
            } });
          }
          function demandRoot() {
            rootDemand = true;
            handle.then(result => {
              assert.equal(model, undefined);
              model = result;
              assert.deepEqual(Object.keys(model), promise ? ['late'] : ['a', 'b', 'again', 'seq']);
              if (promise) {
                assert.equal(typeof model.late.then, 'function');
              } else {
                iterator = model.seq[Symbol.asyncIterator]();
                assert.notEqual(iterator, model.seq);
              }
            }, reject);
            observe('DemandRoot');
          }
          function drain() {
            if (promise && calls === 0) {
              calls++;
              model.late.then(native => {
                assert.equal(delivered.length, 0);
                delivered.push(value(native));
              }, reject);
              observe('Demand');
            }
            while (!promise && calls < demandLimit) {
              const ordinal = ++calls;
              iterator.next().then(({ value: native, done }) => {
                assert.equal(delivered.length, ordinal - 1);
                assert.equal(done, ordinal === 3);
                if (done) assert.equal(native, undefined);
                delivered.push(done ? ['done', 'undefined'] : value(native));
              }, reject);
              observe('Demand');
            }
          }

          observe();
          while (rows < lastRow) {
            rows++;
            observe('Emit');
          }
          if (schedule === 'early') demandRoot();
          for (const end of [...cuts, bytes.length]) {
            input.write(Uint8Array.from(bytes.subarray(arrived, end)));
            arrived = end;
            observe('Receive');
            if (schedule === 'early' && model) drain();
          }
          if (schedule === 'after-receive') {
            demandRoot();
            drain();
          }
          input.end();
          await ended;
          closed = true;
          observe('Close');
          if (schedule === 'after-close') {
            demandRoot();
            drain();
          }
          assert.equal(delivered.length, demandLimit);
          writeFileSync(traceFile, trace.map(entry => JSON.stringify(entry)).join('\n') + '\n');
          try {
            execFileSync(checker, ['conform', '-hidden', '0', '-config', spec.replace(/\.tla$/, '.cfg'),
              '-trace', traceFile, spec], { encoding: 'utf8', timeout: 3000 });
          } catch (error) {
            throw new Error(`Trace failed (${kind}, ${placement}, cuts=${cuts}, ${schedule}): ${error.stdout}`, { cause: error });
          }
          traces[placement]++;
        }
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(`Pinned React ${pin}: ${traces.iterator} iterator and ${traces.promise} one-Promise binary window traces conform`);
}
