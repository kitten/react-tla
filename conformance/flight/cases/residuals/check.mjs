import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {PassThrough, Readable} from 'node:stream';
import {finished} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import {checkObservations} from '../../../../src/models/replay/check-observations.mjs';
import {author, observe, replay} from '../values/constructor-observations.mjs';
import {loadPinnedFlight, until} from '../../../../src/flight/shared/production-replay.mjs';
import {dateMarker, transportReceipt} from './wire.mjs';

const manifest = {moduleMap: {}, serverModuleMap: null, moduleLoading: null};

function openFlight(source) {
  if (source === 'release') {
    const require = createRequire(fileURLToPath(new URL('../../../../harness/package.json', import.meta.url)));
    for (const pkg of ['react', 'react-dom', 'react-server-dom-webpack']) {
      assert.equal(require(`${pkg}/package.json`).version, '19.3.1');
    }
    const server = require('react-server-dom-webpack/server.node');
    const client = require('react-server-dom-webpack/client.node');
    return {render: server.renderToPipeableStream, create: client.createFromNodeStream, manifest};
  }
  const artifacts = fileURLToPath(new URL('../../../../.react/', import.meta.url));
  const loaded = loadPinnedFlight(artifacts);
  return {render: loaded.renderToPipeableStream, create: loaded.createFromNodeStream, manifest: loaded.manifest};
}

async function capture(flight, input, beforeTerminal, onError) {
  const output = new PassThrough();
  const chunks = [];
  output.on('data', chunk => chunks.push(Buffer.from(chunk)));
  const closed = finished(output, {signal: AbortSignal.timeout(3000)});
  flight.render(input, flight.manifest, {onError: onError ?? (error => output.destroy(error))}).pipe(output);
  const bytes = () => Buffer.concat(chunks);
  if (beforeTerminal) await beforeTerminal(bytes);
  await closed;
  return bytes();
}

async function certificate(flight, terminal) {
  let controller, prefix;
  const stream = new ReadableStream({start(c) { controller = c; }});
  controller.enqueue('u1');
  controller.enqueue('u2');
  const failure = new Error('stream failed');
  const wire = await capture(flight, {ordinary: 'ok', stream}, async bytes => {
    await until(() => bytes().subarray(-5).equals(Buffer.from('T2,u2')), 'waiting for both stream units');
    prefix = bytes();
    if (terminal === 'done') controller.close();
    else controller.error(failure);
  }, error => {
    assert.equal(error, failure);
    return 'stream-failed';
  });
  const suffix = wire.subarray(prefix.length);
  assert.equal(transportReceipt(prefix, process.env.NODE_ENV).transport, 'interrupted');
  assert.equal(transportReceipt(wire, process.env.NODE_ENV).effect, terminal);
  return {prefix, suffix, sha256: createHash('sha256').update(wire).digest('hex')};
}

async function consume(flight, {prefix, suffix}, schedule, program) {
  const stream = new PassThrough();
  const closed = finished(stream, {signal: AbortSignal.timeout(3000)});
  const root = flight.create(stream, flight.manifest);
  stream.write(prefix);
  const {ordinary, stream: readable} = await root;
  assert.equal(ordinary, 'ok');
  const reader = readable.getReader();
  const units = [];
  let answer = 'none';
  const read = async () => {
    try {
      const {done, value} = await reader.read();
      if (done) answer = 'done';
      else units.push(value);
    } catch (error) {
      if (error.digest === 'stream-failed') answer = 'producer error';
      else {
        assert.equal(error.message, 'Connection closed.');
        answer = 'interruption';
      }
    }
  };
  if (schedule !== 'late') {
    while (units.length < 2 && (program === 0 || units.length < program)) {
      await read();
      assert.equal(answer, 'none');
    }
  }
  const tail = schedule === 'full' ? suffix : Buffer.alloc(0);
  const delivered = transportReceipt(Buffer.concat([prefix, tail]), process.env.NODE_ENV);
  stream.end(tail);
  await closed;
  while (answer === 'none' && (program === 0 || units.length < program)) {
    await read();
    assert(units.length <= 2);
  }
  assert.deepEqual(units, ['u1', 'u2'].slice(0, units.length));
  return {...delivered,
    ordinary: 'ordinary', consumedCut: units.length, units: units.map(u => u === 'u1' ? 'first' : 'second'), answer};
}

async function transport(flight) {
  const traces = [], observations = [];
  for (const terminal of ['done', 'producer error']) {
    const word = await certificate(flight, terminal);
    for (const program of [0, 1, 2, 3]) {
      const runs = {};
      for (const schedule of ['late', 'early', 'full']) {
        runs[schedule] = await consume(flight, word, schedule, program);
      }
      observations.push({terminal, sha256: word.sha256, program, runs});
      // Pair.Snapshot omits the internal terminal effect of the saved run.
      for (const [first, {effect: _, ...left}] of Object.entries(runs)) {
        for (const [second, right] of Object.entries(runs)) {
          traces.push([
            {state: {terminal, program, first, second}},
            {action: 'ObservePair', state: {left, received: right.receipt, ended: right.transport,
              ordinaryAnswer: right.ordinary, items: right.units, consumed: right.consumedCut,
              streamAnswer: right.answer, streamEffect: right.effect,
              streamDemand: false}},
          ]);
        }
      }
    }
  }
  const loop = traces.find(([{state}]) => state.program === 0 && state.first === 'early' && state.second === 'late');
  const wrongLeft = structuredClone(loop);
  wrongLeft[1].state.left.answer = 'done';
  const unfinishedRight = structuredClone(loop);
  unfinishedRight[1].state.streamAnswer = 'none';
  checkObservations('l4/flight-transport-envelope/FlightTransportConcrete', traces, {
    hidden: 40, rejects: [wrongLeft, unfinishedRight],
  });
  return {observations, pairs: traces.length};
}

