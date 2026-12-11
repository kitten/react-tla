import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { loadPinnedFlight, loadProductionFlight, until } from './flight-production-replay.mjs';

const [artifacts, mode] = process.argv.slice(2);
const requireTiming = mode === '--development-timing';
const dev = mode === '--development' || requireTiming;
assert(dev || mode === undefined || mode === '--ready-models');
if (dev) assert.equal(process.env.NODE_ENV, 'development');
assert(artifacts, 'usage: NODE_ENV=<mode> node scripts/check-flight-object-stream-delivery.mjs <pinned .react directory> [--ready-models | --development | --development-timing]');
const { renderToPipeableStream, createFromNodeStream, manifest } = (dev ? loadPinnedFlight : loadProductionFlight)(artifacts);
const text = 'ready:🍐\n';
const view = () => Uint8Array.of(58, 10, 0, 128, 255);
const blobContents = Uint8Array.of(255, 0, 10, 58);
const head = () => ({ blob: new Blob([blobContents], { type: 'text/x-object-stream' }), view: view() });

// Only the admitted row alphabet. An incomplete final row is not emitted.
function scan(wire) {
  const rows = [];
  let offset = 0;
  while (offset < wire.length) {
    const colon = wire.indexOf(58, offset);
    if (colon === -1 || colon+1 === wire.length) break;
    const hex = wire.toString('ascii', offset, colon);
    assert.match(hex, /^[0-9a-f]*$/);
    if (!hex) assert(dev && wire[colon+1] === 78, 'development time origin');
    const tag = String.fromCharCode(wire[colon+1]);
    let end;
    let payload;
    if (tag === 'T' || tag === 'o') {
      const comma = wire.indexOf(44, colon+2);
      if (comma < 0) break;
      const length = wire.toString('ascii', colon+2, comma);
      assert.match(length, /^[0-9a-f]+$/);
      end = comma+1+parseInt(length, 16);
      if (end > wire.length) break;
      payload = wire.subarray(comma+1, end);
    } else {
      const newline = wire.indexOf(10, colon+1);
      if (newline < 0) break;
      end = newline+1;
      payload = wire.toString('utf8', colon+1, newline);
    }
    rows.push({ id: hex, tag, payload, bytes: wire.subarray(offset, end) });
    offset = end;
  }
  return { rows, offset };
}

async function capture(profile, order, highWaterMark) {
  const control = profile === 'control';
  const mixed = profile === 'mixed';
  const values = mixed ? [
    { before: Uint8Array.of(1) },
    head(),
    text,
    { slots: [null, true, 7, '🍐'.repeat(512), Uint8Array.of(2, 10)] },
    view(),
    { last: Uint8Array.of(3), name: 'last' },
  ] : dev ? [{ before: view() }, head(), text, view()] : control ? [text] : [head(), profile === 'text' ? text : view()];
  const chunks = [];
  let drains = 0;
  let i = 0;
  const authored = new ReadableStream({
    async pull(controller) {
      if ((order === 'before-successor' && i === 1) || (order === 'before-C' && i === 2) || order === i) {
        await until(() => scan(Buffer.concat(chunks)).rows.some(row => row.tag === '['), 'await Blob row before next producer read');
      }
      if (i < values.length) controller.enqueue(values[i++]);
      else controller.close();
    },
  });
  let pressure = false;
  const sink = new Writable({
    highWaterMark,
    write(chunk, encoding, callback) {
      chunks.push(Buffer.from(chunk));
      pressure ||= sink.writableNeedDrain;
      setImmediate().then(() => callback());
    },
  });
  sink.on('drain', () => drains++);
  const finish = once(sink, 'finish');
  renderToPipeableStream({ stream: authored }, {}, { onError(error) { sink.destroy(error); } }).pipe(sink);
  await finish;
  assert.equal(dev ? pressure : drains > 0, highWaterMark === 1, `${profile} ${order} Writable pressure`);
  const wire = Buffer.concat(chunks);
  const { rows, offset } = scan(wire);
  assert.equal(offset, wire.length);
  const [start, root] = dev ? rows.slice(1) : rows;
  if (dev) {
    assert.equal(rows[0].tag, 'N');
    assert(Number.isFinite(Number(rows[0].payload.slice(1))));
  }
  assert.equal(start.payload, 'R');
  assert.equal(root.id, '0');
  assert.deepEqual(JSON.parse(root.payload), { stream: '$' + start.id });
  const roles = new Map([[start, 'R'], [root, 'root']]);
  const local = rows.filter(row => row.id === start.id).slice(1);
  if (dev) return classifyDevelopment(rows, roles, local, values, order);
  if (mixed) return classifyMixed(rows, roles, local, values, order);

  const close = local.at(-1);
  assert.equal(close.payload, 'C');
  roles.set(close, 'C');
  const direct = local.at(-2);
  assert.equal(direct.tag, profile === 'view' ? 'o' : 'T');
  assert.deepEqual(direct.payload, profile === 'view' ? Buffer.from(values[1]) : Buffer.from(text));
  roles.set(direct, profile === 'view' ? 'view' : 'text');
  assert.equal(local.length, control ? 2 : 3);

  if (!control) {
    const [item] = local;
    roles.set(item, 'head');
    const { blob, view: ref } = JSON.parse(item.payload);
    assert.match(ref, /^\$[0-9a-f]+$/);
    assert.match(blob, /^\$B[0-9a-f]+$/);
    const ownedView = definition(rows, ref.slice(1), 'o');
    const outline = definition(rows, blob.slice(2), '[');
    const [type, partRef, ...extra] = JSON.parse(outline.payload);
    assert.equal(type, values[0].blob.type);
    assert.deepEqual(extra, [], 'finite profile has one Blob part');
    assert.match(partRef, /^\$[0-9a-f]+$/);
    const part = definition(rows, partRef.slice(1), 'o');
    assert.equal(new Set([start.id, root.id, ownedView.id, outline.id, part.id]).size, 5);
    assert.deepEqual(ownedView.payload, Buffer.from(values[0].view));
    assert.deepEqual(part.payload, Buffer.from(blobContents));
    roles.set(ownedView, 'head-view');
    roles.set(outline, 'blob');
    roles.set(part, 'part');
  }

  const word = rows.map(row => roles.get(row));
  const expected = ['R', 'root'];
  if (!control) expected.push('head-view', 'head');
  if (order === 'before-successor') expected.push('part', 'blob');
  expected.push(roles.get(direct));
  if (order === 'before-C') expected.push('part', 'blob');
  expected.push('C');
  if (order === 'after-C') expected.push('part', 'blob');
  assert.deepEqual(word, expected);
  return { rows, word, values };
}

