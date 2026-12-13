import { requireFlightRunner } from './worker.mjs';
// LLP 0126 B12. Observe real production server bytes, client dispatch and next results.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { compileFunction } from 'node:vm';
import { fileURLToPath } from 'node:url';

requireFlightRunner(import.meta.url);

const [artifactArg, reportArg] = process.argv.slice(2);
assert(artifactArg && reportArg,
  'usage: pnpm flight single-shot-source --mode production -- <local .react directory> <new report dir>');
assert.equal(process.env.NODE_ENV, 'production');
const artifacts = resolve(artifactArg);
const report = resolve(reportArg);
mkdirSync(report);
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built', 'flight']) {
  assert.equal(readFileSync(join(artifacts, stamp + '.sha'), 'utf8').trim(), pin);
}
const source = join(artifacts, 'source');
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/'));
function bundle(pkg, name, imports = {}) {
  const file = join(dirname(load.resolve(pkg + '/package.json')), 'cjs', name + '.production.js');
  const require = createRequire(file);
  const module = { exports: {} };
  compileFunction(readFileSync(file, 'utf8'), ['exports', 'require', 'module', '__filename', '__dirname'],
    { filename: file })(module.exports, id => Object.hasOwn(imports, id) ? imports[id] : require(id),
    module, file, dirname(file));
  return module.exports;
}
const react = bundle('react', 'react.react-server');
const reactDOM = bundle('react-dom', 'react-dom.react-server', { react });
const { renderToPipeableStream } = bundle('react-server-dom-webpack',
  'react-server-dom-webpack-server.node', { react, 'react-dom': reactDOM });
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };

const start = ['1:x\n', 1, 120, '', 3];
const root = ['0:{"sequence":"$1"}\n', 0, 0, '{"sequence":"$1"}', 2];
const close = ['1:C\n', 1, 67, '', 3];
const mixed = [
  ['1:[1]\n', 1, 0, '[1]', 2],
  ['1:T0,', 1, 84, '', 5],
  ['1:T2,é', 1, 84, 'é', 5],
];
const profiles = { zero: [start, root, close], mixed: [start, root, ...mixed, close] };
let config;
function conform(label, trace, expected = 0) {
  const file = join(report, label + '.jsonl');
  writeFileSync(file, trace.map(o => JSON.stringify(o)).join('\n') + '\n');
  const run = spawnSync('pnpm', ['--offline', '--config.verify-deps-before-run=false', 'exec',
    'everystate', 'conform', '-config', config, '-trace', file, 'FlightSingleShot'], {
    cwd: fileURLToPath(new URL('../../tree/l4/flight-wire/', import.meta.url)),
    encoding: 'utf8', timeout: 10_000,
  });
  assert.ifError(run.error);
  writeFileSync(join(report, label + '.log'), run.stdout + run.stderr);
  assert.equal(run.status, expected, run.stdout + run.stderr);
}

async function produce(profile) {
  async function* authored() {
    if (profile === 'mixed') {
      yield [1];
      yield '';
      yield 'é';
    }
  }
  const sink = new PassThrough();
  const chunks = [];
  sink.on('data', chunk => chunks.push(chunk));
  const end = finished(sink, { signal: AbortSignal.timeout(2000) });
  renderToPipeableStream({ sequence: authored() }, {}, {
    onError(error) { sink.destroy(error); },
  }).pipe(sink);
  await end;
  return Buffer.concat(chunks);
}

function token({ done, value }) {
  assert.equal(typeof done, 'boolean');
  if (done) {
    assert.equal(value, undefined);
    return ['undefined', true];
  }
  if (Array.isArray(value)) {
    assert.deepEqual(value, [1]);
    return ['array', false];
  }
  assert(value === '' || value === 'é');
  return [value === '' ? 'empty' : 'utf8', false];
}

