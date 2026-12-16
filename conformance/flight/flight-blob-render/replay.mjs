import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Session } from 'node:inspector/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { loadProductionFlight, until } from '../../../scripts/flight/shared/production-replay.mjs';
import { orders, produceOutcomeBlobs } from '../../../scripts/flight/blobs/fixtures/outcome-blob-fixture.mjs';
import { produceRootBlob, profiles, sourceOrders } from '../../../scripts/flight/blobs/fixtures/root-blob-fixture.mjs';

const [artifactArg, reportArg] = process.argv.slice(2);
assert(artifactArg && reportArg, 'usage: replay.mjs <offline worktree> <new report directory>');
const worktree = resolve(artifactArg);
const report = resolve(reportArg);
const artifacts = join(worktree, '.react');
assert.deepEqual(readFileSync(join(worktree, 'pnpm-lock.yaml')),
  readFileSync(new URL('../../../pnpm-lock.yaml', import.meta.url)));
assert.equal(readFileSync(join(artifacts, 'dom.sha'), 'utf8'),
  readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8'));
const flight = loadProductionFlight(artifacts);
const load = createRequire(join(artifacts, 'source/build/node_modules/react/package.json'));
const { JSDOM } = createRequire(join(worktree, 'harness/package.json'))('jsdom');
const dom = new JSDOM('<!doctype html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
const { createElement: h, Suspense, use } = load('react');
const { createRoot } = load('react-dom/client');
mkdirSync(report);

const inspector = new Session();
inspector.connect();
await inspector.post('Profiler.enable');
await inspector.post('Profiler.startPreciseCoverage', { callCount: true, detailed: true });

async function paths() {
  const { result } = await inspector.post('Profiler.takePreciseCoverage');
  const renderer = result.find(({ url }) => url.endsWith('/react-dom-client.production.js'));
  const names = ['trackUsedThenable', 'attachContextPreservingListener',
    'pingSuspendedRoot', 'resolveRetryWakeable'];
  const counts = Object.fromEntries(names.map(name => [name, 0]));
  counts.settle = 0;
  if (!renderer) return counts;
  const source = readFileSync(new URL(renderer.url), 'utf8');
  for (const { functionName, ranges: [range] } of renderer.functions) {
    if (names.includes(functionName)) counts[functionName] += range.count;
    if (source.slice(range.startOffset, range.endOffset) === 'function () {\n      return resolve();\n    }') {
      counts.settle += range.count;
    }
  }
  return counts;
}

const describe = blob => [blob instanceof Blob ? 'Blob' : 'other', blob.size, blob.type].join(':');
const wake = p => p.pingSuspendedRoot + p.resolveRetryWakeable;
const tick = async () => { await setImmediate(); await setImmediate(); };

async function replay({ emitted, blobs, labels }, outcome, items, policy) {
  const source = outcome ? [blobs.Y, blobs.U] : blobs;
  const count = items + 3;
  const expected = outcome
    ? ['yield:' + describe(source[0]), 'done:' + describe(source[1]), 'done:', 'done:']
    : [describe(source[0]), ...Array.from({ length: items }, (_, i) => 'yield:' + i),
      'done:', 'done:', 'done:', describe(source[1])];
  const container = document.body.appendChild(document.createElement('div'));
  const react = createRoot(container);
  const input = new PassThrough();
  const observer = new dom.window.MutationObserver(() => {});
  observer.observe(container, { childList: true, subtree: true, characterData: true });
  const returned = [];
  const rendered = [];
  const calls = [];
  const seen = new Set();
  const registration = [];
  const dispatch = [];
  const clientEvents = [];
  const errors = [];
  let iterator, root, capture, renderedResult, step = -1;
  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'row' || event === 'close') clientEvents.push([event, ...args]);
  };

  function request(n) {
    while (returned.length < n) {
      returned.push(iterator.next());
      calls.push(step);
    }
  }

  function Position({ chunk, i }) {
    const result = use(chunk);
    if (outcome && i === 0) assert(seen.has('Y'));
    if (i >= items) assert(seen.has('C'));
    if (outcome && i === items) assert(seen.has('U'));
    if (!outcome && i < items) assert(seen.has(i));
    if (rendered[i] === undefined) rendered[i] = { chunk, result };
    else {
      assert.equal(rendered[i].chunk, chunk);
      assert.equal(rendered[i].result, result);
    }
    const value = outcome && i < 2 ? describe(result.value)
      : !outcome && i < items ? result.value.n : '';
    return h('p', null, (result.done ? 'done:' : 'yield:') + value);
  }

  function Result({ chunk }) {
    const result = use(chunk);
    assert(seen.has('q') && seen.has('result'));
    if (renderedResult !== undefined) assert.equal(renderedResult, result);
    renderedResult = result;
    return h('p', null, describe(result));
  }

  function App({ chunks }) {
    return h('main', null,
      outcome ? null : h('p', null, describe(root.direct)),
      ...chunks.map((chunk, i) => h(Suspense, { key: i, fallback: h('i', null, 'waiting') },
        h(Position, { chunk, i }))),
      outcome ? null : h(Suspense, { key: 'result', fallback: h('i', null, 'waiting') },
        h(Result, { chunk: root.result })));
  }

  async function submit() {
    await tick();
    assert.equal(capture, undefined);
    assert.equal(container.childNodes.length, 0);
    assert.equal(returned.length, count);
    assert.equal(new Set(returned).size, count);
    capture = Object.freeze(returned.slice());
    react.render(h(App, { chunks: capture }));
  }

  const readTree = () => Array.from(container.querySelector('main')?.children ?? [],
    node => [node.localName, node.textContent]);
  const expectedTree = expected.map(value => ['p', value]);
  try {
    await paths();
    flight.createFromNodeStream(input, flight.manifest).then(value => {
      root = value;
      iterator = root.sequence[Symbol.asyncIterator]();
      if (policy === 'early') request(count);
      if (!seen.has('C') && policy.startsWith('mixed')) request(count - 1);
    }, error => errors.push(error));

    for (const [i, row] of emitted.entries()) {
      step = i;
      const role = labels[i];
      seen.add(role);
      observer.takeRecords();
      const bytes = Buffer.allocUnsafeSlow(row.bytes.length);
      row.bytes.copy(bytes);
      // Split every row at its final byte, then retain the complete-row cut.
      input.write(bytes.subarray(0, -1));
      assert.deepEqual(clientEvents.splice(0), []);
      input.write(bytes.subarray(-1));
      const tagged = /^[xXC]/.test(row.payload) && !row.binary;
      assert.deepEqual(clientEvents.splice(0), row.binary ? [] :
        [['row', row.id, tagged ? row.payload.charCodeAt(0) : 0, tagged ? row.payload.slice(1) : row.payload]]);
      assert.equal(Boolean(root), seen.has(outcome ? 'root' : 'direct'));
      assert.deepEqual(observer.takeRecords(), []);
      const inside = await paths();
      assert.equal(wake(inside), 0);
      assert.equal(inside.trackUsedThenable, 0);
      const canWake = outcome ? ['C', 'Y', 'U'].includes(role)
        : role === 'C' || role === 'result' || typeof role === 'number';
      if (!canWake) assert.equal(inside.settle, 0, 'unexpected wake at ' + role);
      dispatch.push([role, inside.settle]);

      if (root && !capture && (policy === 'early' ||
          (seen.has('C') && ['mixed-C', 'after-C'].includes(policy)))) {
        request(count);
        await submit();
        const waits = Array.from({ length: count }, (_, k) => outcome
          ? k === 0 ? !seen.has('Y') : k === 1 ? !(seen.has('C') && seen.has('U')) : !seen.has('C')
          : k < items ? !labels.slice(0, i + 1).includes(k) : !seen.has('C'));
        if (!outcome) waits.push(!seen.has('result'));
        if (waits.some(Boolean)) {
          await until(() => readTree().filter(([tag]) => tag === 'i').length === waits.filter(Boolean).length,
            'initial fallback commit');
          const tree = readTree().slice(outcome ? 0 : 1);
          assert.deepEqual(tree.map(([tag]) => tag === 'i'), waits);
          const registered = await paths();
          assert(registered.trackUsedThenable > 0);
          assert(registered.attachContextPreservingListener > 0);
          registration.push(registered);
        }
      }
      if (capture) {
        await tick();
        registration.push(await paths());
      }
    }
    const drained = finished(input, { signal: AbortSignal.timeout(3000) });
    input.end();
    await drained;
    assert.deepEqual(clientEvents.splice(0).map(([event]) => event), ['close']);
    assert.deepEqual(errors, []);
    step = emitted.length;
    if (!capture) {
      request(count);
      await submit();
    }
    await until(() => JSON.stringify(readTree()) === JSON.stringify(expectedTree), 'primary commit');
    await tick();
    registration.push(await paths());
    assert.deepEqual(readTree(), expectedTree);
    const close = labels.indexOf('C');
    if (policy.startsWith('mixed')) {
      assert(calls[count - 2] < close);
      assert.equal(calls[count - 1], policy === 'mixed-C' ? close : emitted.length);
    }
    for (const [i, chunk] of capture.entries()) {
      assert.equal(chunk, returned[i]);
      assert.equal(rendered[i].chunk, chunk);
      const late = await Promise.resolve(chunk);
      assert.equal(late, rendered[i].result);
      if (i > items) {
        assert.equal(late.value, undefined);
        assert.equal(Object.hasOwn(late, 'value'), calls[i] >= close);
      }
    }
    if (!outcome) assert.equal(await Promise.resolve(root.result), renderedResult);
    assert.deepEqual(readTree(), expectedTree);
    if (registration.some(p => p.attachContextPreservingListener)) {
      assert(dispatch.some(([, count]) => count > 0));
      assert(registration.some(p => wake(p) > 0));
    }
    return { policy, calls, dispatch, registration, tree: readTree() };
  } finally {
    delete globalThis.__rtlaFlightClient;
    observer.disconnect();
    react.unmount();
    input.destroy();
    container.remove();
  }
}

