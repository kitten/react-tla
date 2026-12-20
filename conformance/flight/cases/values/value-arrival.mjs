// @ref LLP 0099#b4
// @ref LLP 0100#b4
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { PassThrough } from 'node:stream';
import { loadFlightNodeArtifacts, openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';
import { instrument, collector, comparePasses } from './length-frame-probe.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';

const { server, client: stock, pin } = loadFlightNodeArtifacts('pin', '.');
const { load } = openPinnedFlightNode('.react');
let observe;
const client = instrument(load, (...args) => observe(...args));
const text = 'é'.repeat(1024);
const buf = new Uint8Array([1, 2]);
const map = { x: new Map([['first', buf]]), y: buf };
const error = new Error('expected');
const fail = load('react').createElement(function Fail() { throw error; });

async function capture(model) {
  const stream = new PassThrough();
  const chunks = [];
  stream.on('data', c => chunks.push(Buffer.from(c)));
  const end = once(stream, 'end');
  server.renderToPipeableStream(model, {}, { onError(e) {
    assert.equal(e, error);
    return 'authored-error';
  } }).pipe(stream);
  await end;
  return Buffer.concat(chunks);
}

const payload = '1:o2,\x01\x02';
const ref = '0:{"buf":"$1"}\n';
const mapBytes = '2:o2,\x01\x02';
const outline = '1:[["first","$2"]]\n';
const rootRow = '0:{"x":"$Q1","y":"$1:0:1"}\n';
// Only the last two words are constructed. All others must match public server output.
const fixtures = [
  ['binary', {buf}, [payload, ref]],
  ['empty', {buf: new Uint8Array(0)}, ['1:o0,', ref]],
  ['text', {text}, ['1:T800,' + text, '0:{"text":"$1"}\n']],
  ['error', fail, ['0:E{"digest":"authored-error"}\n']],
  ['map', map, [mapBytes, outline, rootRow]],
  ['waiting', null, [rootRow, mapBytes, outline]],
  ['stranded', null, [ref, payload]],
];

async function run(api, kind, word, cuts, late) {
  const input = new PassThrough();
  const end = once(input, 'end');
  const trace = collector(word);
  observe = trace.observe;
  const root = api.createFromNodeStream(input, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
  const values = [];
  const errors = [];
  const demand = () => root.then(v => values.push(v), e => errors.push(e));
  if (!late) demand();
  let pos = 0;
  const history = [];
  function record(eof, requested) {
    // Keep actual dispatch order separate from the fixture's row boundaries.
    const rows = trace.steps.flatMap(p => p.result.out.map(row => row.id));
    let outcome = 'none';
    if (values.length) outcome = 'value';
    if (errors.length) outcome = errors[0].digest === 'authored-error' ? 'authored' : 'transport';
    if (outcome === 'transport') assert.match(errors[0].message, /Connection closed/);
    history.push({pos, rows, eof, requested, status: root.status, count: values.length + errors.length, outcome});
  }
  for (const cut of cuts) {
    const start = trace.steps.length;
    input.write(word.subarray(pos, cut));
    if (api === client) {
      const { chunk } = trace.steps[start];
      assert.equal(chunk[0].w, pos + 1);
      assert.equal(chunk.length, cut - pos);
      for (const step of trace.steps.slice(start)) passes.set(JSON.stringify(step), step);
    }
    pos = cut;
    record(false, !late);
  }
  input.end();
  await end;
  record(true, !late);
  if (late) {
    demand();
    record(true, true);
  }
  if (values.length) {
    assert.notEqual(kind, 'error');
    const [value] = values;
    if (kind === 'map' || kind === 'waiting') {
      assert.equal(value.x.get('first'), value.y);
      assert.deepEqual(value, map);
    } else if (kind === 'text') assert.deepEqual(value, {text});
    else assert.deepEqual(value, {buf: kind === 'empty' ? new Uint8Array(0) : buf});
  }
  return history;
}

const samples = [];
const passes = new Map();
let runs = 0;
for (const [kind, model, parts] of fixtures) {
  const word = Buffer.from(parts.join(''));
  if (model) assert.deepEqual(await capture(model), word);
  const ends = parts.map((_, i) => Buffer.byteLength(parts.slice(0, i + 1).join('')));
  const plan = ends.map((end, i) => ({
    id: Number(parts[i][0]),
    boundary: end + (kind === 'empty' && i === 0 ? 1 : 0),
  }));
  const cuts = [...new Set([...ends.flatMap(n => [n - 1, n, n + 1]),
    ...(kind === 'text' ? [7, 8] : []), ...(kind === 'binary' ? [5] : [])])]
    .filter(i => i <= word.length).sort((a, b) => a - b);
  for (const late of [false, true]) {
    // Stop at every listed cut, including inside the UTF-8 character.
    for (let n = 1; n <= cuts.length; n++) {
      const prefix = cuts.slice(0, n);
      const history = await run(client, kind, word, prefix, late);
      const plain = await run(stock, kind, word, prefix, late);
      assert.deepEqual(history.map(row => ({...row, rows: []})), plain);
      for (const row of history) samples.push({...row, kind, plan, early: !late});
      runs++;
    }
  }
}

const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url),
  'TraceValueArrival', ['FlightRowReady']);
assert.equal(runs, 82);
const distinct = [...passes.values()];
for (let i = 0; i < distinct.length; i += 16) {
  const batch = distinct.slice(i, i + 16);
  const result = await comparePasses(batch);
  assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 600));
  assert.equal(result.distinctStates, batch.length);
}
for (let i = 0; i < samples.length; i += 64) {
  const batch = samples.slice(i, i + 64);
  const result = await compare(batch);
  assert.equal(result.status, 'success', JSON.stringify({ result, sample: batch[result.violation?.trace?.[0]?.state.idx - 1] }).slice(0, 1250));
  assert.equal(result.distinctStates, batch.length);
}
for (const [match, edit, property] of [
  [s => s.kind === 'waiting' && s.status === 'blocked', s => s.outcome = 'value', 'RowDependency'],
  [s => s.kind === 'map' && s.outcome === 'value', s => s.count++, 'RowDependency'],
  [s => s.kind === 'empty' && s.pos === 5, s => s.rows.push(1), 'RowDependency'],
  [s => s.kind === 'stranded' && s.eof && s.status === 'blocked', s => s.status = 'fulfilled', 'RowDependency'],
  [s => s.outcome === 'authored', s => s.outcome = 'transport', 'TerminalOutcome'],
  [s => s.outcome === 'transport', s => s.outcome = 'authored', 'TerminalOutcome'],
]) {
  const bad = structuredClone(samples.find(match));
  assert(bad);
  edit(bad);
  const result = await compare([bad]);
  assert.equal(result.status, 'invariant-violation');
  assert.equal(result.violation.name, property);
}
console.log(JSON.stringify({ pin, runs, samples: samples.length, distinct: distinct.length, controls: 6 }));
