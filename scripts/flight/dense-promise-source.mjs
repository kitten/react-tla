import { requireFlightRunner } from './worker.mjs';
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
import { compileFunction } from 'node:vm';

requireFlightRunner(import.meta.url);

const [artifacts, reports, checker, captureMode] = process.argv.slice(2);
assert(artifacts && reports && checker,
  'usage: pnpm flight dense-promise-source -- <local .react dir> <new report dir> <native everystate>');
assert.equal(process.env.NODE_ENV, 'production');
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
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

function bundlePath(role) {
  const entry = load.resolve('react-server-dom-webpack/' + role + '.node');
  return join(entry, '..', 'cjs', 'react-server-dom-webpack-' + role + '.node.production.js');
}

function loadProbedServer(observe) {
  const filename = bundlePath('server');
  let source = readFileSync(filename, 'utf8');
  function insert(anchor, replacement) {
    assert.equal(source.split(anchor).length, 2, 'non-unique probe anchor: ' + anchor);
    source = source.replace(anchor, replacement);
  }
  // Evaluate a read-only instrumented copy, resolving dependencies from the original bundle.
  insert('abortSet.add(task);\n  return task;',
    'abortSet.add(task);\n  observe("unit", request, task.unit);\n  return task;');
  insert('var ledgers = ensureRequestLedgers(unit.request),\n      pending = unit.dirtyReferences;',
    'observe("before-edge", unit.request, unit, row);\n    $&');
  insert(': pending.has(row) || pending.add(row);',
    '$&\n    observe("after-edge", unit.request, unit, row);');
  insert('function pushModelChunk(request, id, json) {',
    '$&\n  observe("model", request, undefined, id);');
  insert('function completeWork(request) {',
    '$&\n  observe("complete", request);');
  insert('} finally {\n      (request.flushScheduled = !1),',
    '} finally {\n      observe("flush", request);\n      (request.flushScheduled = !1),');
  insert('request.destination.end(),\n      (request.destination = null)));',
    'observe("close", request),\n      $&');
  const mod = { exports: {} };
  compileFunction(source, ['exports', 'require', 'module', 'observe'], { filename })(
    mod.exports, createRequire(filename), mod, observe);
  return mod.exports;
}

function watchProducer() {
  const samples = [];
  const units = [];
  let requestSeen;
  function observe(event, request, unit, row) {
    requestSeen ??= request;
    assert.strictEqual(request, requestSeen);
    if (event === 'unit') {
      assert(unit);
      assert.equal(unit.id, units.length);
      assert.strictEqual(unit.creator, units.length ? units[0] : null);
      units.push(unit);
      assert.strictEqual(request.rootUnit, units[0]);
    }
    if (event.endsWith('-edge')) {
      assert.strictEqual(unit, units[0]);
      assert.equal(row, units[1].id);
      assert.notStrictEqual(unit, units[1]);
    }
    const ledger = request.ledgers;
    const dirty = ledger?.dirtyUnits ?? [];
    if (dirty.length) assert.deepEqual(dirty.map(u => u === units[0]), [true]);
    const refs = dirty.flatMap(u => {
      const refs = u.dirtyReferences;
      return (refs === null ? [] : typeof refs === 'number' ? [refs] : [...refs])
        .map(target => [u.id, target]);
    });
    const fields = {
      refs,
      declarations: units.filter(u => u.declared).map(u => u.id),
      nextId: request.nextChunkId,
      debt: request.pendingChunks,
    };
    const ledgerState = {
      allocated: ledger !== null,
      hasDeclarationTable: ledger !== null && ledger.declarations !== null,
      hasForwardedTotals: ledger !== null && ledger.forwardedTotals !== null,
      queued: request.completedLedgerChunks.length,
      units: units.map(u => ({ id: u.id, creator: u.creator?.id ?? null, clean: u.dirtyReferences === null })),
    };
    assert.equal(ledgerState.hasDeclarationTable, false);
    assert.equal(ledgerState.hasForwardedTotals, false);
    assert.equal(ledgerState.queued, 0);
    assert(units.every(u => u.totals === null && u.dirtyDeltas === null));
    assert.deepEqual(fields.declarations, []);
    const buffered = event === 'after-edge' || samples.some(s => s.event === 'after-edge');
    assert.equal(ledgerState.allocated, buffered);
    assert.deepEqual(fields.refs, buffered ? [[0, 1]] : []);
    assert.equal(units[1]?.dirtyReferences ?? null, null);
    samples.push({ event, row, ...ledgerState, fields });
  }
  function fields(event, debt) {
    const sample = samples.at(-1);
    assert.equal(sample.event, event);
    assert.equal(sample.fields.nextId, 2);
    assert.equal(sample.fields.debt, debt);
    return sample.fields;
  }
  function finish() {
    const edges = samples.filter(s => s.event.endsWith('-edge'));
    assert.deepEqual(edges.map(s => s.event), ['before-edge', 'after-edge']);
    assert.deepEqual(edges.map(s => [s.fields.nextId, s.fields.debt]), [[2, 2], [2, 2]]);
    assert.deepEqual(samples.filter(s => s.event === 'unit').map(s => s.fields.debt), [1, 2]);
    assert.deepEqual(samples.filter(s => s.event === 'model').map(s => s.row), [0, 1]);
    const lastModel = samples.findLastIndex(s => s.event === 'model');
    assert(samples.slice(lastModel + 1, -1).some(s => s.event === 'complete'));
  }
  return { observe, fields, finish, samples };
}

