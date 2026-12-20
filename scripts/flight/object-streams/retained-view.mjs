// R-100. One ordinary byte, one stream byte. The server and client run in
// separate processes so the producer cannot transfer a decoder allocation.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PassThrough } from 'node:stream';
import { checkTerminalBuild, flightVersions, terminalBundleHashes } from '../../../src/flight/shared/node-artifacts.mjs';

const [target, role, location] = process.argv.slice(2);
const mode = process.env.NODE_ENV;
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(mode));
const source = target === 'pin' && location
  ? new URL('source/', pathToFileURL(location + '/')) : new URL('../../../.react/source/', import.meta.url);
const build = new URL('build/node_modules/', source);
const manifest = new URL('../../../harness/package.json', import.meta.url);
const release = () => {
  if (location) return createRequire(location);
  const local = createRequire(manifest);
  try {
    local.resolve('react-server-dom-webpack/package.json');
    return local;
  } catch {
    return createRequire(resolve('package.json'));
  }
};
const load = target === 'pin' ? createRequire(build) : release();
const pin = 'bd1b10d8245dafb4aa78bd459ea546464fd0faa0';
let versions;
try {
  versions = flightVersions(load, ['react', 'react-dom', 'react-server-dom-webpack']);
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
  throw new Error(target === 'pin' ? 'R-100 requires the prepared React and Flight builds.'
    : 'R-100 requires react, react-dom and react-server-dom-webpack 19.3.1 in the consumer project.');
}
checkTerminalBuild(target, versions, source, pin);
const verify = side =>
  assert(
    Object.hasOwn(
      terminalBundleHashes(load, target, build, mode),
      'react-server-dom-webpack-' + side + '.node.' + mode + '.js',
    ),
  );

if (role === 'server') {
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  verify('server');
  const stream = new ReadableStream({
    type: 'bytes',
    start(c) {
      c.enqueue(Uint8Array.of(66));
      c.close();
    },
  });
  renderToPipeableStream([Uint8Array.of(65), stream], {}).pipe(process.stdout);
} else {
  const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
  verify('client');
  const capture = spawnSync(process.execPath, [
    '--conditions=react-server',
    import.meta.filename,
    target,
    'server',
    ...(location ? [location] : []),
  ]);
  assert.equal(capture.status, 0, capture.stderr.toString());
  const wire = capture.stdout;
  const body = '1:o1,A2:r\n0:["$1","$2"]\n2:b1,B2:C\n';
  const prefix = wire.length - body.length;
  assert.equal(wire.toString('latin1', prefix), body);
  if (mode === 'development') assert.match(wire.toString('latin1', 0, prefix), /^:N[0-9.]+\n$/);
  else assert.equal(prefix, 0);
  const boundary = prefix + body.indexOf('2:C');
  function chunks(cut) {
    return [wire.subarray(0, cut), wire.subarray(cut)]
      .filter(piece => piece.length)
      .map(piece => {
        const data = Buffer.alloc(piece.length);
        piece.copy(data);
        return data;
      });
  }
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
  const samples = [];
  async function replay(cut, copy = false) {
    const input = new PassThrough();
    const root = createFromNodeStream(input, manifest);
    const delivered = chunks(cut);
    const backing = delivered[0].buffer;
    for (const data of delivered) input.write(data);
    input.end();
    const [view, stream] = await root;
    const reader = stream.getReader();
    assert.deepEqual([...(await reader.read()).value], [66]);
    assert.deepEqual(await reader.read(), { done: true, value: undefined });
    await reader.closed;
    assert(view instanceof Uint8Array);
    if (Math.abs(cut - boundary) <= 1) {
      samples.push({ cut: cut - prefix, copy, retained: view.buffer.detached ? [] : [...view], detached: view.buffer.detached });
    }
    if (cut === boundary) assert.equal(view.buffer, backing);
    if (cut === boundary && !copy) {
      assert.equal(view.buffer.detached, true);
      assert.equal(view.length, 0);
    } else assert.deepEqual([...view], [65]);
  }
  // Public observations first, without intercepting either stream.
  for (let cut = 0; cut <= wire.length; cut++) await replay(cut);

  const [first] = chunks(boundary);
  const passthrough = new PassThrough();
  let observed;
  passthrough.on('data', data => {
    observed = data;
  });
  passthrough.end(first);
  assert.equal(observed, first);
  assert.equal(first.buffer.detached, false);

  // Separate diagnostic replay. Observe the actual native transfer and
  // contrast copying just the offered byte at the same call boundary.
  for (const copy of [false, true]) {
    const controller = ReadableByteStreamController.prototype;
    const enqueue = controller.enqueue;
    let calls = 0;
    controller.enqueue = function (bytes) {
      calls++;
      const allocation = bytes.buffer;
      assert.equal(bytes.byteOffset, boundary - 1);
      assert.equal(bytes.length, 1);
      assert.equal(allocation.byteLength, boundary);
      assert.equal(new Uint8Array(allocation)[prefix + 5], 65);
      const result = enqueue.call(this, copy ? Uint8Array.from(bytes) : bytes);
      assert.equal(allocation.detached, !copy);
      return result;
    };
    try {
      await replay(boundary, copy);
      assert.equal(calls, 1);
    } finally {
      controller.enqueue = enqueue;
    }
  }
  console.log(
    JSON.stringify({
      target,
      mode,
      node: process.version,
      versions,
      prefix,
      body: body.length,
      cuts: wire.length + 1,
      detachedAt: boundary,
      samples,
      copyPreserved: true,
    }),
  );
}
