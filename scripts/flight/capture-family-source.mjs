import { requireFlightRunner } from './worker.mjs';
// LLP 0192 B1 and LLP 0193 B1. The production capture runs in a react-server subprocess.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';

requireFlightRunner(import.meta.url);

const [artifacts, out, checker, child, layout, write, schedule, instrument] = process.argv.slice(2);
assert(artifacts && out && checker && process.env.NODE_ENV === 'production',
  'usage: pnpm flight capture-family-source --mode production -- <.react> <new-report-dir> <native-everystate> [pressure]');
const here = fileURLToPath(import.meta.url);
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 3000 }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));
const entry = role => 'react-server-dom-webpack/' + role + '.node';
const bundle = role => join(dirname(load.resolve(entry(role))), 'cjs',
  'react-server-dom-webpack-' + role + '.node.production.js');
const pear = '$🍐';
const turn = () => new Promise(resolve => setImmediate(resolve));
const step = (action, fields, params) => ({
  action, ...(fields && { state: { s: { ...fields, '...': 0 } } }), ...(params && { params }),
});

function profile(n, padding = 0) {
  const author = n === 1
    ? ['d1','d2','p1','p2','d3','t1','t2','t3']
    : ['t2','p2','d3','t1','d2','d1','p1','p2','t3','t2'];
  author.push(...Array.from({ length: padding }, (_, i) => n === 2 && i % 2 ? 'p2' : 'p1'));
  const k = n === 1 ? [4,7] : [8,3];
  const y = n === 1 ? [2,5,8] : [6,2,4];
  const [c,u,v] = n === 1 ? [3,6,9] : [7,9,5];
  const rows = [
    '', '1:K0', ...y.map(id => id + ':Y1'), '0:Q[null,[]]',
    c + ':Q["0",["' + y[n-1] + '"]]',
    u + ':Q["0",["' + y[2-n] + '"]]', v + ':Q["0",["' + y[2] + '"]]',
    u + ':F["' + k[0] + '"]', v + ':F["' + k[1] + '"]',
    '0:F' + JSON.stringify((n === 1 ? k.slice(0, 1) : k).map(String)),
    k[0] + ':Q["' + c + '",[]]', k[0] + ':Z["1",1]',
    k[1] + ':Q["0",[]]', k[1] + ':Z["1",1]',
    c + ':"$@' + k[0] + '"',
    '0:' + JSON.stringify(author.map(([type, index]) => type === 't' ? '$y' + y[index-1]
      : type === 'd' && Number(index) === n ? '$' + c
      : '$@' + k[index === '1' || type === 'd' && index === '2' ? 0 : 1])),
    ...k.map(id => id + ':"$$🍐"'),
  ];
  const handles = author.map(([type, index]) => type === 't' ? y[index-1]
    : k[index === '1' || type === 'd' && index === '2' ? 0 : 1]);
  const units = [[0,-1,0],[c,0,y[n-1]],[u,0,y[2-n]],[v,0,y[2]],[k[0],c,0],[k[1],0,0]];
  const key = row => {
    const i = rows.indexOf(row);
    assert(i > 0, 'unexpected wire row: ' + row);
    return i;
  };
  return { author, k, y, c, units, rows, key, handles };
}

function probed(role, edits, observe) {
  const filename = bundle(role);
  let js = readFileSync(filename, 'utf8');
  for (const [anchor, replacement] of edits) {
    assert.equal(js.split(anchor).length, 2, 'non-unique probe anchor: ' + anchor);
    js = js.replace(anchor, () => replacement);
  }
  const mod = { exports: {} };
  compileFunction(js, ['exports','require','module','observe'], { filename })(
    mod.exports, createRequire(filename), mod, observe);
  return mod.exports;
}

