import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate, setTimeout } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { compileFunction } from 'node:vm';
import { JSDOM } from 'jsdom';
import { checkOrderedObjectStream } from './flight-wire-ordered.mjs';
import { checkProducerPlacement } from './flight-wire-producer.mjs';
import { checkBranchingRows, checkCyclicRows } from './flight-wire-cycle.mjs';
import { checkDeferredPath, checkMulticycleRows } from './flight-wire-multicycle.mjs';
import { checkWireScope } from './flight-wire-scope.mjs';

const target = process.argv[2];
assert(['pin', 'release'].includes(target));
const mode = process.env.NODE_ENV;
assert(['development', 'production'].includes(mode));
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
const built = new URL('../.react/source/build/node_modules/', import.meta.url);
const load = createRequire(target === 'pin' ? built : import.meta.url);
const expected = {
  react: '19.3.1', 'react-dom': '19.3.1', 'react-server-dom-webpack': '19.3.1',
  'react-reconciler': '0.34.0', scheduler: '0.28.0',
};
const versions = Object.fromEntries(Object.keys(expected).map(p => [p, load(p + '/package.json').version]));
if (target === 'pin') {
  for (const stamp of ['built', 'dom', 'flight']) {
    assert.equal(readFileSync(new URL('../.react/' + stamp + '.sha', import.meta.url), 'utf8').trim(), pin);
  }
} else assert.deepEqual(versions, expected);

const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const window = new JSDOM('<body></body>').window;
globalThis.window = window;
globalThis.document = window.document;
const { createElement: h, use, useLayoutEffect, useState, Suspense } = load('react');
const { createRoot } = load('react-dom/client');
assert.equal(typeof use, 'function');
assert(load('react').__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE);
// Pass the two react-server exports only to the server-side CJS bundles.
// A local CommonJS wrapper avoids process-wide conditions and Node's shared
// relative-resolution cache. Bundle source and JS realm are unchanged.
const serverFiles = [];
function serverBundle(pkg, name, imports = {}) {
  const file = join(dirname(load.resolve(pkg + '/package.json')), 'cjs', name + '.' + mode + '.js');
  const require = createRequire(file);
  const module = { exports: {} };
  compileFunction(readFileSync(file, 'utf8'), ['exports', 'require', 'module', '__filename', '__dirname'],
    { filename: file })(module.exports, id => Object.hasOwn(imports, id) ? imports[id] : require(id),
    module, file, dirname(file));
  serverFiles.push(file);
  return module.exports;
}
const serverReact = serverBundle('react', 'react.react-server');
const serverDOM = serverBundle('react-dom', 'react-dom.react-server', { react: serverReact });
const { renderToPipeableStream } = serverBundle('react-server-dom-webpack',
  'react-server-dom-webpack-server.node', { react: serverReact, 'react-dom': serverDOM });
const artifacts = [
  'react-server-dom-webpack-server.node', 'react-server-dom-webpack-client.node',
  'react.react-server', 'react-dom.react-server', 'react', 'react-dom', 'react-dom-client',
].map(name => {
  const files = [...Object.keys(load.cache), ...serverFiles].filter(file => file.endsWith(`/cjs/${name}.${mode}.js`));
  assert.equal(files.length, 1, name);
  if (target === 'pin') assert(pathToFileURL(files[0]).href.startsWith(built.href));
  return { name, sha256: createHash('sha256').update(readFileSync(files[0])).digest('hex') };
});

