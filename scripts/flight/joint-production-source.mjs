import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { loadProductionFlight, until } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const [artifacts, modelWords] = process.argv.slice(2);
assert(artifacts, 'usage: pnpm flight joint-production-source --mode production -- <stamped-.react-dir> [model-words.tla]');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const name = 'q69.joint.family';
const symbol = Symbol.for(name);
const sharedBytes = [0, 10, 44, 58, 255];
const sharedText = '梨'.repeat(1024);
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
function certificate({ home, indexed, role, order, shared }) {
  const rootHome = home === 'root';
  const p = rootHome ? 4 : 2;
  const q = p + 1;
  const other = q + 1;
  const handle = other + Number(Boolean(shared));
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
      ...(shared ? { other: '$@' + other } : {}),
      ...(role ? { sequence: ref(handle) } : {}),
    }),
  ]);
  let next = handle + Number(Boolean(role));
  const firstVisitor = order[0];
  const sharedPath = ref(firstVisitor === 'result' ? p : other) + ':shared';
  const bytesId = next;
  const textId = bytesId + 1;
  const fields = job => ({
    shared: job === firstVisitor ? { bytes: ref(bytesId), text: ref(textId) } : sharedPath,
  });
  const definitions = shared ? [
    Buffer.concat([Buffer.from(bytesId.toString(16) + ':o' + sharedBytes.length.toString(16) + ','), Buffer.from(sharedBytes)]),
    textId.toString(16) + ':T' + Buffer.byteLength(sharedText).toString(16) + ',' + sharedText,
  ] : [];
  next += definitions.length;
  for (const job of order) {
    if (job === 'result') {
      const values = rootHome ? { set: '$0:set', map: '$0:map' } : collections(next);
      batches.set(job, [
        ...(rootHome ? [] : outlines(next)),
        ...(shared && job === firstVisitor ? definitions : []),
        model(p, { ...scalar, ...values, node: x, q: '$@' + q, ...(shared ? fields(job) : {}) }),
      ]);
      if (!rootHome) next += 2;
    }
    if (job === 'other') batches.set(job, [
      ...(job === firstVisitor ? definitions : []),
      model(other, fields(job)),
    ]);
    if (job === 'alias') batches.set(job, [model(q, ref(rootHome ? 0 : p) + ':set')]);
    if (job === 'item') batches.set(job, [model(handle, { value: '$$🍐' })]);
    if (job === 'terminal') {
      batches.set(job, [model(next, 'done'), row(handle, 'C' + JSON.stringify(ref(next)))]);
      next++;
    }
  }
  return batches;
}

function author({ home, indexed, role, transport, shared }) {
  const p = Promise.withResolvers(), q = Promise.withResolvers();
  const other = shared ? Promise.withResolvers() : undefined;
  const holder = shared ? { bytes: new Uint8Array(sharedBytes), text: sharedText } : undefined;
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
    ...(shared ? { other: other.promise } : {}),
    ...(role ? { sequence: role === 'x' ? generate() : { [Symbol.asyncIterator]: generate } } : {}),
  };
  const jobs = {
    result: () => p.resolve({
      ...slots(indexed, symbol, new Date(iso)), set, map, node: x, q: q.promise,
      ...(transport ? { pressure: pressureKeys(role).map(Symbol.for) } : {}),
      ...(shared ? { shared: holder } : {}),
    }),
    alias: () => q.resolve(set),
    other: () => other.resolve({ shared: holder }),
    item: item.resolve,
    terminal: terminal.resolve,
  };
  return { root, jobs };
}

