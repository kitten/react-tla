// LLP 0126 B13–B15: pinned Node client, real direct then and native Promise jobs.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

import { profiles, fieldSlots, longFieldsRows } from './flight-long-fields-fixture.mjs';

import { loadProductionFlight } from './flight-production-replay.mjs';
import { produceOutcomeBlobs } from './flight-outcome-blob-fixture.mjs';

const blobs = process.argv[2] === '--blob-outcomes';
const recordYields = process.argv[2] === '--record-yields';
const longFields = process.argv[2] === '--long-fields';
const textYields = process.argv[2] === '--text-yield-returns';
const returns = longFields || textYields || process.argv[2] === '--returns';
const [artifacts, out, capture] = process.argv.slice(returns || recordYields || blobs ? 3 : 2);
assert(artifacts && out, 'usage: NODE_ENV=production node scripts/check-flight-iterator-callbacks-source.mjs [--returns|--text-yield-returns|--long-fields|--record-yields|--blob-outcomes] <.react dir> <new report dir>');
assert.equal(process.env.NODE_ENV, 'production');
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));
const href = 'https://example.test';
const hinted = label => label.startsWith('hint-');

const firstLeaf = '$' + 'a'.repeat(1365);
const secondLeaf = 'é'.repeat(1366);
const thirdLeaf = 'b'.repeat(1366);
const recordProfiles = {
  'one-record': {
    items: [{ leaf: firstLeaf }], focus: 1, label: 'record-item', fill: 2,
    rows: [[2, 84, firstLeaf], [1, 0, '{"leaf":"$2"}']],
  },
  'adjacent-records': {
    items: [{ x: firstLeaf, y: secondLeaf }, { leaf: thirdLeaf }],
    focus: 2, label: 'record-second', fill: 5,
    rows: [[2, 84, firstLeaf], [3, 84, secondLeaf], [1, 0, '{"x":"$2","y":"$3"}'],
      [4, 84, thirdLeaf], [1, 0, '{"leaf":"$4"}']],
  },
  'record-text': {
    items: [{ leaf: firstLeaf }, 'é'], focus: 1, label: 'record-item', fill: 2,
    rows: [[2, 84, firstLeaf], [1, 0, '{"leaf":"$2"}'], [1, 84, 'é']],
  },
};

if (capture) {
  const { createElement } = load('react');
  const { prefetchDNS } = load('react-dom');
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  function Hint() {
    const calls = recordYields ? 1 : 2 - Number(capture.at(-1));
    for (let i = 0; i < calls; i++) prefetchDNS(href);
    return null;
  }
  async function* authored() {
    if (hinted(capture)) {
      for (let i = 0; i < Number(capture.at(-1)); i++) prefetchDNS(href);
      yield '';
    } else if (recordYields) {
      await null;
      for (const value of recordProfiles[capture].items) yield value;
    } else if (capture === 'mixed') {
      yield [1];
      yield '';
      yield 'é';
    }
  }
  const sink = new PassThrough();
  const bytes = [];
  sink.on('data', data => bytes.push(data));
  const end = finished(sink, { signal: AbortSignal.timeout(3000) });
  const sequence = authored();
  renderToPipeableStream(hinted(capture) || recordYields ? { h: createElement(Hint), sequence } : { sequence }, {}, {
    onError(error) { sink.destroy(error); },
  }).pipe(sink);
  await end;
  process.stdout.write(Buffer.concat(bytes).toString('base64'));
  process.exit(0);
}

const report = resolve(out);
mkdirSync(report);
const model = fileURLToPath(new URL('../tree/l4/flight-wire/FlightIteratorCallbacks.tla', import.meta.url));
const cfg = readFileSync(model.replace(/\.tla$/, '.cfg'), 'utf8');
const checker = fileURLToPath(new URL('../node_modules/.bin/everystate', import.meta.url));
const deadline = Date.now() + 8 * 60_000;
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
const insert = {
  zero: [],
  mixed: [[1, 0, '[1]'], [1, 84, ''], [1, 84, 'é']],
  hint: [[1, 84, '']],
};
function wire([id, tag, body]) {
  if (tag === 72) return ':' + 'H' + body + '\n';
  if (tag === 84) return id + ':T' + Buffer.byteLength(body).toString(16) + ',' + body;
  return id + ':' + (tag ? String.fromCharCode(tag) : '') + body + '\n';
}

