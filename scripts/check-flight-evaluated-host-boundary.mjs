import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { loadProductionFlight, rows, until } from './flight-production-replay.mjs';

const artifacts = resolve(process.argv[2]);
const checker = process.argv[3] && resolve(process.argv[3]);
if (checker) assert.match(execFileSync(checker, ['-h'], { encoding: 'utf8' }), /^everystate 0\.4\.7 /);
const spec = new URL('../tree/l4/flight-wire/FlightPictureLazy.tla', import.meta.url);
const scratch = checker && mkdtempSync(join(tmpdir(), 'flight-picture-lazy-'));

function conform(trace, expected = 0) {
  const path = join(scratch, 'trace.json');
  writeFileSync(path, JSON.stringify(trace));
  const result = spawnSync(checker, ['conform', '-trace', path, spec.pathname], { encoding: 'utf8' });
  assert.ifError(result.error);
  assert.equal(result.status, expected, result.stdout + result.stderr);
}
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
  const trace = checker && contextual && mode !== 'sync' ? [] : null;
  let state = {
    mode: '', sent: [], received: [], prefix: false, owner: [], edge: [],
    closed: false, demanded: false, root: false, released: false, mounted: false,
    fallback: false, child: [], read: [], paths: [], host: [],
  };
  const log = (action, fields, params) => {
    if (!trace) return;
    state = { ...state, ...fields };
    trace.push({ action, params, state: { st: state } });
  };
  const received = [];
  log('Start', { mode }, [mode]);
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

  const prefixFrames = rows(prefix);
  if (trace) {
    const [outline, root] = prefixFrames.map(frame => JSON.parse(frame.bytes.toString().slice(2)));
    log('PublishRoot', {
      sent: prefixFrames.map(frame => frame.id),
      owner: [root[1], root[2], root[3].children],
      edge: [outline[0][1], outline[0][2], outline[1]],
    });
  }
  const input = new PassThrough();
  const inputEnd = finish(input);
  const root = createFromNodeStream(input, manifest);
  let demandCalls = 0;
  let decoded;
  function demand() {
    log('Demand', { demanded: true });
    root.then(value => {
      demandCalls++;
      decoded = value;
      log('Deliver', { root: true });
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
    log('Mount', { mounted: true });
    flushSync(() => renderer.render(client.createElement(client.Suspense,
      { fallback: client.createElement('p', null, 'waiting') }, decoded)));
  };
  // Record receipt at the LF before writing it, since the root callback runs inside write.
  function receive(frame, bytewise) {
    const prefix = frame.bytes.subarray(0, -1);
    if (bytewise) for (const byte of prefix) input.write(Buffer.of(byte));
    else input.write(prefix);
    log('Prefix', { prefix: true });
    if (timing === 'early' && mode !== 'sync' && frame.id === (contextual ? 2 : 1)) {
      assert.equal(container.innerHTML, '<p>waiting</p>');
    }
    if (frame.id === 0 && timing === 'early') assert.equal(demandCalls, 0);
    received.push(frame.id);
    log('Receive', { prefix: false, received: [...received] }, [frame.id]);
    input.write(frame.bytes.subarray(-1));
    if (frame.id === 1 && contextual && timing === 'early') assert.equal(demandCalls, 0);
  }

  function readChild() {
    if (!trace) return;
    const resolved = [];
    client.Children.forEach(decoded.props.children, child => resolved.push(child));
    assert.equal(resolved.length, 2);
    assert.equal(resolved[0], decoded.props.children[0]);
    const leaf = resolved[1];
    assert(client.isValidElement(leaf));
    assert.equal(leaf.type, 'img');
    assert.equal(leaf.key, 'component,host');
    assert.deepEqual(leaf.props, leafProps(label));
    log('Read', { read: [leaf.type, leaf.key, leaf.props.alt, leaf.props.src] });
  }

  try {
    if (timing === 'early') {
      demand();
      for (const frame of prefixFrames) receive(frame, false);
      mount();
      if (mode !== 'sync') {
        assert.equal(container.innerHTML, '<p>waiting</p>');
        log('Fallback', { fallback: true });
      }
    }

    if (mode !== 'sync') {
      assert(!output.readableEnded);
      assert.equal(calls.length, 1, 'one entry before release');
    }
    log('Release', { released: true });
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

    if (trace) {
      const target = JSON.parse(frames[2].bytes.toString().slice(2));
      log('PublishChild', {
        sent: frames.map(frame => frame.id),
        child: [target[1], target[2], target[3].alt.slice(1), target[3].src],
      });
    }
    async function end() {
      input.end();
      await inputEnd;
      log('End', { closed: true });
    }
    if (timing === 'early') {
      for (const frame of frames.slice(prefixFrames.length)) receive(frame, false);
    } else {
      for (const frame of frames) receive(frame, true);
      await end();
      demand();
      readChild();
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
    if (trace) {
      const [source, img] = host.children;
      log('Commit', {
        paths: [host.localName, source.localName, img.localName],
        host: [source.getAttribute('srcset'), source.getAttribute('type'),
          img.getAttribute('data-child'), img.getAttribute('alt'), img.getAttribute('src')],
      });
      if (timing === 'early') readChild();
    }
    if (timing === 'early') await end();
    assert.equal(demandCalls, 1);
    assert.deepEqual(calls, expectedCalls);
    if (trace) {
      conform(trace);
      console.log('CONFORMS', mode, timing);
      if (mode === 'use' && timing === 'early') {
        for (const [name, change] of [
          ['detached-lazy-target', t => { t.find(o => o.action === 'PublishRoot').state.st.edge[2] = '$L3'; }],
          ['child-read-at-root-delivery', t => {
            const index = t.findIndex(o => o.action === 'Read');
            t.splice(t.findIndex(o => o.action === 'Deliver') + 1, 0, ...t.splice(index, 1));
          }],
          ['reversed-host-order', t => { t.find(o => o.action === 'Commit').state.st.paths.reverse(); }],
        ]) {
          const altered = structuredClone(trace);
          change(altered);
          conform(altered, 20);
          console.log('REJECTED', name);
        }
      }
    }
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
  if (scratch) rmSync(scratch, { recursive: true, force: true });
}
