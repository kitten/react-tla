import { requireFlightRunner } from './worker.mjs';
// Positive public-API source evidence for the B13 pressure bound.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';

requireFlightRunner(import.meta.url);

const [artifacts, out, session, variant] = process.argv.slice(2);
assert(artifacts && out && process.env.NODE_ENV === 'production',
  'pnpm flight capture-pressure-source --mode production -- <.react> <new-report-dir>');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha'])
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
const source = resolve(artifacts, 'source');
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], {encoding:'utf8'}).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));
const entry = role => 'react-server-dom-webpack/' + role + '.node';
const bundle = role => join(dirname(load.resolve(entry(role))), 'cjs',
  'react-server-dom-webpack-' + role + '.node.production.js');
const probe = (role, edits, observe) => {
  const filename = bundle(role);
  let js = readFileSync(filename, 'utf8');
  for (const [anchor, replacement] of edits) {
    assert.equal(js.split(anchor).length, 2, anchor);
    js = js.replace(anchor, () => replacement);
  }
  const mod = {exports:{}};
  compileFunction(js, ['exports','require','module','observe'], {filename})(
    mod.exports, createRequire(filename), mod, observe);
  return mod.exports;
};
const turn = () => new Promise(done => setImmediate(done));
const pear = '$🍐';
const hex = n => n.toString(16);
const row = (id, tag, data) => hex(id) + ':' + tag + JSON.stringify(data) + '\n';
const scenarios = {
  small:    [1,   1024, 'held', 'early', 0, 400],
  serial:   [256,    1, 'held', 'early', 1,   0],
  late:     [256,    1, 'held', 'late',  0,   0],
  partial:  [256, 4093, 'held', 'late',  2,   0],
  last:     [256,    1, 'held', 'split',4,   0],
  accept:   [256,65536, 'sync', 'late',  3,   0],
};
function author([groups, , , , shift, padding]) {
  const slots = [];
  const owners = [];
  for (let g = 0; g < groups; g++) {
    const [a,b] = [g*2,g*2+1], [x,y,z] = [g*3,g*3+1,g*3+2];
    owners.push(a,a,b);
    slots.push(...(g % 2 ? [['t',y],['p',b],['d',z],['t',x],['d',y],
      ['d',x],['p',a],['p',b],['t',z],['t',y]]
      : [['d',x],['d',y],['p',a],['p',b],['d',z],['t',x],['t',y],['t',z]]));
  }
  for (let i = 0; i < padding; i++) slots.push(['p',0]);
  return {slots, owners, bits: Array.from({length: groups*2}, (_, i) =>
    shift < 4 && Boolean(((Math.floor(i/2)+shift)%4) & (1 << (i%2))))};
}

// Derive the complete rows independently from the authored positions (LLP 0112 B12).
function dictionary({slots, owners, bits}) {
  let next = 2;
  const k = [], y = [], creators = [], unitTotals = new Map(), totals = new Map();
  const dirty = new Map(), declarations = ['1:K0\n'], models = [];
  const creatorRow = (u, parent, ys) => row(u,'Q',[parent,ys]);
  const declare = i => {
    if (y[i] === undefined) {
      y[i] = next++;
      declarations.push(hex(y[i]) + ':Y1\n');
      totals.set(y[i], owners[i]);
    }
    return y[i];
  };
  const handles = [], refs = [];
  for (const [type,i] of slots) {
    let id, ref;
    if (type === 't') {
      id = declare(i);
      ref = '$y' + hex(id);
    } else if (type === 'p') {
      if (k[i] === undefined) {
        k[i] = next++;
        creators[i] = 0;
      } else {
        if (!dirty.has(0)) dirty.set(0,new Set());
        dirty.get(0).add(hex(k[i]));
      }
      id = k[i];
      ref = '$@' + hex(id);
    } else {
      const total = declare(i), u = next++, j = owners[i];
      if (k[j] === undefined) {
        k[j] = next++;
        creators[j] = u;
        unitTotals.set(u,total);
        models.push(row(u,'','$@' + hex(k[j])));
        ref = '$' + hex(u);
      } else {
        dirty.set(u,new Set([hex(k[j])]));
        unitTotals.set(u,total);
        ref = '$@' + hex(k[j]);
      }
      id = k[j];
    }
    refs.push(ref);
    handles.push(id);
  }
  const ledger = [...declarations, creatorRow(0,null,[])];
  for (const [u, targets] of dirty) {
    if (u !== 0) ledger.push(creatorRow(u,'0',[hex(unitTotals.get(u))]));
    ledger.push(row(u,'F',[...targets]));
  }
  models.push(row(0,'',refs));
  const retry = new Map(k.map((id,j) => [id, {
    model: row(id,'','$$🍐'),
    ledger: !bits[j] ? [] : [
      ...(creators[j] ? [creatorRow(creators[j],'0',[hex(unitTotals.get(creators[j]))])] : []),
      creatorRow(id,hex(creators[j]),[]), row(id,'Z',['1',1]),
    ],
  }]));
  return {k, totals, handles, retry, ledger, models, next};
}