async function produce(profile, batches, late) {
  const { root, jobs } = author(profile);
  const sink = new PassThrough();
  const end = finished(sink, { signal: AbortSignal.timeout(5000) });
  const chunks = [];
  sink.on('data', chunk => chunks.push(chunk));
  const request = renderToPipeableStream(root, {}, { onError(error) { sink.destroy(error); } });
  const expected = [];
  async function publish(job) {
    expected.push(...batches.get(job).map(text => Buffer.from(text)));
    if (late) {
      // Keep each gated release in its own production turn before attaching the sink.
      await setImmediate();
      await setImmediate();
      return;
    }
    const bytes = Buffer.concat(expected);
    await until(() => Buffer.concat(chunks).length >= bytes.length, job + ' publication');
    assert.deepEqual(Buffer.concat(chunks), bytes);
  }
  if (!late) request.pipe(sink);
  await publish('root');
  for (const job of profile.order) {
    assert(!sink.writableEnded);
    jobs[job]();
    await publish(job);
  }
  if (late) request.pipe(sink);
  await end;
  const bytes = Buffer.concat(chunks);
  assert.deepEqual(bytes, Buffer.concat(expected));
  return bytes;
}

function pressureKeys(role) {
  const long = Array.from({ length: role ? 6 : 5 },
    (_, index) => 'q69.joint.long.' + index + '.' + 'L'.repeat(1500));
  return [...long, 'q69.joint.short'];
}

function pressureCertificate(profile) {
  const batches = certificate(profile);
  const [initialSymbol, ...boot] = batches.get('root');
  const keys = pressureKeys(profile.role);
  const firstId = profile.role ? 7 : 6;
  const ids = keys.map((_, index) => firstId + index);
  const imports = keys.map((key, index) =>
    [index === keys.length - 1 ? 'short symbol' : 'long symbol', model(ids[index], '$S' + key)]);
  const [original] = batches.get('result');
  const result = model(4, { ...JSON.parse(original.slice('4:'.length)), pressure: ids.map(ref) });
  const bootKinds = ['set', 'map', ...(profile.role ? ['start'] : []), 'root'];
  const regular = [
    ...boot.map((line, index) => [bootKinds[index], line]),
    ['result', result],
    ['alias', batches.get('alias')[0]],
  ];
  const short = imports.pop();
  assert.equal(imports.length, regular.length);
  const entries = profile.transport === 'pressure'
    ? [['symbol', initialSymbol], ...imports.flatMap((entry, index) => [entry, regular[index]]), short]
    : [['symbol', initialSymbol], ...imports, short, ...regular];
  if (profile.role) {
    const returnId = ids.at(-1) + 1;
    entries.push(
      ['item', batches.get('item')[0]],
      ['return', model(returnId, 'done')],
      ['terminal', row(6, 'C' + JSON.stringify(ref(returnId)))],
    );
  }
  return entries;
}