function dateInput(place, value) {
  if (place === 'bare') return value;
  if (place === 'record') return {d: value};
  return [value];
}

function dateView(place, value) {
  const slot = place === 'bare' ? value : place === 'record' ? value.d : value[0];
  if (slot === null) return {kind: 'null', time: 'none'};
  assert.ok(slot instanceof Date, `expected a Date, got ${Object.prototype.toString.call(slot)}`);
  return {kind: 'date', time: Number.isFinite(slot.getTime()) ? 'epoch' : 'nonfinite', epoch: slot.getTime()};
}

async function dates(flight) {
  const cells = [];
  const samples = [['finite', new Date(0)], ['nonfinite', new Date(NaN)], ['nonfinite', new Date(Infinity)], ['nonfinite', new Date(-Infinity)]];
  for (const place of ['record', 'array', 'bare']) {
    for (const [timeClass, value] of samples) {
      const bytes = await capture(flight, dateInput(place, value));
      const marker = dateMarker(bytes, place, process.env.NODE_ENV);
      const root = await flight.create(Readable.from([bytes]), flight.manifest);
      const view = dateView(place, root);
      if (timeClass === 'finite') {
        assert.equal(view.kind, 'date');
        assert.equal(view.time, 'epoch');
        assert.equal(view.epoch, 0);
      } else if (place === 'bare') {
        assert.equal(view.kind, 'date');
        assert.equal(view.time, 'nonfinite');
      } else {
        assert.equal(view.kind, 'null');
        assert.equal(view.time, 'none');
      }
      cells.push({place, class: timeClass, kind: view.kind, time: view.time, marker});
    }
  }
  const traces = cells.map(state => [{state: {seen: false}}, {state}]);
  const bad = structuredClone(traces[1]);
  bad[1].state.kind = 'date';
  checkObservations('l4/flight-wire/FlightNonfiniteDate', traces, {rejects: [bad]});
  return {cells};
}

function fileValue({identities, slots: [a, b, form]}) {
  assert.deepEqual(identities, [0, 1, 2]);
  const payload = value => {
    assert.equal(value.size, value.bytes.length);
    return [value.kind.toLowerCase(), value.type, value.bytes];
  };
  return [payload(a), payload(b), form.entries.map(([key, entry]) => [key,
    typeof entry === 'string' ? ['string', Array.from(entry, c => c.codePointAt(0))]
      : [...payload(entry), entry.name, String(entry.lastModified)]])];
}

async function files(flight) {
  const observations = [];
  let fresh;
  for (const profile of ['original', 'changed']) {
    const input = author(profile === 'original' ? 'fresh' : 'metadata');
    const authored = await observe(input);
    const wire = await capture(flight, input);
    if (profile === 'original') fresh = wire;
    else if (process.env.NODE_ENV === 'production') assert.deepEqual(wire, fresh);
    const early = await replay(flight.create, flight.manifest, wire, true);
    const late = await replay(flight.create, flight.manifest, wire, false);
    assert(early.window[1] < late.window[0]);
    const traces = [];
    const clocks = {};
    for (const [demand, {value, window}] of Object.entries({early, late})) {
      const file = value.slots[2].entries[2][1];
      assert(Number.isSafeInteger(file.lastModified));
      assert(file.lastModified >= window[0] && file.lastModified <= window[1]);
      clocks[demand] = file.lastModified;
      traces.push([{state: {profile, demand, authored: fileValue(authored), outcome: fileValue(value)}}]);
    }
    const bad = structuredClone(traces[1]);
    bad[0].state.outcome = traces[0][0].state.outcome;
    checkObservations('l4/flight-wire/FlightFileMetadata', traces, {
      configure: cfg => cfg.replace(/EarlyClock = "[0-9]+"/, `EarlyClock = "${clocks.early}"`)
        .replace(/LateClock = "[0-9]+"/, `LateClock = "${clocks.late}"`),
      rejects: [bad],
    });
    observations.push({profile, sha256: createHash('sha256').update(wire).digest('hex'), authored, early, late});
  }
  return {observations};
}

const [kind, source] = process.argv.slice(2);
assert.ok(['date', 'file', 'transport'].includes(kind), kind);
assert.ok(['main', 'release'].includes(source), source);
const flight = openFlight(source);
const result = kind === 'date' ? await dates(flight) : kind === 'file' ? await files(flight) : await transport(flight);
console.log(JSON.stringify({kind, source, mode: process.env.NODE_ENV, ...result}));