function captureOracle(d, host) {
  const ledger = [], models = [], handed = [], paths = new Set(), stops = [];
  const retries = new Set();
  let at = 0, flush, debt = 1, root = false, closed = false;
  let attached = false, piped = false, owedDrain = false;
  const observe = (event, req, data) => {
    function queues() {
      assert.equal(req.pendingChunks,debt);
      assert.deepEqual(req.completedLedgerChunks,ledger);
      assert.deepEqual(req.completedRegularChunks,models);
      for (const lane of ['Import','Hint','Error','Debug'])
        assert.equal(req['completed' + lane + 'Chunks']?.length ?? 0,0);
    }
    function write(bytes, kind) {
      assert(bytes.length);
      const [tag, actual, ok, direct] = host[at++] ?? [];
      assert.equal(tag,'write');
      assert.deepEqual(actual,bytes.toString('base64'));
      assert.equal(direct,kind === 'direct');
      paths.add(kind);
      owedDrain ||= !ok;
      return ok;
    }
    if (event === 'batch') {
      if (piped && !attached) paths.add('detached-work');
      if (!root) {
        assert.deepEqual(data.map(t => t.id),[0]);
        ledger.push(...d.ledger);
        models.push(...d.models);
        debt = models.length + d.k.length;
        root = true;
      } else {
        assert(data.length > 0);
        for (const {id} of data) {
          assert(!retries.has(id));
          retries.add(id);
          const r = d.retry.get(id);
          ledger.push(...r.ledger);
          models.push(r.model);
        }
      }
      assert.equal(req.nextChunkId,d.next);
      queues();
    } else if (event === 'begin') {
      assert(!flush);
      queues();
      while (host[at]?.[0] === 'drain') {
        assert(owedDrain && piped && !closed);
        if (attached) paths.add('attached-noop-drain');
        else paths.add('reattach-drain');
        owedDrain = false;
        attached = true;
        at++;
      }
      if (host[at]?.[0] === 'pipe') {
        assert(!piped);
        piped = attached = true;
        at++;
      }
      assert.equal(req.destination !== null,attached);
      flush = {attached, staged: Buffer.alloc(0), ok: true, stop: false, rows: 0};
    } else if (event === 'sample') {
      assert(flush.attached && !flush.stop);
      flush.rows++;
      const lane = ledger.length ? ledger : models;
      const line = lane.shift();
      assert.equal(data.line,line);
      handed.push(line);
      if (lane === models) debt--;
      const direct = line.length > 1365;
      if (direct) {
        if (flush.staged.length) {
          flush.ok = write(flush.staged,'direct-prefix') && flush.ok;
          flush.staged = Buffer.alloc(0);
        }
        const before = flush.ok;
        const current = write(Buffer.from(line),'direct');
        flush.ok = before && current;
        const name = lane === ledger ? 'direct-F0' : 'direct-root';
        paths.add(name);
        if (!before && current) paths.add('sticky-prefix-false');
      } else {
        for (const char of line) {
          const bytes = Buffer.from(char);
          if (flush.staged.length + bytes.length > 4096) {
            const kind = flush.staged.length < 4096 ? 'UTF8-short-view' : 'full-view';
            flush.ok = write(flush.staged,kind) && flush.ok;
            flush.staged = Buffer.alloc(0);
          }
          flush.staged = Buffer.concat([flush.staged,bytes]);
          if (flush.staged.length === 4096) {
            flush.ok = write(flush.staged,'full-view') && flush.ok;
            flush.staged = Buffer.alloc(0);
          }
        }
      }
      assert.equal(data.ok,flush.ok);
      if (!flush.ok) {
        flush.stop = true;
        stops.push({row:line.slice(0,line.indexOf(':')+2), lane:lane === ledger ? 'ledger' : 'model',
          direct, debt, retained:[ledger.length,models.length]});
      }
    } else if (event === 'exit') {
      queues();
      if (flush.staged.length && !write(flush.staged,'tail')) paths.add('ignored-tail-false');
      if (!flush.attached || flush.stop || closed) assert.equal(req.destination,null);
      else assert.notEqual(req.destination,null);
      if (flush.stop && debt === 0) paths.add('zero-debt-stop');
      if (flush.stop || closed) attached = false;
      flush = undefined;
    } else if (event === 'end') {
      queues();
      assert(flush.attached && !flush.stop && !ledger.length && !models.length);
      assert.equal(debt,0);
      assert.equal(retries.size,d.k.length);
      if (!flush.rows) paths.add('empty-close');
      assert(!closed);
      closed = true;
    }
  };
  return {observe, result() {
    assert(closed);
    assert(!owedDrain);
    assert.deepEqual(host.slice(at),[['finish']]);
    assert.deepEqual(Buffer.concat(host.filter(x => x[0] === 'write').map(x => Buffer.from(x[1],'base64'))),
      Buffer.from(handed.join('')));
    return {handed, paths:[...paths].sort(), stops};
  }};
}