function definition(rows, id, tag) {
  const hits = rows.filter(row => row.id === id && row.tag === tag);
  assert.equal(hits.length, 1);
  return hits[0];
}

function classifyDevelopment(rows, roles, local, values, order) {
  const [origin] = rows;
  const [prefix, item, directText, directView, close] = local;
  assert.equal(local.length, 5);
  const before = JSON.parse(prefix.payload);
  const decoded = JSON.parse(item.payload);
  const prefixView = definition(rows, before.before.slice(1), 'o');
  const headView = definition(rows, decoded.view.slice(1), 'o');
  const outline = definition(rows, decoded.blob.slice(2), '[');
  const [type, partRef, ...extra] = JSON.parse(outline.payload);
  const part = definition(rows, partRef.slice(1), 'o');
  assert.equal(new Set([rows[1], rows[2], prefixView, headView, outline, part].map(row => row.id)).size, 6);
  assert.equal(type, values[1].blob.type);
  assert.deepEqual(extra, []);
  for (const [row, value] of [[prefixView, values[0].before], [headView, values[1].view],
    [directText, text], [directView, values[3]], [part, blobContents]]) {
    assert.equal(row.tag, typeof value === 'string' ? 'T' : 'o');
    assert.deepEqual(row.payload, Buffer.from(value));
    assert(row.payload.length > 0);
  }
  assert.equal(close.payload, 'C');
  for (const [row, role] of [[origin, 'N'], [prefixView, 'prefix-view'], [prefix, 'prefix'],
    [headView, 'head-view'], [item, 'head'], [directText, 'text'], [directView, 'view'],
    [close, 'C'], [part, 'part'], [outline, 'blob']]) roles.set(row, role);
  const timing = rows.find(row => row.tag === 'D');
  if (timing) {
    assert.equal(timing.id, outline.id);
    const info = JSON.parse(timing.payload.slice(1));
    assert.deepEqual(Object.keys(info), ['time']);
    assert(Number.isFinite(info.time));
    roles.set(timing, 'D');
  }
  const word = rows.map(row => roles.get(row));
  const blocks = [['N', 'R', 'root', 'prefix-view', 'prefix', 'head-view', 'head'],
    ['text'], ['view'], ['C']];
  blocks.splice(order === 'after-C' ? 4 : order - 1, 0, timing ? ['D', 'part', 'blob'] : ['part', 'blob']);
  assert.deepEqual(word, blocks.flat());
  return { rows, word, values, timing: Boolean(timing) };
}

