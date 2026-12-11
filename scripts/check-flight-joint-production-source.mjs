import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { loadProductionFlight, until } from './flight-production-replay.mjs';

const [artifacts, modelWords] = process.argv.slice(2);
assert(artifacts, 'usage: NODE_ENV=production node scripts/check-flight-joint-production-source.mjs <stamped-.react-dir> [model-words.tla]');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const name = 'q69.joint.family';
const symbol = Symbol.for(name);
const iso = '2001-02-03T04:05:06.000Z';
const model = (id, value) => row(id, JSON.stringify(value));
const ref = id => '$' + id.toString(16);
function row(id, payload) {
  return id.toString(16) + ':' + payload + '\n';
}

const resultOnly = [['result', 'alias']];
const withIterator = [
  ['result', 'alias', 'item', 'terminal'],
  ['result', 'item', 'alias', 'terminal'],
  ['result', 'item', 'terminal', 'alias'],
  ['item', 'result', 'alias', 'terminal'],
  ['item', 'result', 'terminal', 'alias'],
  ['item', 'terminal', 'result', 'alias'],
];

function slots(indexed, marker, date) {
  return indexed ? { slots: [date, marker] } : { symbol: marker, date };
}

// Recipe computed from the authored axes, independently of the capture.
function certificate({ home, indexed, role, order }) {
  const rootHome = home === 'root';
  const p = rootHome ? 4 : 2;
  const q = p + 1;
  const handle = q + 1;
  const scalar = slots(indexed, '$1', '$D' + iso);
  const x = rootHome ? '$2:0' : '$0:dag:0';
  function collections(id) {
    return { set: '$W' + id.toString(16), map: '$Q' + (id + 1).toString(16) };
  }
  function outlines(id) {
    return [
      model(id, [rootHome ? [7] : x, [7]]),
      model(id + 1, [[ref(id) + ':1', 'right'], [x, 'left']]),
    ];
  }
  const batches = new Map();
  batches.set('root', [
    model(1, '$S' + name),
    ...(rootHome ? outlines(2) : []),
    ...(role ? [row(handle, role)] : []),
    model(0, {
      ...scalar, ...(rootHome ? collections(2) : {}),
      dag: [rootHome ? x : [7], x], p: '$@' + p, again: '$@' + p, q: '$@' + q,
      ...(role ? { sequence: ref(handle) } : {}),
    }),
  ]);
  let next = q + 1 + Number(Boolean(role));
  for (const job of order) {
    if (job === 'result') {
      const values = rootHome ? { set: '$0:set', map: '$0:map' } : collections(next);
      batches.set(job, [
        ...(rootHome ? [] : outlines(next)),
        model(p, { ...scalar, ...values, node: x, q: '$@' + q }),
      ]);
      if (!rootHome) next += 2;
    }
    if (job === 'alias') batches.set(job, [model(q, ref(rootHome ? 0 : p) + ':set')]);
    if (job === 'item') batches.set(job, [model(handle, { value: '$$🍐' })]);
    if (job === 'terminal') {
      batches.set(job, [model(next, 'done'), row(handle, 'C' + JSON.stringify(ref(next)))]);
      next++;
    }
  }
  return batches;
}

async function produce({ home, indexed, role, order }, batches, late) {
  const p = Promise.withResolvers(), q = Promise.withResolvers();
  const item = Promise.withResolvers(), terminal = Promise.withResolvers();
  const x = [7], y = [7];
  const set = new Set([x, y]), map = new Map([[y, 'right'], [x, 'left']]);
  async function* generate() {
    await item.promise;
    yield { value: '$🍐' };
    await terminal.promise;
    return 'done';
  }
  const root = {
    ...slots(indexed, symbol, new Date(iso)), ...(home === 'root' ? { set, map } : {}),
    dag: [x, x], p: p.promise, again: p.promise, q: q.promise,
    ...(role ? { sequence: role === 'x' ? generate() : { [Symbol.asyncIterator]: generate } } : {}),
  };
  const jobs = {
    result: () => p.resolve({ ...slots(indexed, symbol, new Date(iso)), set, map, node: x, q: q.promise }),
    alias: () => q.resolve(set),
    item: item.resolve,
    terminal: terminal.resolve,
  };
  const sink = new PassThrough();
  const end = finished(sink, { signal: AbortSignal.timeout(5000) });
  const chunks = [];
  sink.on('data', chunk => chunks.push(chunk));
  const request = renderToPipeableStream(root, {}, { onError(error) { sink.destroy(error); } });
  let expected = '';
  async function publish(job) {
    expected += batches.get(job).join('');
    if (late) {
      // Keep each gated release in its own production turn before attaching the sink.
      await setImmediate();
      await setImmediate();
      return;
    }
    const bytes = Buffer.from(expected);
    await until(() => Buffer.concat(chunks).length >= bytes.length, job + ' publication');
    assert.deepEqual(Buffer.concat(chunks), bytes);
  }
  if (!late) request.pipe(sink);
  await publish('root');
  for (const job of order) {
    assert(!sink.writableEnded);
    jobs[job]();
    await publish(job);
  }
  if (late) request.pipe(sink);
  await end;
  const bytes = Buffer.concat(chunks);
  assert.deepEqual(bytes, Buffer.from(expected));
  return bytes;
}

