import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { loadProductionFlight, rows, until } from './flight-production-replay.mjs';

const artifacts = resolve(process.argv[2]);
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
assert.equal(readFileSync(join(artifacts, 'dom.sha'), 'utf8').trim(), pin);
const { react, renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const load = createRequire(join(artifacts, 'source/build/node_modules/react/package.json'));
const { JSDOM } = createRequire(new URL('../harness/package.json', import.meta.url))('jsdom');
const { window } = new JSDOM('<!doctype html><body></body>');
globalThis.window = window;
globalThis.document = window.document;
const client = load('react');
const { createRoot } = load('react-dom/client');
const { flushSync } = load('react-dom');
const h = react.createElement;
const finish = stream => finished(stream, { signal: AbortSignal.timeout(4000) });

async function exercise(mode, parent, timing) {
  const contextual = parent === 'picture';
  const childType = contextual ? 'img' : 'b';
  const siblingType = contextual ? 'source' : 'i';
  const gate = Promise.withResolvers();
  const calls = [];
  let producing = true;
  function leaf(label) {
    assert(producing);
    return h(childType, { key: 'host', ...leafProps(label) });
  }
  function leafProps(text) {
    return contextual ? { 'data-child': 'ready', src: '/pear.png', alt: text }
      : { 'data-child': 'ready', children: text };
  }
  const siblingProps = contextual ? { srcSet: '/pear.webp', type: 'image/webp' }
    : { children: 'end' };
  function Sync({ label }) {
    calls.push([mode, label]);
    return leaf(label);
  }
  function Use({ label }) {
    calls.push(['use', label]);
    return leaf(react.use(gate.promise));
  }
  async function Async({ label }) {
    calls.push(['async', label]);
    return leaf(await gate.promise);
  }
  const Lazy = mode === 'lazy' ? react.lazy(() => {
    assert(producing);
    calls.push(['load']);
    return gate.promise.then(() => ({ default: Sync }));
  }) : null;
  const Child = { sync: Sync, use: Use, async: Async, lazy: Lazy }[mode];
  const label = '$🍐';
  const firstChild = h(Child, { key: 'component', label });
  const siblingChild = h(siblingType, { key: 'sibling', ...siblingProps });
  const author = h(parent, { key: 'parent', 'data-view': mode },
    ...(contextual ? [siblingChild, firstChild] : [firstChild, siblingChild]));
  const output = new PassThrough();
  const outputEnd = finish(output);
  let word = Buffer.alloc(0);
  output.on('data', chunk => { word = Buffer.concat([word, chunk]); });
  renderToPipeableStream(author, {}, { onError: error => output.destroy(error) }).pipe(output);
  await until(() => rows(word).some(row => row.id === 0), 'root row missing');
  const prefix = word;
  assert.equal(rows(prefix).length, contextual ? 2 : 1, prefix.toString());
  if (mode !== 'sync') assert.match(prefix.toString(), /"\$L[0-9a-f]+"/);

  const input = new PassThrough();
  const inputEnd = finish(input);
  const root = createFromNodeStream(input, manifest);
  let demandCalls = 0;
  let decoded;
  function demand() {
    root.then(value => {
      demandCalls++;
      decoded = value;
      assert(client.isValidElement(value));
      assert.equal(value.type, parent);
      assert.equal(value.key, 'parent');
      assert.deepEqual(Object.keys(value.props), ['data-view', 'children']);
      assert.equal(value.props['data-view'], mode);
      assert.deepEqual(Object.keys(value.props.children), ['0', '1']);
      const [first, sibling] = contextual ? [...value.props.children].reverse() : value.props.children;
      assert(client.isValidElement(sibling));
      assert.equal(sibling.type, siblingType);
      assert.equal(sibling.key, 'sibling');
      assert.deepEqual(sibling.props, siblingProps);
      if (mode === 'sync') {
        assert(client.isValidElement(first));
        assert.equal(first.type, childType);
        assert.equal(first.key, 'component,host');
        assert.deepEqual(first.props, leafProps(label));
      }
    }, error => { throw error; });
  }

  const container = document.body.appendChild(document.createElement('div'));
  const errors = [];
  const onError = error => errors.push(error);
  const renderer = createRoot(container, {
    onCaughtError: onError, onUncaughtError: onError, onRecoverableError: onError,
  });
  const mount = () => {
    assert.equal(demandCalls, 1);
    flushSync(() => renderer.render(client.createElement(client.Suspense,
      { fallback: client.createElement('p', null, 'waiting') }, decoded)));
  };
  try {
    if (timing === 'early') {
      demand();
      input.write(prefix.subarray(0, -1));
      assert.equal(demandCalls, 0);
      input.write(prefix.subarray(-1));
      mount();
      if (mode !== 'sync') assert.equal(container.innerHTML, '<p>waiting</p>');
    }

    if (mode !== 'sync') {
      assert(!output.readableEnded);
      assert.equal(calls.length, 1, 'one entry before release');
    }
    gate.resolve(label);
    await outputEnd;
    producing = false;
    const frames = rows(word);
    assert.equal(Buffer.concat(frames.map(frame => frame.bytes)).length, word.length);
    const leafTuple = ['$', childType, 'component,host', leafProps('$$🍐')];
    const siblingTuple = ['$', siblingType, 'sibling', siblingProps];
    const id = contextual ? 2 : 1;
    const children = [mode === 'sync' ? leafTuple : '$L' + id, siblingTuple];
    if (contextual) children.reverse();
    const outer = ['$', parent, 'parent', { 'data-view': mode, children: contextual ? '$1' : children }];
    const expectedRows = contextual ? [[1, children], [0, outer]] : [[0, outer]];
    if (mode !== 'sync') expectedRows.push([id, leafTuple]);
    assert.deepEqual(word, Buffer.from(expectedRows.map(([id, model]) => id + ':' + JSON.stringify(model) + '\n').join('')));
    const expectedCalls = mode === 'lazy' ? [['load'], ['lazy', label]]
      : Array.from({ length: mode === 'use' ? 2 : 1 }, () => [mode, label]);

    if (timing === 'early') {
      const rest = word.subarray(prefix.length);
      if (rest.length) {
        input.write(rest.subarray(0, -1));
        assert.equal(container.innerHTML, '<p>waiting</p>');
        input.write(rest.subarray(-1));
      }
      input.end();
      await inputEnd;
    } else {
      for (const byte of word) input.write(Buffer.of(byte));
      input.end();
      await inputEnd;
      demand();
      mount();
    }
    const expectedHTML = contextual
      ? `<picture data-view="${mode}"><source srcset="/pear.webp" type="image/webp"><img data-child="ready" alt="${label}" src="/pear.png"></picture>`
      : `<${parent} data-view="${mode}"><${childType} data-child="ready">${label}</${childType}><${siblingType}>end</${siblingType}></${parent}>`;
    await until(() => container.innerHTML === expectedHTML || errors.length, 'final DOM missing');
    assert.equal(container.innerHTML, expectedHTML);
    assert.deepEqual(errors, []);
    const namespace = 'http://www.w3.org/1999/xhtml';
    const host = container.firstElementChild;
    assert.equal(host.namespaceURI, namespace);
    for (const child of host.children) assert.equal(child.namespaceURI, namespace);
    assert.equal(demandCalls, 1);
    assert.deepEqual(calls, expectedCalls);
    console.log(mode, parent, timing, frames.map(frame => frame.id).join(','), prefix.length, word.length);
  } finally {
    renderer.unmount();
    container.remove();
  }
}

try {
  for (const mode of ['sync', 'use', 'async', 'lazy']) {
    for (const parent of ['section', 'picture']) {
      for (const timing of ['early', 'late']) await exercise(mode, parent, timing);
    }
  }
} finally {
  window.close();
}