function classifyMixed(rows, roles, local, values, order) {
  const [prefix, item, directText, first, directView, last, close] = local;
  assert.equal(local.length, 7);
  for (const [row, role] of [
    [prefix, 'prefix'], [item, 'head'], [directText, 'text'], [first, 'first'],
    [directView, 'view'], [last, 'last'], [close, 'C'],
  ]) roles.set(row, role);

  const ids = new Set(rows.slice(0, 2).map(row => row.id));
  function bind(ref, tag, role, marker = '') {
    assert.match(ref, new RegExp('^\\$' + marker + '[0-9a-f]+$'));
    const id = ref.slice(1 + marker.length);
    assert(!ids.has(id), 'fresh definition destination for ' + role);
    ids.add(id);
    const row = definition(rows, id, tag);
    roles.set(row, role);
    return row.payload;
  }

  const before = JSON.parse(prefix.payload);
  assert.deepEqual(Object.keys(before), ['before']);
  assert.deepEqual(bind(before.before, 'o', 'prefix-view'), Buffer.from(values[0].before));

  const decodedHead = JSON.parse(item.payload);
  assert.deepEqual(Object.keys(decodedHead), ['blob', 'view']);
  assert.deepEqual(bind(decodedHead.view, 'o', 'head-view'), Buffer.from(values[1].view));
  const [type, part, ...extra] = JSON.parse(bind(decodedHead.blob, '[', 'blob', 'B'));
  assert.equal(type, values[1].blob.type);
  assert.deepEqual(extra, []);
  assert.deepEqual(bind(part, 'o', 'part'), Buffer.from(blobContents));

  const successor = JSON.parse(first.payload);
  assert.deepEqual(Object.keys(successor), ['slots']);
  assert.equal(successor.slots.length, 5);
  assert.deepEqual(successor.slots.slice(0, 3), values[3].slots.slice(0, 3));
  assert.deepEqual(bind(successor.slots[3], 'T', 'first-text'), Buffer.from(values[3].slots[3]));
  assert.deepEqual(bind(successor.slots[4], 'o', 'first-view'), Buffer.from(values[3].slots[4]));
  const final = JSON.parse(last.payload);
  assert.deepEqual(Object.keys(final), ['last', 'name']);
  assert.equal(final.name, values[5].name);
  assert.deepEqual(bind(final.last, 'o', 'last-view'), Buffer.from(values[5].last));

  assert.equal(directText.tag, 'T');
  assert.deepEqual(directText.payload, Buffer.from(values[2]));
  assert.equal(directView.tag, 'o');
  assert.deepEqual(directView.payload, Buffer.from(values[4]));
  assert.equal(close.payload, 'C');

  const blocks = [
    ['R', 'root'], ['prefix-view', 'prefix'], ['head-view', 'head'], ['text'],
    ['first-text', 'first-view', 'first'], ['view'], ['last-view', 'last'], ['C'],
  ];
  blocks.splice(order === 'after-C' ? 8 : order + 1, 0, ['part', 'blob']);
  const word = rows.map(row => roles.get(row));
  assert.deepEqual(word, blocks.flat());
  return { rows, word, values };
}

function checkFresh(value, authored, seen) {
  if (value === null || typeof value !== 'object') return;
  assert.notEqual(value, authored);
  assert(!seen.has(value), 'distinct allocations at all observed sites');
  seen.add(value);
  if (value instanceof Uint8Array || value instanceof Blob) return;
  for (const key of Object.keys(value)) checkFresh(value[key], authored[key], seen);
}