const pressurePadding = 400;
async function capture(n, writing, mode, instrumented) {
  const pressure = mode.startsWith('pressure-');
  const p = profile(n, pressure ? pressurePadding : 0);
  const vars = [Promise.withResolvers(), Promise.withResolvers()];
  const React = load('react');
  const ledger = React.createBitLedger();
  const captures = [0,0,1].map(j => React.captureLedgers(vars[j].promise, [ledger]));
  const args = { p: vars.map(v => v.promise), d: captures.map(x => x.data), t: captures.map(x => x.ledgers[0]) };
  const trace = [], events = [], chunks = [], word = [], units = [], writes = [], tried = [], batches = [];
  const flushEnds = [], host = [], samples = [];
  let release, servicing = false;
  const snapshot = request => ({
    debt: request.pendingChunks, detached: request.destination === null,
    ledger: request.completedLedgerChunks.map(row => p.key(row.trimEnd())),
    models: request.completedRegularChunks.map(row => p.key(row.trimEnd())),
  });
  const log = (...args) => trace.push(step(...args));
  let flushed;
  let handed = 0, stage = 'pending';
  function observe(event, request, unit) {
    if (event === 'unit') units.push(unit);
    if (event === 'batch') {
      const created = units.map(u => [u.id, u.creator?.id ?? -1, u.totals?.[0] ?? 0]);
      const root = batches.length === 0;
      assert.deepEqual(created.slice().sort(), p.units.slice().sort());
      assert(units.every(u => (u.totals?.length ?? 0) <= 1));
      const jobs = unit.map(t => t.id);
      if (root) assert.deepEqual(jobs, [0]);
      else tried.push(...jobs.map(id => p.k.indexOf(id) + 1));
      batches.push(jobs);
      log(root ? 'RootBatch' : 'RetryBatch', {
        created, tried: tried.slice(), nextId: request.nextChunkId, debt: request.pendingChunks,
        ledger: request.completedLedgerChunks.map(row => p.key(row.trimEnd())),
        models: request.completedRegularChunks.map(row => p.key(row.trimEnd())),
      });
    }
    if (event === 'sample') samples.push([p.key(unit.row.trimEnd()), unit.ok]);
    if (pressure && event === 'flush' && samples.length > handed) {
      const sent = samples.slice(handed).map(([row]) => row);
      handed = samples.length;
      word.push(...sent);
      flushEnds.push(word.length);
      if (stage === 'pending') stage = 'detached';
      const { detached, ...queues } = snapshot(request);
      log(detached ? 'PressureFlush' : 'ResumeFlush', {
        ...queues, stage, wire: word.slice(), flushEnds: flushEnds.slice(),
      });
    }
    if (pressure && ['flush', 'exit', 'close'].includes(event))
      host.push([event, snapshot(request)]);
    if (!pressure && event === 'flush') {
      assert.equal(request.completedLedgerChunks.length, 0);
      assert.equal(request.completedRegularChunks.length, 0);
      flushed = request.pendingChunks;
    }
    if (event === 'close') log(pressure ? 'PressureClose' : 'Close', { closed: true, debt: request.pendingChunks });
  }
  const server = instrumented ? probed('server', [
    ['function createUnit(request, creator, id) {\n  return {',
      'function createUnit(request, creator, id) {\n  var unit = {'],
    ['    dirtyReferences: null\n  };\n}', '    dirtyReferences: null\n  };\n  observe("unit", request, unit);\n  return unit;\n}'],
    ['    completeWork(request);\n    flushCompletedChunks(request);',
      '    completeWork(request);\n    observe("batch", request, pingedTasks);\n    flushCompletedChunks(request);'],
    ['} finally {\n      (request.flushScheduled = !1),',
      '} finally {\n      observe("flush", request);\n      (request.flushScheduled = !1),'],
    ...(pressure ? [
      ['function flushCompletedChunks(request) {',
        'function flushCompletedChunks(request) {\n  try {'],
      ['      (request.destination = null)));\n}\nfunction startWork',
        '      (request.destination = null)));\n  } finally { observe("exit", request); }\n}\nfunction startWork'],
      ['  writeChunk(destination, chunk);\n  return destinationHasCapacity;',
        '  writeChunk(destination, chunk);\n  observe("sample", null, { row: chunk, ok: destinationHasCapacity });\n  return destinationHasCapacity;'],
    ] : []),
    ['      request.destination.end(),',
      '      observe("close", request), request.destination.end(),'],
  ], observe) : load(entry('server'));

  globalThis.__rtlaFlight = (...event) => {
    events.push(event);
    if (event[0] === 'ping') log('Ping', undefined, [p.k.indexOf(event[1]) + 1]);
  };
  const stream = pressure ? new Writable({
    highWaterMark: 1024,
    write(bytes, _encoding, done) {
      chunks.push(bytes.toString('base64'));
      if (servicing) done();
      else {
        assert.equal(release, undefined);
        release = done;
      }
    },
  }) : new PassThrough();
  if (pressure) {
    const write = stream.write;
    stream.write = function (chunk, ...args) {
      const ok = write.call(this, chunk, ...args);
      host.push(['write', Buffer.from(chunk).toString('base64'), ok]);
      return ok;
    };
    stream.on('drain', () => {
      host.push(['drain']);
      stage = 'attached';
      log('Drain', { stage });
    });
    stream.on('finish', () => host.push(['finish']));
  }
  const end = finished(stream, { signal: AbortSignal.timeout(3000) });
  if (!pressure) stream.on('data', bytes => {
    chunks.push(bytes.toString('base64'));
    const lines = bytes.toString().split('\n');
    assert.equal(lines.pop(), '');
    word.push(...lines.map(p.key));
    flushEnds.push(word.length);
    log('Flush', { wire: word.slice(), flushEnds: flushEnds.slice(), ...(instrumented && { debt: flushed }) });
  });
  function settle(j) {
    log('Settle', undefined, [j + 1]);
    function W() {
      writes.push(j);
      React.addToLedger(ledger);
      React.addToLedger(ledger);
      return pear;
    }
    vars[j].resolve(writing[j] ? React.createElement(W) : pear);
  }
  async function until(check) {
    for (let i = 0; i < 50 && !check(); i++) await turn();
    assert(check(), 'expected producer milestone');
  }
  const modelSeen = id => events.some(e => e[0] === 'model' && e[1] === id);
  const [phase, firstToken] = mode.split('-');
  const first = Number(firstToken);
  if (phase === 'pre') {
    settle(first);
    settle(1-first);
  }
  const render = server.renderToPipeableStream(p.author.map(([type,i]) => args[type][i-1]), {}, {
    onError(error) { stream.destroy(error); },
  });
  function pipe() {
    log('Pipe');
    render.pipe(stream);
  }
  if (pressure) {
    const early = first === 0;
    await until(() => modelSeen(0));
    if (early) pipe();
    settle(first);
    await until(() => modelSeen(p.k[first]));
    settle(1-first);
    await until(() => modelSeen(p.k[1-first]));
    if (!early) pipe();
    assert(release, 'expected deferred writable callback');
    assert.equal(stream.writableNeedDrain, true);
    assert.equal(stream.writableEnded, false);
    servicing = true;
    release();
  } else if (phase === 'early') {
    pipe();
    await until(() => word.includes(17));
    settle(first);
    await until(() => word.includes(18+first));
    settle(1-first);
  } else if (phase === 'mid') {
    await until(() => modelSeen(0));
    settle(first);
    await until(() => modelSeen(p.k[first]));
    pipe();
    await until(() => word.includes(18+first));
    settle(1-first);
  } else {
    if (phase === 'batch') {
      await until(() => modelSeen(0));
      settle(first);
      settle(1-first);
    }
    await until(() => p.k.every(modelSeen));
    pipe();
  }
  await end;
  delete globalThis.__rtlaFlight;
  const lead = phase === 'pre' ? n - 1 : first;
  assert.deepEqual(writes, [lead,1-lead].filter(j => writing[j]));
  const ids = type => events.filter(e => e[0] === type).map(e => e[1]);
  assert.deepEqual(ids('new').sort(), [0,p.c,...p.k].sort());
  assert.deepEqual(ids('model'), [p.c,0,p.k[lead],p.k[1-lead]]);
  assert.deepEqual(ids('attempt'), [0,p.c,p.k[lead],p.k[1-lead]]);
  assert.deepEqual(ids('error'), []);
  assert.equal(new Set(word).size, word.length);
  const size = chunks.reduce((sum, chunk) => sum + Buffer.from(chunk, 'base64').length, 0);
  if (!pressure) assert(size < 4096 && p.rows[17].length + 1 <= 1365);
  else assert(p.rows[17].length + 1 > 1365 && size > 1024 && size < 4096);
  return { trace, chunks, events, batches, size, ...(pressure && { host, samples }) };
}

