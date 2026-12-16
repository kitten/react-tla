import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';

const artifacts = join(resolve(process.argv[2]), '.react');
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const mode = process.env.NODE_ENV;
assert(['development', 'production'].includes(mode));
assert(process.execArgv.includes('--conditions=react-server'));
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
const bundles = join(artifacts, 'source/build/node_modules');
const load = createRequire(join(bundles, 'resolver.cjs'));
const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const hashes = Object.fromEntries([
  'react-server-dom-webpack-server.node', 'react-server-dom-webpack-client.node',
  'react.react-server', 'react-dom.react-server',
].map(name => {
  const files = Object.keys(load.cache).filter(file => file.endsWith(`/cjs/${name}.${mode}.js`));
  assert.equal(files.length, 1, name);
  assert(files[0].startsWith(bundles + '/'));
  return [name, createHash('sha256').update(readFileSync(files[0])).digest('hex')];
}));

const slots = ['a', 'b'];
const messages = { a: 'fixture-error', b: 'sibling-error' };
const digests = { a: 'fixture-digest', b: 'sibling-digest' };
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };

// Preserve the public deferred Error author of string-rejected-child and add
// an independent sibling. Checkpoints refer only to the producer's own bytes.
async function produce(order) {
  const tasks = Object.fromEntries(slots.map(slot => [slot, Promise.withResolvers()]));
  const errors = slots.map(slot => new Error(messages[slot]));
  const seen = [];
  const writes = [];
  const lines = [];
  const rootReady = Promise.withResolvers();
  const firstErrorReady = Promise.withResolvers();
  let root;
  let pending = Buffer.alloc(0);
  const sink = new Writable({
    write(bytes, _, done) {
      const copy = Buffer.from(bytes);
      writes.push(copy);
      pending = Buffer.concat([pending, copy]);
      let end;
      while ((end = pending.indexOf(10)) >= 0) {
        const line = pending.subarray(0, end + 1);
        lines.push(line);
        pending = pending.subarray(end + 1);
        const text = line.toString('utf8');
        if (text.startsWith('0:{')) {
          assert.equal(root, undefined);
          root = JSON.parse(text.slice(2));
          assert.deepEqual(Object.keys(root), slots);
          for (const slot of slots) assert.match(root[slot], /^\$@[1-9a-f][0-9a-f]*$/);
          assert.notEqual(root.a, root.b);
          rootReady.resolve(lines.length);
        }
        if (/^[0-9a-f]+:E/.test(text)) firstErrorReady.resolve(lines.length);
      }
      done();
    },
  });
  const finishedWriting = finished(sink);
  const write = sink.write.bind(sink);
  sink.write = (...args) => {
    const accepted = write(...args);
    assert(accepted, 'expected an accepting writable');
    return accepted;
  };
  renderToPipeableStream({ a: tasks.a.promise, b: tasks.b.promise }, {}, {
    onError(error) {
      const slot = slots[errors.indexOf(error)];
      assert(slot);
      seen.push(slot);
      return digests[slot];
    },
  }).pipe(sink);
  const rootEnd = await rootReady.promise;
  tasks[order[0]].reject(errors[slots.indexOf(order[0])]);
  await firstErrorReady.promise;
  tasks[order[1]].reject(errors[slots.indexOf(order[1])]);
  await finishedWriting;

  assert.deepEqual(seen, order);
  assert.equal(pending.length, 0);
  assert.deepEqual(Buffer.concat(lines), Buffer.concat(writes));
  const terminalIndices = [];
  for (const [index, line] of lines.entries()) {
    const [, id, body] = /^([0-9a-f]*):(.*)\n$/.exec(line.toString('utf8'));
    if (/^[NDWJ]/.test(body) || index === rootEnd - 1) continue;
    const slot = order[terminalIndices.length];
    assert(slot && index >= rootEnd && body.startsWith('E'));
    assert.equal(id, root[slot].slice(2));
    const payload = JSON.parse(body.slice(1));
    assert.equal(payload.digest, digests[slot]);
    if (mode === 'development') {
      assert.equal(payload.name, 'Error');
      assert.equal(payload.message, messages[slot]);
    } else {
      assert.deepEqual(payload, { digest: digests[slot] });
    }
    terminalIndices.push(index);
  }
  assert.equal(terminalIndices.length, 2);
  const terminalAt = Object.fromEntries(order.map((slot, i) => [slot, terminalIndices[i]]));
  return { root, lines, rootEnd, terminalIndices, terminalAt };
}

async function consume({ lines, rootEnd, terminalIndices, terminalAt }, pendingSlot, openSlot) {
  const stream = new PassThrough();
  const end = new Promise(resolve => stream.once('end', resolve));
  const root = createFromNodeStream(stream, manifest);
  const observations = [];
  for (const line of lines.slice(0, rootEnd)) stream.write(line);
  const handles = await root;
  assert.notEqual(handles.a, handles.b);

  function subscribe(slot, phase) {
    const answers = [];
    handles[slot].then(() => assert.fail('unexpected fulfillment'), error => {
      assert(error instanceof Error);
      assert.equal(error.name, 'Error');
      assert.equal(error.digest, digests[slot]);
      if (mode === 'development') assert.equal(error.message, messages[slot]);
      else assert.match(error.message, /specific message is omitted in production builds/);
      assert.doesNotMatch(error.message, /connection closed/i);
      const message = mode === 'development' ? error.message : 'redacted';
      answers.push({ slot, phase, name: error.name, message, digest: error.digest });
    });
    observations.push(answers);
    return answers;
  }

  const pending = subscribe(pendingSlot, 'pending');
  for (const [index, line] of lines.entries()) {
    if (index < rootEnd) continue;
    if (terminalIndices.includes(index)) {
      const ownIndex = terminalAt[pendingSlot];
      stream.write(line.subarray(0, -1));
      await setImmediate();
      assert.equal(pending.length, Number(index > ownIndex));
      stream.write(line.subarray(-1));
      await setImmediate();
      assert.equal(pending.length, Number(index >= ownIndex));
    } else {
      stream.write(line);
    }
  }
  const lateOpen = openSlot === undefined ? undefined : subscribe(openSlot, 'late-open');
  await setImmediate();
  if (lateOpen) assert.equal(lateOpen.length, 1);
  stream.end();
  await end;
  await setImmediate();
  assert.equal(pending.length, 1);
  for (const slot of slots) subscribe(slot, 'late-EOF');
  await setImmediate();
  for (const answers of observations) assert.equal(answers.length, 1);
  return observations.flat();
}

for (const order of [slots, [...slots].reverse()]) {
  const output = await produce(order);
  for (const pendingSlot of slots) {
    for (const openSlot of [undefined, slots.find(slot => slot !== pendingSlot)]) {
      const observations = await consume(output, pendingSlot, openSlot);
      console.log(JSON.stringify({ pin, mode, hashes, order, owners: output.root, observations }));
    }
  }
}
