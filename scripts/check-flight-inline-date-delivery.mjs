// LLP 0166 B8. Feed the production client's actual parser bytes from the
// pinned production server, without supplying chunks or model values.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { compileFunction } from 'node:vm';
import { fileURLToPath } from 'node:url';

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'usage: NODE_ENV=production node scripts/check-flight-inline-date-delivery.mjs <local .react directory>');
assert.equal(process.env.NODE_ENV, 'production');
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built', 'flight']) {
  assert.equal(readFileSync(resolve(artifacts, stamp + '.sha'), 'utf8').trim(), pin);
}
const repo = resolve(artifacts, 'source');
assert.equal(execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
const load = createRequire(resolve(repo, 'build/node_modules'));
function serverBundle(pkg, name, imports = {}) {
  const file = join(dirname(load.resolve(pkg + '/package.json')), 'cjs', name + '.production.js');
  const require = createRequire(file);
  const module = { exports: {} };
  compileFunction(readFileSync(file, 'utf8'), ['exports', 'require', 'module', '__filename', '__dirname'],
    { filename: file })(module.exports, id => Object.hasOwn(imports, id) ? imports[id] : require(id),
    module, file, dirname(file));
  return module.exports;
}
const react = serverBundle('react', 'react.react-server');
const reactDOM = serverBundle('react-dom', 'react-dom.react-server', { react });
const { renderToPipeableStream } = serverBundle('react-server-dom-webpack',
  'react-server-dom-webpack-server.node', { react, 'react-dom': reactDOM });
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };

// The bounded alphabet is ordinary model lines, x, C, and 'o' (Uint8Array).
// An entire logical row may contain '\n' and ':' in its binary payload.
function rows(bytes) {
  const out = [];
  for (let start = 0; start < bytes.length;) {
    const colon = bytes.indexOf(58, start);
    if (colon < 0) break;
    const id = Number.parseInt(bytes.toString('ascii', start, colon), 16);
    assert(Number.isSafeInteger(id));
    const binary = bytes[colon + 1] === 111;
    const sep = bytes.indexOf(binary ? 44 : 10, colon + 1);
    if (sep < 0) break;
    const end = sep + 1 + (binary ? Number.parseInt(bytes.toString('ascii', colon + 2, sep), 16) : 0);
    if (end > bytes.length) break;
    out.push({ id, binary, bytes: bytes.subarray(start, end),
      payload: binary ? bytes.subarray(sep + 1, end) : bytes.toString('utf8', colon + 1, sep) });
    start = end;
  }
  return out;
}

async function until(ready, label) {
  const deadline = performance.now() + 1500;
  while (!ready()) {
    assert(performance.now() < deadline, label);
    await setImmediate();
  }
}

async function produce(input, order) {
  const afterItem = Promise.withResolvers();
  const gates = new Map();
  const parts = new Map();
  const nativeStream = Blob.prototype.stream;
  try {
    // The actual Blob instance and bytes are native. Replace only its host
    // read schedule to offer exactly two positive windows and one done.
    Blob.prototype.stream = function () {
      if (!gates.has(this)) return nativeStream.call(this);
      const chunks = parts.get(this);
      return { getReader: () => {
        let i = 0;
        return { read: async () => {
          await gates.get(this).promise;
          return i < chunks.length ? { done: false, value: chunks[i++] } : { done: true };
        } };
      } };
    };
    for (const [i, value] of input.entries()) if (value instanceof Blob) {
      const content = new Uint8Array(await value.arrayBuffer());
      parts.set(value, [content.slice(0, i + 1), content.slice(i + 1)]);
      gates.set(value, Promise.withResolvers());
    }
    async function* authored() {
      yield input;
      await afterItem.promise;
    }
    const sink = new PassThrough();
    const buffers = [];
    sink.on('data', bytes => buffers.push(bytes));
    const available = () => rows(Buffer.concat(buffers));
    const end = finished(sink);
    renderToPipeableStream({ stream: authored() }, {}, {
      onError(error) { sink.destroy(error); },
    }).pipe(sink);
    await until(() => available().some(r => r.id === 1 && r.payload.startsWith?.('[')), 'missing item row');
    assert(!sink.writableEnded, 'closed with terminal still held');
    const releaseBlob = async value => {
      const before = available().filter(r => r.binary).length;
      gates.get(value).resolve();
      await until(() => available().filter(r => r.binary).length === before + 2 &&
        available().at(-1).id >= 2 && !available().at(-1).binary, 'missing complete Blob retry block');
    };
    const blobs = [...gates.keys()];
    const early = order === 'Blob-first' ? blobs.toReversed() : order === 'split' ? blobs.slice(0, 1) : [];
    const late = blobs.filter(value => !early.includes(value));
    for (const value of early) await releaseBlob(value);
    afterItem.resolve();
    await until(() => available().some(r => r.id === 1 && r.payload === 'C'), 'missing undefined terminal row');
    if (late.length) {
      assert(!sink.writableEnded, 'terminal cannot close ahead of pending Blob');
      for (const value of late) await releaseBlob(value);
    }
    await end;
    const emitted = available();
    assert.equal(emitted.reduce((length, row) => length + row.bytes.length, 0), Buffer.concat(buffers).length);
    return { emitted, parts };
  } finally {
    Blob.prototype.stream = nativeStream;
  }
}