async function replay(n, writing, captured, timing, instrumented, pressure = false) {
  const p = profile(n, pressure ? pressurePadding : 0);
  const bytes = Buffer.concat(captured.chunks.map(chunk => Buffer.from(chunk,'base64')));
  const actualIds = new WeakMap();
  const { createFromNodeStream } = instrumented ? probed('client', [
    ['    chunks.set(id, chunk));\n  return chunk;',
      '    chunks.set(id, chunk));\n  observe(chunk, id);\n  return chunk;'],
    ['        response.totals.set(id, row),', '        observe(model, id),\n        response.totals.set(id, row),'],
  ], (chunk, id) => actualIds.set(chunk, id)) : load(entry('client'));
  const trace = [];
  const record = (...args) => trace.push(step(...args));
  const stream = new PassThrough();
  const end = finished(stream, { signal: AbortSignal.timeout(3000) });
  const errors = [], observed = [], consumed = [];
  let root, closed = false, r = 0, cursor = 0;
  globalThis.__rtlaFlightClient = (event, id, tag, body) => {
    if (event === 'close') {
      assert(!closed);
      assert.equal(cursor, bytes.length);
      closed = true;
      record('End', { eof: true });
    }
    if (event === 'row') {
      const key = p.key(id.toString(16) + ':' + (tag ? String.fromCharCode(tag) : '') + body);
      consumed.push(key);
      record('Dispatch', { received: ++r }, [key]);
    }
  };
  try {
    const response = createFromNodeStream(stream, { moduleMap: {}, serverModuleMap: null, moduleLoading: null });
    function readRoot() {
      record('DemandRoot');
      response.then(result => {
        assert.equal(Object.getPrototypeOf(result), Array.prototype);
        assert.deepEqual(Object.keys(result), p.handles.map((_, i) => String(i)));
        const byId = new Map(), byHandle = new Map();
        for (let i = 0; i < result.length; i++) {
          assert.equal(typeof result[i].then, 'function');
          const id = p.handles[i], handle = result[i];
          if (byId.has(id)) assert.equal(handle, byId.get(id));
          if (byHandle.has(handle)) assert.equal(id, byHandle.get(handle));
          byId.set(id, handle);
          byHandle.set(handle, id);
        }
        root = result;
        const handles = instrumented ? root.map(handle => actualIds.get(handle)) : p.handles;
        assert.deepEqual(handles, p.handles);
        record('ReadRoot', { handles: pressure ? handles.slice(0, -pressurePadding) : handles });
      }, error => errors.push(error));
    }
    function readSlot(i) {
      record('Demand');
      trace.at(-1).slot = i;
      root[i].then(value => {
        assert.equal(observed[i], undefined);
        const owner = p.k.indexOf(p.handles[i]);
        if (owner >= 0) {
          assert(consumed.includes(18 + owner));
          assert.equal(value, pear);
        } else {
          assert(closed, 'total served before EOF');
          assert.equal(value, writing[p.y.indexOf(p.handles[i]) === 2 ? 1 : 0]);
        }
        observed[i] = value;
        record('Serve', { result: String(value) });
        trace.at(-1).slot = i;
      }, error => errors.push(error));
    }
    const after = timing === 'late';
    if (!after) readRoot();
    const chunks = after ? [bytes] : Array.from(bytes, byte => Buffer.from([byte]));
    let earlyDemanded = false;
    for (const chunk of chunks) {
      cursor += chunk.length;
      stream.write(chunk);
      assert.equal(r, bytes.subarray(0, cursor).filter(byte => byte === 10).length);
      if (root && !earlyDemanded) {
        earlyDemanded = true;
        root.forEach((_, i) => { if (timing === 'early' || i % 2 === 0) readSlot(i); });
      }
    }
    if (!after) {
      p.handles.forEach((h,i) => {
        if (timing === 'early' || i % 2 === 0) assert.equal(observed[i], p.k.includes(h) ? pear : undefined);
      });
    }
    stream.end();
    await end;
    assert(closed);
    if (after) readRoot();
    root.forEach((_, i) => { if (after || timing === 'mixed' && i % 2 === 1) readSlot(i); });
    assert.deepEqual(errors, []);
    assert.equal(Object.keys(observed).length, p.handles.length);
    return { trace, observed, consumed };
  } finally {
    delete globalThis.__rtlaFlightClient;
  }
}

