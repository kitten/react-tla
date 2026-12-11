// LLP 0188 B1. Observe the pinned server and replay its actual bytes to the pinned reader.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const [artifacts, reports, checker, captureMode] = process.argv.slice(2);
assert(artifacts && reports && checker,
  'usage: check-flight-dense-promise-source.mjs <local .react dir> <new report dir> <native everystate>');
assert.equal(process.env.NODE_ENV, 'production');
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 3000 }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));
const rootJson = '["$@1","$@1"]';
const resultJson = '"$$🍐"';
const expected = Buffer.from('0:' + rootJson + '\n1:' + resultJson + '\n');
const rootRow = { owner: 0, roles: [1, 1], text: 'none' };
const resultRow = { owner: 1, roles: [], text: 'pear' };
const rowEnd = [0, 16, 27];

function record(trace, action, fields, params) {
  trace.push({ action, params, state: fields && { s: { ...fields, '...': 0 } } });
}

async function capture(mode) {
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  const trace = [{}];
  const snap = (...args) => record(trace, ...args);
  const chunks = [];
  let offset = 0;
  const stream = new PassThrough();
  stream.on('data', chunk => {
    chunks.push(chunk);
    offset += chunk.byteLength;
    const offered = rowEnd.indexOf(offset);
    assert(offered > 0, 'host writes must end at a complete row in this profile');
    snap('Offer', { offered });
  });
  const finishedStream = finished(stream, { signal: AbortSignal.timeout(3000) });
  const rootPublished = Promise.withResolvers();
  const resultPublished = Promise.withResolvers();
  const p = Promise.withResolvers();
  const events = [];
  function settle() {
    p.resolve('$🍐');
    snap('Settle');
  }
  if (mode === 'pre-settled') settle();
  globalThis.__rtlaFlight = (event, id, json) => {
    events.push([event, id, json]);
    if (event === 'model') {
      if (id === 0) {
        assert.equal(json, rootJson);
        snap('PublishRoot', { published: [rootRow] });
        rootPublished.resolve();
      } else {
        assert.equal(id, 1);
        assert.equal(json, resultJson);
        snap('PublishResult', { published: [rootRow, resultRow] });
        resultPublished.resolve();
      }
    } else if (event === 'ping' && id === 1) {
      snap('Ping');
    }
  };
  try {
    const render = renderToPipeableStream([p.promise, p.promise], {}, {
      onError(error) { stream.destroy(error); },
    });
    if (mode !== 'pre-settled') await rootPublished.promise;
    if (mode === 'late-pipe') {
      settle();
      await resultPublished.promise;
    }
    snap('Attach');
    render.pipe(stream);
    if (mode === 'early-pipe') settle();
    await finishedStream;
    snap('End');
  } finally {
    delete globalThis.__rtlaFlight;
  }
  assert.deepEqual(events.filter(([event]) => event === 'new').map(([, id]) => id), [0, 1]);
  assert.deepEqual(events.filter(([event]) => event === 'attempt').map(([, id]) => id), [0, 1]);
  assert.deepEqual(events.filter(([event]) => event === 'ping').map(([, id]) => id), [1]);
  assert.equal(events.filter(([event]) => event === 'model').length, 2);
  const bytes = Buffer.concat(chunks);
  assert.deepEqual(bytes, expected);
  process.stdout.write(JSON.stringify({ wire: bytes.toString('base64'), trace }) + '\n');
}

