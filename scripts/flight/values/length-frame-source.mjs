import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import { check } from '../../model/model-check.mjs';
import { loadFlightNodeArtifacts, openPinnedFlightNode } from '../shared/node-artifacts.mjs';
import { instrument, collector } from './length-frame-probe.mjs';

const { server, client: stock, pin } = loadFlightNodeArtifacts('pin', '.');
const { load } = openPinnedFlightNode('.react');
const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };
const distinctPasses = new Map();
let passCount = 0;
let partitions = 0;
let observe;
const client = instrument(load, (...args) => observe(...args));

async function capture(model) {
  const stream = new PassThrough();
  const chunks = [];
  stream.on('data', c => chunks.push(Buffer.from(c)));
  const end = once(stream, 'end');
  server.renderToPipeableStream(model, {}, { onError(error) { throw error; } }).pipe(stream);
  await end;
  return Buffer.concat(chunks);
}

function begin(word, api) {
  const trace = collector(word);
  observe = trace.observe;
  const input = new PassThrough();
  const end = once(input, 'end');
  const root = api.createFromNodeStream(input, manifest);
  let pos = 0;
  function feed(to) {
    assert(to > pos && to <= word.length);
    const start = trace.steps.length;
    const slices = trace.slices;
    input.write(word.subarray(pos, to));
    if (api === client) {
      assert.equal(trace.slices, slices + 1);
      const chunk = trace.steps[start].chunk;
      assert.deepEqual(chunk.map(b => b.c), Array.from(word.subarray(pos, to)));
      assert.equal(chunk[0].w, pos + 1);
    }
    pos = to;
  }
  async function close() {
    input.end();
    await end;
    passCount += trace.steps.length;
    for (const pass of trace.steps) distinctPasses.set(JSON.stringify(pass), pass);
  }
  return { root, feed, close, trace };
}

// These inputs test the decoder. They make no assertion about producer order.
async function checkWords() {
  const r1 = '1:T2,,\n';
  const r2 = 'a:A0,';
  const r3 = '1f:V1,,';
  const words = [r1 + r2, r2 + r1, r2 + r3, r3 + r2, 'a:T2,é1:A0,'];
  for (const word of words.map(text => Buffer.from(text))) {
    const cuts = Array.from({length: word.length - 1}, (_, i) => i + 1);
    // One bit per internal byte boundary. Four 12-byte words plus a UTF-8 word.
    assert(word.length <= 12);
    for (let mask = 0; mask < 2 ** cuts.length; mask++) {
      const split = cuts.filter(n => mask & (1 << (n - 1)));
      partitions++;
      const { feed, close, trace } = begin(word, client);
      for (const to of [...split, word.length]) feed(to);
      await close();
      const events = trace.steps.flatMap(p => p.result.out);
      if (word.toString().endsWith('A0,')) {
        assert.equal(events.length, 1);
        assert.deepEqual(trace.steps.at(-1).result.st, {
          rs: 'blen', id: word.toString().endsWith(r2) ? 10 : 1, tag: 65, len: 0, buf: [],
        });
      } else {
        assert.deepEqual(events.map(row => row.id), [10, word.toString().endsWith(r1) ? 1 : 31]);
      }
    }
  }
}