const modelDir = fileURLToPath(new URL('../tree/l4/flight-wire/', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'flight-inline-date-'));
function conform(trace, expected = 0) {
  const file = join(scratch, 'trace.jsonl');
  writeFileSync(file, trace.map(o => JSON.stringify(o)).join('\n') + '\n');
  const run = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline', 'exec',
    'everystate', 'conform', '-hidden', '10', '-stutter', '-trace', file,
    'FlightInlineDateDelivery'], { cwd: modelDir, encoding: 'utf8', timeout: 10_000 });
  assert.ifError(run.error);
  assert.equal(run.status, expected, run.stdout + run.stderr + JSON.stringify(trace));
}

async function replay(input, emitted, parts, cuts, fragment, checkTrace) {
  const [start, root, item, ...tail] = emitted;
  assert.deepEqual([start.id, start.payload, root.id, JSON.parse(root.payload)], [1, 'x', 0, {stream: '$1'}]);
  assert.equal(item.id, 1);
  const markers = JSON.parse(item.payload);
  let nextId = 2;
  const sources = new Map();
  for (const [i, value] of input.entries()) {
    if (value instanceof Blob) {
      sources.set(nextId, value);
      assert.equal(markers[i], '$B' + (nextId++).toString(16));
    } else assert.equal(markers[i], value === null ? null : '$D' + value.toISOString());
  }
  const sink = new PassThrough();
  const dispatched = [];
  let stages;
  let eofCount = 0;
  let dates = 0;
  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'row') dispatched.push(args);
    if (event === 'stages') [stages] = args;
    if (event === 'close') eofCount++;
    if (event === 'revive' && typeof args[0] === 'string' && args[0].startsWith('$D')) dates++;
  };
  const response = createFromNodeStream(sink, manifest);
  const feed = async row => {
    const before = dispatched.length;
    if (fragment) {
      for (const byte of row.bytes.subarray(0, -1)) sink.write(Buffer.from([byte]));
      assert.equal(dispatched.length, before, 'partial row cannot dispatch');
      if (row.binary) assert.equal(stages(row.id), 'absent', 'partial definition cannot install');
      sink.write(row.bytes.subarray(-1));
    } else sink.write(row.bytes);
    await setImmediate();
    if (row.binary) {
      assert.equal(dispatched.length, before);
      assert.equal(stages(row.id), 'fulfilled', 'binary definition installed at its destination');
    } else {
      assert.equal(dispatched.length, before + 1);
      const [id, tag, text] = dispatched.at(-1);
      const tagged = row.payload === 'x' || row.payload === 'C';
      assert.deepEqual([id, tag, text],
        [row.id, tagged ? row.payload.charCodeAt(0) : 0, tagged ? '' : row.payload]);
    }
  };
  await feed(start);
  await feed(root);
  const { stream } = await response;
  const trace = [{}];
  const state = fields => ({ st: { '...': 0, ...fields } });
  const received = new Set();
  let sentItem = false;
  let terminal = false;
  const outcomes = [];
  const errors = [];
  const required = () => sentItem && received.size === sources.size;
  const observe = () => {
    assert.deepEqual(errors, []);
    assert.equal(Boolean(outcomes[0]), cuts[0] <= cursor && required(), 'item resolves exactly when demanded and ready');
    assert.equal(Boolean(outcomes[1]), cuts[1] <= cursor && terminal, 'terminal resolves exactly on demanded C');
    return Boolean(outcomes[1]);
  };
  let cursor = 0;
  async function demand() {
    for (const [i, cut] of cuts.entries()) if (cut === cursor) {
      stream.next().then(value => { outcomes[i] = value; }, error => { errors.push(error); });
      await setImmediate();
      trace.push({ action: 'Demand', state: state({ calls: i + 1, terminal: Boolean(outcomes[1]) }) });
    }
    observe();
  }
  let pending = [];
  const body = [item, ...tail];
  await demand();
  for (const r of body) {
    let role;
    let id = r.id;
    if (r === item) {
      sentItem = true;
      role = 'item';
      id = 0; // the model omits the shared stream ID for item and C
    } else if (r.payload === 'C') {
      assert.equal(r.id, 1);
      assert(!terminal);
      assert.equal(pending.length, 0);
      terminal = true;
      role = 'C';
      id = 0;
    } else if (r.binary) {
      assert.equal(r.id, nextId++);
      pending.push(r);
      role = 'def';
    } else {
      const source = sources.get(r.id);
      assert(source, 'Blob model has the reserved ID');
      assert(!received.has(r.id));
      assert.equal(pending.length, 2);
      assert.deepEqual(JSON.parse(r.payload), [source.type, ...pending.map(x => '$' + x.id.toString(16))]);
      assert.deepEqual(pending.map(x => new Uint8Array(x.payload)), parts.get(source));
      pending = [];
      received.add(r.id);
      role = 'bm';
    }
    await feed(r);
    trace.push({ action: 'ReceiveRow', params: [role, id], state: state({ terminal: Boolean(outcomes[1]) }) });
    cursor++;
    await demand();
  }
  assert.deepEqual(pending, []);
  sink.end();
  await finished(sink);
  assert.equal(eofCount, 1, 'transport delivers EOF once');
  trace.push({ action: 'ReceiveEOFPair', state: state({ eof: true }) });
  cursor++;
  await demand();
  assert.equal(outcomes[1].done, true);
  assert.equal(outcomes[1].value, undefined);
  assert.equal(outcomes[0].done, false);
  const decoded = outcomes[0].value;
  assert.equal(decoded.length, input.length);
  const allocations = new Set();
  for (const [i, source] of input.entries()) {
    if (source === null) assert.equal(decoded[i], null);
    else {
      assert.notEqual(decoded[i], source);
      assert(!allocations.has(decoded[i]), 'one fresh allocation per site');
      allocations.add(decoded[i]);
      assert.equal(decoded[i].constructor, source.constructor);
      if (source instanceof Date) assert.equal(decoded[i].getTime(), source.getTime());
      else {
        assert.equal(decoded[i].type, source.type);
        assert.deepEqual(await decoded[i].arrayBuffer(), await source.arrayBuffer());
      }
    }
  }
  assert.equal(dates, input.filter(value => value instanceof Date).length, 'one Date revival per site');
  trace.push({ state: state({ terminal: true, cs: ['done'], np: [1], val: [decoded.map(value =>
    value instanceof Date ? { k: 'Date', x: 1 } :
      value instanceof Blob ? { k: 'Blob', x: 0 } : { k: 'null', x: 0 })] }) });
  if (checkTrace) conform(trace);
  return trace;
}

