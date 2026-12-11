// Positive authored replays of the LLP 0162 B2 renderer over two demand policies.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setTimeout } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { loadProductionFlight, until } from '../../../scripts/flight-production-replay.mjs';

const [artifactArg, reportArg] = process.argv.slice(2);
assert(artifactArg && reportArg, 'usage: replay.mjs <offline worktree> <new report directory>');
const worktree = resolve(artifactArg);
const report = resolve(reportArg);
const artifacts = join(worktree, '.react');
assert.deepEqual(readFileSync(join(worktree, 'pnpm-lock.yaml')),
  readFileSync(new URL('../../../pnpm-lock.yaml', import.meta.url)));
assert.equal(readFileSync(join(artifacts, 'dom.sha'), 'utf8'),
  readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8'));
const { createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const load = createRequire(join(artifacts, 'source/build/node_modules/react/package.json'));
const { JSDOM } = createRequire(join(worktree, 'harness/package.json'))('jsdom');
const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
const { createElement: h, Suspense, use } = load('react');
const { createRoot } = load('react-dom/client');
mkdirSync(report);

function capture(runner, args) {
  return Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
    fileURLToPath(new URL('../../../scripts/' + runner, import.meta.url)),
    ...args], { encoding: 'utf8', timeout: 8000 }), 'base64');
}

const longYield = 'é'.repeat(2048);
const longReturn = 'é'.repeat(1366);
const inputs = [
  ...[
    ['zero', []], ['mixed', [[1], '', 'é']],
    ['hint-0', ['']], ['hint-1', ['']], ['hint-2', ['']],
  ].map(([name, yields]) => ({ name, yields, terminal: undefined,
    surplus: name.startsWith('hint-') ? 1 : 2,
    bytes: capture('check-flight-iterator-callbacks-source.mjs', [artifacts, report, name]) })),
  ...[['scalar', 42], ['record-inline', { leaf: 42 }], ['text', longReturn]]
    .map(([name, terminal]) => ({ name, yields: [longYield, ''], terminal, surplus: 2,
      bytes: capture('check-flight-owed-returns-source.mjs',
        [artifacts, report, 'unused-in-capture', '--text-yields', name]) })),
];

function frames(bytes) {
  const entries = [];
  for (let start = 0; start < bytes.length;) {
    const colon = bytes.indexOf(58, start);
    assert(colon >= start);
    const id = Number.parseInt(bytes.toString('ascii', start, colon) || '0', 16);
    const first = bytes[colon + 1];
    const tag = [72, 84, 120, 67].includes(first) ? first : 0;
    const text = tag === 84;
    const delimiter = bytes.indexOf(text ? 44 : 10, colon + 1);
    assert(delimiter > colon);
    const length = text ? Number.parseInt(bytes.toString('ascii', colon + 2, delimiter), 16) : 0;
    const end = delimiter + 1 + length;
    assert(end <= bytes.length);
    const body = bytes.toString('utf8', text ? delimiter + 1 : colon + 1 + Number(tag !== 0),
      text ? end : delimiter);
    entries.push({ end, dispatch: end + Number(text && length === 0), row: [id, tag, body] });
    start = end;
  }
  return entries;
}

function Position({ chunk, kind }) {
  const result = use(chunk);
  let value;
  if (kind === 'array') value = String(result.value[0]);
  if (kind === 'number') value = String(result.value);
  if (kind === 'record') value = String(result.value.leaf);
  if (kind === 'string') value = result.value;
  return h('p', null, (result.done ? 'done:' : 'yield:') + (kind === 'undefined' ? '' : value));
}

function App({ C, kinds }) {
  return h('main', null, C.map((chunk, i) =>
    h(Suspense, { key: i, fallback: h('i', null, 'waiting') }, h(Position, { chunk, kind: kinds[i] }))));
}

