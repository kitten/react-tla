// @ref LLP 0098#b6
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight } from '../../../../src/flight/shared/production-replay.mjs';
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight('.react');
import { author, capture, observe } from './constructor-observations.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const runs = [];
let fresh;
for (const profile of ['shared', 'fresh', 'metadata']) {
  const wire = await capture(renderToPipeableStream, author(profile));
  if (profile === 'fresh') fresh = wire;
  if (profile === 'metadata') assert.deepEqual(wire, fresh);
  assert.equal(wire.length, profile === 'shared' ? 243 : 229);
  const expected = await observe(author(profile));
  for (let cut = 0; cut <= wire.length + 1; cut++) {
    const input = new PassThrough(),
      done = finished(input, { signal: AbortSignal.timeout(3000) });
    const response = createFromNodeStream(input, manifest);
    if (cut) input.write(wire.subarray(0, cut));
    await turn();
    if (cut > wire.length) {
      input.end();
      await done;
    }
    let value;
    const start = Date.now();
    const read = new Promise((resolve, reject) =>
      response.then((x) => {
        value = x;
        resolve(x);
      }, reject)
    );
    const sync = !!value;
    if (cut < wire.length) input.write(wire.subarray(cut));
    await turn();
    assert(value);
    const end = Date.now();
    const atGrant = await observe(value);
    if (cut <= wire.length) {
      input.end();
      await done;
    }
    const result = await read;
    const observed = await observe(result);
    assert.deepEqual(atGrant, observed);
    const { identities, slots } = observed;
    const index = profile === 'shared' ? 3 : 2;
    const form = slots[index],
      file = form.entries[2][1];
    const copy = structuredClone(expected.slots);
    if (profile === 'shared') {
      if (cut < 148) copy[1] = null;
      if (cut < 243) copy[4] = null;
    }
    const meta = copy[index].entries[2][1];
    assert.notEqual(meta.name, file.name);
    assert.notEqual(meta.lastModified, file.lastModified);
    meta.name = file.name;
    meta.lastModified = file.lastModified;
    if (profile === 'shared' && cut >= 243) copy[4] = copy[3];
    assert.deepEqual(slots, copy);
    runs.push({
      profile,
      cut,
      sync,
      owners: identities.map((i) => (i === null ? 0 : i + 1)),
      keyOrder: form.entries.map(([key]) => key),
      fileName: file.name,
      fileBytes: file.bytes,
      inWindow: start <= file.lastModified && file.lastModified <= end,
    });
  }
}
const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url), 'TraceNativeCuts', []);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 500));
assert.equal(result.distinctStates, 707);
for (const [name, change] of [
  ['DemandCut', (r) => (r[147].owners[1] = 1)],
  ['DemandCut', (r) => (r[148].owners[1] = 0)],
  ['DemandCut', (r) => (r[242].owners[4] = 4)],
  ['DemandCut', (r) => (r[243].owners[4] = 0)],
  ['DemandCut', (r) => (r[244].sync = false)],
  ['DemandCut', (r) => (r[245].owners[1] = 1)],
  ['FileFields', (r) => r[0].keyOrder.reverse()],
  ['FileFields', (r) => (r[0].fileName = 'authored.txt')],
  ['FileFields', (r) => r[0].fileBytes.pop()],
  ['FileFields', (r) => (r.at(-1).inWindow = false)],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', JSON.stringify(failure).slice(0, 320));
  assert.equal(failure.violation.name, name);
}
console.log('PASS 707 native constructor reads and ten controls');
