import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { author, observe, replay } from './constructor-observations.mjs';
import { fileURLToPath } from 'node:url';
import { loadProductionFlight, rows } from '../shared/production-replay.mjs';

const [target, location, childProfile] = process.argv.slice(2);
assert(['pin', 'release'].includes(target) && location);
const load = createRequire(resolve(location, 'harness/package.json'));
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
const pin = target === 'pin' ? loadProductionFlight(location) : null;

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
    const early = await replay(createFromNodeStream, pin?.manifest ?? manifest, wire, true);
    const late = await replay(createFromNodeStream, pin?.manifest ?? manifest, wire, false);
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
