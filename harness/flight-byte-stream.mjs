import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';

const [target, producer] = process.argv.slice(2);
const mode = process.env.NODE_ENV;
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(mode));
const pin = 'f732f2ad70f3334c7631b4cf7da413b0471521ea';
const source = new URL('../.react/source/', import.meta.url);
const build = new URL('build/node_modules/', source);
const load = createRequire(target === 'pin' ? build : import.meta.url);
const versions = Object.fromEntries(['react', 'react-dom', 'react-server-dom-webpack'].map(
  pkg => [pkg, load(pkg + '/package.json').version],
));
const first = [0x91, 0x00, 0x0a, 0xfe];
const second = [0x85, 0x2c, 0x3a, 0xf1];
const bytes = first.concat(second);
const digest = 'byte-stream-authored-error';
const sha = data => createHash('sha256').update(data).digest('hex');
function artifacts(side) {
  const entries = Object.keys(load.cache).filter(path =>
    /\/cjs\/(react|react-dom|react-server-dom-webpack)[^/]*\.(development|production)\.js$/.test(path)
  ).map(path => {
    if (target === 'pin') assert(path.startsWith(fileURLToPath(build)), path);
    assert(path.endsWith('.' + mode + '.js'), path);
    return [path.split('/').at(-1), sha(readFileSync(path))];
  });
  const hashes = Object.fromEntries(entries);
  assert(Object.hasOwn(hashes, 'react-server-dom-webpack-' + side + '.node.' + mode + '.js'));
  return hashes;
}

