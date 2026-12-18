import assert from 'node:assert/strict';
import {PassThrough, Writable} from 'node:stream';
import {finished} from 'node:stream/promises';
import {setImmediate} from 'node:timers/promises';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {loadPinnedFlight, rows} from './shared/production-replay.mjs';

const [source, artifacts = '.react', releaseManifest] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['production', 'development'].includes(process.env.NODE_ENV));
const require = createRequire(releaseManifest ?? new URL('../../harness/package.json', import.meta.url));
if (source === 'release') {
  for (const pkg of ['react', 'react-dom', 'react-server-dom-webpack']) {
    assert.equal(require(pkg + '/package.json').version, '19.3.1', pkg);
  }
}
const loading = source === 'release' ? {
  ...require('react-server-dom-webpack/server.node'),
  ...require('react-server-dom-webpack/client.node'),
  manifest: {moduleMap: {}, serverModuleMap: null, moduleLoading: null},
} : loadPinnedFlight(artifacts);
const {renderToPipeableStream, createFromNodeStream, manifest} = loading;
const done = stream => finished(stream, {signal: AbortSignal.timeout(3000)});
const decode = () => {
  const stream = new PassThrough();
  const ended = done(stream);
  const root = createFromNodeStream(stream, manifest);
  return { stream, root, ended };
};
async function capture(value, late = false, pressure = false) {
  const chunks = [];
  const output = new Writable({
    highWaterMark: pressure ? 1024 : 65536,
    write(chunk, encoding, callback) {
      chunks.push(Buffer.from(chunk));
      setImmediate().then(callback);
    }
  });
  const completed = done(output);
  const request = renderToPipeableStream(value, {}, {onError: () => 'fixed-digest'});
  if (late) await setImmediate();
  request.pipe(output);
  await completed;
  return Buffer.concat(chunks);
}
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const calls = (root, a, b) => {
  const A = root.sequence[Symbol.asyncIterator]();
  const B = root.sequence[Symbol.asyncIterator]();
  return [() => collect(A, a), () => collect(B, b)];
};
const collect = (reader, n) => Promise.all(Array.from({length:n}, () =>
  Promise.resolve(reader.next()).then(result => [
    result.done, result.value === '€'.repeat(1360) ? 1360 : result.value,
  ], reason => ['reject', reason.digest])));
const author = items => ({
  sequence: {
    async *[Symbol.asyncIterator]() {
      yield* items;
      throw new Error('fixed failure');
    },
  },
});
let prior = {};
if (process.env.NODE_ENV === "production") {
  const repeatable = await capture(author([1]));
  const repeatableRows = rows(repeatable);
  const r64 = [];
  for (const early of [true, false]) {
    const {stream, root, ended} = decode();
    if (early) {
      for (const row of repeatableRows.slice(0, 2)) stream.write(row.bytes);
      const [a, b] = calls(await root, 3, 2);
      const p = a();
      stream.end(Buffer.concat(repeatableRows.slice(2).map(row => row.bytes)));
      await ended;
      r64.push([await p, await b()]);
    } else {
      stream.end(repeatable);
      await ended;
      const [a, b] = calls(await root, 3, 2);
      r64.push([await a(), await b()]);
    }
  }
  const r65 = [];
  for (const late of [false, true]) {
    const wire = await capture(author(['€'.repeat(1360), null]), late, true);
    const {stream, root, ended} = decode();
    stream.end(wire);
    await ended;
    const [a, b] = calls(await root, 2, 1);
    r65.push({outcomes:[await a(), await b()], bytes:wire.length, sha:hash(wire)});
  }
  const blob = () => new Blob([Buffer.from([1, 58]), Buffer.from([2, 44])], {type:'application/octet-stream'});
  const a = blob();
  const form = new FormData();
  form.append('dup', 'α');
  form.append('other', '');
  form.append('dup', new File([Buffer.from([4, 10]), Buffer.from([5])], 'authored.txt', {type:'text/plain',lastModified:123}));
  form.append('dup', 'ω');
  const wire = await capture([a,a,blob(),form,form]);
  const r96 = [];
  for (const early of [true, false]) {
    const {stream, root, ended} = decode();
    const pending = early ? Promise.resolve(root) : null;
    if (pending) await Promise.resolve();
    stream.end(wire);
    await ended;
    const value = await (pending ?? root);
    for (const blob of [value[0], value[2]]) {
      assert.equal(blob.type, 'application/octet-stream');
      assert.deepEqual(Buffer.from(await blob.arrayBuffer()), Buffer.from([1, 58, 2, 44]));
    }
    const entries = [...value[3].entries()];
    assert.deepEqual(entries.map(([key, entry]) => [key, typeof entry === 'string' ? entry : entry.type]),
      [['dup', 'α'], ['other', ''], ['dup', 'text/plain'], ['dup', 'ω']]);
    assert.deepEqual(Buffer.from(await entries[2][1].arrayBuffer()), Buffer.from([4, 10, 5]));
    r96.push(value.map((v, n) => v === null ? 'null' : value.indexOf(v) !== n ? value.indexOf(v) : v.constructor.name));
  }
  const reject = ['reject', 'fixed-digest'];
  assert.deepEqual(r64, [
    [[[false, 1], reject, reject], [[false, 1], reject]],
    [[[false, 1], reject, [true, undefined]], [[false, 1], reject]],
  ]);
  assert.deepEqual(r65.map(({outcomes}) => outcomes), [
    [[[false, 1360], [false, null]], [[false, 1360]]],
    [[[false, 1360], reject], [[false, 1360]]],
  ]);
  assert.deepEqual(r96, [['Blob', 'null', 'Blob', 'FormData', 'null'], ['Blob', 0, 'Blob', 'FormData', 3]]);
  assert.equal(wire.length, 243);
  assert.equal(hash(wire), '8a392bf3b0add8abe3495008a00998db4673de4d855916f72cd37e660bfbc62a');
  prior = {r64, r65, r96, nativeWire: {bytes: wire.length, sha: hash(wire)}};
}
const strings = {
  'short-lone': '\ud800',
  'large-lone': 'a'.repeat(1024) + '\ud800',
  'large-pair': 'a'.repeat(1024) + '🍐',
  'large-ascii': 'a'.repeat(1024),
};
const stringObservations = [];
for (const [name, authored] of Object.entries(strings)) {
  const bytes = await capture([authored]);
  const {stream, root, ended} = decode();
  stream.end(bytes);
  await ended;
  const [text] = await root;
  const losesSurrogate = name === 'large-lone' && source === 'release';
  const expected = losesSurrogate ? authored.slice(0, -1) + '\ufffd' : authored;
  assert.equal(text, expected);
  const route = /(?:^|\n)[0-9a-f]+:T[0-9a-f]+,/.test(bytes.toString()) ? 'text' : 'json';
  const expectedRoute = authored.length >= 1024 && (authored.isWellFormed() || losesSurrogate) ? 'text' : 'json';
  assert.equal(route, expectedRoute);
  stringObservations.push({name, route, preserves: text === authored, lastUnit: text.charCodeAt(text.length - 1)});
}
console.log(JSON.stringify({...prior, strings: stringObservations}));