const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
const authored = ['$🍐', 'left', '$right'];
const deferred = [Promise.withResolvers(), Promise.withResolvers()];
const serverProbes = [];
const pinned = target === 'pin';
if (pinned) globalThis.__rtlaFlight = (...e) => serverProbes.push(e);
const rows = [];
const data = new Map();
const metadata = new Map();
const prelude = [];
const decoder = new TextDecoder('utf-8', { fatal: true });
let buffer = '';
const sink = new Writable({
  write(bytes, _, done) {
    buffer += decoder.decode(bytes, { stream: true });
    for (let nl; (nl = buffer.indexOf('\n')) >= 0;) {
      const line = buffer.slice(0, nl + 1);
      buffer = buffer.slice(nl + 1);
      const m = /^([a-f0-9]*):(.*)\n$/.exec(line);
      assert(m, line);
      const row = { id: m[1] ? parseInt(m[1], 16) : null, body: m[2], line };
      rows.push(row);
      if (row.id === null) {
        assert.equal(data.size, 0);
        assert.match(row.body, /^N/);
        prelude.push(row);
      } else if (/^D"\$[a-f0-9]+"$/.test(row.body)) {
        assert(!data.has(row.id), line);
        metadata.set(row.id, [...(metadata.get(row.id) ?? []), row]);
      } else {
        assert(!data.has(row.id), line);
        JSON.parse(row.body);
        data.set(row.id, row);
      }
    }
    done();
  },
  final(done) {
    assert.equal(buffer + decoder.decode(), '');
    done();
  },
});
const sinkEnd = finished(sink);
const debug = [];
const debugChannel = new Writable({ write(bytes, _, done) {
  debug.push(Buffer.from(bytes));
  done();
} });
renderToPipeableStream({ label: authored[0], branches: deferred.map(d => d.promise) }, {},
  { debugChannel, onError(error) { throw error; } }).pipe(sink);

async function until(get, message) {
  const deadline = Date.now() + 2500;
  do {
    if (get()) return;
    await setTimeout(5);
  } while (Date.now() < deadline);
  assert.fail(message());
}
await until(() => data.has(0), () => 'no streamed root before resolving promises');
assert.equal(data.size, 1);
const raw = JSON.parse(data.get(0).body);
assert.deepEqual(Object.keys(raw).sort(), ['branches', 'label']);
assert.equal(raw.label, '$' + authored[0]);
const ids = [0, ...raw.branches.map(ref => {
  assert.match(ref, /^\$@[a-f0-9]+$/);
  return parseInt(ref.slice(2), 16);
})];
assert.equal(new Set(ids).size, 3);

