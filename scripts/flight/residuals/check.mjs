import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {PassThrough, Readable} from 'node:stream';
import {finished} from 'node:stream/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {loadPinnedFlight} from '../shared/production-replay.mjs';

const manifest = {moduleMap: {}, serverModuleMap: null, moduleLoading: null};

function openFlight(source) {
  if (source === 'release') {
    const require = createRequire(fileURLToPath(new URL('../../../harness/package.json', import.meta.url)));
    for (const pkg of ['react', 'react-dom', 'react-server-dom-webpack']) {
      assert.equal(require(`${pkg}/package.json`).version, '19.3.1');
    }
    const server = require('react-server-dom-webpack/server.node');
    const client = require('react-server-dom-webpack/client.node');
    return {render: server.renderToPipeableStream, create: client.createFromNodeStream, manifest};
  }
  const artifacts = fileURLToPath(new URL('../../../.react/', import.meta.url));
  const loaded = loadPinnedFlight(artifacts);
  return {render: loaded.renderToPipeableStream, create: loaded.createFromNodeStream, manifest: loaded.manifest};
}

async function capture(flight, input, decide) {
  const output = new PassThrough();
  const chunks = [];
  output.on('data', chunk => chunks.push(Buffer.from(chunk)));
  const rendered = flight.render(input, flight.manifest, {onError() {}});
  rendered.pipe(output);
  const bytes = () => Buffer.concat(chunks);
  if (decide) await decide({bytes, abort: () => rendered.abort(new Error('cut')), destroy: () => output.destroy()});
  try {
    await finished(output, {signal: AbortSignal.timeout(2000)});
  } catch { /* the cut closes the pipe */ }
  return bytes();
}

async function untilBytes(bytes, needle) {
  const deadline = Date.now() + 2000;
  while (!bytes().includes(needle)) {
    assert.ok(Date.now() < deadline, `timed out waiting for ${needle}: ${JSON.stringify(bytes().toString('utf8'))}`);
    await delay(5);
  }
}

function classify(message) {
  if (message === 'Connection closed.') return 'interruption';
  return 'error';
}

async function consume(flight, bytes, program) {
  const stream = Readable.from([bytes]);
  let root;
  try {
    root = await flight.create(stream, flight.manifest);
  } catch (error) {
    return {ordinary: 'none', units: [], answer: 'none', message: error.message};
  }
  if (program === 'ordinary') return {ordinary: root.ordinary, units: [], answer: 'unread'};
  const items = [];
  let answer = 'none';
  const limit = program === 'one' ? 1 : program === 'three' ? 3 : 8;
  try {
    for await (const item of root.stream) {
      items.push(item);
      if (program !== 'loop' && items.length >= limit) break;
    }
    if (program === 'loop' || items.length < limit) answer = 'done';
  } catch (error) {
    answer = classify(error.message);
  }
  return {ordinary: root.ordinary, units: items, answer};
}

function owes(program, cut) {
  if (cut.ordinary === 'none') return true;
  if (program === 0) return cut.answer === 'none';
  const length = cut.units.length + (cut.answer === 'none' ? 0 : 1);
  return length !== program;
}

function verdict(program, left, right) {
  if (owes(program, left) || owes(program, right)) return 'unpaid';
  const same = left.ordinary === right.ordinary &&
    left.answer === right.answer &&
    JSON.stringify(left.units) === JSON.stringify(right.units);
  return same ? 'equal' : 'different';
}