if (producer) {
  const chunks = [first, second];
  const fault = new Error('Authored byte producer stopped');
  const sequence = new ReadableStream({
    type: producer === 'object' ? undefined : 'bytes',
    pull(controller) {
      if (chunks.length) controller.enqueue(Uint8Array.from(chunks.shift()));
      else if (producer === 'error') controller.error(fault);
      else controller.close();
    },
  });
  load('react-server-dom-webpack/server.node').renderToPipeableStream({ sequence }, {}, {
    onError(error) {
      assert.equal(error, fault);
      return digest;
    },
  }).pipe(process.stdout);
  process.stderr.write(JSON.stringify(artifacts('server')));
} else {
  if (target === 'pin') {
    for (const path of ['../react.sha', '../.react/built.sha', '../.react/flight.sha']) {
      assert.equal(readFileSync(new URL(path, import.meta.url), 'utf8').trim(), pin);
    }
    assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: source, encoding: 'utf8' }).trim(), pin);
  } else {
    assert.deepEqual(Object.values(versions), ['19.3.1', '19.3.1', '19.3.1']);
  }

  const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
  const deadline = setTimeout(() => {
    console.error('byte-stream conformance deadline exceeded');
    process.exit(1);
  }, 15_000);

  // Every write has its own transferable backing storage. Keep the captured
  // producer bytes intact for the next replay.
  function replay(wire) {
    const input = new PassThrough();
    const ended = once(input, 'end');
    const root = createFromNodeStream(input, manifest);
    return {
      root, input, ended,
      write(from, to) {
        if (from === to) return;
        const slab = Buffer.alloc(to - from);
        wire.copy(slab, 0, from, to);
        input.write(slab);
      },
    };
  }

  function insidePayload(wire) {
    const start = wire.indexOf(Buffer.from(first));
    assert(start > 0);
    assert.equal(wire.lastIndexOf(Buffer.from(first)), start);
    if (target === 'pin') assert.match(wire.subarray(0, start).toString('latin1'), /[0-9a-f]+:b4,$/);
    return start + 2;
  }

  const report = (scenario, wire, server, observed) => console.log(JSON.stringify({
    scenario, target, mode, pin: target === 'pin' ? pin : null, node: process.version, versions,
    wireBytes: wire.length, wireSHA256: sha(wire), artifacts: { ...server, ...artifacts('client') }, observed,
  }));
  function capture(scenario) {
    const captured = spawnSync(process.execPath, [
      '--conditions=react-server', fileURLToPath(import.meta.url), target, scenario,
    ], { timeout: 10_000, stdio: ['ignore', 'pipe', 'pipe'] });
    assert.ifError(captured.error);
    assert.equal(captured.status, 0, captured.stderr.toString());
    return [captured.stdout, JSON.parse(captured.stderr)];
  }

  {
    const [wire, server] = capture('bytes');
    const cut = insidePayload(wire);
    const lengths = {};
    for (const partition of ['joined', 'split', 'single-byte']) {
      const feed = replay(wire);
      if (partition === 'split') {
        feed.write(0, cut);
        feed.write(cut, wire.length);
      } else if (partition === 'single-byte') {
        for (let i = 0; i < wire.length; i++) feed.write(i, i + 1);
      } else feed.write(0, wire.length);
      feed.input.end();
      const { sequence } = await feed.root;
      await feed.ended;
      const reader = sequence.getReader();
      const chunks = [];
      for (;;) {
        const result = await reader.read();
        if (result.done) break;
        chunks.push(Array.from(result.value));
      }
      assert.deepEqual(chunks.flat(), bytes);
      lengths[partition] = chunks.map(chunk => chunk.length);
    }
    assert.deepEqual(lengths.joined, [4, 4]);
    if (target === 'pin') assert.deepEqual(lengths.split, [2, 2, 4]);
    report('default-partitions', wire, server, lengths);

    for (const cutAt of [cut, wire.length]) {
      const feed = replay(wire);
      feed.write(0, cutAt);
      feed.write(cutAt, wire.length);
      feed.input.end();
      const { sequence } = await feed.root;
      await feed.ended;
      const reader = sequence.getReader({ mode: 'byob' });
      const view = new Uint8Array(new ArrayBuffer(8), 2, 5);
      const across = await reader.read(view, { min: 5 });
      assert.equal(across.done, false);
      assert.equal(across.value.byteOffset, 2);
      assert.deepEqual(Array.from(across.value), bytes.slice(0, 5));
      const rest = await reader.read(new Uint8Array(5));
      assert.equal(rest.done, false);
      assert.deepEqual(Array.from(rest.value), bytes.slice(5));
      for (let i = 0; i < 2; i++) {
        const end = await reader.read(new Uint8Array(1));
        assert.equal(end.done, true);
        assert.equal(end.value.byteLength, 0);
      }
      report(cutAt === cut ? 'byob-split' : 'byob-joined', wire, server, [5, 3, 0, 0]);
    }

    if (target === 'pin') {
      const feed = replay(wire);
      feed.write(0, cut);
      const { sequence } = await feed.root;
      const reader = sequence.getReader({ mode: 'byob' });
      // The second half of the first row is not yet available to the decoder.
      const partial = await reader.read(new Uint8Array(5));
      assert.equal(partial.done, false);
      assert.deepEqual(Array.from(partial.value), first.slice(0, 2));
      const waiting = reader.read(new Uint8Array(5), { min: 5 });
      feed.write(cut, wire.length);
      const across = await waiting;
      assert.equal(across.done, false);
      assert.deepEqual(Array.from(across.value), bytes.slice(2, 7));
      const last = await reader.read(new Uint8Array(1));
      assert.equal(last.done, false);
      assert.deepEqual(Array.from(last.value), [bytes[7]]);
      assert.equal((await reader.read(new Uint8Array(1))).done, true);
      assert(!feed.input.readableEnded);
      feed.input.end();
      await feed.ended;
      report('byob-before-row-complete', wire, server, [2, 5, 1, 0]);
    }
  }

  for (const scenario of ['object', 'error']) {
    const [wire, server] = capture(scenario);
    const feed = replay(wire);
    feed.write(0, wire.length);
    feed.input.end();
    const { sequence } = await feed.root;
    await feed.ended;
    if (scenario === 'object') {
      assert.throws(() => sequence.getReader({ mode: 'byob' }), TypeError);
      const reader = sequence.getReader();
      for (const expected of [first, second]) {
        const result = await reader.read();
        assert.equal(result.done, false);
        assert.deepEqual(result.value, Uint8Array.from(expected));
      }
      assert.deepEqual(await reader.read(), { done: true, value: undefined });
    } else {
      const reader = sequence.getReader({ mode: 'byob' });
      for (let i = 0; i < 2; i++) {
        await assert.rejects(reader.read(new Uint8Array(4)), { digest });
      }
    }
    report(scenario, wire, server, scenario === 'object' ? [4, 4, 0] : ['error', 'error']);
    if (scenario === 'error') {
      // Hold back only the suffix after the final authored byte payload.
      const start = wire.indexOf(Buffer.from(second), insidePayload(wire));
      assert(start > 0);
      assert.equal(wire.lastIndexOf(Buffer.from(second)), start);
      const cut = start + second.length;
      assert(cut < wire.length);
      const live = replay(wire);
      live.write(0, cut);
      const { sequence: liveSequence } = await live.root;
      const reader = liveSequence.getReader({ mode: 'byob' });
      const prefix = await reader.read(new Uint8Array(4));
      assert.equal(prefix.done, false);
      assert.deepEqual(Array.from(prefix.value), first);
      const pending = assert.rejects(reader.read(new Uint8Array(5), { min: 5 }), { digest });
      live.write(cut, wire.length);
      await pending;
      assert(!live.input.readableEnded);
      live.input.end();
      await live.ended;
      assert.deepEqual(Array.from(prefix.value), first);
      report('byob-pending-error', wire, server, [4, 'error']);
    }
  }
  clearTimeout(deadline);
}
