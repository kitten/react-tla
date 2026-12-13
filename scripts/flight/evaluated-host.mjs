import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { compileFunction } from 'node:vm';

requireFlightRunner(import.meta.url);

const { JSDOM } = createRequire(new URL('../../harness/package.json', import.meta.url))('jsdom');

assert(process.argv[2], 'usage: pnpm flight evaluated-host --mode production -- <pinned .react directory>');
assert.equal(process.env.NODE_ENV, 'production');
const artifacts = resolve(process.argv[2]);
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built', 'flight', 'dom']) {
  assert.equal(readFileSync(join(artifacts, stamp + '.sha'), 'utf8').trim(), pin);
}
const source = join(artifacts, 'source');
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));

function serverBundle(pkg, name, imports = {}) {
  const file = join(dirname(load.resolve(pkg + '/package.json')), 'cjs', name + '.production.js');
  const require = createRequire(file);
  const module = { exports: {} };
  compileFunction(readFileSync(file, 'utf8'), ['exports', 'require', 'module', '__filename', '__dirname'],
    { filename: file })(module.exports, id => Object.hasOwn(imports, id) ? imports[id] : require(id),
    module, file, dirname(file));
  return module.exports;
}

const pkg = 'react-server-dom-webpack';
const react = serverBundle('react', 'react.react-server');
const reactDOM = serverBundle('react-dom', 'react-dom.react-server', { react });
const { renderToPipeableStream } = serverBundle(pkg, pkg + '-server.node', { react, 'react-dom': reactDOM });
const { createFromNodeStream } = load(pkg + '/client.node');
const { window } = new JSDOM('<!doctype html><body></body>');
globalThis.window = window;
globalThis.document = window.document;
const client = load('react');
const { createRoot } = load('react-dom/client');
const { flushSync } = load('react-dom');
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };

const h = react.createElement;
const expectedWord = Buffer.from('0:["$","section","outer,inner,host",{"data-view":"fixed","children":[["$","b","a",{"children":"$$🍐"}],["$","i","b",{"children":"end"}]]}]\n');
const model = readFileSync(new URL('../../tree/l4/flight-wire/FlightEvaluatedHost.tla', import.meta.url), 'utf8');
assert.match(model, new RegExp('^Bytes == ' + expectedWord.length + '$', 'm'));
assert.equal(expectedWord.indexOf(Buffer.from('🍐')) + 1, 98, 'named interior UTF-8 cut');
const expectedHTML = '<section data-view="fixed"><b>$🍐</b><i>end</i></section>';
const finish = stream => finished(stream, { signal: AbortSignal.timeout(3000) });

async function produce(latePipe) {
  const calls = [];
  let producing = true;
  function Outer({ label }) {
    assert(producing, 'Outer called off the producer');
    calls.push(['outer', label]);
    return h(Inner, { key: 'inner', text: '$' + label });
  }
  function Inner({ text }) {
    assert(producing, 'Inner called off the producer');
    calls.push(['inner', text]);
    return h('section', { key: 'host', 'data-view': 'fixed' },
      h('b', { key: 'a' }, text), h('i', { key: 'b' }, 'end'));
  }
  const sink = new PassThrough();
  const ended = finish(sink);
  const chunks = [];
  sink.on('data', bytes => chunks.push(bytes));
  const errors = [];
  const request = renderToPipeableStream(h(Outer, { key: 'outer', label: '🍐' }), {}, {
    onError(error) { errors.push(error); sink.destroy(error); },
  });
  if (latePipe) {
    await setImmediate();
    assert.equal(calls.length, 2, 'evaluation before pipe');
  } else {
    assert.equal(calls.length, 0, 'pipe before evaluation');
  }
  request.pipe(sink);
  await ended;
  producing = false;
  assert.deepEqual(errors, []);
  assert.deepEqual(calls, [['outer', '🍐'], ['inner', '$🍐']]);
  const word = Buffer.concat(chunks);
  assert.deepEqual(word, expectedWord, word.toString());
  return word;
}

function checkModel(value) {
  function host(element, type, key, props) {
    assert(client.isValidElement(element));
    assert.equal(element.type, type);
    assert.equal(element.key, key);
    assert.deepEqual(Object.keys(element.props), props);
    return element.props;
  }
  const props = host(value, 'section', 'outer,inner,host', ['data-view', 'children']);
  assert.equal(props['data-view'], 'fixed');
  assert(Array.isArray(props.children));
  assert.deepEqual(Object.keys(props.children), ['0', '1']);
  assert.equal(props.children.length, 2);
  assert.equal(host(props.children[0], 'b', 'a', ['children']).children, '$🍐');
  assert.equal(host(props.children[1], 'i', 'b', ['children']).children, 'end');
}

async function observe(word, ends, timing) {
  const input = new PassThrough();
  const ended = finish(input);
  const root = createFromNodeStream(input, manifest);
  let value;
  let receipt = 0;
  let calls = 0;
  const demand = () => root.then(model => {
    assert.equal(receipt, word.length, 'decoded before LF');
    calls++;
    value = model;
    checkModel(model);
  }, error => { throw error; });

  const commit = () => {
    assert.equal(calls, 1);
    const container = document.body.appendChild(document.createElement('div'));
    const errors = [];
    const onError = error => errors.push(error);
    const renderer = createRoot(container, {
      onUncaughtError: onError, onCaughtError: onError, onRecoverableError: onError,
    });
    try {
      flushSync(() => renderer.render(value));
      assert.deepEqual(errors, []);
      assert.equal(container.innerHTML, expectedHTML);
    } finally {
      renderer.unmount();
      container.remove();
    }
  };

  if (timing === 'before-LF') demand();
  for (const end of ends) {
    const start = receipt;
    receipt = end;
    input.write(word.subarray(start, end));
    if (end < word.length) assert.equal(calls, 0);
  }
  if (timing === 'before-LF') {
    assert(!input.writableEnded);
    commit();
  }
  if (timing === 'after-LF') {
    assert.equal(calls, 0);
    demand();
    assert.equal(calls, 1);
  }
  input.end();
  await ended;
  if (timing === 'after-EOF') {
    assert.equal(calls, 0);
    demand();
  }
  if (timing !== 'before-LF') commit();
  assert.equal(calls, 1, 'no repeat at EOF');
}

try {
  const early = await produce(false);
  const late = await produce(true);
  const n = expectedWord.length;
  const cuts = [[n], Array.from({ length: n }, (_, i) => i + 1),
    ...Array.from({ length: n - 1 }, (_, i) => [i + 1, n])];
  for (const word of [early, late]) {
    for (const timing of ['before-LF', 'after-LF', 'after-EOF']) {
      for (const ends of cuts) await observe(word, ends, timing);
    }
  }
  console.log(`PASS pin ${pin}: ${n} bytes, 2 pipe timings × 3 observation timings × ${cuts.length} partitions`);
} finally {
  window.close();
}