async function checkRoles() {
  for (const role of ['definition', 'item']) {
    const item = role === 'item';
    const word = await capture(item
      ? {seq: (async function* () { yield new ArrayBuffer(0); })()}
      : {empty: new ArrayBuffer(0)});
    assert.equal(word.toString(), item ? '1:x\n0:{"seq":"$1"}\n1:A0,1:C\n' : '1:A0,0:{"empty":"$1"}\n');
    const start = word.indexOf('1:A0,');
    const comma = start + 5;
    for (const api of [client, stock]) {
      for (const complete of [false, true]) {
        const { root, feed, close, trace } = begin(word, api);
        if (item) feed(start);
        const iterator = item ? (await root).seq : null;
        const pending = item ? iterator.next() : root;
        const outcomes = [];
        pending.then(value => outcomes.push(value), error => outcomes.push(error));
        feed(comma);
        assert.deepEqual(outcomes, []);
        assert.deepEqual(trace.owners, []);
        if (complete) {
          feed(comma + 1);
          if (api === client) {
            assert.equal(trace.owners.length, 1);
            const [{pass, ...owner}] = trace.owners;
            assert.equal(pass, trace.steps.at(-2));
            assert.equal(pass.result.out[0].tag, 65);
            pass.delivery = {role, ...owner};
            assert.equal(pass.result.i, 0);
          }
          assert.equal(outcomes.length, item ? 1 : 0);
          feed(word.length);
        }
        await close();
        assert.equal(outcomes.length, 1);
        if (!complete) {
          assert.deepEqual(trace.owners, []);
          assert.match(outcomes[0].message, /Connection closed/);
          continue;
        }
        if (api === client) assert.equal(trace.owners.length, 1);
        const value = item ? outcomes[0].value : outcomes[0].empty;
        assert(value instanceof ArrayBuffer);
        assert.equal(value.byteLength, 0);
        if (item) {
          assert.equal(outcomes[0].done, false);
          assert.deepEqual(await iterator.next(), {done: true});
        }
      }
    }
  }
}

function tla(value) {
  if (Array.isArray(value)) return '<<' + value.map(tla).join(', ') + '>>';
  if (typeof value === 'object') {
    return '[' + Object.entries(value).map(([key, v]) => key + ' |-> ' + tla(v)).join(', ') + ']';
  }
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  assert(typeof value === 'string' || Number.isSafeInteger(value));
  return JSON.stringify(value);
}

const base = new URL('../../../tree/l4/flight-wire/', import.meta.url);
const read = file => readFileSync(new URL(file, base), 'utf8');
const modules = new Map(['FlightLengthFrame', 'FlightEmptyItemCore'].map(name => [name, read(name + '.tla')]));
modules.set('TraceLengthFrame', read('TraceLengthFrame.tla'));
const config = read('TraceLengthFrame.trace.cfg');
function replay(batch) {
  const data = batch.map(p => ({delivery: {role: 'none', route: 'none', status: 'none', id: 0}, ...p}));
  const source = '---- MODULE Probe ----\nEXTENDS TraceLengthFrame\nWitness == ' + tla(data) + '\n====';
  return check({source, config, loadModule: name => modules.get(name)});
}

await checkWords();
assert.equal(partitions, 10240);
await checkRoles();
const distinct = [...distinctPasses.values()];
for (let i = 0; i < distinct.length; i += 64) {
  const batch = distinct.slice(i, i + 64);
  const result = await replay(batch);
  assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 900));
  assert.equal(result.distinctStates, batch.length);
}
const empty = p => p.result.out[0]?.tag === 65;
for (const [match, edit] of [
  [p => p.result.st.len > 0, p => p.result.st.len++],
  [p => p.result.st.buf.length, p => p.result.st.buf = []],
  [empty, p => p.result.out = []],
  [empty, p => p.result.i++],
]) {
  const bad = structuredClone(distinct.find(match));
  assert(bad);
  edit(bad);
  const result = await replay([bad]);
  assert.equal(result.status, 'invariant-violation');
  assert.equal(result.violation.name, 'PassAgreement');
}
for (const role of ['item', 'definition']) {
  const bad = structuredClone(distinct.find(p => p.delivery?.role === role));
  bad.delivery.route = role === 'item' ? 'definition' : 'item';
  const result = await replay([bad]);
  assert.equal(result.status, 'invariant-violation');
  assert.equal(result.violation.name, 'OwnerAgreement');
}
console.log(JSON.stringify({pin, partitions, passes: passCount, distinct: distinct.length, controls: 6}));
