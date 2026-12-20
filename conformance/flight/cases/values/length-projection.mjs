// @ref LLP 0175#b7
// @ref LLP 0180#b10
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { once } from 'node:events';
import { openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';
import { instrument, collector } from './length-frame-probe.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';

const { load } = openPinnedFlightNode('.react');
let observe;
const client = instrument(load, (...args) => observe(...args));
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };

// Each run finishes before the next one replaces the observer. The
// controller, when present, is a separate write on both sides.
async function run(head, lead, body, cuts) {
  const word = Buffer.from(head + lead + body),
    trace = collector(word);
  const input = new PassThrough(),
    done = once(input, 'end');
  observe = trace.observe;
  client.createFromNodeStream(input, manifest);
  if (head) input.write(word.subarray(0, head.length));
  const skip = trace.steps.length;
  let start = head.length;
  for (const n of cuts) {
    const end = head.length + lead.length + n;
    if (end > start) input.write(word.subarray(start, end));
    start = end;
  }
  assert.equal(start, word.length);
  input.end();
  await done;
  const steps = trace.steps.slice(skip);
  // Exclude the removed row itself, retaining offsets in the shared slice.
  if (lead) {
    const k = steps.findIndex((s) => s.result.out.length);
    assert.ok(k >= 0);
    assert.equal(steps[k].result.out[0].id, 9);
    steps.splice(0, k + 1);
  }
  return { steps, route: (p) => trace.owners.find((x) => x.pass === p)?.route ?? '' };
}

const all = [];
const lead = '9:T1,y';
let words = 0;
for (const installed of [false, true]) {
  const head = installed ? '1:x\n' : '';
  for (const body of ['1:A0,', '1:A0,2:T1,z', ...(installed ? [] : ['1:T4,éab', '1f:T4,éab2:A0,'])]) {
    const size = Buffer.byteLength(body);
    for (const cuts of [
      [size],
      [0, size],
      Array.from({ length: size }, (_, i) => i + 1),
      [...new Set([1, 4, 5, size])],
      [size - 1, size],
    ]) {
      const big = await run(head, lead, body, cuts),
        small = await run(head, '', body, cuts);
      words++;
      assert.equal(big.steps.length, small.steps.length);
      for (const [i, full] of big.steps.entries()) {
        const smallPass = small.steps[i];
        all.push({
          installed,
          drop: lead.length,
          full,
          small: smallPass,
          before: big.route(full),
          after: small.route(smallPass),
        });
      }
    }
  }
}

const compare = traceCheck(
  new URL('../../../../tree/l4/flight-wire/', import.meta.url),
  'TraceLengthProjection',
  ['FlightLengthFrame', 'FlightEmptyItemCore']
);
for (let n = 0; n < all.length; n += 32) {
  const batch = all.slice(n, n + 32);
  const good = await compare(batch);
  assert.equal(good.status, 'success', JSON.stringify(good).slice(0, 540));
  assert.equal(good.distinctStates, batch.length);
}
assert.equal(words, 30);
assert.equal(all.length, 267);
assert.equal(all.filter((x) => x.before).length, 10);

const dispatch = async (body) => {
  const word = await run('', '', body, [Buffer.byteLength(body)]);
  return word.steps.find((p) => p.result.out.length);
};
// These deletions change the row ID, dispatch count and owner respectively.
assert.equal((await dispatch('1f:T4,éab')).result.out[0].id, 31);
assert.equal((await dispatch('f:T4,éab')).result.out[0].id, 15);
assert.equal((await dispatch('1:A0,2')).result.out[0].id, 1);
assert.equal(await dispatch('1:A0,'), undefined);
const item = all.find((x) => x.after === 'item');
const definition = all.find((x) => x.after === 'definition');
assert.deepEqual(item.small.st, definition.small.st);
assert.deepEqual(item.small.result, definition.small.result);
assert.equal(item.small.offset, definition.small.offset);

const header = all.find((x) => x.installed && x.full.st.rs === 'id' && x.full.offset === lead.length);
assert(header);
const retained = all.find((x) => x.small.st.buf.length > 0);
assert(retained);
for (const [name, pair, change] of [
  ['AdjacentSteps', item, (x) => x.small.result.i++],
  ['AdjacentSteps', definition, (x) => (x.full.result.out = [])],
  ['AdjacentSteps', retained, (x) => x.small.st.len++],
  ['RebasedPass', retained, (x) => x.drop--],
  ['RebasedPass', header, (x) => (x.installed = false)],
  ['LiveRoute', item, (x) => (x.after = definition.after)],
  ['LiveRoute', definition, (x) => (x.after = item.after)],
]) {
  const bad = structuredClone(pair);
  change(bad);
  const failure = await compare([bad]);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log('PASS thirty deletion pairs, 267 paired passes, three unsafe deletions and seven controls');