async function replay(trace, bytes, cuts, demandMode) {
  const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
  const snap = (...args) => record(trace, ...args);
  const stream = new PassThrough();
  let stage, roles;
  const dispatch = [];
  const initialized = [];
  let closed = 0;
  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'stages') [stage] = args;
    if (event === 'row') dispatch.push(args);
    if (event === 'initialize') initialized.push(args);
    if (event === 'close') closed++;
  };
  try {
    const root = createFromNodeStream(stream, { moduleMap: {}, serverModuleMap: null, moduleLoading: null });
    const rejections = [];
    const reject = error => rejections.push(error);
    const observed = ['none', 'none'];
    let calls = 0;
    function demandRoot() {
      snap('DemandRoot', { rootDemand: true });
      root.then(model => {
        assert.equal(roles, undefined);
        assert.equal(Object.getPrototypeOf(model), Array.prototype);
        assert.deepEqual(Object.keys(model), ['0', '1']);
        assert.equal(model.length, 2);
        assert.strictEqual(model[0], model[1]);
        assert.equal(typeof model[0].then, 'function');
        roles = model;
        snap('ExposeRoot', { roles: [1, 1] });
      }, reject);
    }
    function demand(i) {
      assert(roles);
      calls++;
      snap('Demand', undefined, [i]);
      roles[i - 1].then(value => {
        assert.equal(value, '$🍐');
        assert.equal(observed[i - 1], 'none');
        if (observed.every(result => result === 'none')) {
          assert.equal(stage(1), 'fulfilled');
          snap('Initialize', { cell: 'value', value: 'pear' });
        }
        observed[i - 1] = 'pear';
        snap('NotifyOne', { results: observed.slice() }, [i]);
      }, reject);
    }

    if (demandMode !== 'after-eof') demandRoot();
    let offset = 0;
    for (const end of cuts) {
      snap('Receive', { bytes: end });
      stream.write(bytes.subarray(offset, end));
      const rows = [];
      if (offset < 16 && end >= 16) rows.push([0, 0, rootJson]);
      if (offset < 27 && end >= 27) rows.push([1, 0, resultJson]);
      assert.deepEqual(dispatch.splice(0), rows);
      if (end < 27) assert.equal(stage(1), roles ? 'pending' : 'absent');
      if (end === 16 && ['split-demand', 'both-early'].includes(demandMode)) {
        demand(2);
        if (demandMode === 'both-early') demand(1);
        assert.deepEqual(observed, ['none', 'none']);
      }
      offset = end;
    }
    if (demandMode === 'after-receipt') {
      assert.equal(stage(1), 'resolved_model');
      demand(1);
      demand(2);
    }
    const end = finished(stream, { signal: AbortSignal.timeout(3000) });
    stream.end();
    await end;
    assert.equal(closed, 1);
    snap('EOF', { eof: true });
    if (demandMode === 'after-eof') {
      assert.deepEqual([stage(0), stage(1)], ['resolved_model', 'resolved_model']);
      demandRoot();
      demand(2);
      demand(1);
    }
    if (demandMode === 'split-demand') demand(1);
    assert.equal(calls, 2);
    assert.equal(stage(1), 'fulfilled');
    assert.deepEqual(rejections, []);
    assert.deepEqual(observed, ['pear', 'pear']);
    assert.deepEqual(initialized, [['resolved_model', rootJson], ['resolved_model', resultJson]]);
  } finally {
    delete globalThis.__rtlaFlightClient;
  }
}

if (captureMode) {
  await capture(captureMode);
} else {
  mkdirSync(reports);
  const model = fileURLToPath(new URL('../tree/l4/flight-wire/FlightDensePromise.tla', import.meta.url));
  const cfg = model.replace(/\.tla$/, '.cfg');
  const bin = resolve(checker);
  assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
  function conform(label, trace, fail = false) {
    const file = resolve(reports, label + '.jsonl');
    writeFileSync(file, trace.map(obs => JSON.stringify(obs)).join('\n') + '\n');
    const result = spawnSync(bin, ['conform', '-config', cfg, '-trace', file, model],
      { encoding: 'utf8', timeout: 3000, cwd: resolve(reports) });
    writeFileSync(file.replace(/\.jsonl$/, '.log'), (result.stdout ?? '') + (result.stderr ?? ''));
    assert.ifError(result.error);
    assert.equal(result.status, fail ? 20 : 0, file);
  }
  const hashes = {};
  for (const role of ['server', 'client']) {
    const module = load.resolve('react-server-dom-webpack/' + role + '.node');
    const bundle = join(module, '..', 'cjs', 'react-server-dom-webpack-' + role + '.node.production.js');
    hashes[role] = createHash('sha256').update(readFileSync(bundle)).digest('hex');
  }
  writeFileSync(resolve(reports, 'pin.json'), JSON.stringify({ pin, ...hashes }, null, 2) + '\n');
  let traces = 0;
  let control;
  for (const mode of ['pre-settled', 'early-pipe', 'late-pipe']) {
    const { wire, trace: producer } = JSON.parse(execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, reports, checker, mode],
    { encoding: 'utf8', timeout: 5000 }));
    const bytes = Buffer.from(wire, 'base64');
    const runs = [
      [[27], 'after-eof'],
      [[16, 27], 'both-early'],
      [Array.from({ length: 27 }, (_, i) => i + 1), 'split-demand'],
      ...Array.from({ length: 26 }, (_, i) => [[i + 1, 27], 'after-receipt']),
    ];
    for (const [cuts, demand] of runs) {
      const trace = producer.slice();
      await replay(trace, bytes, cuts, demand);
      conform(mode + '-' + demand + '-' + cuts[0], trace);
      control ??= trace;
      traces++;
    }
  }
  const detached = structuredClone(control);
  detached.find(obs => obs.action === 'ExposeRoot').state.s.roles = [1, 2];
  conform('detached-alias-control', detached, true);
  console.log(`Pinned React ${pin}: ${traces} traces conform, detached alias rejected.`);
}