function conform(label, config, trace, expected = 0) {
  const file = join(report, label + '.jsonl');
  writeFileSync(file, trace.map(entry => JSON.stringify(entry)).join('\n') + '\n');
  const remaining = deadline - Date.now();
  assert(remaining > 0, 'source batch deadline elapsed');
  const run = spawnSync(checker, ['conform', ...(blobs ? ['-hidden', '0'] : []), '-config', config, '-trace', file, model], {
    cwd: report, encoding: 'utf8', timeout: Math.min(10_000, remaining), killSignal: 'SIGKILL',
  });
  assert.ifError(run.error);
  writeFileSync(join(report, label + '.log'), run.stdout + run.stderr);
  assert.equal(run.status, expected, run.stdout + run.stderr);
}

async function replay(bytes, rows, focus, mode, terminal, recordYield, blob) {
  const trace = [{}], calls = [], dispatched = [], rejects = [];
  const input = new PassThrough();
  const root = createFromNodeStream(input, manifest);
  const want = recordYield || blob ? 4 : terminal ? terminal.want ?? focus + 2 : rows.filter(([id]) => id === 1).length + (rows[0][1] === 72 ? 0 : 1);
  const requested = [];
  let offset = 0, rowIndex = 0, deliveredBlob;
  let front = -1, issued = 0, closes = 0, eof = false, seen = 0, sequence, cell, result, reaction;
  function snap(action) {
    const phase = cell ? ({
      pending: 'pending', resolved_model: 'recipe', fulfilled: 'ready', blocked: 'blocked',
    })[cell.status] : 'absent';
    assert(phase, cell?.status);
    trace.push({ action, state: { front, issued, eof, phase, calls: structuredClone(calls) } });
  }
  const reject = error => rejects.push(error);
  function record(id, receiver, args) {
    assert.equal(receiver, undefined);
    assert.equal(args.length, 1);
    const value = args[0];
    result ??= value;
    assert.equal(value, result);
    if (!blob) assert.equal(value, cell.value);
    assert.equal(typeof value.done, 'boolean');
    let token = value.value;
    if (blob) {
      assert.deepEqual(Object.keys(value), ['done', 'value']);
      assert.equal(value.done, focus === 2);
      assert(value.value instanceof Blob);
      deliveredBlob ??= value.value;
      assert.equal(value.value, deliveredBlob);
      assert.notEqual(value.value, blob.blobs.Y);
      assert.notEqual(value.value, blob.blobs.U);
      token = [value.done, focus === 1 ? 'Y' : 'U'];
    } else if (terminal) {
      assert.deepEqual(value, { done: true, value: terminal.value });
      assert(Object.hasOwn(value, 'value'));
      if (longFields) {
        assert.equal(Object.getPrototypeOf(value.value), Object.prototype);
        assert.deepEqual(Object.keys(value.value), Object.keys(terminal.value));
        token = ['done', fieldSlots(value.value)];
      } else token = terminal.label;
    } else if (recordYield) {
      assert.deepEqual(value, { done: false, value: recordYield.items[focus - 1] });
      assert(Object.hasOwn(value, 'value'));
      token = recordYield.label;
    } else if (value.done) {
      assert.equal(token, undefined);
      token = 'done';
    } else if (Array.isArray(token)) {
      assert.deepEqual(token, [1]);
      token = 'array';
    } else {
      assert(token === '' || token === 'é');
      token = token === '' ? 'empty' : 'utf8';
    }
    calls.push([id, token]);
  }
  function same(...args) {
    const id = ++seen;
    record(id, this, args);
    if (id === 1) {
      assert.equal(cell.then(function (...nested) { record(3, this, nested); }, reject), undefined);
      record(0, this, args);
    }
    return 'ignored';
  }
  function attach(action) {
    const callback = action === 'Marker' ? function (...args) { record(6, this, args); } : same;
    assert.equal(cell.then(callback, reject), undefined);
    snap(action);
  }
  function subscribe() {
    reaction = Promise.resolve(cell).then(function (...args) {
      record(5, this, args);
      snap('Reaction');
    }, reject);
    snap('Subscribe');
  }
  async function attachProgram(mode) {
    attach('First');
    if (mode !== 'split') {
      attach('Marker');
      attach('Second');
    }
    subscribe();
    await Promise.resolve();
    snap('Assimilate');
  }
  function issue(n) {
    while (issued < n) {
      const next = sequence.next();
      if (blob) requested.push(next);
      if (++issued === focus) cell = next;
      snap('Issue');
    }
  }

  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'row') dispatched.push(args);
    if (event === 'close') closes++;
  };
  try {
    for (let i = 0; i < bytes.length; i++) {
      const prev = dispatched.length;
      const before = calls.length;
      input.write(bytes.subarray(i, i + 1));
      if (blob && i + 1 !== offset + blob.emitted[rowIndex].bytes.length) {
        assert.equal(calls.length, before, 'delivery inside an incomplete row');
        assert.equal(dispatched.length, prev);
        continue;
      }
      assert(dispatched.length - prev <= 1, 'bytewise fixture unexpectedly grouped dispatches');
      if (blob) {
        const row = blob.emitted[rowIndex++];
        offset += row.bytes.length;
        if (row.binary) {
          assert.equal(dispatched.length, prev);
          dispatched.push([row.id, 111, row.payload]);
        } else assert.equal(dispatched.length, prev + 1);
      } else if (dispatched.length === prev) continue;
      const [id, tag] = dispatched.at(-1);
      if (id === 0 && tag === 0) {
        assert.equal(root.then(value => { if (longFields) assert.equal(value.h, null); sequence = value.sequence; }, reject), undefined);
        assert.equal(sequence[Symbol.asyncIterator](), sequence);
        front = 0;
        snap('Root');
        if (mode !== 'late') {
          issue(longFields && mode === 'writer' ? focus : want);
          if (mode !== 'writer' && mode !== 'deferred' && mode !== 'definition' && mode !== 'blob-definition') await attachProgram(mode);
        }
      } else if (front >= 0 && (terminal || recordYield || blob || (id === 1 && tag !== 120))) {
        front++;
        snap('Fill');
        if (mode === 'writer' && id === terminal.writerId && tag === 0) {
          assert.equal(cell.status, 'pending');
          await attachProgram(mode);
        }
        if (mode === 'definition' && front === recordYield.fill - 1) {
          assert.equal(tag, 84);
          assert.equal(cell.status, 'pending');
          await attachProgram(mode);
        }
        if (mode === 'blob-definition' && front === blob.modelAt - 1) {
          assert.equal(tag, 111);
          await attachProgram(mode);
        }
        if (mode === 'deferred' && (blob ? front === blob.writeAt : recordYield ? front === recordYield.fill : tag === 67)) {
          assert.equal(cell.status, 'resolved_model');
          await attachProgram(mode);
        }
        if (mode === 'split' && cell.status === 'fulfilled' && seen === 1) {
          await reaction;
          attach('Marker');
          attach('Second');
        }
      }
    }
    assert.deepEqual(dispatched, rows);
    const end = finished(input, { signal: AbortSignal.timeout(2000) });
    input.end();
    await end;
    assert.equal(closes, 1);
    eof = true;
    snap('End');
    if (mode === 'late') {
      issue(want);
      subscribe();
      await Promise.resolve();
      snap('Assimilate');
      await reaction;
      attach('First');
      attach('Marker');
      attach('Second');
    }
    if (longFields && mode === 'writer') issue(want);
    await reaction;
    if (blob) {
      // Only the selected ordinal is part of the traced callback program.
      // Read the other retained cell after that program to compare identity.
      const other = await Promise.resolve(requested[focus === 1 ? 1 : 0]);
      assert.notEqual(result, other);
      assert.notEqual(result.value, other.value);
      for (const [index, outcome] of (focus === 1 ? [result, other] : [other, result]).entries()) {
        const authored = blob.blobs[index === 0 ? 'Y' : 'U'];
        assert.equal(outcome.done, index === 1);
        assert(outcome.value instanceof Blob);
        assert.notEqual(outcome.value, blob.blobs.Y);
        assert.notEqual(outcome.value, blob.blobs.U);
        assert.equal(outcome.value.type, authored.type);
        assert.deepEqual(await outcome.value.arrayBuffer(), await authored.arrayBuffer());
      }
    }
    assert.deepEqual(rejects, []);
    assert.deepEqual(calls.map(entry => entry[0]).sort(), [0, 1, 2, 3, 5, 6]);
    return trace;
  } finally {
    delete globalThis.__rtlaFlightClient;
    input.destroy();
  }
}