function checkSlots(value, indexed) {
  const [marker, date] = indexed ? [value.slots[1], value.slots[0]] : [value.symbol, value.date];
  if (indexed) assert.equal(value.slots.length, 2);
  assert.equal(marker, symbol);
  assert(date instanceof Date);
  assert.equal(date.toISOString(), iso);
  return date;
}

function checkCollections({ set, map }, x) {
  assert(set instanceof Set);
  assert(map instanceof Map);
  assert.equal(set.size, 2);
  const [left, right] = set;
  assert.equal(left, x);
  assert.deepEqual(right, [7]);
  assert.notEqual(right, x);
  assert.deepEqual([...map.values()], ['right', 'left']);
  const [key0, key1] = map.keys();
  assert.equal(key0, right);
  assert.equal(key1, x);
}

async function replay({ home, indexed, role }, wire, offsets, cuts, program) {
  const input = new PassThrough();
  const end = finished(input, { signal: AbortSignal.timeout(5000) });
  const root = createFromNodeStream(input, manifest);
  let at = 0, value, date, outcome, alias;
  const counts = { result: 0, alias: 0 };
  const calls = [];
  const cursors = [];
  const seenItems = [];
  const fail = error => { throw error; };
  const rootHome = home === 'root';
  const scalarKeys = indexed ? ['slots'] : ['symbol', 'date'];
  function subscribe() {
    for (const handle of [value.p, value.again]) handle.then(output => {
      assert(at >= offsets.result);
      assert.deepEqual(Object.keys(output), [...scalarKeys, 'set', 'map', 'node', 'q']);
      assert.notEqual(checkSlots(output, indexed), date);
      assert.equal(output.node, value.dag[0]);
      assert.equal(output.q, value.q);
      checkCollections(output, output.node);
      if (rootHome) {
        assert.equal(output.set, value.set);
        assert.equal(output.map, value.map);
      }
      outcome ??= output;
      assert.equal(outcome, output);
      counts.result++;
    }, fail);
    value.q.then(output => {
      assert(at >= offsets.alias);
      alias = output;
      counts.alias++;
    }, fail);
  }
  function next() {
    if (!role) return;
    const first = value.sequence[Symbol.asyncIterator]();
    assert.equal(first === value.sequence, role === 'x');
    cursors.push(first);
    if (role === 'X') {
      const second = value.sequence[Symbol.asyncIterator]();
      assert.notEqual(second, first);
      assert.notEqual(second, value.sequence);
      cursors.push(second);
    }
    for (const [reader, cursor] of cursors.entries()) {
      assert.equal(cursor[Symbol.asyncIterator](), cursor);
      const grants = [];
      calls.push(grants);
      const expected = [
        { done: false, value: { value: '$🍐' } },
        { done: true, value: 'done' },
        { done: true, value: undefined },
      ];
      for (const [index, want] of expected.entries()) cursor.next().then(output => {
        assert(at >= (index === 0 ? offsets.item : offsets.terminal));
        assert.equal(grants.length, index);
        assert.deepEqual({ done: output.done, value: output.value }, want);
        if (index === 0) seenItems[reader] = output.value;
        grants.push(index);
      }, fail);
    }
  }
  function demand() {
    root.then(output => {
      assert(at >= offsets.root);
      assert.equal(value, undefined);
      value = output;
      date = checkSlots(value, indexed);
      assert.deepEqual(Object.keys(value), [
        ...scalarKeys, ...(rootHome ? ['set', 'map'] : []), 'dag', 'p', 'again', 'q',
        ...(role ? ['sequence'] : []),
      ]);
      assert.deepEqual(value.dag, [[7], [7]]);
      assert.equal(value.dag[0], value.dag[1]);
      if (rootHome) checkCollections(value, value.dag[0]);
      assert.equal(typeof value.p.then, 'function');
      assert.equal(typeof value.q.then, 'function');
      assert.equal(value.p, value.again);
      assert.notEqual(value.p, value.q);
      if (program === 'results early') subscribe();
      if (program === 'calls early') next();
    }, fail);
  }
  if (program !== 'all late') demand();
  for (const cut of cuts) {
    const from = at;
    at = cut;
    input.write(wire.subarray(from, at));
    await setImmediate();
    assert.equal(Boolean(value), program !== 'all late' && at >= offsets.root);
    assert.equal(counts.result, program === 'results early' && at >= offsets.result ? 2 : 0);
    assert.equal(counts.alias, program === 'results early' && at >= offsets.alias ? 1 : 0);
    if (program === 'calls early' && at >= offsets.root) {
      assert.equal(calls.length, role === 'X' ? 2 : 1);
      for (const grants of calls) {
        assert.equal(grants.length, at >= offsets.terminal ? 3 : at >= offsets.item ? 1 : 0);
      }
    }
  }
  assert.equal(at, wire.length);
  input.end();
  await end;
  if (program === 'all late') demand();
  assert(value);
  if (program !== 'results early') subscribe();
  if (program !== 'calls early') next();
  const readers = role === 'X' ? 2 : Number(Boolean(role));
  await until(() => counts.result === 2 && counts.alias === 1 &&
    calls.length === readers && calls.every(grants => grants.length === 3), 'observations after EOF');
  assert.equal(alias, outcome.set);
  if (role === 'X') assert.equal(seenItems[0], seenItems[1]);
}