async function replay(profile, fixture, partition, live) {
  const input = new PassThrough();
  const root = createFromNodeStream(input, manifest);
  const { rows, word, values } = fixture;
  const trace = [
    { state: dev ? { timing: fixture.timing } : profile === 'mixed' ? {} : { profile } },
    { state: { word, cursor: 0, pending: false } },
  ];
  const owners = dev ? ['prefix', 'blob', 'text', 'view', 'C'] : profile === 'mixed' ? ['prefix', 'blob', 'text', 'first', 'view', 'last', 'C']
    : profile === 'control' ? ['text', 'C'] : ['blob', profile, 'C'];
  const seen = new Set();
  const observed = [];
  let reader;
  let request;
  let cursor = 0;
  function issue() {
    request = {};
    const current = request;
    reader.read().then(result => { current.result = result; }, error => { current.error = error; });
    trace.push({ action: 'Demand', state: { cursor, pending: true } });
  }
  async function observe() {
    while (request) {
      await setImmediate();
      if (request.error) throw request.error;
      const expected = owners.slice(0, observed.length+1).every(role => seen.has(role));
      assert.equal(Boolean(request.result), expected, 'read settlement at ' + [...seen]);
      if (!expected) break;
      observed.push(request.result);
      trace.push({ action: 'Read', state: { cursor, pending: false, reads: observed.map((_, i) => i+1) } });
      request = undefined;
      if (observed.length < values.length+1) issue();
    }
  }

  for (const [i, { bytes }] of rows.entries()) {
    if (partition === 'bytes') {
      for (const byte of bytes.subarray(0, -1)) input.write(Buffer.from([byte]));
      trace.push({ action: 'Receive', state: { cursor: ++cursor, reads: observed.map((_, i) => i+1) } });
      await observe();
      input.write(bytes.subarray(-1));
    } else {
      input.write(bytes);
      cursor++; // unobserved first piece of this row
    }
    seen.add(word[i]);
    trace.push({ action: 'Receive', state: { cursor: ++cursor, reads: observed.map((_, i) => i+1) } });
    if (word[i] === 'root') {
      const { stream } = await root;
      assert(stream instanceof ReadableStream);
      if (live) {
        reader = stream.getReader();
        issue();
      } else reader = stream.getReader();
    }
    if (partition !== 'burst' || i === rows.length - 1) await observe();
  }
  if (live) assert.equal(observed.length, values.length+1, 'C closes before transport EOF');
  const end = once(input, 'end');
  input.end();
  await end;
  trace.push({ action: 'End', state: { cursor, eof: true } });
  if (!live) {
    issue();
    await observe();
  }

  assert.equal(observed.length, values.length+1);
  const allocations = new Set();
  for (const [i, value] of values.entries()) {
    const result = observed[i];
    assert.equal(result.done, false);
    if (dev || profile === 'mixed') checkFresh(result.value, value, allocations);
    if (value?.blob) {
      assert.notEqual(result.value, value);
      assert.notEqual(result.value.blob, value.blob);
      assert.equal(result.value.blob.constructor, Blob);
      assert.equal(result.value.blob.type, value.blob.type);
      assert.deepEqual(new Uint8Array(await result.value.blob.arrayBuffer()), blobContents);
      assert.equal(result.value.view.constructor, Uint8Array);
      assert.notEqual(result.value.view, value.view);
      assert.deepEqual(result.value.view, value.view);
    } else if (value instanceof Uint8Array) {
      assert.equal(result.value.constructor, Uint8Array);
      assert.notEqual(result.value, observed[profile === 'mixed' ? 1 : 0].value.view);
      assert.notEqual(result.value, value);
      assert.deepEqual(result.value, value);
    } else assert.deepEqual(result.value, value);
  }
  assert.deepEqual(observed.at(-1), { done: true, value: undefined });
  reader.releaseLock();
  return trace;
}

const moduleName = dev ? 'FlightObjectStreamDevelopment' : mode === '--ready-models' ? 'FlightObjectStreamModels' : 'FlightObjectStream';
const model = fileURLToPath(new URL('../tree/l4/flight-wire/' + moduleName + '.tla', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'flight-object-stream-'));
function conform(trace, expected = 0) {
  const file = join(scratch, 'trace.jsonl');
  writeFileSync(file, trace.map(item => JSON.stringify(item)).join('\n') + '\n');
  const check = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline', 'exec',
    'everystate', 'conform', '-hidden', '10', '-trace', file, model], { encoding: 'utf8', timeout: 10_000 });
  assert.ifError(check.error);
  assert.equal(check.status, expected, check.stdout + check.stderr + JSON.stringify(trace));
}

try {
  let captures = 0;
  let replays = 0;
  let timingCaptures = 0;
  let witness;
  for (const profile of dev ? ['development'] : mode === '--ready-models' ? ['mixed'] : ['text', 'view', 'control']) {
    const orders = dev ? [2, 3, 4, 'after-C'] : profile === 'mixed' ? [2, 3, 4, 5, 6, 'after-C']
      : profile === 'control' ? ['no-blob'] : ['before-successor', 'before-C', 'after-C'];
    for (const order of orders) {
      for (const highWaterMark of [1, 65536]) {
        const fixture = await capture(profile, order, highWaterMark);
        if (requireTiming) assert(fixture.timing, 'Expected a timing D row in the positive development capture');
        captures++;
        if (fixture.timing) timingCaptures++;
        for (const partition of dev ? ['rows', 'bytes', 'burst'] : ['rows', 'bytes']) {
          for (const live of [true, false]) {
            const trace = await replay(profile, fixture, partition, live);
            conform(trace);
            if (profile === 'view' && order === 'after-C' && partition === 'bytes' && live) witness = trace;
            replays++;
          }
        }
      }
    }
  }

  if (dev) {
    console.log(`Pinned development: ${captures} captures (${timingCaptures} with D), ${replays} conforming reader replays`);
  } else if (mode === '--ready-models') {
    console.log(`Pinned production: ${captures} mixed captures, ${replays} conforming reader replays`);
  } else {
    assert(witness);
    const early = structuredClone(witness);
    const first = early.find(item => item.action === 'Read');
    first.state.cursor -= 1; // Claim a first read after only the partial Blob input.
    const from = early.indexOf(first);
    early.splice(from, 1);
    early.splice(from-1, 0, first);
    conform(early, 20);
    console.log(`Pinned production: ${captures} captures, ${replays} conforming reader replays, 1 rejected early-read trace`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
