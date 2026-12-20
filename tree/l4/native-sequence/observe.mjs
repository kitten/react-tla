import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {PassThrough} from 'node:stream';
import {finished} from 'node:stream/promises';
import {setImmediate as turn} from 'node:timers/promises';
import {openFlight} from '../flight-observations/node.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

const {renderToPipeableStream, createFromNodeStream, manifest} = openFlight();
const blob = () => new Blob(['A', 'B'], {type: 'text/test'});
function directItem(direct) {
  if (direct === 'text') return '😀';
  return direct === 'view' ? Uint8Array.of(81, 82) : new Uint8Array(0);
}

async function capture(iterator, direct) {
  const nested = Uint8Array.of(0, 64, 65, 0).subarray(1, 3);
  const first = {blob: blob(), nested};
  const second = directItem(direct);
  async function* generate() { yield first; yield second; return {blob: blob()}; }
  const items = iterator ? generate() : new ReadableStream({
    start(controller) { controller.enqueue(first); controller.enqueue(second); controller.close(); },
  });
  const sink = new PassThrough(), parts = [];
  sink.on('data', data => parts.push(Buffer.from(data)));
  const sent = finished(sink);
  renderToPipeableStream({items}, {}, {onError: error => sink.destroy(error)}).pipe(sink);
  await sent;
  const bytes = Buffer.concat(parts);
  // Locate boundaries in this generated word only. No row is moved or synthesized.
  function after(marker) {
    const offset = bytes.indexOf(marker);
    assert(offset >= 0, marker);
    return offset + Buffer.byteLength(marker);
  }
  const head = after('1:' + (iterator ? 'x' : 'R') + '\n0:{"items":"$1"}\n');
  const model = after('3:o2,@A1:{"blob":"$B2","nested":"$3"}\n');
  const terminal = bytes.indexOf('1:C', model);
  const endC = after(iterator ? '1:C"$4"\n' : '1:C\n');
  const endFirst = bytes.indexOf('\n', after('2:["text/test"')) + 1;
  assert(head < model && model < terminal && terminal < endC && endC < endFirst);
  if (iterator) {
    assert.equal(after('4:{"blob":"$B5"}\n'), terminal);
    assert(endFirst < after('5:["text/test"'));
  } else assert.equal(endFirst, bytes.length);
  return {bytes, head, terminal, endC, endFirst};
}

function classify(value, done, direct) {
  if (done && value === undefined) return 'done';
  if (done || value?.blob instanceof Blob) {
    assert(value.blob instanceof Blob);
    assert.equal(value.blob.type, 'text/test');
    if (!done) assert.deepEqual(value.nested, Uint8Array.of(64, 65));
    return done ? 'return' : 'item';
  }
  assert.deepEqual(value, directItem(direct));
  return direct;
}

// The supplemental pass observes the Web Streams host after the actual
// operation. No producer is running during this replay.
function watch(effects, enqueued, direct) {
  const prototype = ReadableStreamDefaultController.prototype;
  const {enqueue, close} = prototype;
  prototype.enqueue = function (value) {
    enqueue.call(this, value);
    effects.push(classify(value, false, direct));
    enqueued.push(value);
  };
  prototype.close = function () {
    close.call(this);
    effects.push('done');
  };
  return () => Object.assign(prototype, {enqueue, close});
}

