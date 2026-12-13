import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setTimeout } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { loadProductionFlight, rows } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const [target, location, childProfile] = process.argv.slice(2);
assert(['pin', 'release'].includes(target) && location);
const load = createRequire(resolve(location, 'harness/package.json'));
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
const pin = target === 'pin' ? loadProductionFlight(location) : null;

function author(profile) {
  const blobs = Array.from({ length: 2 }, () =>
    new Blob([Buffer.from([1, 58]), Buffer.from([2, 44])], { type: 'application/octet-stream' }));
  const form = new FormData();
  const changed = profile === 'metadata';
  form.append('dup', 'α');
  form.append('other', '');
  form.append('dup', new File([Buffer.from([4, 10]), Buffer.from([5])],
    changed ? 'other.txt' : 'authored.txt', { type: 'text/plain', lastModified: changed ? 456 : 123 }));
  form.append('dup', 'ω');
  return profile === 'shared' ? [blobs[0], blobs[0], blobs[1], form, form] : [...blobs, form];
}

async function capture(render, input) {
  const output = new PassThrough();
  const closed = finished(output, { signal: AbortSignal.timeout(3000) });
  const chunks = [];
  output.on('data', chunk => chunks.push(chunk));
  render(input, {}, { onError(error) { output.destroy(error); } }).pipe(output);
  await closed;
  return Buffer.concat(chunks);
}

if (target === 'release') {
  for (const pkg of ['react', 'react-dom', 'react-server-dom-webpack']) {
    assert.equal(load(pkg + '/package.json').version, '19.3.1');
  }
}
if (childProfile) {
  assert.equal(target, 'release');
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  process.stdout.write(await capture(renderToPipeableStream, author(childProfile)));
} else {
  await check();
}

async function observe(result) {
  assert(Array.isArray(result));
  // Keep the complete alias partition and the value at every slot.
  return {
    identities: result.map(value => value === null ? null : result.indexOf(value)),
    slots: await Promise.all(result.map(async value => {
      if (value === null) return null;
      if (Object.getPrototypeOf(value) === Blob.prototype) return blob(value);
      assert.equal(Object.getPrototypeOf(value), FormData.prototype);
      const entries = await Promise.all([...value.entries()].map(async ([key, entry]) => {
        if (typeof entry === 'string') return [key, entry];
        assert.equal(Object.getPrototypeOf(entry), File.prototype);
        return [key, { ...await blob(entry), kind: 'File', name: entry.name, lastModified: entry.lastModified }];
      }));
      return { kind: 'FormData', entries };
    })),
  };
}

async function blob(value) {
  return { kind: 'Blob', type: value.type, size: value.size, bytes: [...new Uint8Array(await value.arrayBuffer())] };
}

async function consume(root, closed, stream) {
  const start = Date.now();
  const result = await new Promise((resolve, reject) => root.then(resolve, reject));
  const grantedBeforeEOF = !stream.readableEnded;
  const delivered = await observe(result);
  const window = [start, Date.now()];
  await closed;
  const value = await observe(result);
  assert.deepEqual(value, delivered, 'the retained root changed by EOF');
  return { value, window, grantedBeforeEOF };
}

async function replay(createFromNodeStream, wire, early) {
  const stream = new PassThrough();
  const closed = finished(stream, { signal: AbortSignal.timeout(3000) });
  const root = createFromNodeStream(stream, pin?.manifest ?? manifest);
  const demand = early ? consume(root, closed, stream) : undefined;
  stream.write(wire);
  await setTimeout(20);
  stream.end();
  await closed;
  const observation = await (demand ?? consume(root, closed, stream));
  assert.equal(observation.grantedBeforeEOF, early);
  return observation;
}

async function check() {
  const { createFromNodeStream } = pin ?? load('react-server-dom-webpack/client.node');
  let fresh;
  for (const profile of ['shared', 'fresh', 'metadata']) {
    const input = author(profile);
    const authored = await observe(input);
    const wire = pin ? await capture(pin.renderToPipeableStream, input) : captureRelease(profile);
    if (profile === 'shared' && pin) {
      const root = rows(wire).find(row => row.id === 0);
      const slots = JSON.parse(root.payload);
      assert.equal(slots[1], '$0:0');
      assert.equal(slots[4], '$0:3');
    }
    const early = await replay(createFromNodeStream, wire, true);
    const late = await replay(createFromNodeStream, wire, false);
    assert(early.window[1] < late.window[0]);
    for (const { value, window } of [early, late]) {
      const expected = structuredClone(authored);
      if (profile === 'shared' && value === early.value) {
        for (const alias of [1, 4]) {
          expected.identities[alias] = null;
          expected.slots[alias] = null;
        }
      }
      for (const [i, slot] of expected.slots.entries()) {
        if (slot?.kind !== 'FormData') continue;
        const file = value.slots[i].entries[2][1];
        assert(file.lastModified >= window[0] && file.lastModified <= window[1]);
        slot.entries[2][1].name = 'blob';
        slot.entries[2][1].lastModified = file.lastModified;
      }
      assert.deepEqual(value, expected);
    }
    if (profile === 'fresh') fresh = wire;
    if (profile === 'metadata' && process.env.NODE_ENV === 'production') assert.deepEqual(wire, fresh);
    console.log(JSON.stringify({ target, mode: process.env.NODE_ENV, profile,
      wireBytes: wire.length, sha256: createHash('sha256').update(wire).digest('hex'), authored, early, late }));
  }
}

function captureRelease(profile) {
  const child = spawnSync(process.execPath, ['--conditions=react-server',
    fileURLToPath(import.meta.url), target, location, profile], { timeout: 10000 });
  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr.toString());
  return child.stdout;
}