async function capture(name, spec, a, d) {
  const [,hwm,service,timing] = spec;
  const host = [], chunks = [], events = [];
  const oracle = captureOracle(d,host);
  const server = variant === 'probe' ? probe('server', [
    ['    completeWork(request);\n    flushCompletedChunks(request);',
      '    completeWork(request);\n    observe("batch", request, pingedTasks);\n    flushCompletedChunks(request);'],
    ['function flushCompletedChunks(request) {',
      'function flushCompletedChunks(request) {\n  observe("begin", request);\n  try {'],
    ['      (request.destination = null)));\n}\nfunction startWork',
      '      (request.destination = null)));\n  } finally { observe("exit", request); }\n}\nfunction startWork'],
    ['  writeChunk(destination, chunk);\n  return destinationHasCapacity;',
      '  writeChunk(destination, chunk);\n  observe("sample", null, {line:chunk,ok:destinationHasCapacity});\n  return destinationHasCapacity;'],
    ['      request.destination.end(),',
      '      observe("end", request), request.destination.end(),'],
  ], oracle.observe) : load(entry('server'));
  const React = load('react');
  const ledger = React.createBitLedger(), ps = a.bits.map(() => Promise.withResolvers());
  const cs = a.owners.map(j => React.captureLedgers(ps[j].promise,[ledger]));
  const root = a.slots.map(([type,i]) =>
    type === 'p' ? ps[i].promise : type === 'd' ? cs[i].data : cs[i].ledgers[0]);
  const writes = [];
  function settle(i) {
    function W() {
      writes.push(i);
      React.addToLedger(ledger);
      React.addToLedger(ledger);
      return pear;
    }
    ps[i].resolve(a.bits[i] ? React.createElement(W) : pear);
  }
  let release, draining = false, needDrain = false, drainCount = 0, inWrite = false;
  const stream = new Writable({
    highWaterMark:hwm,
    write(bytes,_encoding,done) {
      chunks.push(bytes.toString('base64'));
      // Stop holding at the last resume so end does not suppress a tail drain.
      const finalTail = (name === 'serial' || name === 'late') && drainCount === 10;
      if (service === 'sync' || draining || finalTail) done();
      else {
        assert(!release);
        release = done;
      }
    },
  });
  const write = stream.write;
  stream.write = function (chunk,...args) {
    inWrite = true;
    const ok = write.call(this,chunk,...args);
    inWrite = false;
    host.push(['write',Buffer.from(chunk).toString('base64'),ok,typeof chunk === 'string']);
    needDrain ||= !ok;
    return ok;
  };
  stream.on('drain', () => {
    assert(needDrain && !inWrite);
    drainCount++;
    needDrain = false;
    host.push(['drain']);
    draining = false;
  });
  stream.on('finish', () => host.push(['finish']));
  const done = finished(stream,{signal:AbortSignal.timeout(5000)});
  globalThis.__rtlaFlight = (...ev) => events.push(ev);
  const render = server.renderToPipeableStream(root,{}, {onError:e => stream.destroy(e)});
  async function until(check) {
    for (let i=0;i<80 && !check();i++) await turn();
    assert(check(),'producer milestone: ' + name);
  }
  await until(() => events.some(([e,id]) => e === 'model' && id === 0));
  function pipe() {
    host.push(['pipe']);
    render.pipe(stream);
  }
  if (timing === 'early') pipe();
  const order = ps.map((_,i) => i);
  if (name !== 'small' && name !== 'last') order.reverse();
  if (name === 'partial') order.unshift(...order.splice(order.length-5));
  const rootModels = d.models.length;
  const made = () => events.filter(([e]) => e === 'model').length - rootModels;
  function releaseOne() {
    if (release) {
      const cb = release;
      release = undefined;
      draining = true;
      cb();
    }
  }
  // 'split' leaves a real ignored-tail drain before the final 316 results.
  if (timing === 'split') {
    pipe();
    for (let i=0;i<80 && (release || stream.writableNeedDrain);i++) {
      releaseOne();
      await turn();
    }
    assert(!release && !stream.writableNeedDrain);
    order.slice(0,196).forEach(settle);
    await until(() => made() === 196 && release);
    assert(stream.writableNeedDrain);
    releaseOne();
    await until(() => !stream.writableNeedDrain);
    order.slice(196).forEach(settle);
    await until(() => made() === order.length);
  } else {
    const middle = timing === 'early' ? Math.ceil(order.length/2) : order.length;
    order.slice(0,middle).forEach(settle);
    await until(() => made() === middle);
    if (timing === 'early') {
      order.slice(middle).forEach(settle);
      await until(() => made() === order.length);
    } else pipe();
  }
  for (let i=0; i<100 && !stream.writableFinished; i++) {
    releaseOne();
    await turn();
  }
  assert(stream.writableFinished && !needDrain,'expected normal host finish with drains serviced');
  await done;
  delete globalThis.__rtlaFlight;
  assert.deepEqual(writes,order.filter(i => a.bits[i]));
  assert.deepEqual(events.filter(([e]) => e === 'model').map(([,id]) => id),
    [...d.models.map(l => parseInt(l,16)),...order.map(i => d.k[i])]);
  assert(!events.some(([e]) => e === 'error' || e === 'cancel'));
  assert.deepEqual(chunks,host.filter(x => x[0] === 'write').map(x => x[1]));
  return {host, events, ...(variant === 'probe' && oracle.result())};
}

