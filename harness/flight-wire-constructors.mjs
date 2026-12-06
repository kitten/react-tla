// @ref LLP 0098#b1
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const [target, action, fixtureName, first] = process.argv.slice(2);
assert(['pin', 'release'].includes(target));
const mode = process.env.NODE_ENV;
assert(['development', 'production'].includes(mode));
const require = createRequire(target === 'pin'
  ? new URL('../.react/source/build/node_modules/react/package.json', import.meta.url)
  : import.meta.url);
const React = require('react');
if (target === 'release') assert.equal(React.version, '19.3.1');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const bundles = () => Object.keys(require.cache).flatMap(path => {
  const match = path.match(/\/node_modules\/((?:react(?:-dom|-server-dom-webpack)?|scheduler)\/.*\.js)$/);
  return match ? [{ file: match[1], sha256: sha256(readFileSync(path)) }] : [];
}).sort((a, b) => a.file.localeCompare(b.file));

function fixtures(name) {
  const word = Buffer.alloc(131073, 0x2c);
  word[0] = 10;
  word[65536] = name === 'byte' ? 8 : 7;
  word[word.length - 1] = 255;
  const type = name === 'type' ? 'TEXT/PLAIN' : 'APPLICATION/OCTET-STREAM';
  const blob = new Blob([word], { type });
  const file = new File([word], name === 'metadata' ? 'other.txt' : 'sample.txt', {
    type, lastModified: name === 'metadata' ? 456 : 123,
  });
  const form = new FormData();
  const entries = [['dup', 'α'], ['other', ''], ['dup', file], ['dup', 'ω'],
    ['empty', new File([], 'empty.bin', { type: 'TEXT/PLAIN', lastModified: 1 })]];
  if (name === 'order') [entries[0], entries[3]] = [entries[3], entries[0]];
  for (const [key, value] of entries) form.append(key, value);
  return { blob: [blob, new Blob([], { type: 'TEXT/PLAIN' })], form };
}

async function observeBlob(blob, authored) {
  const bytes = Buffer.from(await blob.arrayBuffer());
  assert.deepEqual(bytes, Buffer.from(await authored.arrayBuffer()));
  assert.equal(blob.type, authored.type);
  assert.equal(blob.size, authored.size);
  return { type: blob.type, size: blob.size, sha256: sha256(bytes) };
}

async function observe(model, authored, clock) {
  for (let i = 0; i < authored.blob.length; i++) {
    assert.equal(Object.getPrototypeOf(model.blob[i]), Blob.prototype);
  }
  assert.equal(model.blob.length, authored.blob.length);
  const blob = await Promise.all(model.blob.map((value, i) => observeBlob(value, authored.blob[i])));
  assert.equal(Object.getPrototypeOf(model.form), FormData.prototype);
  const received = [...model.form.entries()];
  const sent = [...authored.form.entries()];
  assert.equal(received.length, sent.length);
  const entries = [];
  for (const [i, [key, value]] of received.entries()) {
    const [sentKey, sentValue] = sent[i];
    assert.equal(key, sentKey);
    if (typeof sentValue === 'string') {
      assert.equal(value, sentValue);
      entries.push({ key, string: value });
    } else {
      assert.equal(Object.getPrototypeOf(value), File.prototype);
      const content = await observeBlob(value, sentValue);
      assert.equal(value.name, 'blob');
      assert(value.lastModified >= clock[0] && value.lastModified <= clock[1]);
      entries.push({ key, file: content, authoredName: sentValue.name,
        authoredLastModified: sentValue.lastModified, name: value.name,
        lastModified: value.lastModified });
    }
  }
  return { blob, entries };
}

