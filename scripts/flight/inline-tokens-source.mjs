import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { compileFunction } from 'node:vm';
import { profiles } from '../flight-inline-token-profiles.mjs';

requireFlightRunner(import.meta.url);

const [arg] = process.argv.slice(2);
assert(arg, 'usage: pnpm flight inline-tokens-source --mode production -- <pinned .react directory>');
assert.equal(process.env.NODE_ENV, 'production');
const artifacts = resolve(arg);
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
const source = join(artifacts, 'source');
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));
const bundle = (pkg, name) => join(dirname(load.resolve(pkg + '/package.json')), 'cjs', name + '.production.js');
function serverBundle(file, imports = {}) {
  const require = createRequire(file);
  const module = { exports: {} };
  compileFunction(readFileSync(file, 'utf8'), ['exports', 'require', 'module', '__filename', '__dirname'],
    { filename: file })(module.exports, id => Object.hasOwn(imports, id) ? imports[id] : require(id),
    module, file, dirname(file));
  return module.exports;
}
const pkg = 'react-server-dom-webpack';
const serverFile = bundle(pkg, pkg + '-server.node');
const clientFile = bundle(pkg, pkg + '-client.node');
const react = serverBundle(bundle('react', 'react.react-server'));
const reactDOM = serverBundle(bundle('react-dom', 'react-dom.react-server'), { react });
const { renderToPipeableStream } = serverBundle(serverFile, { react, 'react-dom': reactDOM });
const { createFromNodeStream } = load(pkg + '/client.node');
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
const stream = () => {
  const input = new PassThrough();
  return [input, finished(input, { signal: AbortSignal.timeout(3000) })];
};

async function produce(profile, mode) {
  const { promise, resolve: settle } = Promise.withResolvers();
  const [sink, end] = stream();
  const chunks = [];
  const rootWritten = Promise.withResolvers();
  let size = 0;
  sink.on('data', bytes => {
    chunks.push(bytes);
    size += bytes.length;
    if (size >= profile.rows[0].length) rootWritten.resolve();
  });
  if (mode === 'settled') settle(undefined);
  const request = renderToPipeableStream(profile.author(promise), {}, {
    onError(error) { sink.destroy(error); },
  });
  if (mode === 'late') {
    settle(undefined);
    await setImmediate();
  }
  request.pipe(sink);
  if (mode === 'early') {
    await Promise.race([rootWritten.promise, end]);
    assert.deepEqual(Buffer.concat(chunks), profile.rows[0], 'root precedes held result');
    assert(!sink.writableEnded, 'cannot close with a held result');
    settle(undefined);
  }
  await end;
  const word = Buffer.concat(chunks);
  assert.deepEqual(word, Buffer.concat(profile.rows), profile.name + ' exact emitted word');
  return word;
}

function equal(actual, expected) {
  if (expected === null || typeof expected !== 'object') {
    assert(Object.is(actual, expected), 'primitive SameValue/code units differ');
    return;
  }
  assert.equal(Object.getPrototypeOf(actual), Object.getPrototypeOf(expected));
  assert.deepEqual(Reflect.ownKeys(actual), Reflect.ownKeys(expected), 'own-key presence or order');
  for (const key of Reflect.ownKeys(expected)) equal(actual[key], expected[key]);
}

async function read(profile, word, ends, rootTiming, resultTiming = 'early') {
  const [input, end] = stream();
  const root = createFromNodeStream(input, manifest);
  let offset = 0;
  let rootCalls = 0;
  let resultCalls = 0;
  let resultHandle;
  const reject = error => { throw error; };
  const resultDemand = () => resultHandle.then(value => {
    resultCalls++;
    assert.equal(offset, word.length, 'result cannot precede its LF');
    equal(value, undefined);
  }, reject);
  const rootDemand = () => root.then(value => {
    rootCalls++;
    assert(offset >= profile.rows[0].length, 'root cannot precede its LF');
    if (!profile.promise) {
      equal(value, profile.expected);
      return;
    }
    assert.equal(Object.getPrototypeOf(value), Object.prototype);
    assert.deepEqual(Reflect.ownKeys(value), ['text', 'future']);
    equal(value.text, profile.expected.text);
    resultHandle = value.future;
    assert.equal(typeof resultHandle.then, 'function');
    if (resultTiming === 'early') resultDemand();
  }, reject);
  if (rootTiming === 'early') rootDemand();
  for (const next of ends) {
    const start = offset;
    offset = next;
    input.write(word.subarray(start, next));
    // Node sends the data event synchronously on a flowing PassThrough.
    // The callbacks need to see the receiver's updated cut.
    if (rootTiming === 'early') {
      assert.equal(rootCalls, Number(offset >= profile.rows[0].length));
      if (profile.promise && resultTiming === 'early') assert.equal(resultCalls, Number(offset === word.length));
    }
  }
  input.end();
  await end;
  if (rootTiming === 'late') rootDemand();
  if (profile.promise && resultTiming === 'late') resultDemand();
  assert.equal(rootCalls, 1);
  assert.equal(resultCalls, Number(Boolean(profile.promise)));
}

let replays = 0;
async function replay(...args) {
  await read(...args);
  replays++;
}
for (const profile of profiles) {
  const word = await produce(profile, profile.promise ? 'early' : 'plain');
  const bytewise = Array.from({ length: word.length }, (_, i) => i + 1);
  for (let cut = 1; cut < word.length; cut++) {
    await replay(profile, word, [cut, word.length], 'early');
    await replay(profile, word, [cut, word.length], 'late', 'late');
  }
  await replay(profile, word, bytewise, 'early');
  await replay(profile, word, [word.length], 'early');
  await replay(profile, word, [word.length], 'late', 'late');
  if (profile.promise) {
    await replay(profile, word, bytewise, 'early', 'late');
    await replay(profile, await produce(profile, 'late'), [word.length], 'early');
    await replay(profile, await produce(profile, 'settled'), bytewise, 'late', 'late');
  }
}

for (const [actual, expected] of [
  [0, -0],
  [null, NaN],
  [Array(1), [undefined]],
  [{ unset: undefined }, {}],
  ['$$undefined', '$undefined'],
  [9007199254740992, 9007199254740993n],
]) assert.throws(() => equal(actual, expected), assert.AssertionError);

for (const file of [serverFile, clientFile]) {
  console.log(file.split('/').at(-1), createHash('sha256').update(readFileSync(file)).digest('hex'));
}
console.log(profiles.length + ' fixed authors, ' + replays + ' decoded replays, 6 oracle controls');