function* deliveries(rowCuts, length) {
  const boundaries = rowCuts.slice(0, -1);
  for (let mask = 0; mask < 2 ** boundaries.length; mask++) {
    yield [...boundaries.filter((_, index) => mask & (1 << index)), length];
  }
  yield Array.from({ length }, (_, index) => index + 1);
}

// Project the byte-checked certificate onto complete rows. Strong handles
// reserve an owner without requiring its settlement to initialize the model.
function modelWord(profile, batches, hash) {
  const positions = new Map();
  const entries = [];
  let end = 0, itemPosition;
  for (const [job, batch] of batches) {
    for (const [index, text] of batch.entries()) {
      const colon = text.indexOf(':');
      const id = Number.parseInt(text.slice(0, colon), 16);
      const payload = text.slice(colon + 1, -1);
      const last = index === batch.length - 1;
      const kind = last ? job : payload === profile.role ? 'start' :
        job === 'terminal' ? 'return' : id === 1 ? 'symbol' :
        (job === 'root' ? index === 2 : index === 1) ? 'map' : 'set';
      const needs = new Set();
      function reference(value) {
        if (typeof value === 'string') {
          const match = /^\$(?:[WQ])?([0-9a-f]+)(?::|$)/.exec(value);
          if (match) {
            const target = Number.parseInt(match[1], 16);
            // A root-local path reads a slot of the model being initialized.
            if (kind === 'root' && target === id) return;
            const position = positions.get(target);
            assert(position, value);
            needs.add(position);
          }
        } else if (value && typeof value === 'object') {
          Object.values(value).forEach(reference);
        }
      }
      if (kind !== 'start') reference(JSON.parse(kind === 'terminal' ? payload.slice(1) : payload));
      if (kind === 'item' || kind === 'terminal') needs.add(positions.get(id));
      if (kind === 'item') itemPosition = entries.length + 1;
      if (kind === 'terminal') needs.add(itemPosition);
      end += Buffer.byteLength(text);
      entries.push(`[kind |-> "${kind}", id |-> ${id}, end |-> ${end}, need |-> {${[...needs].sort((a, b) => a - b).join(', ')}}]`);
      if (!positions.has(id)) positions.set(id, entries.length);
    }
  }
  return [
    `  \\* ${profile.home}/${profile.indexed ? 'index' : 'field'}/${profile.role ?? 'none'}/${profile.order.join('/')} sha256 ${hash}`,
    `  [home |-> "${profile.home}", indexed |-> ${profile.indexed ? 'TRUE' : 'FALSE'}, role |-> "${profile.role ?? 'none'}",`,
    `   rows |-> <<${entries.join(',\n              ')}>>]`,
  ].join('\n');
}

const projections = [];
let words = 0, replays = 0;
for (const home of ['root', 'result']) {
  for (const indexed of [false, true]) {
    for (const role of [null, 'x', 'X']) {
      for (const order of role ? withIterator : resultOnly) {
        const profile = { home, indexed, role, order };
        const label = [home, indexed ? 'index' : 'field', role ?? 'none', ...order].join('/');
        try {
          const batches = certificate(profile);
          const wire = await produce(profile, batches, false);
          await produce(profile, batches, true);
          let at = 0;
          const offsets = {}, rowCuts = [];
          for (const [job, batch] of batches) {
            for (const text of batch) rowCuts.push(at += Buffer.byteLength(text));
            offsets[job] = at;
          }
          assert.equal(at, wire.length);
          for (const program of role ? ['results early', 'calls early', 'all late'] : ['results early', 'all late']) {
            for (const cuts of deliveries(rowCuts, at)) {
              await replay(profile, wire, offsets, cuts, program);
              replays++;
            }
          }
          words++;
          const hash = createHash('sha256').update(wire).digest('hex');
          if (modelWords) projections.push(modelWord(profile, batches, hash));
          console.log(label, rowCuts.length, 'rows', at, 'bytes', hash);
        } catch (error) {
          throw new Error(label, { cause: error });
        }
      }
    }
  }
}
assert.equal(words, 52);
assert.equal(replays, 74136);
console.log(words, 'words,', words * 2, 'captures,', replays, 'replays');

if (modelWords) {
  writeFileSync(modelWords, [
    '---- MODULE JointProductionWords ----',
    '\\* Generated by check-flight-joint-production-source.mjs after capture and replay.',
    'JointProductionWords == <<',
    projections.join(',\n'),
    '>>',
    '====',
    '',
  ].join('\n'));
}
