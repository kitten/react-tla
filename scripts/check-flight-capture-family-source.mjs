// LLP 0192 B1. The production capture runs in a react-server subprocess.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';

const [artifacts, out, checker, child, layout, write, schedule, instrument] = process.argv.slice(2);
assert(artifacts && out && checker && process.env.NODE_ENV === 'production',
  'usage: NODE_ENV=production node scripts/check-flight-capture-family-source.mjs <.react> <new-report-dir> <native-everystate>');
const here = fileURLToPath(import.meta.url);
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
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

function profile(n) {
  const author = n === 1
    ? ['d1','d2','p1','p2','d3','t1','t2','t3']
    : ['t2','p2','d3','t1','d2','d1','p1','p2','t3','t2'];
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

async function capture(n, writing, mode, instrumented) {
  const p = profile(n);
  const vars = [Promise.withResolvers(), Promise.withResolvers()];
  const React = load('react');
  const ledger = React.createBitLedger();
  const captures = [0,0,1].map(j => React.captureLedgers(vars[j].promise, [ledger]));
  const args = { p: vars.map(v => v.promise), d: captures.map(x => x.data), t: captures.map(x => x.ledgers[0]) };
  const trace = [], events = [], chunks = [], word = [], units = [], writes = [], tried = [], batches = [];
  const flushEnds = [];
  const log = (...args) => trace.push(step(...args));
  let flushed;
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
    if (event === 'flush') {
      assert.equal(request.completedLedgerChunks.length, 0);
      assert.equal(request.completedRegularChunks.length, 0);
      flushed = request.pendingChunks;
    }
    if (event === 'close') log('Close', { closed: true, debt: request.pendingChunks });
  }
  const server = instrumented ? probed('server', [
    ['function createUnit(request, creator, id) {\n  return {',
      'function createUnit(request, creator, id) {\n  var unit = {'],
    ['    dirtyReferences: null\n  };\n}', '    dirtyReferences: null\n  };\n  observe("unit", request, unit);\n  return unit;\n}'],
    ['    completeWork(request);\n    flushCompletedChunks(request);',
      '    completeWork(request);\n    observe("batch", request, pingedTasks);\n    flushCompletedChunks(request);'],
    ['} finally {\n      (request.flushScheduled = !1),',
      '} finally {\n      observe("flush", request);\n      (request.flushScheduled = !1),'],
    ['request.destination.end(),\n      (request.destination = null)));',
      'observe("close", request),\n      request.destination.end(),\n      (request.destination = null)));'],
  ], observe) : load(entry('server'));

  globalThis.__rtlaFlight = (...event) => {
    events.push(event);
    if (event[0] === 'ping') log('Ping', undefined, [p.k.indexOf(event[1]) + 1]);
  };
  const stream = new PassThrough();
  const end = finished(stream, { signal: AbortSignal.timeout(3000) });
  stream.on('data', bytes => {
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
  if (phase === 'early') {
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
  assert(size < 4096 && p.rows[17].length + 1 <= 1365);
  return { trace, chunks, events, batches, size };
}

async function replay(n, writing, captured, timing, instrumented) {
  const p = profile(n);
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
        for (let i = 0; i < result.length; i++) {
          assert.equal(typeof result[i].then, 'function');
          for (let j = 0; j < i; j++) assert.equal(result[i] === result[j], p.handles[i] === p.handles[j]);
        }
        root = result;
        const handles = instrumented ? root.map(handle => actualIds.get(handle)) : p.handles;
        assert.deepEqual(handles, p.handles);
        record('ReadRoot', { handles });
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

if (child) {
  console.log(JSON.stringify(await capture(+layout, [...write].map(x => x === '1'), schedule, instrument === 'probe')));
} else {
  mkdirSync(out);
  const model = fileURLToPath(new URL('../tree/l4/flight-wire/FlightCaptureFamily.tla', import.meta.url));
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
