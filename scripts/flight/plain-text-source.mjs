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
import { profiles } from '../flight-plain-text-profiles.mjs';

requireFlightRunner(import.meta.url);

const [arg] = process.argv.slice(2);
assert(arg, 'usage: pnpm flight plain-text-source --mode production -- <pinned .react directory>');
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
    if (size >= profile.root.length) rootWritten.resolve();
  });
  if (mode === 'settled') settle(profile.text);
  const request = renderToPipeableStream(profile.author(promise), {}, {
    onError(error) { sink.destroy(error); },
  });
  if (mode === 'late') {
    settle(profile.text);
    await setImmediate();
  }
  request.pipe(sink);
  if (mode === 'early') {
    await Promise.race([rootWritten.promise, end]);
    assert.deepEqual(Buffer.concat(chunks), profile.root, 'root precedes held result');
    assert(!sink.writableEnded, 'cannot close with a held result');
    settle(profile.text);
  }
  await end;
  const word = Buffer.concat(chunks);
  checkWord(profile, word);
  return word;
}

function checkWord(profile, word) {
  // JSON model at the owned task ID is mandatory even when direct T would
  // return the same string. Compare the entire wire, with no rows filtered.
  assert.deepEqual(word, Buffer.concat(profile.rows), profile.name + ' exact owned wire');
}

function checkText(actual, expected) {
  assert.equal(actual, expected, 'authored UTF-16 code units');
}

async function read(profile, word, ends, rootTiming, resultTiming = 'early') {
  const [input, end] = stream();
  const root = createFromNodeStream(input, manifest);
  let offset = 0;
  let rootCalls = 0;
  let resultCalls = 0;
  let resultHandle;
  const rootEnd = profile.promise ? profile.root.length : word.length;
  const reject = error => { throw error; };
  const resultDemand = () => resultHandle.then(value => {
    resultCalls++;
    assert.equal(offset, word.length, 'the definition cannot grant the result');
    checkText(value, profile.text);
  }, reject);
  const rootDemand = () => root.then(value => {
    rootCalls++;
    assert(offset >= rootEnd, 'the root model is incomplete');
    if (!profile.promise) {
      checkText(value, profile.text);
      return;
    }
    assert.equal(Object.getPrototypeOf(value), Object.prototype);
    assert.deepEqual(Reflect.ownKeys(value), ['result']);
    resultHandle = value.result;
    assert.equal(typeof resultHandle.then, 'function');
    if (resultTiming === 'early') resultDemand();
  }, reject);
  if (rootTiming === 'early') rootDemand();
  for (const next of ends) {
    const start = offset;
    offset = next;
    input.write(word.subarray(start, next));
    // The flowing PassThrough dispatches each written slice synchronously.
    assert.equal(rootCalls, Number(rootTiming === 'early' && offset >= rootEnd));
    assert.equal(resultCalls, Number(profile.promise && rootTiming === 'early'
      && resultTiming === 'early' && offset === word.length));
  }
  input.end();
  await end;
  if (rootTiming === 'late') rootDemand();
  if (profile.promise && resultTiming === 'late') resultDemand();
  assert.equal(rootCalls, 1);
  assert.equal(resultCalls, Number(profile.promise));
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
  await replay(profile, await produce(profile, 'late'), [word.length], 'early');
  if (profile.promise) {
    await replay(profile, word, bytewise, 'early', 'late');
    await replay(profile, await produce(profile, 'settled'), bytewise, 'late', 'late');
  }
  console.log(profile.name, profile.rows.filter(row => row.length).map(row => row.length).join('+'));
}

const { text, rows } = profiles.at(-1);
const direct = Buffer.concat([rows[0], Buffer.from(rows[1]).fill('1', 0, 1)]);
assert.throws(() => checkWord(profiles.at(-1), direct), assert.AssertionError);
assert.throws(() => checkWord(profiles.at(-1), Buffer.concat([rows[0], rows[2], rows[1]])), assert.AssertionError);
assert.throws(() => checkText(text.normalize('NFD'), text), assert.AssertionError);

for (const file of [serverFile, clientFile]) {
  console.log(file.split('/').at(-1), createHash('sha256').update(readFileSync(file)).digest('hex'));
}
console.log(profiles.length + ' fixed authors, ' + replays + ' decoded replays, 3 oracle controls');