async function returnTraces() {
  const item = '$' + 'a'.repeat(1365);
  const text = 'é'.repeat(1366);
  const values = longFields ? profiles : { scalar: 42, 'record-inline': { leaf: 42 }, 'record-long': { leaf: text }, text };
  const captureScript = fileURLToPath(new URL(longFields ? './check-flight-long-fields-return-source.mjs' : './check-flight-owed-returns-source.mjs', import.meta.url));
  if (textYields) delete values['record-long'];
  const focus = textYields ? 3 : 2;
  const writerId = textYields || longFields ? 2 : 3;
  const definitionId = writerId + 1;
  let conforming = 0, rejected = 0;
  for (const [label, value] of Object.entries(values)) {
    const token = longFields ? 'long-fields-' + label : textYields ? 'text-yield-' + (label === 'record-inline' ? 'record' : label) : label;
    const writer = label === 'record-long' ? '{"leaf":"$4"}' :
      label === 'text' ? JSON.stringify('$' + definitionId) : JSON.stringify(value);
    const rows = longFields ? longFieldsRows(value) : [
      [0, 72, 'D' + JSON.stringify(href)],
      ...(textYields ? [[0, 72, 'D"https://second.test"']] : []),
      [1, 120, ''], [0, 0, '{"h":null,"sequence":"$1"}'],
      ...(textYields ? [[1, 84, 'é'.repeat(2048)], [1, 84, '']] :
        [[2, 84, item], [1, 0, '{"leaf":"$2"}']]),
      ...(label === 'record-long' || label === 'text' ? [[definitionId, 84, text]] : []),
      [writerId, 0, writer], [1, 67, JSON.stringify('$' + writerId)],
    ];
    const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
      captureScript, artifacts, out, checker, ...(longFields ? [label] : [textYields ? '--text-yields' : 'record-yield', label])],
    { timeout: 8000, encoding: 'utf8' }), 'base64');
    assert.deepEqual(bytes, Buffer.from(rows.map(wire).join('')), label);
    const config = join(report, label + '.cfg');
    writeFileSync(config, cfg.replace('Profile = "mixed"', 'Profile = "' + token + '"')
      .replace('Focus = 1', 'Focus = ' + focus));
    for (const mode of ['early', 'writer', 'deferred', 'split', 'late']) {
      const trace = await replay(bytes, rows, focus, mode, { label: token, value, writerId, want: longFields ? 3 : undefined });
      conform(label + '-' + mode, config, trace);
      conforming++;
      if (mode !== 'early') continue;
      const reordered = structuredClone(trace);
      const wake = reordered.find(step => step.action === 'Fill' && step.state.calls.length);
      [wake.state.calls[1], wake.state.calls[3]] = [wake.state.calls[3], wake.state.calls[1]];
      conform(label + '-reordered-nested', config, reordered, 20);
      const lost = structuredClone(trace);
      lost.find(step => step.action === 'Fill' && step.state.calls.length).state.calls.pop();
      conform(label + '-missing-duplicate', config, lost, 20);
      const premature = structuredClone(trace);
      const closure = premature.findIndex(step => step.action === 'Fill' && step.state.calls.length);
      premature[closure - 1].state.calls = premature[closure].state.calls;
      conform(label + '-delivery-on-writer', config, premature, 20);
      rejected += 3;
      if (textYields || longFields) {
        const earlyReaction = structuredClone(trace);
        earlyReaction[closure].state.calls.push([5, longFields ? ['done', fieldSlots(value)] : token]);
        conform(label + '-reaction-inside-wake', config, earlyReaction, 20);
        rejected++;
      }
      if (longFields) {
        const wrongField = structuredClone(trace);
        wrongField[closure].state.calls[0][1][1][0][1] = 'unicode-text';
        conform(label + '-wrong-field-payload', config, wrongField, 20);
        rejected++;
      }
    }
  }
  console.log(conforming + ' conforming terminal traces, ' + rejected + ' rejected controls');
}