async function replay(input, recipe, cuts, policy) {
  const { bytes, yields, terminal, surplus } = input;
  const expected = [...yields, terminal, ...Array(surplus).fill(undefined)];
  const kinds = expected.map(value => Array.isArray(value) ? 'array' :
    value && typeof value === 'object' ? 'record' : typeof value);
  const text = expected.map((value, i) => (i < yields.length ? 'yield:' : 'done:') +
    (value === undefined ? '' : String(kinds[i] === 'record' ? value.leaf : value)));
  const container = document.createElement('div');
  document.body.append(container);
  const react = createRoot(container);
  const stream = new PassThrough();
  const events = [];
  const witnessed = [];
  let offset = 0;
  let phase = 'setup';
  let decoded, C;
  let eof = 0;
  let inFlight = false;
  const rows = [];
  const mutations = new dom.window.MutationObserver(() => {});
  mutations.observe(container, { subtree: true, childList: true, characterData: true });
  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'close') {
      eof++;
      events.push(['EOF', offset, C?.length ?? 0]);
    }
    if (event === 'row') rows.push({ offset, row: args });
  };
  function submit() {
    assert.equal(C, undefined);
    C = [];
    for (let i = 0; i < expected.length; i++) C.push(decoded.sequence.next());
    assert.equal(new Set(C).size, expected.length);
    events.push(['submit', phase, offset, C.length]);
    react.render(h(App, { C, kinds }));
  }
  function attach(label) {
    C.forEach((chunk, i) => {
      let calls = 0;
      chunk.then(value => {
        assert.equal(++calls, 1);
        assert.equal(value.done, i >= yields.length);
        assert.deepEqual(value.value, expected[i]);
        if (label === 'before-fill') witnessed[i] = value;
        if (label === 'after-EOF' && policy === 'root') assert.equal(value, witnessed[i]);
        events.push(['grant', label, i + 1, phase, offset, inFlight,
          Object.hasOwn(value, 'value')]);
      });
    });
  }
  try {
    createFromNodeStream(stream, manifest).then(value => {
      assert.equal(decoded, undefined);
      decoded = value;
      events.push(['root', phase, offset]);
      if (policy === 'root') submit();
    });
    const prefix = recipe.find(entry => entry.row[0] === 0 && entry.row[1] === 0).end;
    for (const end of cuts) {
      phase = 'feed';
      const previous = offset;
      offset = end;
      inFlight = true;
      stream.write(bytes.subarray(previous, end));
      inFlight = false;
      assert.equal(mutations.takeRecords().length, 0, 'React mutated the container during a Flight write');
      if (end === prefix && policy === 'root') {
        assert(decoded);
        phase = 'before-fill';
        attach('before-fill');
        assert.equal(events.filter(([event]) => event === 'grant').length, 0);
        await until(() => container.querySelectorAll('main > i').length === expected.length,
          'pending positions did not commit fallbacks');
        events.push(['fallback', offset, expected.length]);
      }
    }
    phase = 'close';
    const closed = finished(stream, { signal: AbortSignal.timeout(2000) });
    stream.end();
    await closed;
    assert.equal(eof, 1);
    assert(decoded);
    assert.deepEqual(events.filter(([event]) => event === 'root'), [['root', 'feed', prefix]]);
    assert.deepEqual(events.filter(([event]) => event === 'EOF'),
      [['EOF', bytes.length, policy === 'root' ? expected.length : 0]]);
    if (policy === 'EOF') {
      assert.equal(C, undefined);
      assert.equal(container.childNodes.length, 0);
    }
    phase = 'after-EOF';
    if (policy === 'EOF') submit();
    attach('after-EOF');
    await until(() => container.querySelectorAll('main > p').length === expected.length,
      'primary positions did not commit');
    await setTimeout(0);
    assert.equal(container.children.length, 1);
    assert.equal(container.firstElementChild.localName, 'main');
    assert.deepEqual(Array.from(container.firstElementChild.children, node =>
      [node.localName, node.textContent]), text.map(value => ['p', value]));
    const grants = events.filter(([event]) => event === 'grant');
    assert.equal(grants.length, expected.length * (policy === 'root' ? 2 : 1));
    const yieldFrames = recipe.filter(({ row: [id, tag] }) => id === 1 && (tag === 0 || tag === 84));
    const terminalFrame = recipe.find(({ row: [id, tag] }) => id === 1 && tag === 67);
    assert.equal(yieldFrames.length, yields.length);
    const ordinal = Array.from({ length: expected.length }, (_, i) => i + 1);
    if (policy === 'root') {
      assert.deepEqual(grants.filter(([, label]) => label === 'before-fill'), ordinal.map((n, i) =>
        ['grant', 'before-fill', n, 'feed',
          cuts.find(cut => cut >= (yieldFrames[i] ?? terminalFrame).dispatch), true,
          i < yields.length || (i === yields.length && terminal !== undefined)]));
    }
    assert.deepEqual(grants.filter(([, label]) => label === 'after-EOF'), ordinal.map((n, i) =>
      ['grant', 'after-EOF', n, 'after-EOF', bytes.length, false,
        i < yields.length || (i === yields.length && terminal !== undefined) ||
        (i > yields.length && policy === 'EOF')]));
    assert.deepEqual(rows, recipe.map(({ dispatch, row }) =>
      ({ offset: cuts.find(cut => cut >= dispatch), row })));
    return { events, rows, text };
  } finally {
    delete globalThis.__rtlaFlightClient;
    mutations.disconnect();
    stream.destroy();
    react.unmount();
    container.remove();
  }
}

let pairs = 0;
for (const input of inputs) {
  const recipe = frames(input.bytes);
  const prefix = recipe.find(entry => entry.row[0] === 0 && entry.row[1] === 0).end;
  const shapes = {
    prefix: [prefix, input.bytes.length],
    frames: recipe.map(({ end }) => end),
    landmarks: [...new Set(recipe.flatMap(({ end, dispatch }) =>
      [end - 1, end, dispatch]))].sort((a, b) => a - b),
  };
  for (const [shape, cuts] of Object.entries(shapes)) {
    const early = await replay(input, recipe, cuts, 'root');
    const late = await replay(input, recipe, cuts, 'EOF');
    assert.deepEqual(early.rows, late.rows);
    assert.deepEqual(early.text, late.text);
    writeFileSync(join(report, input.name + '-' + shape + '.json'),
      JSON.stringify({ cuts, early, late }, null, 2) + '\n');
    pairs++;
  }
}
console.log(pairs + ' paired pinned Flight/React DOM replays passed');
