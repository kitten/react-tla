import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';
import { setImmediate as turn } from 'node:timers/promises';
import {
  checkTerminalBuild,
  flightVersions,
  sha256,
  terminalBundleHashes,
} from '../../../../src/flight/shared/node-artifacts.mjs';
const target = process.argv[2],
  mode = process.env.NODE_ENV;
assert(['pin', 'release'].includes(target));
const pin = 'bd1b10d8245dafb4aa78bd459ea546464fd0faa0';
const source = new URL('../../../../.react/source/', import.meta.url),
  build = new URL('build/node_modules/', source),
  load = createRequire(
    target === 'pin' ? build : new URL('../../../../harness/flight/flight-byte-stream.mjs', import.meta.url),
  );
const versions = flightVersions(load, ['react', 'react-dom', 'react-server-dom-webpack']);
checkTerminalBuild(target, versions, source, pin);
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const captured = spawnSync(
  process.execPath,
  ['--conditions=react-server', 'harness/flight/flight-byte-stream.mjs', target, 'error'],
  { timeout: 10000 },
);
assert.equal(captured.status, 0, captured.stderr.toString());
const wire = captured.stdout,
  server = JSON.parse(captured.stderr),
  client = terminalBundleHashes(load, target, build, mode);
const bytes = [0x91, 0, 10, 0xfe, 0x85, 0x2c, 0x3a, 0xf1],
  start = wire.indexOf(Buffer.from(bytes.slice(0, 4))),
  second = wire.indexOf(Buffer.from(bytes.slice(4)));
assert(start > 0 && second > start + 4);
const end = wire.length;
console.log(
  JSON.stringify({
    target,
    mode,
    pin,
    versions,
    wire: sha256(wire),
    server,
    client,
    node: process.version,
    start,
    second,
    end,
  }),
);
const timer = setTimeout(() => {
  console.error('deadline');
  process.exit(1);
}, 10000);
for (const kind of ['default', 'byob'])
  for (const [name, points, wait] of [
    ['joined', [end], false],
    ['row', [start + 4, end], false],
    ['partial', [start + 2, end], false],
    ['partial-wait', [start + 2, end], true],
    ['drained', [start + 4, second + 4, end], true],
  ]) {
    const input = new PassThrough(),
      root = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: null, moduleLoading: null });
    let a = 0;
    const write = b => {
      const slab = Buffer.alloc(b - a);
      wire.copy(slab, 0, a, b);
      a = b;
      input.write(slab);
    };
    write(start);
    const { sequence } = await root;
    const capability = sequence.getReader({ mode: 'byob' });
    capability.closed.catch(() => {});
    capability.releaseLock();
    const reader = sequence.getReader(kind === 'byob' ? { mode: 'byob' } : undefined);
    const closed = reader.closed.then(
      () => assert.fail('closed successfully'),
      e => e,
    );
    const read = () => (kind === 'byob' ? reader.read(new Uint8Array(4), { min: 1 }) : reader.read());
    const obs = [];
    const fulfilled = [];
    const drained = (async () => {
      for (let i = 0; i < 10; i++) {
        let result;
        try {
          result = await read();
        } catch (e) {
          assert.equal(e.digest, 'byte-stream-authored-error');
          obs.push({ reject: e.digest });
          return e;
        }
        assert(!result.done && result.value instanceof Uint8Array);
        fulfilled.push(...result.value);
        obs.push({ done: result.done, value: [...result.value], type: result.value.constructor.name });
      }
      assert.fail('missing rejection');
    })();
    for (const p of points) {
      write(p);
      if (wait && p !== end) await turn();
    }
    const error = await drained;
    assert.equal(await closed, error);
    await assert.rejects(read(), e => e === error);
    const expected = { joined: 4, row: 4, partial: 2, 'partial-wait': 4, drained: 8 };
    assert.deepEqual(fulfilled, bytes.slice(0, expected[name]));
    console.log(
      JSON.stringify({
        kind,
        name,
        points,
        wait,
        capability: 'byob',
        fulfilled: fulfilled.length,
        obs,
        closed: error.digest,
        repeated: error.digest,
      }),
    );
    input.end();
    await turn();
  }
clearTimeout(timer);