async function recordYieldTraces() {
  let conforming = 0, rejected = 0;
  for (const [label, profile] of Object.entries(recordProfiles)) {
    const rows = [
      [0, 72, 'D' + JSON.stringify(href)],
      [1, 120, ''], [0, 0, '{"h":null,"sequence":"$1"}'],
      ...profile.rows, [1, 67, ''],
    ];
    const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), '--record-yields', artifacts, out, label],
    { timeout: 8000, encoding: 'utf8' }), 'base64');
    assert.deepEqual(bytes, Buffer.from(rows.map(wire).join('')), label);
    const config = join(report, label + '.cfg');
    writeFileSync(config, cfg.replace('Profile = "mixed"', 'Profile = "' + label + '"')
      .replace('Focus = 1', 'Focus = ' + profile.focus));
    for (const mode of ['early', 'definition', 'deferred', 'split', 'late']) {
      const trace = await replay(bytes, rows, profile.focus, mode, undefined, profile);
      conform(label + '-' + mode, config, trace);
      conforming++;
      if (mode !== 'early') continue;
      const at = trace.findIndex(step => step.action === 'Fill' && step.state.front === profile.fill);
      assert.deepEqual(trace[at].state.calls.map(([id]) => id), [1, 3, 0, 6, 2]);
      for (const [name, edit] of [
        ['on-definition', copy => { copy[at - 1].state.calls = copy[at].state.calls; }],
        ['missing-repeat', copy => { copy[at].state.calls.pop(); }],
        ['out-of-order-reentry', copy => { copy[at].state.calls.reverse(); }],
        ['reaction-inside-wake', copy => { copy[at].state.calls.push([5, profile.label]); }],
      ]) {
        const copy = structuredClone(trace);
        edit(copy);
        conform(label + '-' + name, config, copy, 20);
        rejected++;
      }
    }
  }
  console.log(conforming + ' conforming record-yield traces, ' + rejected + ' rejected controls');
}