try {
  let checked = 0;
  async function check(name, captured, outcome, items) {
    const labels = captured.labels.map(role => !outcome && role === items ? 'C' : role);
    const root = labels.indexOf(outcome ? 'root' : 'direct');
    const close = labels.indexOf('C');
    const policies = root < close ? ['early', 'mixed-C', 'mixed-EOF', 'after-C', 'EOF']
      : ['after-C', 'EOF'];
    const results = [];
    for (const policy of policies) results.push(await replay({ ...captured, labels }, outcome, items, policy));
    checked += results.length;
    writeFileSync(join(report, name + '.json'), JSON.stringify(results, null, 2) + '\n');
  }
  for (const windows of [1, 2]) {
    for (const [i, order] of orders.entries()) {
      await check('outcome-' + windows + '-' + i,
        await produceOutcomeBlobs(flight.renderToPipeableStream, windows, order), true, 1);
    }
  }
  for (const [items, windows] of profiles) {
    for (const [i, order] of sourceOrders(items).entries()) {
      await check('root-' + items + '-' + i, await produceRootBlob(flight, items, windows, order), false, items);
    }
  }
  console.log(checked + ' pinned positive Blob renderer replays passed');
} finally {
  await inspector.post('Profiler.stopPreciseCoverage');
  inspector.disconnect();
  dom.window.close();
}