async function capture(mode, probed) {
  const probe = probed ? watchProducer() : null;
  const { renderToPipeableStream } = probe
    ? loadProbedServer(probe.observe)
    : load('react-server-dom-webpack/server.node');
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
    snap('Offer', { offered, ...probe?.fields('flush', 2 - offered) });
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
        snap('PublishRoot', { published: [rootRow], ...probe?.fields('model', 2) });
        rootPublished.resolve();
      } else {
        assert.equal(id, 1);
        assert.equal(json, resultJson);
        snap('PublishResult', {
          published: [rootRow, resultRow],
          ...probe?.fields('model', 2 - rowEnd.indexOf(offset)),
        });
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
    snap('End', probe?.fields('close', 0));
  } finally {
    delete globalThis.__rtlaFlight;
  }
  assert.deepEqual(events.filter(([event]) => event === 'new').map(([, id]) => id), [0, 1]);
  assert.deepEqual(events.filter(([event]) => event === 'attempt').map(([, id]) => id), [0, 1]);
  assert.deepEqual(events.filter(([event]) => event === 'ping').map(([, id]) => id), [1]);
  assert.equal(events.filter(([event]) => event === 'model').length, 2);
  const bytes = Buffer.concat(chunks);
  assert.deepEqual(bytes, expected);
  probe?.finish();
  process.stdout.write(JSON.stringify({ wire: bytes.toString('base64'), trace, samples: probe?.samples }) + '\n');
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
  await capture(captureMode, process.argv[6] === 'probe');
} else {
  mkdirSync(reports);
  const model = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightDensePromise.tla', import.meta.url));
  const cfg = model.replace(/\.tla$/, '.cfg');
  const bin = resolve(checker);
  assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
  function conform(label, trace, rejectedAction) {
    const file = resolve(reports, label + '.jsonl');
    writeFileSync(file, trace.map(obs => JSON.stringify(obs)).join('\n') + '\n');
    const result = spawnSync(bin, ['conform', '-config', cfg, '-trace', file, model],
      { encoding: 'utf8', timeout: 3000, cwd: resolve(reports) });
    const log = (result.stdout ?? '') + (result.stderr ?? '');
    writeFileSync(file.replace(/\.jsonl$/, '.log'), log);
    assert.ifError(result.error);
    assert.equal(result.status, rejectedAction ? 20 : 0, file);
    if (rejectedAction) assert(log.includes(rejectedAction + ' can happen here, but it does not produce the observed values.'), file);
  }
  const hashes = {};
  for (const role of ['server', 'client']) {
    hashes[role] = createHash('sha256').update(readFileSync(bundlePath(role))).digest('hex');
  }
  writeFileSync(resolve(reports, 'pin.json'), JSON.stringify({ pin, ...hashes }, null, 2) + '\n');
  let traces = 0;
  let control;
  for (const mode of ['pre-settled', 'early-pipe', 'late-pipe']) {
    const runCapture = (...args) => JSON.parse(execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, reports, checker, mode, ...args],
    { encoding: 'utf8', timeout: 5000 }));
    const original = runCapture();
    const { wire, trace: producer, samples } = runCapture('probe');
    assert.equal(wire, original.wire);
    const ordinary = structuredClone(producer);
    for (const obs of ordinary) {
      if (obs.action === 'End') delete obs.state;
      if (!obs.state) continue;
      for (const key of ['refs', 'declarations', 'nextId', 'debt']) delete obs.state.s[key];
    }
    assert.deepEqual(ordinary, original.trace);
    writeFileSync(resolve(reports, mode + '-producer.json'), JSON.stringify(samples, null, 2) + '\n');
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
  conform('detached-alias-control', detached, 'ExposeRoot');
  for (const [label, field, value] of [
    ['omitted-edge', 'refs', []],
    ['declared-edge', 'declarations', [0]],
    ['added-debt', 'debt', 3],
  ]) {
    const corrupt = structuredClone(control);
    corrupt.find(obs => obs.action === 'PublishRoot').state.s[field] = value;
    conform(label + '-control', corrupt, 'PublishRoot');
  }
  console.log(`Pinned React ${pin}: ${traces} traces conform, four observation controls rejected.`);
}