async function blobTraces() {
  const { renderToPipeableStream } = loadProductionFlight(artifacts);
  let conforming = 0, rejected = 0;
  for (const windows of [1, 2]) for (const [order, steps] of [
    ['early', ['Yield', 'Y', 'Return', 'U']],
    ['yu', ['Yield', 'Return', 'Y', 'U']],
    ['uy', ['Yield', 'Return', 'U', 'Y']],
  ]) {
    const produced = await produceOutcomeBlobs(renderToPipeableStream, windows, steps);
    const bytes = Buffer.concat(produced.emitted.map(row => row.bytes));
    const expected = produced.emitted.map(({ id, binary, payload }) => {
      if (binary) return [id, 111, payload];
      if (payload === 'x') return [id, 120, ''];
      if (payload.startsWith('C')) return [id, 67, payload.slice(1)];
      return [id, 0, payload];
    });
    for (const focus of [1, 2]) {
      const profile = 'blob-' + windows + '-' + order;
      const label = profile + '-' + focus;
      const config = join(report, label + '.cfg');
      writeFileSync(config, cfg.replace('Profile = "mixed"', 'Profile = "' + profile + '"')
        .replace('Focus = 1', 'Focus = ' + focus));
      const blob = { ...produced,
        writeAt: produced.labels.indexOf(focus === 1 ? 'Yield' : 'C') - 1,
        modelAt: produced.labels.indexOf(focus === 1 ? 'Y' : 'U') - 1,
      };
      for (const mode of ['early', 'deferred', 'blob-definition', 'split', 'late']) {
        const trace = await replay(bytes, expected, focus, mode, undefined, undefined, blob);
        conform(label + '-' + mode, config, trace);
        conforming++;
        if (mode !== 'early' || order !== (focus === 1 ? 'uy' : 'yu')) continue;
        const at = trace.findIndex(event => event.action === 'Fill' && event.state.front === blob.modelAt);
        assert.deepEqual(trace[at].state.calls.map(([id]) => id), [1, 3, 0, 6, 2]);
        for (const [name, edit] of [
          ['on-definition', copy => { copy[at - 1].state.calls = copy[at].state.calls; }],
          ['missing-repeat', copy => { copy[at].state.calls.pop(); }],
          ['wrong-blob', copy => { copy[at].state.calls[0][1][1] = focus === 1 ? 'U' : 'Y'; }],
          ['reaction-inside-wake', copy => { copy[at].state.calls.push([5, [focus === 2, focus === 1 ? 'Y' : 'U']]); }],
        ]) {
          const copy = structuredClone(trace);
          edit(copy);
          conform(label + '-' + name, config, copy, 20);
          rejected++;
        }
      }
    }
  }
  console.log(conforming + ' conforming Blob outcome traces, ' + rejected + ' rejected controls');
}