async function replay(word, profile, instrument) {
  const {iterator, direct, delivery, demandAt} = profile;
  const {bytes, head, terminal, endC, endFirst} = word;
  const stream = new PassThrough();
  const response = createFromNodeStream(stream, manifest);
  const effects = [], enqueued = [], answers = [], pending = [];
  const slots = Array(4).fill('wait');
  const trace = [{state: {...profile, step: 0, slots: [...slots]}}];
  const restore = instrument ? watch(effects, enqueued, direct) : () => {};
  let offset = 0, reader;
  function deliver(end) {
    if (delivery === 'bytes') {
      for (; offset < end; offset++) stream.write(bytes.subarray(offset, offset + 1));
    } else stream.write(bytes.subarray(offset, end));
    offset = end;
  }
  function demand() {
    for (let i = 0; i < (iterator ? 4 : 3); i++) {
      const request = iterator ? reader.next() : reader.read();
      pending.push(Promise.resolve(request).then(({done, value}) => {
        assert.equal(done, i >= 2);
        answers[i] = value;
        slots[i] = classify(value, done, direct);
      }));
    }
  }
  async function record(step) {
    if (step === demandAt) {
      if (step !== 1 && step !== 7) await turn();
      demand();
    }
    if (step === 7) {
      assert.equal(pending.length, iterator ? 4 : 3);
      await Promise.all(pending);
    }
    await turn();
    const state = {step, slots: [...slots]};
    if (instrument) state.effects = [...effects];
    trace.push({state});
  }
  try {
    deliver(head);
    const {items} = await response;
    reader = iterator ? items[Symbol.asyncIterator]() : items.getReader();
    await record(1);
    if (delivery === 'whole') {
      deliver(bytes.length);
      await record(5);
    } else {
      deliver(terminal);
      await record(2);
      deliver(endC);
      await record(3);
      deliver(endFirst);
      await record(4);
      if (iterator) {
        deliver(bytes.length);
        await record(5);
      }
    }
    assert.equal(offset, bytes.length);
    stream.end();
    await finished(stream);
    await record(6);
    await record(7);
    if (!iterator) await reader.closed;
  } finally {
    restore();
  }
  if (instrument) {
    assert.equal(enqueued[0], answers[0]);
    assert.equal(enqueued[1], answers[1]);
  }
  assert.equal(await answers[0].blob.text(), 'AB');
  if (iterator) {
    assert.notEqual(answers[0].blob, answers[2].blob);
    assert.equal(await answers[2].blob.text(), 'AB');
    assert.equal(answers[3], undefined);
  }
  return trace;
}

const traces = [], rejects = [];
for (const iterator of [false, true]) {
  for (const direct of ['text', 'view', 'empty']) {
    const word = await capture(iterator, direct);
    for (const delivery of ['rows', 'bytes', 'whole']) {
      const cuts = delivery === 'whole' ? [1,5,7] : iterator ? [1,2,3,4,5,7] : [1,2,3,4,7];
      for (const demandAt of cuts) {
        const profile = {iterator, direct, demandAt, delivery};
        const stock = await replay(word, profile, false);
        traces.push(stock);
        if (!iterator) {
          const host = await replay(word, profile, true);
          assert.deepEqual(host.map(({state: {effects, ...state}}) => ({state})), stock);
          traces.push(host);
        }
      }
    }
  }
}
const retained = traces.find(t => t[0].state.iterator && t[0].state.demandAt === 3);
const streamHost = traces.find(t => t[1].state.effects);
const iterator = traces.find(t => t[0].state.iterator);
for (const [trace, change] of [
  [retained, t => { t[3].state.slots[1] = 'wait'; }],
  [streamHost, t => { t[3].state.effects = ['done']; }],
  [iterator, t => { t[3].state.slots[2] = 'return'; }],
  [iterator, t => { t[3].state.slots[3] = 'wait'; }],
  [iterator, t => { t[4].state.slots[1] = 'view'; }],
]) {
  const bad = structuredClone(trace);
  change(bad);
  rejects.push(bad);
}
checkObservations('l4/native-sequence/NativeSequence', traces, {rejects});
// Derive a second observation from actual effects or settled calls. Leave
// the model's retained log unobserved until the reader has made a request.
function transfer(trace) {
  const {iterator, demandAt} = trace[0].state;
  return trace.map(({state}) => {
    const {step, slots, effects} = state;
    if (!effects && step < demandAt) return {state};
    const values = effects ?? slots.slice(0, 3);
    const log = [];
    for (const value of values) {
      if (value === 'wait') break;
      log.push([log.length + 1, value]);
    }
    const run = {log, '...': 0};
    if (iterator) {
      run.ready = values.flatMap((value, index) => value === 'wait' ? [] : [index + 1]);
    }
    return {state: {...state, run}};
  });
}
const bridges = traces.map(transfer);
const controls = [];
for (const [trace, change] of [
  [retained, t => { t[3].state.run.ready = []; }],
  [iterator, t => { t[2].state.run.log = [[2, 'text']]; }],
  [iterator, t => { t[3].state.run.ready.push(3); }],
  [iterator, t => { t[4].state.run.log.push([3, 'done']); }],
  [streamHost, t => { t[4].state.run.log[2][0] = 2; }],
]) {
  const bad = structuredClone(transfer(trace));
  change(bad);
  controls.push(bad);
}
checkObservations('l4/native-sequence/NativeTransfer', bridges, {
  rejects: controls, libraries: [fileURLToPath(new URL('../ordered-sequence/', import.meta.url))],
});
console.log(JSON.stringify({traces: traces.length, controls: rejects.length,
  transfers: bridges.length, transferControls: controls.length}));
