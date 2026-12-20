// @ref LLP 0111#b6
// @ref LLP 0162#b50
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { loadProductionFlight, until } from '../../../../src/flight/shared/production-replay.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
import { openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';
const { load } = openPinnedFlightNode('.react', { stamps: ['built.sha', 'dom.sha', 'flight.sha'] });
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight('.react');
const { JSDOM } = createRequire(new URL('../../../../harness/package.json', import.meta.url))('jsdom');
const { window } = new JSDOM('<!doctype html><body></body>');
globalThis.window = window;
globalThis.document = window.document;
const client = load('react'),
  h = client.createElement;
const { createRoot } = load('react-dom/client'),
  { flushSync } = load('react-dom');
const finish = (s) => finished(s, { signal: AbortSignal.timeout(6000) });
async function capture(first, mixed) {
  const parts = [],
    gates = [Promise.withResolvers(), Promise.withResolvers()];
  const o = new PassThrough(),
    done = finish(o);
  o.on('data', (b) => parts.push(Buffer.from(b)));
  async function* one() {
    yield await gates[1].promise;
  }
  const input = mixed ? { list: [gates[0].promise], sequence: one() } : { list: gates.map((g) => g.promise) };
  renderToPipeableStream(input, {}, { onError: (e) => o.destroy(e) }).pipe(o);
  await until(() => parts.length === 1, 'missing prefix');
  gates[first].resolve(first ? 'pear' : 'lime');
  await until(() => parts.length === 2, 'missing first answer');
  gates[1 - first].resolve(first ? 'lime' : 'pear');
  await done;
  assert.equal(parts.length, 3);
  return parts;
}
async function replay(parts, first, reverse, late, probe, mixed) {
  const s = new PassThrough(),
    end = finish(s),
    root = createFromNodeStream(s, manifest);
  const node = document.body.appendChild(document.createElement('div')),
    r = createRoot(node);
  let at = 0,
    list;
  const order = reverse ? [1, 0] : [0, 1],
    reg = [],
    wake = [],
    reads = [],
    submit = [],
    commits = [];
  const snapshot = () => Array.from(node.querySelectorAll('li'), (e) => e.textContent);
  const observer = new window.MutationObserver(() => {
    if (node.querySelector('ol')) commits.push([at, snapshot()]);
  });
  observer.observe(node, { childList: true, subtree: true });
  function App() {
    const vals = [];
    for (const id of order) {
      const read = client.use(list[id]);
      const v = mixed && id === 1 ? read.value : read;
      if (mixed && id === 1) assert.equal(read.done, false);
      reads.push([at, id, v]);
      vals.push(v);
    }
    const result = h('ol', null, h('li', null, vals[0]), h('li', null, vals[1]));
    submit.push([at, [...order], vals]);
    return result;
  }
  const mount = () =>
    flushSync(() => r.render(h(client.Suspense, { fallback: h('i', null, 'waiting') }, h(App))));
  try {
    s.write(parts[0]);
    const value = await root;
    list = mixed ? [value.list[0], value.sequence.next()] : value.list;
    if (probe)
      list.forEach((p, i) => {
        const then = p.then;
        Object.defineProperty(p, 'then', {
          value: function (ok, fail) {
            const ticket = reg.length;
            reg.push([at, i]);
            return then.call(
              this,
              (v) => {
                wake.push([at, i, ticket]);
                return ok(v);
              },
              fail
            );
          },
        });
      });
    if (!late) {
      mount();
      assert.equal(node.innerHTML, '<i>waiting</i>');
    }
    at = 1;
    s.write(parts[1]);
    await turn();
    if (!late && first === order[0])
      await until(() => reads.length > 0 && (!probe || reg.some((x) => x[1] !== first)), 'second read');
    assert.equal(submit.length, 0);
    assert.deepEqual(snapshot(), []);
    at = 2;
    s.end(parts[2]);
    await end;
    if (late) mount();
    await until(() => commits.length > 0, 'missing commit');
    await turn();
    assert.deepEqual(
      node.innerHTML,
      reverse ? '<ol><li>pear</li><li>lime</li></ol>' : '<ol><li>lime</li><li>pear</li></ol>'
    );
    return { mixed, first, reverse, late, reg, wake, reads, submit, commits };
  } finally {
    observer.disconnect();
    r.unmount();
    node.remove();
  }
}
const runs = [];
try {
  for (const mixed of [false, true])
    for (const first of [0, 1]) {
      const parts = await capture(first, mixed);
      for (const reverse of [false, true])
        for (const late of [false, true]) {
          const direct = await replay(parts, first, reverse, late, false, mixed);
          const record = await replay(parts, first, reverse, late, true, mixed);
          assert.deepEqual({ ...record, reg: [], wake: [] }, direct);
          runs.push(record);
        }
    }
} finally {
  window.close();
}

const compare = traceCheck(
  new URL('../../../../tree/l4/flight-wire/', import.meta.url),
  'TraceRenderService',
  []
);
const good = await compare(runs);
assert.equal(good.status, 'success', JSON.stringify(good).slice(0, 420));
assert.equal(good.distinctStates, 16);
for (const [name, change] of [
  ['Registrations', (r) => r[0].reg.pop()],
  ['Registrations', (r) => (r[4].wake[0][0] = 1)],
  ['Registrations', (r) => (r[2].wake[0][2] = 2)],
  ['Registrations', (r) => r[9].reg.push([2, 1])],
  ['StableReads', (r) => (r[14].reads[0][2] = 'lime')],
  ['StableReads', (r) => (r[6].reads[0][2] = 'lime')],
  ['StableReads', (r) => r[1].submit[0][1].reverse()],
  ['StableReads', (r) => (r[3].submit[0][0] = 1)],
  ['PrimaryCommit', (r) => r[5].commits[0][1].reverse()],
  ['PrimaryCommit', (r) => (r[0].commits[0][0] = 1)],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log('PASS two lists, two settlement orders, sixteen paired renderer programs and ten controls');