async function producePressure(profile, entries) {
  const { root, jobs } = author(profile);
  const pressure = profile.transport === 'pressure';
  const chunks = [];
  let falseWrites = 0, drains = 0;
  const sink = new Writable({
    highWaterMark: pressure ? 1024 : 16384,
    write(chunk, _, done) {
      chunks.push(Buffer.from(chunk));
      globalThis.setImmediate(done);
    },
  });
  const write = sink.write.bind(sink);
  sink.write = (...args) => {
    const accepted = write(...args);
    if (!accepted) falseWrites++;
    return accepted;
  };
  sink.on('drain', () => { drains++; });
  const end = finished(sink, { signal: AbortSignal.timeout(5000) });
  const request = renderToPipeableStream(root, {}, { onError(error) { sink.destroy(error); } });
  // Use the same gated release turns as the ordinary late-pipe capture.
  for (const job of ['root', ...profile.order]) {
    jobs[job]?.();
    await setImmediate();
    await setImmediate();
  }
  request.pipe(sink);
  await end;
  const wire = Buffer.concat(chunks);
  const expected = Buffer.from(entries.map(([, line]) => line).join(''));
  const ids = bytes => bytes.toString().trimEnd().split('\n').map(line => line.split(':', 1)[0]);
  assert(wire.equals(expected), 'producer row IDs: ' + ids(wire) + '; expected: ' + ids(expected));
  assert.equal(falseWrites > 0, pressure);
  assert.equal(drains > 0, pressure);
  return { wire, falseWrites, drains };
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

async function replay({ home, indexed, role, transport, shared }, wire, offsets, cuts, program) {
  const input = new PassThrough();
  const end = finished(input, { signal: AbortSignal.timeout(5000) });
  const root = createFromNodeStream(input, manifest);
  let at = 0, value, date, outcome, alias, other;
  const counts = { result: 0, alias: 0 };
  const calls = [];
  const cursors = [];
  const seenItems = [];
  const fail = error => { throw error; };
  const rootHome = home === 'root';
  const scalarKeys = indexed ? ['slots'] : ['symbol', 'date'];
  const resultReady = Math.max(offsets.result, offsets['short symbol'] ?? 0);
  const earlyResults = program === 'results early' || program === 'both early';
  const earlyCalls = program === 'calls early' || program === 'both early';
  function subscribe() {
    for (const handle of [value.p, value.again]) handle.then(output => {
      assert(at >= resultReady);
      assert.deepEqual(Object.keys(output), [...scalarKeys, 'set', 'map', 'node', 'q', ...(transport ? ['pressure'] : []), ...(shared ? ['shared'] : [])]);
      if (transport) assert.deepEqual(output.pressure, pressureKeys(role).map(Symbol.for));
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
    if (shared) value.other.then(output => {
      assert(at >= offsets.other);
      assert.equal(other, undefined);
      assert.deepEqual(Object.keys(output), ['shared']);
      other = output;
    }, fail);
    value.q.then(output => {
      assert(at >= offsets.alias);
      if (rootHome) assert.equal(output, value.set);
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
        ...(shared ? ['other'] : []), ...(role ? ['sequence'] : []),
      ]);
      assert.deepEqual(value.dag, [[7], [7]]);
      assert.equal(value.dag[0], value.dag[1]);
      if (rootHome) checkCollections(value, value.dag[0]);
      assert.equal(typeof value.p.then, 'function');
      assert.equal(typeof value.q.then, 'function');
      assert.equal(value.p, value.again);
      assert.notEqual(value.p, value.q);
      if (shared) {
        assert.equal(typeof value.other.then, 'function');
        assert.notEqual(value.other, value.p);
        assert.notEqual(value.other, value.q);
      }
      if (earlyResults) subscribe();
      if (earlyCalls) next();
    }, fail);
  }
  if (program !== 'all late') demand();
  for (const cut of cuts) {
    const from = at;
    at = cut;
    input.write(wire.subarray(from, at));
    await setImmediate();
    assert.equal(Boolean(value), program !== 'all late' && at >= offsets.root);
    assert.equal(counts.result, earlyResults && at >= resultReady ? 2 : 0, `first result at byte ${at}`);
    assert.equal(counts.alias, earlyResults && at >= offsets.alias ? 1 : 0, `second result at byte ${at}`);
    if (shared) assert.equal(Boolean(other), earlyResults && at >= offsets.other);
    if (role && earlyCalls && at >= offsets.root) {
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
  if (!earlyResults) subscribe();
  if (!earlyCalls) next();
  const readers = role === 'X' ? 2 : Number(Boolean(role));
  await until(() => counts.result === 2 && counts.alias === 1 && (!shared || other !== undefined) &&
    calls.length === readers && calls.every(grants => grants.length === 3), 'observations after EOF');
  assert.equal(alias, outcome.set);
  if (shared) {
    assert.notEqual(other, outcome);
    assert.equal(other.shared, outcome.shared);
    assert.deepEqual(Object.keys(other.shared), ['bytes', 'text']);
    assert(other.shared.bytes instanceof Uint8Array);
    assert.deepEqual([...other.shared.bytes], sharedBytes);
    assert.equal(other.shared.text, sharedText);
  }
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
function modelWord(profile, rows, hash) {
  const positions = new Map();
  for (const [index, [, text]] of rows.entries()) {
    const id = Number.parseInt(text.toString().split(':', 1)[0], 16);
    if (!positions.has(id)) positions.set(id, index + 1);
  }
  const entries = [];
  let end = 0, itemPosition;
  for (const [kind, text] of rows) {
    const colon = text.indexOf(':');
    const id = Number.parseInt(text.toString().slice(0, colon), 16);
    const payload = text.slice(colon + 1, -1);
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
    if (!['start', 'binary', 'text'].includes(kind)) reference(JSON.parse(kind === 'terminal' ? payload.slice(1) : payload));
    if (kind === 'item' || kind === 'terminal') needs.add(positions.get(id));
    if (kind === 'item') itemPosition = entries.length + 1;
    if (kind === 'terminal') needs.add(itemPosition);
    end += Buffer.byteLength(text);
    entries.push(`[kind |-> "${kind}", id |-> ${id}, end |-> ${end}, need |-> {${[...needs].sort((a, b) => a - b).join(', ')}}]`);
  }
  return [
    `  \\* ${profile.home}/${profile.indexed ? 'index' : 'field'}/${profile.role ?? 'none'}/${profile.order.join('/')}${profile.transport ? '/' + profile.transport : ''} sha256 ${hash}`,
    `  [home |-> "${profile.home}", indexed |-> ${profile.indexed ? 'TRUE' : 'FALSE'}, role |-> "${profile.role ?? 'none'}", transport |-> "${profile.shared ? 'shared' : profile.transport ?? 'ordinary'}",`,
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
          if (modelWords) {
            const rows = [...batches].flatMap(([job, batch]) => batch.map((line, index) => {
              const kind = index === batch.length - 1 ? job :
                job === 'terminal' ? 'return' : line.split(':')[1] === role + '\n' ? 'start' :
                  job === 'root' ? ['symbol', 'set', 'map'][index] : ['set', 'map'][index];
              return [kind, line];
            }));
            projections.push(modelWord(profile, rows, hash));
          }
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

for (const role of [null, 'X']) {
  for (const transport of ['control', 'pressure']) {
    const profile = { home: 'root', indexed: false, role, transport,
      order: role ? withIterator[0] : resultOnly[0] };
    const entries = pressureCertificate(profile);
    const { wire, falseWrites, drains } = await producePressure(profile, entries);
    let at = 0;
    const offsets = {};
    const cuts = [];
    for (const [kind, line] of entries) {
      at += Buffer.byteLength(line);
      offsets[kind] = at;
      if (kind === 'short symbol') cuts.push(at - 1);
      cuts.push(at);
    }
    assert.equal(at, wire.length);
    await replay(profile, wire, offsets, cuts, 'both early');
    await replay(profile, wire, offsets, [at], 'all late');
    const hash = createHash('sha256').update(wire).digest('hex');
    if (modelWords) projections.push(modelWord(profile, entries, hash));
    console.log('root/field/' + (role ?? 'none') + '/' + transport, entries.length, 'rows',
      at, 'bytes', falseWrites, 'false writes', drains, 'drains', hash);
  }
}

for (const visitors of [['result', 'other'], ['other', 'result']]) {
  const profile = { home: 'root', indexed: false, role: 'X', shared: true,
    order: [...visitors, 'alias', 'item', 'terminal'] };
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
  const entries = [...batches].flatMap(([job, batch]) => {
    const kinds = job === 'root' ? ['symbol', 'set', 'map', 'start', 'root'] :
      job === visitors[0] ? ['binary', 'text', job] :
      job === 'terminal' ? ['return', 'terminal'] : [job];
    assert.equal(kinds.length, batch.length);
    return batch.map((line, index) => [kinds[index], line]);
  });
  let checked = 0;
  for (const program of ['both early', 'results early', 'calls early', 'all late']) {
    for (const cuts of deliveries(rowCuts, at)) {
      await replay(profile, wire, offsets, cuts, program);
      checked++;
    }
  }
  const hash = createHash('sha256').update(wire).digest('hex');
  if (modelWords) projections.push(modelWord(profile, entries, hash));
  console.log('shared definitions', visitors.join('/'), rowCuts.length, 'rows', at, 'bytes',
    checked, 'replays', hash);
}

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