const observations = [];
async function start(name) {
  const stream = new PassThrough();
  const container = document.createElement('div');
  document.body.append(container);
  const dom = createRoot(container);
  const live = name.startsWith('live-');
  const witnessContainer = live ? document.createElement('div') : null;
  const witnessDOM = live ? createRoot(document.body.appendChild(witnessContainer)) : null;
  const probes = [];
  const steps = [];
  const delivered = new Set();
  let stages;
  let model;
  let ended = false;
  let rootError;
  const pending = ['waiting', 'waiting'];
  const branchValues = ['', ''];
  if (pinned) globalThis.__rtlaFlightClient = (...e) => {
    if (e[0] === 'stages') stages = e[1];
    else probes.push(e);
  };
  const root = createFromNodeStream(stream, manifest);
  for (const row of prelude) stream.write(Buffer.from(row.line));
  function Branch({ i }) {
    return h('span', null, use(model.branches[i]));
  }
  function tree() {
    return h('main', null, h('h1', null, model.label), ...[0, 1].map(i =>
      h(Suspense, { key: i, fallback: h('i', null, `pending-${i + 1}`) }, h(Branch, { i }))));
  }
  // Same initial state and render inputs. A layout effect records the order
  // in which the branches actually committed, not the byte delivery order.
  function Revealed({ i, onReveal }) {
    use(model.branches[i]);
    useLayoutEffect(() => { onReveal(i); }, []);
    return null;
  }
  function CommitHistory() {
    const [history, setHistory] = useState([]);
    return h('main', null, h('output', null, history.join(',')), ...[0, 1].map(i =>
      h(Suspense, { key: i, fallback: null },
        h(Revealed, { i, onReveal: position => setHistory(items => [...items, position + 1]) }))));
  }
  const snapshot = () => ({
    root: model ? 'fulfilled' : 'waiting', label: model?.label ?? '',
    branches: pending.map((kind, i) => ({ kind, value: branchValues[i] })),
    closed: ended, html: container.innerHTML, stages: stages && ids.map(stages),
  });
  const record = (kind, slot = 0) => steps.push({ kind, slot, ...snapshot() });
  async function checkDOM() {
    if (!model) {
      assert.equal(container.innerHTML, '');
      return;
    }
    const html = '<main><h1>' + authored[0] + '</h1>' + [1, 2].map(i => delivered.has(i) ?
      '<span>' + authored[i] + '</span>' : '<i>pending-' + i + '</i>').join('') + '</main>';
    await until(() => container.innerHTML === html, () => `${name}: expected ${html}, got ${container.innerHTML}`);
    if (live) {
      const expected = [...delivered].filter(i => i !== 0).join(',');
      const actual = () => witnessContainer.querySelector('output')?.textContent;
      await until(() => actual() === expected, () => `${name}: expected commit history ${expected}, got ${actual()}`);
    }
  }
  root.then(value => {
    assert.equal(model, undefined);
    assert.deepEqual(Object.keys(value).sort(), ['branches', 'label']);
    assert.equal(value.label, authored[0]);
    assert.equal(value.branches.length, 2);
    assert.notEqual(value.branches[0], value.branches[1]);
    for (const branch of value.branches) assert.equal(typeof branch.then, 'function');
    model = value;
    dom.render(tree());
    if (live) witnessDOM.render(h(CommitHistory));
  }, error => { rootError = error; });
  record('root');
  async function feed(i) {
    const row = data.get(ids[i]);
    assert(row);
    for (const auxiliary of metadata.get(row.id) ?? []) {
      stream.write(Buffer.from(auxiliary.line));
      await setImmediate();
    }
    const bytes = Buffer.from(row.line);
    const utf8 = bytes.indexOf(0xf0);
    const split = utf8 >= 0 ? utf8 + 1 : Math.floor(bytes.length / 2);
    const before = snapshot();
    const rowCount = () => probes.filter(e => e[0] === 'row' && e[2] === 0).length;
    const count = rowCount();
    for (const part of [bytes.subarray(0, 1), bytes.subarray(1, split), bytes.subarray(split, -1)]) {
      assert(part.length);
      stream.write(part);
      await setImmediate();
      const after = snapshot();
      // Dev profiling can initialize a previously retained child without
      // completing this row. Public results and pending IDs must not move.
      if (pinned && !model) {
        for (const slot of delivered) {
          if (before.stages[slot] === 'resolved_model' && after.stages[slot] === 'fulfilled') {
            after.stages[slot] = 'resolved_model';
          }
        }
      }
      assert.deepEqual(after, before);
      assert.equal(rowCount(), count);
      record('fragment', i);
    }
    delivered.add(i);
    stream.write(bytes.subarray(-1));
    await setImmediate();
    assert.equal(rootError, undefined);
    if (i === 0) {
      assert(model, 'root must fulfill with pending references');
      if (pinned) assert.equal(stages(ids[0]), 'fulfilled');
    } else if (!model && pinned) {
      assert(['resolved_model', 'fulfilled'].includes(stages(ids[i])),
        'early child must be retained before root demand');
    }
    if (pinned) {
      assert.equal(rowCount(), count + 1);
      assert(probes.some(e => e[0] === 'row' && e[1] === ids[i] && e[2] === 0 && e[3] === row.body));
    }
    await checkDOM();
    record('feed', i);
    if (i === 0) {
      for (const [j, child] of model.branches.entries()) {
        child.then(value => {
          assert.equal(pending[j], 'waiting');
          assert.equal(value, authored[j + 1]);
          pending[j] = 'fulfilled';
          branchValues[j] = value;
        }, error => { rootError = error; });
        await setImmediate();
        assert.equal(rootError, undefined);
        assert.equal(pending[j], delivered.has(j + 1) ? 'fulfilled' : 'waiting');
        if (pinned) assert.equal(stages(ids[j + 1]), pending[j] === 'waiting' ? 'pending' : 'fulfilled');
        record('demand', j + 1);
      }
    } else if (model) {
      assert.equal(pending[i - 1], 'fulfilled');
      if (pinned) assert.equal(stages(ids[i]), 'fulfilled');
    }
  }
  async function end() {
    const done = finished(stream);
    stream.end();
    await done;
    ended = true;
    assert.equal(rootError, undefined);
    assert.deepEqual(branchValues, authored.slice(1));
    await checkDOM();
    record('end');
    if (pinned) {
      assert.equal(probes.filter(e => e[0] === 'close').length, 1);
      assert.deepEqual(probes.filter(e => e[0] === 'row' && e[2] === 0).map(e => e[1]),
        steps.filter(e => e.kind === 'feed').map(e => ids[e.slot]));
    }
    const finalHTML = container.innerHTML;
    dom.unmount();
    container.remove();
    const commitHistory = live ? witnessContainer.querySelector('output').textContent : null;
    if (live) {
      witnessDOM.unmount();
      witnessContainer.remove();
    }
    observations.push({ name, steps, finalHTML, commitHistory, probes });
  }
  return { feed, end };
}