async function checkPressure() {
  const reports = resolve(out);
  const bin = resolve(checker);
  const model = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightCaptureRootPressure.tla', import.meta.url));
  assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
  mkdirSync(reports);
  const hashes = Object.fromEntries(['server','client'].map(role => [role,
    createHash('sha256').update(readFileSync(bundle(role))).digest('hex')]));
  writeFileSync(join(reports, 'pin.json'), JSON.stringify({ pin, node: process.version, ...hashes }, null, 2) + '\n');
  const deadline = performance.now() + 120_000;
  function budget() {
    const remaining = Math.floor(deadline - performance.now());
    assert(remaining > 0, 'root-pressure source check exceeded two minutes');
    return Math.min(5000, remaining);
  }
  function conform(label, trace, rejectedAction) {
    const file = join(reports, label + '.jsonl');
    writeFileSync(file, trace.map(o => JSON.stringify(o)).join('\n') + '\n');
    const run = spawnSync(bin, ['conform', '-trace', file, model], {
      cwd: reports, encoding: 'utf8', timeout: budget(),
    });
    const log = (run.stdout ?? '') + (run.stderr ?? '');
    writeFileSync(join(reports, label + '.log'), log);
    assert.ifError(run.error);
    assert.equal(run.status, rejectedAction ? 20 : 0, label + '\n' + log);
    if (rejectedAction) assert.match(log, new RegExp('action ' + rejectedAction + '|^' + rejectedAction + ' ', 'mi'));
  }
  let control, count = 0;
  for (const n of [1,2]) {
    const p = profile(n, pressurePadding);
    for (const bits of ['00','01','10','11']) {
      const writing = [...bits].map(x => x === '1');
      for (const first of [0,1]) {
        const label = [n,bits,first === 0 ? 'early' : 'late'].join('-');
        const runCapture = (...tail) => JSON.parse(execFileSync(process.execPath, ['--conditions=react-server',
          here, artifacts, reports, checker, 'capture', String(n), bits, 'pressure-' + first, ...tail],
        { encoding: 'utf8', timeout: budget() }));
        const original = runCapture();
        const sampled = runCapture('probe');
        const transport = host => host.filter(([event]) => ['write','drain','finish'].includes(event));
        assert.deepEqual(transport(sampled.host), transport(original.host));
        assert.deepEqual(sampled.events, original.events);
        assert.deepEqual(sampled.chunks, original.chunks);
        assert.deepEqual(sampled.samples.filter(([,ok]) => !ok), [[17,false]]);
        const [prefix, root, drain, suffix, finish] = transport(sampled.host);
        assert.equal(transport(sampled.host).length, 5);
        assert.equal(prefix[0], 'write');
        assert.equal(prefix[2], true);
        assert.deepEqual(root, ['write', Buffer.from(p.rows[17] + '\n').toString('base64'), false]);
        assert.deepEqual(drain, ['drain']);
        assert.equal(suffix[0], 'write');
        assert.equal(suffix[2], true);
        assert.deepEqual(finish, ['finish']);
        assert.deepEqual([prefix[1],root[1],suffix[1]], sampled.chunks);
        const flush = sampled.host.filter(([event]) => event === 'flush').map(([,s]) => s);
        assert.deepEqual(flush, [
          { debt: 2, detached: true, ledger: [], models: first === 0 ? [] : [19,18] },
          { debt: 0, detached: false, ledger: [], models: [] },
        ]);
        const exits = sampled.host.filter(([event]) => event === 'exit').map(([,s]) => s);
        assert.deepEqual(exits.at(-1), { debt: 0, detached: true, ledger: [], models: [] });
        const close = sampled.host.filter(([event]) => event === 'close');
        assert.deepEqual(close, [['close', { debt: 0, detached: false, ledger: [], models: [] }]]);
        const captured = await replay(n, writing, sampled, 'early', true, true);
        assert.deepEqual(captured, await replay(n, writing, original, 'early', false, true));
        assert.deepEqual(captured.consumed, sampled.samples.map(([row]) => row));
        assert.deepEqual(captured.consumed, sampled.trace.find(o => o.action === 'ResumeFlush').state.s.wire);
        writeFileSync(join(reports, label + '-producer.json'), JSON.stringify(sampled, null, 2) + '\n');
        for (const [i,h] of profile(n).handles.entries()) {
          const trace = [step(undefined, { profile: n, write: writing, slot: i + 1 }),
            ...sampled.trace, ...captured.trace.filter(o => o.slot === undefined || o.slot === i)
              .map(({ slot, ...action }) => action)];
          conform(label + '-slot-' + (i+1), trace);
          if (n === 1 && bits === '10' && first === 1 && h === 2) control = trace;
          count++;
        }
        console.log(label, sampled.size + ' bytes, sampled root false; drained with two results owed');
      }
    }
  }
  for (const [label, action, field, value] of [
    ['paid-ledger','PressureFlush','debt',1],
    ['lost-result-suffix','PressureFlush','models',[]],
    ['wrong-creator','RootBatch','created',[[0,-1,0],[3,0,2],[6,0,5],[9,0,8],[4,0,0],[7,0,0]]],
    ['split-alias','ReadRoot','handles',[4,42,4,7,7,2,5,8]],
    ['wrong-total','Serve','result','false'],
  ]) {
    const bad = structuredClone(control);
    bad.find(o => o.action === action).state.s[field] = value;
    conform(label, bad, action);
  }
  const early = structuredClone(control);
  const end = early.findIndex(o => o.action === 'End');
  early.splice(end, 0, ...early.splice(end + 1, 1));
  conform('early-total', early, 'Serve');
  const skipped = structuredClone(control).filter(o => o.action !== 'Drain');
  conform('skipped-drain', skipped, 'ResumeFlush');
  console.log(count + ' focused pinned-source pressure traces conform, seven observation controls rejected.');
}