if (blobs) await blobTraces();
else if (recordYields) await recordYieldTraces();
else if (returns) await returnTraces();
else await legacyTraces();

async function legacyTraces() {
  let total = 0;
  for (const label of ['zero', 'mixed', 'hint-0', 'hint-1', 'hint-2']) {
    const profile = hinted(label) ? 'hint' : label;
    const rows = [
      ...(hinted(label) ? [[0, 72, 'D' + JSON.stringify(href)]] : []),
      [1, 120, ''], [0, 0, hinted(label) ? '{"h":null,"sequence":"$1"}' : '{"sequence":"$1"}'],
      ...insert[profile], [1, 67, ''],
    ];
    const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, out, label], { timeout: 8000, encoding: 'utf8' }), 'base64');
    assert.deepEqual(bytes, Buffer.from(rows.map(wire).join('')), label);
    for (let focus = 1; focus <= insert[profile].length + (profile === 'hint' ? 2 : 3); focus++) {
      const stem = label + '-' + focus;
      const config = join(report, stem + '.cfg');
      writeFileSync(config, cfg.replace('Profile = "mixed"', 'Profile = "' + profile + '"')
        .replace('Focus = 1', 'Focus = ' + focus));
      for (const mode of ['early', 'split', 'late']) {
        const trace = await replay(bytes, rows, focus, mode);
        conform(stem + '-' + mode, config, trace);
        total++;
        if (label !== 'mixed' || focus !== 1 || mode !== 'early') continue;
        const reordered = structuredClone(trace);
        const wake = reordered.find(step => step.action === 'Fill');
        [wake.state.calls[1], wake.state.calls[3]] = [wake.state.calls[3], wake.state.calls[1]];
        conform('reordered-nested', config, reordered, 20);
        const lost = structuredClone(trace);
        lost.find(step => step.action === 'Fill').state.calls.pop();
        conform('missing-duplicate-registration', config, lost, 20);
      }
    }
  }
  console.log(total + ' conforming traces, two rejected controls');
}