async function replay(d,a,c,stamp,partition) {
  const ids = new WeakMap();
  const client = stamp ? probe('client', [
    ['    chunks.set(id, chunk));\n  return chunk;',
      '    chunks.set(id, chunk));\n  observe(chunk, id);\n  return chunk;'],
    ['        response.totals.set(id, row),','        observe(model, id),\n        response.totals.set(id, row),'],
  ], (object,id) => ids.set(object,id)) : load(entry('client'));
  const stream = new PassThrough();
  const done = finished(stream,{signal:AbortSignal.timeout(5000)});
  const chunks = c.host.filter(x => x[0] === 'write').map(x => Buffer.from(x[1],'base64'));
  const word = Buffer.concat(chunks);
  const results = new Map(d.k.map(id => [id, d.retry.get(id).model]));
  let eof = false, root, pos = 0, lines = 0;
  const values = [], errors = [], consumed = [], seen = new Set();
  globalThis.__rtlaFlightClient = (e,id,tag,body) => {
    if (e === 'close') {
      assert.equal(pos,word.length);
      assert(!eof);
      eof = true;
    } else if (e === 'row') {
      const r = hex(id) + ':' + (tag ? String.fromCharCode(tag) : '') + body + '\n';
      assert.equal(r,c.handed[consumed.length]);
      consumed.push(r);
      seen.add(r);
    }
  };
  client.createFromNodeStream(stream,{moduleMap:{},serverModuleMap:null,moduleLoading:null}).then(result => {
    assert.equal(Object.getPrototypeOf(result),Array.prototype);
    assert.equal(result.length,d.handles.length);
    assert.deepEqual(Object.keys(result),d.handles.map((_,i) => String(i)));
    assert(seen.has(d.models.at(-1)));
    assert(!eof);
    root = result;
    const byId = new Map(), byHandle = new Map();
    result.forEach((handle,i) => {
      const id = d.handles[i];
      if (stamp) assert.equal(ids.get(handle),id);
      if (byId.has(id)) assert.equal(byId.get(id),handle);
      if (byHandle.has(handle)) assert.equal(byHandle.get(handle),id);
      byId.set(id,handle);
      byHandle.set(handle,id);
      handle.then(value => {
        assert(!Object.hasOwn(values,i));
        if (results.has(id)) {
          assert(seen.has(results.get(id)));
          assert(!eof);
          assert.equal(value,pear);
        } else {
          assert(eof);
          assert.equal(value,a.bits[d.totals.get(id)]);
        }
        values[i] = value;
      }, e => errors.push(e));
    });
  }, e => errors.push(e));
  const send = bytes => {
    pos += bytes.length;
    for (const byte of bytes) if (byte === 10) lines++;
    stream.write(bytes);
    assert.equal(consumed.length,lines);
    if (seen.has(d.models.at(-1))) {
      assert(root);
      for (const [i,id] of d.handles.entries())
        assert.equal(Object.hasOwn(values,i),results.has(id) && seen.has(results.get(id)));
    }
  };
  if (partition === 'byte') {
    for (let i=0;i<word.length;i++) send(word.subarray(i,i+1));
  } else chunks.forEach(send);
  assert(root && !eof);
  stream.end();
  await done;
  assert(eof);
  assert.deepEqual(consumed,c.handed);
  assert.deepEqual(errors,[]);
  assert.equal(Object.keys(values).length,d.handles.length);
  delete globalThis.__rtlaFlightClient;
  return values;
}