async function transport(flight) {
  let releaseSlow;
  const slowGate = new Promise(resolve => { releaseSlow = resolve; });
  const hang = {async *[Symbol.asyncIterator]() { yield 'u1'; await slowGate; yield 'u2'; await new Promise(() => {}); }};
  const fastBytes = await capture(flight, {ordinary: 'ok', stream: {async *[Symbol.asyncIterator]() {
    yield 'u1';
    await new Promise(() => {});
  }}}, async ({bytes, abort}) => { await untilBytes(bytes, Buffer.from('u1')); abort(); });
  const slowBytes = await capture(flight, {ordinary: 'ok', stream: hang}, async ({bytes, abort}) => {
    await untilBytes(bytes, Buffer.from('u1'));
    releaseSlow();
    await untilBytes(bytes, Buffer.from('u2'));
    abort();
  });
  const cutBytes = await capture(flight, {ordinary: 'ok', stream: {async *[Symbol.asyncIterator]() {
    yield 'u1';
    await new Promise(() => {});
  }}}, async ({bytes, destroy}) => { await untilBytes(bytes, Buffer.from('u1')); destroy(); });
  const doneBytes = await capture(flight, {ordinary: 'ok', stream: {async *[Symbol.asyncIterator]() {
    yield 'u1';
    yield 'u2';
  }}});
  const empty = await consume(flight, Buffer.alloc(0), 'loop');
  const words = {
    fast: await consume(flight, fastBytes, 'loop'),
    slow: await consume(flight, slowBytes, 'loop'),
    cut: await consume(flight, cutBytes, 'loop'),
    done: await consume(flight, doneBytes, 'loop'),
    empty,
  };
  assert.deepEqual(words.fast, {ordinary: 'ok', units: ['u1'], answer: 'error'});
  assert.deepEqual(words.slow, {ordinary: 'ok', units: ['u1', 'u2'], answer: 'error'});
  assert.deepEqual(words.cut, {ordinary: 'ok', units: ['u1'], answer: 'interruption'});
  assert.deepEqual(words.done, {ordinary: 'ok', units: ['u1', 'u2'], answer: 'done'});
  assert.equal(words.empty.ordinary, 'none');
  const programs = {0: 'loop', 1: 'one', 3: 'three'};
  const pairs = [];
  for (const [program, label] of Object.entries(programs)) {
    const observed = {};
    for (const [name, bytes] of [['fast', fastBytes], ['slow', slowBytes], ['cut', cutBytes], ['done', doneBytes]]) {
      observed[name] = await consume(flight, bytes, label);
    }
    observed.empty = empty;
    for (const left of Object.keys(observed)) {
      for (const right of Object.keys(observed)) {
        pairs.push({program: Number(program), left, right, verdict: verdict(label === 'one' ? 1 : label === 'three' ? 3 : 0, observed[left], observed[right])});
      }
    }
  }
  const at = (program, left, right) => pairs.find(pair => pair.program === program && pair.left === left && pair.right === right).verdict;
  assert.equal(at(3, 'fast', 'slow'), 'unpaid');
  assert.equal(at(0, 'cut', 'done'), 'different');
  assert.equal(at(0, 'fast', 'cut'), 'different');
  assert.equal(at(0, 'fast', 'slow'), 'different');
  assert.equal(at(0, 'slow', 'done'), 'different');
  assert.equal(at(1, 'fast', 'slow'), 'equal');
  assert.equal(at(1, 'cut', 'done'), 'equal');
  assert.equal(at(0, 'empty', 'done'), 'unpaid');
  return {words: {fast: words.fast, slow: words.slow, cut: words.cut, done: words.done, empty: words.empty.ordinary}, pairs: pairs.length};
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
      const text = bytes.toString('utf8');
      const root = await flight.create(Readable.from([bytes]), flight.manifest);
      const view = dateView(place, root);
      if (timeClass === 'finite') {
        assert.equal(view.kind, 'date');
        assert.equal(view.time, 'epoch');
        assert.equal(view.epoch, 0);
        assert.ok(text.includes('$D1970-01-01T00:00:00.000Z'));
      } else if (place === 'bare') {
        assert.equal(view.kind, 'date');
        assert.equal(view.time, 'nonfinite');
        assert.ok(text.includes('"$Dnull"'));
      } else {
        assert.equal(view.kind, 'null');
        assert.equal(view.time, 'none');
        assert.ok(!text.includes('$Dnull'));
      }
      cells.push({place, class: timeClass, kind: view.kind, time: view.time});
    }
  }
  return {cells: cells.length};
}

async function files(flight) {
  const profiles = [
    {name: 'authored', file: 'authored.txt', time: 123},
    {name: 'other', file: 'other.txt', time: 456},
  ];
  const observed = [];
  for (const profile of profiles) {
    const form = new FormData();
    form.append('dup', new File([Buffer.from([4, 10]), Buffer.from([5])], profile.file, {type: 'text/plain', lastModified: profile.time}));
    const before = Date.now();
    const bytes = await capture(flight, form);
    const text = bytes.toString('utf8');
    assert.ok(!text.includes(profile.file));
    const root = await flight.create(Readable.from([bytes]), flight.manifest);
    const after = Date.now();
    assert.equal(root.constructor, FormData);
    const entries = [...root.entries()];
    assert.equal(entries.length, 1);
    assert.equal(entries[0][0], 'dup');
    const file = entries[0][1];
    assert.equal(file.constructor, File);
    assert.equal(file.name, 'blob');
    assert.equal(file.type, 'text/plain');
    assert.deepEqual([...new Uint8Array(await file.arrayBuffer())], [4, 10, 5]);
    assert.notEqual(file.lastModified, profile.time);
    assert.ok(file.lastModified >= before && file.lastModified <= after);
    observed.push({
      profile: profile.name,
      authoredName: profile.file,
      authoredTime: profile.time,
      receivedName: file.name,
      receivedTime: 'generated',
      bytes: [4, 10, 5],
    });
  }
  assert.deepEqual(observed.map(row => row.authoredName), ['authored.txt', 'other.txt']);
  return {profiles: observed.length};
}

const [kind, source] = process.argv.slice(2);
assert.ok(['date', 'file', 'transport'].includes(kind), kind);
assert.ok(['main', 'release'].includes(source), source);
const flight = openFlight(source);
const result = kind === 'date' ? await dates(flight) : kind === 'file' ? await files(flight) : await transport(flight);
console.log(JSON.stringify({kind, source, mode: process.env.NODE_ENV, ...result}));