const terminalBytes = Buffer.from([10, 44, 255, 7]);
if (action === 'capture') {
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const terminal = fixtureName.startsWith('eof-');
  const input = terminal ? new ReadableStream({
    type: 'bytes',
    start(controller) {
      controller.enqueue(Uint8Array.from(terminalBytes));
      controller.close();
    },
  }) : fixtures(fixtureName);
  const names = terminal ? [] : Object.keys(input);
  const settle = {};
  const model = Object.fromEntries(names.map(name => [name, new Promise(resolve => { settle[name] = resolve; })]));
  const stream = new PassThrough();
  let chunks = [];
  stream.on('data', bytes => chunks.push(bytes));
  const take = () => {
    const phase = Buffer.concat(chunks).toString('base64');
    chunks = [];
    assert(phase.length);
    return phase;
  };
  const started = terminal ? null : once(stream, 'data');
  const ended = once(stream, 'end');
  renderToPipeableStream(terminal ? { stream: input } : model, {}, { onError(error) { throw error; } }).pipe(stream);
  if (terminal) {
    await ended;
    process.stdout.write(JSON.stringify({ phases: [take()], bundles: bundles() }));
    process.exit(0);
  }
  await started;
  await setImmediate();
  const phases = [take()];
  const complete = once(stream, 'data');
  settle[first](input[first]);
  await complete;
  await setImmediate();
  phases.push(take());
  const second = names.find(name => name !== first);
  settle[second](input[second]);
  await ended;
  phases.push(take());
  process.stdout.write(JSON.stringify({ phases, bundles: bundles() }));
} else {
  assert.equal(action, undefined);
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };
  function capture(name, first) {
    const child = spawnSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), target, 'capture', name, first],
    { encoding: 'utf8', timeout: 10000 });
    assert.equal(child.status, 0, child.error?.message ?? child.stderr);
    const report = JSON.parse(child.stdout);
    const phases = report.phases.map(bytes => Buffer.from(bytes, 'base64'));
    return { report: { ...report, sha256: sha256(Buffer.concat(phases)) }, phases };
  }

  const constructors = [];
  for (const name of ['base', 'byte', 'order', 'type', 'metadata']) {
    for (const first of ['blob', 'form']) {
      const { report, phases } = capture(name, first);
      const schedules = [];
      for (const schedule of ['live', 'fragmented', 'retained']) {
        const clock = [Date.now()];
        const stream = new PassThrough();
        const root = createFromNodeStream(stream, manifest);
        const values = {};
        const demand = async () => {
          const model = await root;
          return { pending: Promise.all(['blob', 'form'].map(async key => {
            values[key] = await model[key];
          })) };
        };
        let reading;
        if (schedule === 'retained') {
          stream.end(Buffer.concat(phases));
        } else {
          reading = demand();
          for (const [i, phase] of phases.entries()) {
            if (schedule === 'fragmented') {
              // Split headers as well as payloads without changing the byte word.
              for (let j = 0; j < phase.length;) {
                const k = j + (j < 64 ? 1 : 997);
                stream.write(phase.subarray(j, k));
                j = k;
              }
            } else stream.write(phase);
            await setImmediate();
            assert.equal(Object.keys(values).length, i);
            if (i === 1) assert.deepEqual(Object.keys(values), [first]);
          }
          stream.end();
        }
        await (await (reading ?? demand())).pending;
        clock.push(Date.now());
        schedules.push({ schedule, clock, observation: await observe(values, fixtures(name), clock) });
      }
      constructors.push({ name, first, ...report, schedules });
    }
  }

  const terminal = [];
  const { report, phases: [wire] } = capture('eof-stream', '');
  // Locate the one byte operation in the complete successful capture.
  const boundary = /(?:^|\n)([0-9a-f]+):b([0-9a-f]+),/.exec(wire.toString('latin1'));
  assert(boundary);
  const start = boundary.index + boundary[0].length;
  const end = start + Number.parseInt(boundary[2], 16);
  assert.deepEqual(wire.subarray(start, end), terminalBytes);
  assert(wire.subarray(end).toString('ascii').startsWith(boundary[1] + ':C'));
  for (const delivery of ['whole', 'complete-row', 'incomplete-row']) {
    for (const demand of ['early', 'late']) {
      const stream = new PassThrough();
      const root = createFromNodeStream(stream, manifest);
      const closed = new Promise(resolve => stream.once('close', resolve));
      const observations = [];
      const read = async () => {
        try {
          const { stream: value } = await root;
          const reader = value.getReader();
          for (;;) {
            const { done, value: bytes } = await reader.read();
            if (done) {
              observations.push({ done });
              return;
            }
            observations.push({ bytes: Buffer.from(bytes).toString('hex') });
          }
        } catch (error) {
          observations.push({ error: error.message });
        }
      };
      // The prefix includes the byte row header, but none of its payload.
      stream.write(wire.subarray(0, start));
      const reading = demand === 'early' ? read() : null;
      await setImmediate();
      assert.deepEqual(observations, []);
      const deliveredThrough = delivery === 'incomplete-row' ? end - 1 : end;
    const delivered = wire.subarray(start, deliveredThrough);
    if (delivery === 'whole') {
        stream.end(wire.subarray(start));
      } else {
        // Simulate a dropped connection by stopping at a transport boundary.
        // Forward the genuine captured prefix without rewriting any byte.
        // Node's pooled buffers cannot be transferred into a byte stream.
        stream.write(Buffer.from(Uint8Array.from(delivered).buffer));
        await setImmediate();
        if (demand === 'early') {
          assert.deepEqual(observations, [{ bytes: delivered.toString('hex') }]);
        }
        stream.end();
      }
      await closed;
      await (reading ?? read());
      const bytes = { bytes: terminalBytes.toString('hex') };
      const error = { error: 'Connection closed.' };
      assert.deepEqual(observations, delivery === 'whole' ? [bytes, { done: true }]
        : demand === 'early' ? [{ bytes: delivered.toString('hex') }, error] : [error]);
      terminal.push({ delivery, demand, deliveredThrough: delivery === 'whole' ? wire.length : deliveredThrough, observations });
    }
  }
  process.stdout.write(JSON.stringify({ target, version: React.version, mode,
    node: process.version, bundles: bundles(), constructors,
    terminal: { ...report, start, end, schedules: terminal } }) + '\n');
}
