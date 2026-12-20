import assert from 'node:assert/strict';
import {PassThrough} from 'node:stream';
import {finished} from 'node:stream/promises';
import {setImmediate as turn} from 'node:timers/promises';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {openFlight, pin, dev} from './node.mjs';

const {React: R, renderToPipeableStream, createFromNodeStream, manifest} = openFlight();
const mark = R.experimental_taintObjectReference;
const protect = R.experimental_taintUniqueValue;
const available = [mark, protect].map(method => typeof method === 'function');
assert.deepEqual(available, [pin, pin]);

function send(model, expected = model, binary = false) {
  const stream = new PassThrough(), errors = [];
  const decoded = Promise.resolve(createFromNodeStream(stream, manifest)).then(
    value => { assert.deepEqual(value, expected); return 'ok'; },
    error => { assert.equal(error.digest, 'blocked'); return 'blocked'; },
  );
  const server = renderToPipeableStream(model, {}, {
    onError(error) { errors.push(error.message); return 'blocked'; },
  });
  server.pipe(stream);
  return (async () => {
    const result = await decoded;
    assert.equal(errors.length, result === 'ok' ? 0 : 1);
    if (!binary || result === 'ok') await finished(stream);
    else {
      for (let i = 0; i < 8; i++) await turn();
      server.abort();
      await turn();
    }
    const ended = stream.writableEnded;
    if (!ended) stream.destroy();
    return [errors[0] ?? result, ended];
  })();
}

// Keep two owners strongly reachable until separate explicit releases.
// Witness finalization through a second registry, without accessing React's.
const owners = [{}, {}], collected = new Set();
const witness = new FinalizationRegistry(index => collected.add(index));
async function release(index) {
  owners[index] = null;
  for (let i = 0; i < 30 && !collected.has(index); i++) {
    await turn();
    global.gc();
  }
  await turn();
  assert(collected.has(index));
  await turn();
}

const item = {label: 'record'}, text = 'flight sample value';
const trace = [{state: {pin, dev, available}}];
trace.push({state: {step: 1, before: [await send(item), await send(text)]}});
if (pin) {
  assert.throws(() => mark('bad', 1), /Only objects or functions|#497\b/);
  assert.throws(() => protect('bad', null, text), /lifetime must be defined|#493\b/);
  assert.throws(() => protect('bad', item, 1), /too general|#495\b/);
  mark('first', item);
  for (const i of [0, 1]) {
    witness.register(owners[i], i);
    protect(i === 0 ? 'held' : 'again', owners[i], text);
  }
}
trace.push({state: {step: 2, object: await send(item), equalCopy: await send({...item}),
  unique: await send(text)}});
if (pin) {
  mark('second', item);
  await release(0);
}
trace.push({state: {step: 3, object: await send(item), unique: await send(text)}});
const gate = Promise.withResolvers(), waiting = Promise.withResolvers();
function Wait() {
  waiting.resolve();
  return R.use(gate.promise);
}
const pending = send(R.createElement(Wait), text);
await waiting.promise;
if (pin) await release(1);
const overlapping = await send(text);
gate.resolve(text);
trace.push({state: {step: 4, overlapping, pending: await pending}});
trace.push({state: {step: 5, object: await send(item), unique: await send(text)}});
const bytes = Uint8Array.of(2);
if (pin) {
  protect('large', item, 9007199254740993n);
  protect('bytes', item, bytes);
}
const large = await send(9007199254740993n);
const other = await send(Uint8Array.of(3));
const equalBytes = await send(bytes.slice(), bytes, true);
trace.push({state: {step: 6, large, other, equalBytes}});
assert.equal(item.label, 'record');
const rejects = [];
for (const change of [
  t => { t[2].state.equalCopy[0] = 'first'; },
  t => { t[4].state.pending[0] = pin ? 'ok' : 'held'; },
  t => { t[6].state.equalBytes[1] = pin; },
]) {
  const bad = structuredClone(trace);
  change(bad);
  rejects.push(bad);
}
checkObservations('l4/flight-observations/FlightTaint', [trace], {rejects});
console.log(JSON.stringify({trace, controls: rejects.length}));