if (session) {
  const spec = scenarios[session], a = author(spec);
  console.log(JSON.stringify(await capture(session,spec,a,dictionary(a))));
} else {
  mkdirSync(out);
  const summary = {};
  for (const [name,spec] of Object.entries(scenarios)) {
    const a = author(spec), d = dictionary(a);
    const run = variant => JSON.parse(execFileSync(process.execPath,['--conditions=react-server',
      fileURLToPath(import.meta.url),artifacts,out,name,variant],{encoding:'utf8',timeout:15000,maxBuffer:8<<20}));
    const original = run('original'), checked = run('probe');
    assert.deepEqual(original.host,checked.host);
    assert.deepEqual(original.events,checked.events);
    const values = await replay(d,a,checked,true,'byte');
    assert.deepEqual(await replay(d,a,{...original,handed:checked.handed},false,'host'),values);
    writeFileSync(join(out,name + '.json'),JSON.stringify(checked,null,2)+'\n');
    const {host,handed,paths,stops} = checked;
    const stopped = (row,lane) => stops.some(s => s.row === row && s.lane === lane);
    if (name === 'small') {
      assert(stopped('0:[','model'));
      assert(Buffer.byteLength(handed.join('')) < 4096);
    }
    if (name === 'serial' || name === 'late') {
      assert(stopped('0:F','ledger') && stopped('0:[','model'));
      assert(stops.filter(s => s.lane === 'ledger' && !s.direct).length >= 2);
    }
    if (name === 'serial') assert(paths.includes('detached-work'));
    if (name === 'partial') {
      assert(paths.includes('UTF8-short-view'));
      assert(host.some(([e,b,ok]) => e === 'write' && !ok && Buffer.from(b,'base64').length === 4094));
    }
    if (name === 'last') for (const path of ['attached-noop-drain','ignored-tail-false','zero-debt-stop','empty-close'])
      assert(paths.includes(path),path);
    if (name === 'accept') assert.equal(stops.length,0);
    summary[name] = {
      bytes:Buffer.byteLength(handed.join('')), rows:handed.length,
      writes:host.filter(x => x[0] === 'write').length,
      drains:host.filter(x => x[0] === 'drain').length,
      ledgerStops:stops.filter(s => s.lane === 'ledger').length,
      modelStops:stops.filter(s => s.lane === 'model').length, paths,
    };
    console.log(name,JSON.stringify(summary[name]));
  }
  const hashes = Object.fromEntries(['server','client'].map(role =>
    [role,createHash('sha256').update(readFileSync(bundle(role))).digest('hex')]));
  writeFileSync(join(out,'summary.json'),JSON.stringify({pin,node:process.version,hashes,summary},null,2)+'\n');
}
