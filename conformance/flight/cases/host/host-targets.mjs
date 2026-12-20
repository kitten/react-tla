// @ref LLP 0248#b9
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight, until } from '../../../../src/flight/shared/production-replay.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
import { openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';
import { evaluatedHostProbes } from '../object-streams/fixtures/evaluated-host-probes.mjs';
const { load } = openPinnedFlightNode('.react', { stamps: ['built.sha', 'dom.sha', 'flight.sha'] });
let server, clientEvent;
const stock = loadProductionFlight('.react');
const test = loadProductionFlight(
  '.react',
  evaluatedHostProbes(
    (...a) => server(...a),
    (...a) => clientEvent(...a)
  )
);
const { JSDOM } = createRequire(new URL('../../../../harness/package.json', import.meta.url))('jsdom');
const { window } = new JSDOM('<!doctype html><body></body>');
globalThis.window = window;
globalThis.document = window.document;
const client = load('react');
const { createRoot } = load('react-dom/client'),
  { flushSync } = load('react-dom');
const finish = (s) => finished(s, { signal: AbortSignal.timeout(6000) });
// The unkeyed fragment wraps position zero in a singleton array,
// independently of which position owns the outlined picture children.
function expectedWrites(first, flip) {
  const picture = Number(flip),
    outline = picture + 1;
  const target = (i) => (i === 0 ? (flip ? 1 : 2) : 3);
  const element = (type, key, props) => ['$', type, key, props];
  const children = (i) => ['$L' + target(i), element('i', 'next', { children: String(i) })];
  const parents = [0, 1].map((i) =>
    element(i === picture ? 'picture' : 'section', 'p' + i, {
      children: i === picture ? '$' + outline : children(i),
    })
  );
  const row = (id, data) => id + ':' + JSON.stringify(data) + '\n';
  const prefix = row(outline, children(picture)) + row(0, element('main', null, { children: parents }));
  const result = (i) => {
    const label = i === 0 ? 'a0' : 'b1';
    const leaf = element(
      i === picture ? 'img' : 'b',
      'outer,inner,leaf',
      i === picture ? { src: '/fruit.png', alt: label } : { children: label }
    );
    return row(target(i), i === 0 ? [leaf] : leaf);
  };
  return [prefix, result(1 - first), result(first)];
}
async function capture({ react, renderToPipeableStream }, first, flip) {
  const h = react.createElement;
  const gates = Array.from({ length: 4 }, () => Promise.withResolvers());
  const calls = [],
    events = [],
    tasks = new Map(),
    chunks = [];
  const picture = (i) => i === Number(flip);
  function leaf({ i }) {
    calls.push(i);
    const a = react.use(gates[i].promise);
    const b = react.use(gates[i + 2].promise);
    return picture(i)
      ? h('img', { key: 'leaf', src: '/fruit.png', alt: a + b })
      : h('b', { key: 'leaf' }, a + b);
  }
  function branch({ i }) {
    return h(leaf, { key: 'inner', i });
  }
  function child(i) {
    const component = h(branch, { key: 'outer', i });
    const positioned = i === 0 ? h(react.Fragment, null, component) : component;
    return h(
      picture(i) ? 'picture' : 'section',
      { key: 'p' + i },
      positioned,
      h('i', { key: 'next' }, String(i))
    );
  }
  const frame = (t) => [t.id, t.keyPath ?? '', t.implicitSlot, t.formatContext, t.thenableState?.length ?? 0];
  server = (kind, t, parent, wake) => {
    if (kind === 'save') {
      tasks.set(t.id, t);
      events.push([kind, frame(t), parent.id, gates.findIndex((g) => g.promise === wake)]);
    }
    if (kind === 'restore') events.push([kind, frame(t)]);
    if (kind === 'attempt' && tasks.has(t.id)) {
      assert.equal(tasks.get(t.id), t);
      events.push([kind, frame(t)]);
    }
  };
  const o = new PassThrough(),
    end = finish(o);
  o.on('data', (b) => chunks.push(Buffer.from(b)));
  renderToPipeableStream(h('main', null, child(0), child(1)), {}, { onError: (e) => o.destroy(e) }).pipe(o);
  await until(() => calls.length === 2, 'no targets');
  await turn();
  for (const i of [first, 1 - first, 3 - first, 2 + first]) {
    const n = calls.length;
    gates[i].resolve(['a', 'b', '0', '1'][i]);
    await until(() => calls.length > n, 'missing retry');
    await turn();
  }
  await end;
  assert.deepEqual(
    chunks,
    expectedWrites(first, flip).map((text) => Buffer.from(text))
  );
  return { calls, events, chunks: chunks.map((b) => b.toString()) };
}
async function replay({ manifest, createFromNodeStream }, chunks, late) {
  const node = document.body.appendChild(document.createElement('div')),
    r = createRoot(node);
  const s = new PassThrough(),
    end = finish(s),
    root = createFromNodeStream(s, manifest);
  const targets = new Map(),
    edges = [],
    values = [],
    resolved = [];
  let receiving;
  clientEvent = (kind, t, id) => {
    if (kind === 'edge') {
      assert(!targets.has(t));
      targets.set(t, id);
      edges.push([id, t.status]);
    }
    if (kind === 'resolve' && targets.has(t)) {
      assert.equal(targets.get(t), receiving);
      resolved.push(receiving);
    }
    if (kind === 'value' && targets.has(t)) {
      const elem = Array.isArray(t.value) ? t.value[0] : t.value;
      const v = [targets.get(t), elem.type, elem.key, elem.props.alt ?? elem.props.children];
      if (!values.some((e) => e[0] === v[0])) values.push(v);
      else
        assert.deepEqual(
          values.find((e) => e[0] === v[0]),
          v
        );
    }
  };
  let decoded;
  const demand = () =>
    root.then(
      (v) => (decoded = v),
      (e) => {
        throw e;
      }
    );
  const mount = () =>
    flushSync(() => r.render(client.createElement(client.Suspense, { fallback: 'pending' }, decoded)));
  try {
    if (!late) demand();
    for (const [i, part] of chunks.entries()) {
      receiving = Number(part[0]);
      s.write(part);
      await turn();
      if (i === 0 && !late) mount();
      if (i < 2 && !late) assert.equal(node.innerHTML, 'pending');
    }
    s.end();
    await end;
    if (late) {
      demand();
      mount();
    }
    await until(() => node.querySelector('main'), 'missing main');
    assert.equal(node.childNodes.length, 1);
    assert.equal(node.firstChild.localName, 'main');
    assert.equal(node.firstChild.childNodes.length, 2);
    const dom = [...node.firstChild.children].map((p) => {
      const [a, b] = p.children;
      assert.equal(p.childNodes.length, 2);
      assert.equal(b.localName, 'i');
      if (a.localName === 'img') assert.equal(a.getAttribute('src'), '/fruit.png');
      return [p.localName, a.localName, a.getAttribute('alt') ?? a.textContent, b.textContent];
    });
    return { edges, values: values.sort((a, b) => a[0] - b[0]), resolved, dom };
  } finally {
    r.unmount();
    node.remove();
  }
}
const runs = [];
try {
  for (const first of [0, 1])
    for (const flip of [false, true]) {
      const { chunks, events, calls } = await capture(test, first, flip);
      const ref = await capture(stock, first, flip);
      assert.deepEqual(ref.chunks, chunks);
      assert.deepEqual(ref.calls, calls);
      for (const late of [false, true]) {
        const observation = await replay(test, chunks, late);
        const direct = await replay(stock, chunks, late);
        assert.deepEqual(direct.dom, observation.dom);
        runs.push({ first, flip, late, events, calls, ...observation });
      }
    }
} finally {
  window.close();
}
const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url), 'TraceHostTargets', []);
const good = await compare(runs);
assert.equal(good.status, 'success', JSON.stringify(good).slice(0, 480));
assert.equal(good.distinctStates, 8);
for (const [name, change] of [
  ['TaskFrames', (r) => (r[0].events[1][1][3] = 0)],
  ['TaskFrames', (r) => (r[3].events[0][1][2] = false)],
  ['TaskFrames', (r) => (r[5].events[6][1][4] = 1)],
  ['TaskFrames', (r) => (r[7].events[5][1][0] = 3)],
  ['LazyTargets', (r) => (r[2].edges[0][0] = 3)],
  ['LazyTargets', (r) => r[0].resolved.reverse()],
  ['LazyTargets', (r) => (r[1].values[1][2] = 'inner,leaf')],
  ['CommittedHosts', (r) => (r[2].dom[1][2] = 'a0')],
  ['CommittedHosts', (r) => r[4].dom.reverse()],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log('PASS four two-target producers, eight paired host histories and nine controls');