async function replay(bytes, fixtures, cuts, when) {
  let offset = 0, issued = 0, eof = false, closes = 0;
  const events = [], callbacks = [], trace = [], rejection = [];
  const want = fixtures.length;
  const results = Array.from({ length: want }, () => ['uncalled', false]);
  function snap() {
    trace.push({ state: structuredClone({ offset, events, issued, results, eof }) });
  }
  const sink = new PassThrough();
  let wireStart = 0;
  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'binary') callbacks.push(args[0]);
    if (event === 'close') closes++;
    if (event !== 'row') return;
    const [wire, id, tag, body, header] = fixtures[events.length];
    assert.deepEqual(args, [id, tag, body]);
    events.push({ id: args[0], tag: args[1], body: Array.from(Buffer.from(args[2]),
      (c, i) => ({ c, w: wireStart + header + i + 1 })) });
    wireStart += Buffer.byteLength(wire);
  };
  try {
    // Acquire the real root only when the first request is owed.
    const response = createFromNodeStream(sink, manifest);
    let sequence;
    async function issue(limit) {
      if (limit <= issued) return;
      sequence ??= (await Promise.race([
        Promise.resolve(response),
        new Promise((_, reject) => {
          const timer = setTimeout(() => reject(Error('root did not settle')), 1000);
          timer.unref();
        }),
      ])).sequence;
      assert.equal(sequence[Symbol.asyncIterator](), sequence);
      while (issued < limit) {
        const i = issued++;
        results[i] = ['pending', false];
        Promise.resolve(sequence.next()).then(result => { results[i] = token(result); })
          .catch(error => rejection.push(error));
        await setImmediate();
        assert.deepEqual(rejection, []);
        snap();
      }
    }
    snap();
    for (const end of cuts) {
      const expectedLength = end - offset;
      sink.write(bytes.subarray(offset, end));
      offset = end;
      await setImmediate();
      assert.equal(callbacks.shift(), expectedLength);
      assert.deepEqual(rejection, []);
      snap();
      await issue(when(offset, false));
    }
    const end = finished(sink, { signal: AbortSignal.timeout(2000), readable: false });
    sink.end();
    await end;
    await setImmediate();
    assert.equal(closes, 1);
    assert.deepEqual(callbacks, []);
    eof = true;
    snap();
    await issue(when(offset, true));
    assert.equal(issued, want);
    assert.equal(events.length, fixtures.length);
    assert(results.every(([value]) => value !== 'pending' && value !== 'uncalled'));
    return trace;
  } finally {
    delete globalThis.__rtlaFlightClient;
    sink.destroy();
  }
}

const modelDir = fileURLToPath(new URL('../../tree/l4/flight-wire/', import.meta.url));
for (const [profile, fixtures] of Object.entries(profiles)) {
  config = join(report, profile + '.cfg');
  writeFileSync(config, readFileSync(join(modelDir, 'FlightSingleShot.cfg'), 'utf8').replace('"mixed"', '"' + profile + '"'));
  const bytes = await produce(profile);
  assert.deepEqual(bytes, Buffer.from(fixtures.map(row => row[0]).join('')));
  let end = 0;
  const rows = fixtures.map(row => end += Buffer.byteLength(row[0]));
  const bytewise = Array.from({ length: bytes.length }, (_, i) => i + 1);
  for (const [shape, cuts] of Object.entries({ rows, bytewise, whole: [bytes.length] })) {
    for (const [demand, when] of Object.entries({
      early: offset => offset >= rows[1] ? fixtures.length : 0,
      split: offset => offset === bytes.length ? fixtures.length : offset >= rows[1] ? fixtures.length - 3 : 0,
      late: (_, eof) => eof ? fixtures.length : 0,
    })) {
      const trace = await replay(bytes, fixtures, cuts, when);
      conform([profile, shape, demand].join('-'), trace);
      if (profile === 'mixed' && shape === 'bytewise' && demand === 'early') {
        const wrong = structuredClone(trace);
        wrong.find(o => o.state.issued === 6 && o.state.offset === rows[1])
          .state.results[3] = ['undefined', true];
        conform('premature-terminal', wrong, 20);
        const extra = structuredClone(trace);
        extra.at(-1).state.results[5] = ['utf8', false];
        conform('replayed-extra', extra, 20);
      }
    }
  }
}
console.log('18 conforming traces, two rejected controls');
