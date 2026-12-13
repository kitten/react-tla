import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { loadProductionFlight, rows, until } from '../flight-production-replay.mjs';

import { evaluatedHostProbes } from '../flight-evaluated-host-probes.mjs';

requireFlightRunner(import.meta.url);

const run = process.argv[4];
assert([undefined, '--bridge', '--public'].includes(run));
const bridge = run === '--bridge';
const extended = Boolean(run);
const artifacts = resolve(process.argv[2]);
const checker = process.argv[3] && resolve(process.argv[3]);
if (checker) assert.match(execFileSync(checker, ['-h'], { encoding: 'utf8' }), /^everystate 0\.4\.7 /);
const spec = new URL(bridge ? '../../tree/l4/flight-wire/FlightEvaluatedHostBridge.tla'
  : '../../tree/l4/flight-wire/FlightPictureLazy.tla', import.meta.url);
const scratch = checker && mkdtempSync(join(tmpdir(), 'flight-picture-lazy-'));

function conform(trace, expected = 0) {
  const path = join(scratch, 'trace.json');
  writeFileSync(path, JSON.stringify(trace));
  const result = spawnSync(checker, ['conform', '-trace', path, spec.pathname], { encoding: 'utf8' });
  assert.ifError(result.error);
  assert.equal(result.status, expected, result.stdout + result.stderr);
}
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
assert.equal(readFileSync(join(artifacts, 'dom.sha'), 'utf8').trim(), pin);
let observeServer;
let observeClient;
const probes = bridge && evaluatedHostProbes((...args) => observeServer(...args),
  (...args) => observeClient(...args));
const { react, renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts, probes);
const load = createRequire(join(artifacts, 'source/build/node_modules/react/package.json'));
const { JSDOM } = createRequire(new URL('../../harness/package.json', import.meta.url))('jsdom');
const { window } = new JSDOM('<!doctype html><body></body>');
globalThis.window = window;
globalThis.document = window.document;
const client = load('react');
const { createRoot } = load('react-dom/client');
const { flushSync } = load('react-dom');
const h = react.createElement;
const finish = stream => finished(stream, { signal: AbortSignal.timeout(4000) });