try {
  let cases = 0;
  let traces = 0;
  let witness;
  for (const kinds of ['DB', 'BD', 'BB', 'DD', 'nB', 'Bn', 'Dn', 'nD', 'nn']) {
    const input = [...kinds].map((kind, i) => kind === 'D' ? new Date(0) : kind === 'B'
      ? new Blob([Uint8Array.of(10, 58, 0, 128 + i, 255)], { type: 'text/x-' + i }) : null);
    const orders = kinds === 'BB' ? ['C-first', 'Blob-first', 'split'] :
      kinds.includes('B') ? ['C-first', 'Blob-first'] : ['C-first'];
    for (const order of orders) {
      const { emitted, parts } = await produce(input, order);
      const eof = emitted.length - 1;
      for (let i = 0; i <= eof; i++) for (let j = i; j <= eof; j++) {
        for (const fragment of [false, true]) {
          const checkTrace = fragment && ((i === 0 && j === 0) || (i === 1 && j === 1) || i === eof);
          const trace = await replay(input, emitted, parts, [i, j], fragment, checkTrace);
          cases++;
          if (checkTrace) {
            traces++;
            if (kinds === 'DB' && order === 'C-first' && i === 0) witness = trace;
          }
        }
      }
    }
  }
  assert(witness);
  const prematureTerminal = structuredClone(witness);
  prematureTerminal.find(o => o.action === 'Demand' && o.state.st.calls === 2).state.st.terminal = true;
  conform(prematureTerminal, 20);
  const brokenFIFO = structuredClone(witness);
  const definitions = brokenFIFO.filter(o => o.params?.[0] === 'def');
  [definitions[0].params, definitions[1].params] = [definitions[1].params, definitions[0].params];
  conform(brokenFIFO, 20);
  console.log(`Pinned production FIFO: ${cases} live schedules, ${traces} conforming traces, 2 rejected trace controls`);
} finally {
  delete globalThis.__rtlaFlightClient;
  rmSync(scratch, { recursive: true, force: true });
}