const reverse = process.argv[3] === 'reverse';
const settleOrder = reverse ? [2, 1] : [1, 2];
const live = await start(reverse ? 'live-root-right-left' : 'live-root-left-right');
await live.feed(0);
for (const i of settleOrder) {
  deferred[i - 1].resolve(authored[i]);
  await until(() => data.has(ids[i]), () => `missing server child ${i}`);
  assert.equal(JSON.parse(data.get(ids[i]).body), (authored[i].startsWith('$') ? '$' : '') + authored[i]);
  if (i === settleOrder[0]) assert(!data.has(ids[settleOrder[1]]));
  await live.feed(i);
}
await sinkEnd;
await live.end();
// Retain same-ID debug attachments immediately before their model row.
for (const [id, attachments] of metadata) {
  const next = rows.indexOf(data.get(id));
  assert.deepEqual(rows.slice(next - attachments.length, next), attachments);
}
assert.equal(data.size, 3);
for (const [name, order] of [['root-right-left', [0, 2, 1]], ['right-root-left', [2, 0, 1]]]) {
  const client = await start(name);
  for (const slot of order) await client.feed(slot);
  await client.end();
}
assert.equal(new Set(observations.map(o => o.finalHTML)).size, 1);
if (pinned) {
  assert.deepEqual(serverProbes.filter(e => e[0] === 'new').map(e => e[1]), ids);
  assert.deepEqual(serverProbes.filter(e => e[0] === 'model').map(([, id, json]) => [id, JSON.parse(json)]),
    [0, ...settleOrder].map(slot => [ids[slot], JSON.parse(data.get(ids[slot]).body)]));
}
delete globalThis.__rtlaFlight;
delete globalThis.__rtlaFlightClient;
async function checkElement(element) {
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  const expected = '<section><span data-fruit="pear">$pear</span></section>';
  try {
    root.render(h(Suspense, { fallback: 'loading' }, element));
    await until(() => container.innerHTML === expected, () => `wire element: ${container.innerHTML}`);
    return container.innerHTML;
  } finally {
    root.unmount();
    container.remove();
  }
}
const scope = await checkWireScope({
  renderToPipeableStream, createFromNodeStream, manifest, mode, serverReact, checkElement,
});
const ordered = await checkOrderedObjectStream({ renderToPipeableStream, createFromNodeStream, manifest });
window.close();
const multicycles = await checkMulticycleRows({ renderToPipeableStream, createFromNodeStream, manifest },
  reverse ? ['right', 'left'] : ['left', 'right']);
const deferredPath = await checkDeferredPath({ renderToPipeableStream, createFromNodeStream, manifest });
const deferredCut = await checkDeferredPath({ renderToPipeableStream, createFromNodeStream, manifest }, true);
const branchingCycles = await checkBranchingRows({ renderToPipeableStream, createFromNodeStream, manifest });
const cycles = await checkCyclicRows({ renderToPipeableStream, createFromNodeStream, manifest });
const producer = await checkProducerPlacement({ renderToPipeableStream, createFromNodeStream, manifest, react: serverReact });

console.log(JSON.stringify({ target, mode, versions, pin: pinned ? pin : null, artifacts, authored,
  ids, settleOrder, observations, rows, scope, ordered, producer, cycles, branchingCycles, multicycles, deferredPath, deferredCut, debugBytes: Buffer.concat(debug).length, serverProbes }));