if (child === 'pressure') {
  await checkPressure();
} else if (child) {
  console.log(JSON.stringify(await capture(+layout, [...write].map(x => x === '1'), schedule, instrument === 'probe')));
} else {
  mkdirSync(out);
  const model = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightCaptureFamily.tla', import.meta.url));
  const bin = resolve(checker);
  const deadline = performance.now() + 120_000;
  function budget(limit) {
    const remaining = Math.floor(deadline - performance.now());
    assert(remaining > 0, 'capture-family source check exceeded two minutes');
    return Math.min(limit, remaining);
  }
  assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
  const hashes = Object.fromEntries(['server','client'].map(role => [role,
    createHash('sha256').update(readFileSync(bundle(role))).digest('hex')]));
  writeFileSync(join(out, 'pin.json'), JSON.stringify({ pin, ...hashes }, null, 2) + '\n');
  function conform(label, trace, expected, rejectedAction) {
    const file = resolve(out, label + '.jsonl');
    writeFileSync(file, trace.map(o => JSON.stringify(o)).join('\n') + '\n');
    const run = spawnSync(bin, ['conform', '-trace', file, model], {
      encoding: 'utf8', timeout: budget(3000), cwd: resolve(out),
    });
    const log = (run.stdout ?? '') + (run.stderr ?? '');
    writeFileSync(file.replace(/\.jsonl$/, '.log'), log);
    assert.ifError(run.error);
    assert.equal(run.status, expected, file + '\n' + log);
    if (rejectedAction) assert.match(log, new RegExp('action ' + rejectedAction + '|^' + rejectedAction + ' ', 'mi'));
  }
  let total = 0, control;
  for (const n of [1,2]) {
    for (const bits of ['00','01','10','11']) {
      const writing = [...bits].map(x => x === '1');
      for (const [mode, timing] of [
        ['early-0','early'], ['early-1','mixed'], ['mid-1','mixed'], ['pre-' + (2-n),'late'], ['batch-' + (2-n),'late'],
      ]) {
        const runCapture = (...tail) => JSON.parse(execFileSync(process.execPath, ['--conditions=react-server',
          here, artifacts, out, checker, 'capture', String(n), bits, mode, ...tail],
        { encoding: 'utf8', timeout: budget(5000) }));
        const original = runCapture();
        const sampled = runCapture('probe');
        assert.deepEqual(sampled.events, original.events);
        assert.deepEqual(sampled.chunks, original.chunks);
        const label = [n,bits,mode].join('-');
        writeFileSync(join(out, label + '-producer.json'), JSON.stringify(sampled, null, 2) + '\n');
        const got = await replay(n, writing, sampled, timing, true);
        assert.deepEqual(got, await replay(n, writing, original, timing, false));
        assert.deepEqual(got.consumed, sampled.trace.filter(o => o.action === 'Flush').at(-1).state.s.wire);
        for (const [i,h] of profile(n).handles.entries()) {
          const trace = [step(undefined, { profile: n, write: writing, slot: i + 1 }),
            ...sampled.trace, ...got.trace.filter(o => o.slot === undefined || o.slot === i)
              .map(({ slot, ...action }) => action)];
          conform(label + '-slot-' + (i+1), trace, 0);
          if (!control && n === 1 && bits === '10' && mode === 'early-0' && h === 2) control = trace;
          total++;
        }
        console.log(label, sampled.size + ' bytes', JSON.stringify(sampled.batches));
      }
    }
  }
  for (const [label, action, field, value] of [
    ['detached-alias','ReadRoot','handles',[4,42,4,7,7,2,5,8]],
    ['reuse-paid','RootBatch','debt',5],
    ['wrong-owner','RootBatch','created',[[0,-1,0],[3,0,2],[6,0,5],[9,0,8],[4,0,0],[7,0,0]]],
  ]) {
    const bad = structuredClone(control);
    bad.find(o => o.action === action).state.s[field] = value;
    conform(label, bad, 20, action);
  }
  const early = structuredClone(control);
  const end = early.findIndex(o => o.action === 'End');
  early.splice(end, 0, ...early.splice(end + 1, 1));
  conform('early-total', early, 20, 'Serve');
  console.log(total + ' focused pinned-source traces conform, four observation controls rejected.');
}