async function exercise(mode, parent, timing, implicit = false) {
  const contextual = parent === 'picture';
  const trace = checker && !extended && contextual && mode !== 'sync' ? [] : null;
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
  const bridgeTrace = bridge ? [] : null;
  let bridgeState = {
    mode: '', parent: '', implicit: false, saved: [], restored: [], attempted: [],
    released: false, payload: [], sent: [], received: [], prefix: false, edge: [], demand: false,
    root: false, closed: false, resolved: false, initialized: [], mounted: false,
    waited: false, opened: '', fallback: false, read: [], host: [],
  };
  function step(action, fields, params) {
    if (!bridge) return;
    bridgeState = { ...bridgeState, ...fields };
    bridgeTrace.push({ action, params, state: { st: bridgeState } });
  }
  step('Start', { mode, parent, implicit }, [mode, parent, implicit]);
  const targetId = contextual ? 2 : 1;
  let savedTask;
  let savedModel;
  let savedThenableState;
  let targetChunk;
  let wireEdge;
  let receiving;
  let reads = 0;
  let pendingReads = 0;
  let firstReadyRead;
  const taskFrame = task => [task.id, task.keyPath ?? '', task.implicitSlot,
    task.formatContext, task.thenableState?.length > 0];
  function childValue(value) {
    const element = implicit ? value[0] : value;
    if (implicit) assert.equal(value.length, 1);
    assert(client.isValidElement(element));
    assert.deepEqual(element.props, leafProps(label));
    const leaf = [element.type, element.key, contextual ? element.props.alt : element.props.children,
      element.props['data-child'], element.props.src ?? ''];
    return implicit ? [leaf] : leaf;
  }
  observeServer = (event, task, owner, wakeable) => {
    if (event === 'save') {
      assert.equal(savedTask, undefined);
      savedTask = task;
      savedModel = task.model;
      savedThenableState = task.thenableState;
      assert.equal(owner.id, contextual ? 1 : 0);
      assert.equal(owner.formatContext, task.formatContext);
      if (mode === 'use') {
        assert.equal(wakeable, gate.promise);
        assert.deepEqual(savedThenableState, [gate.promise]);
      } else assert.deepEqual(savedThenableState, []);
      if (mode === 'async') {
        assert.equal(savedModel.$$typeof, Symbol.for('react.lazy'));
        assert.equal(savedModel._payload, wakeable);
      } else assert.equal(savedModel, evaluated);
      step('Save', { saved: taskFrame(task) });
    } else if (event === 'restore') {
      step('Restore', { restored: taskFrame(task).slice(0, 4) });
    } else if (event === 'attempt' && task.id === targetId) {
      assert.equal(task, savedTask);
      assert.equal(task.model, savedModel);
      assert.equal(task.thenableState, savedThenableState);
      assert.deepEqual(taskFrame(task), bridgeState.saved);
      step('Attempt', { attempted: taskFrame(task) });
    }
  };
  observeClient = (event, chunk, id) => {
    if (event === 'resolve' && receiving === targetId) {
      if (targetChunk) assert.equal(chunk, targetChunk);
      else targetChunk = chunk;
      assert.equal(chunk.status, 'resolved_model');
      assert.equal(id !== null, timing === 'early');
      if (id !== null) assert(id.some(listener => typeof listener === 'function'));
      step('Resolve', { resolved: true });
    } else if (event === 'edge') {
      assert.equal(id, targetId);
      if (targetChunk) assert.equal(chunk, targetChunk);
      else targetChunk = chunk;
      assert.equal(chunk.status, timing === 'early' ? 'pending' : 'resolved_model');
      step('Bind', { edge: wireEdge });
    } else if (chunk === targetChunk) {
      switch (event) {
        case 'initialize':
          assert.equal(chunk.status, 'fulfilled');
          step('Initialize', { initialized: childValue(chunk.value) });
          break;
        case 'read':
          if (chunk.status === 'pending') {
            if (pendingReads++ === 0) step('Wait', { waited: true });
          } else if (!firstReadyRead) {
            firstReadyRead = chunk.status;
            step('Open', { opened: firstReadyRead });
          }
          break;
        case 'value': {
          const value = childValue(chunk.value);
          if (reads++ === 0) step('Read', { read: value });
          break;
        }
      }
    }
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
  const evaluated = h(Child, { key: 'component', label });
  const firstChild = implicit ? h(react.Fragment, null, evaluated) : evaluated;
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
  if (bridge) {
    const owner = prefixFrames[0];
    const json = JSON.parse(owner.payload);
    const list = contextual ? json : json[3].children;
    const slot = list.findIndex(value => typeof value === 'string' && value.startsWith('$L'));
    wireEdge = [owner.id, slot, Number.parseInt(list[slot].slice(2), 16)];
    step('PublishRoot', { sent: prefixFrames.map(frame => frame.id) });
  }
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
    step('Demand', { demand: true });
    log('Demand', { demanded: true });
    root.then(value => {
      demandCalls++;
      decoded = value;
      step('Deliver', { root: true });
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
    step('Mount', { mounted: true });
    log('Mount', { mounted: true });
    flushSync(() => renderer.render(client.createElement(client.Suspense,
      { fallback: client.createElement('p', null, 'waiting') }, decoded)));
  };
  // Record receipt at the LF before writing it, since the root callback runs inside write.
  function receive(frame, bytewise) {
    const prefix = frame.bytes.subarray(0, -1);
    if (bytewise) for (const byte of prefix) input.write(Buffer.of(byte));
    else input.write(prefix);
    step('Prefix', { prefix: true });
    log('Prefix', { prefix: true });
    if (timing === 'early' && mode !== 'sync' && frame.id === (contextual ? 2 : 1)) {
      assert.equal(container.innerHTML, '<p>waiting</p>');
    }
    if (frame.id === 0 && timing === 'early') assert.equal(demandCalls, 0);
    received.push(frame.id);
    log('Receive', { prefix: false, received: [...received] }, [frame.id]);
    step('Receive', { prefix: false, received: [...received] }, [frame.id]);
    receiving = frame.id;
    input.write(frame.bytes.subarray(-1));
    receiving = undefined;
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
        step('Fallback', { fallback: true });
        log('Fallback', { fallback: true });
      }
    }

    if (mode !== 'sync') {
      assert(!output.readableEnded);
      assert.equal(calls.length, 1, 'one entry before release');
    }
    log('Release', { released: true });
    step('Release', { released: true });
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
    if (mode !== 'sync') expectedRows.push([id, implicit ? [leafTuple] : leafTuple]);
    assert.deepEqual(word, Buffer.from(expectedRows.map(([id, model]) => id + ':' + JSON.stringify(model) + '\n').join('')));
    if (bridge) {
      const target = JSON.parse(frames.at(-1).payload);
      const [, type, key, props] = implicit ? target[0] : target;
      const field = contextual ? 'alt' : 'children';
      const value = [type, key, props[field].slice(1), props['data-child'], props.src ?? ''];
      step('PublishChild', { sent: frames.map(frame => frame.id), payload: implicit ? [value] : value });
    }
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
      step('End', { closed: true });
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
    if (bridge) {
      const [leaf, sibling] = contextual ? [...host.children].reverse() : host.children;
      step('Commit', { host: [host.localName, ...Array.from(host.children, child => child.localName),
        contextual ? leaf.getAttribute('alt') : leaf.textContent, leaf.getAttribute('data-child'),
        leaf.getAttribute('src') ?? '', sibling.getAttribute('srcset') ?? '',
        sibling.getAttribute('type') ?? '', sibling.textContent] });
    }
    if (bridge) {
      assert(reads > 0);
      assert.equal(pendingReads > 0, timing === 'early');
      assert.equal(firstReadyRead, timing === 'early' ? 'fulfilled' : 'resolved_model');
    }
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
    if (bridgeTrace) {
      conform(bridgeTrace);
      console.log('BRIDGE CONFORMS', mode, parent, implicit, timing);
    }
    console.log(mode, parent, timing, frames.map(frame => frame.id).join(','), prefix.length, word.length);
  } finally {
    renderer.unmount();
    container.remove();
  }
}

try {
  for (const mode of extended ? ['use', 'async', 'lazy'] : ['sync', 'use', 'async', 'lazy']) {
    for (const parent of ['section', 'picture']) {
      for (const timing of ['early', 'late']) {
        for (const implicit of extended ? [false, true] : [false]) {
          await exercise(mode, parent, timing, implicit);
        }
      }
    }
  }
} finally {
  window.close();
  if (scratch) rmSync(scratch, { recursive: true, force: true });
}
