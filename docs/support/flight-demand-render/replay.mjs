// Positive authored replays of the LLP 0162 B2 renderer over two demand policies.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Session } from 'node:inspector/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setTimeout } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { recordProfiles } from '../../../scripts/flight-record-yield-fixture.mjs';
import { loadProductionFlight, until } from '../../../scripts/flight-production-replay.mjs';
import { longFieldsRows, profiles } from '../../../scripts/flight-long-fields-fixture.mjs';

const [artifactArg, reportArg, mode] = process.argv.slice(2);
const recordYields = mode === '--record-yields';
const longFields = mode === "--long-fields";
const composition = mode === '--composition' || recordYields || longFields;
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
const inputs = longFields ? Object.entries(profiles).map(([name, terminal]) => ({
  name, yields: ['item'], terminal, surplus: 1,
  bytes: capture('check-flight-long-fields-return-source.mjs', [artifacts, report, 'capture', name]),
})) : recordYields ? Object.entries(recordProfiles).map(([name, profile]) => ({
  name, yields: profile.items, surplus: 3 - profile.items.length, profile,
  bytes: capture('check-flight-iterator-callbacks-source.mjs',
    ['--record-yields', artifacts, report, name]),
})) : [
  ...[
    ['zero', []], ['mixed', [[1], '', 'é']],
    ['hint-0', ['']], ['hint-1', ['']], ['hint-2', ['']],
  ].map(([name, yields]) => ({ name, yields, terminal: undefined,
    surplus: name.startsWith('hint-') ? 1 : 2,
    bytes: capture('check-flight-iterator-callbacks-source.mjs', [artifacts, report, name]) })),
  ...(composition ? [] : [['scalar', 42], ['record-inline', { leaf: 42 }], ['text', longReturn]]
    .map(([name, terminal]) => ({ name, yields: [longYield, ''], terminal, surplus: 2,
      bytes: capture('check-flight-owed-returns-source.mjs',
        [artifacts, report, 'unused-in-capture', '--text-yields', name]) }))),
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

function longFieldText(first, middle, last) {
  return first + '|' + (middle === null ? 'null' : 'unexpected middle') + last;
}

function Position({ chunk, kind }) {
  const result = use(chunk);
  let value;
  if (kind === 'array') value = String(result.value[0]);
  if (kind === 'number') value = String(result.value);
  if (kind === 'record') value = String(result.value.leaf);
  if (kind === 'xy') value = result.value.x + '|' + result.value.y;
  if (kind === 'string') value = result.value;
  if (kind === 'one-field' || kind === 'two-fields') {
    value = longFieldText(result.value.first, result.value.middle,
      kind === 'two-fields' ? '|' + result.value.last : '');
  }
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

// V8 coverage observes the production paths without replacing a chunk's
// then, modifying React, or adding a listener to an iterator position.
async function checkComposition() {
  const inspector = new Session();
  inspector.connect();
  await inspector.post('Profiler.enable');
  await inspector.post('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
  async function rendererPaths() {
    const { result } = await inspector.post('Profiler.takePreciseCoverage');
    const renderer = result.find(({ url }) => url.endsWith('/react-dom-client.production.js'));
    const paths = Object.fromEntries((renderer?.functions ?? [])
      .filter(({ functionName }) => ['trackUsedThenable', 'attachContextPreservingListener',
        'pingSuspendedRoot', 'resolveRetryWakeable'].includes(functionName))
      .map(({ functionName, ranges }) => [functionName, ranges[0].count]));
    if (recordYields) paths.settle = 0;
    if (recordYields && renderer) {
      const source = readFileSync(new URL(renderer.url), 'utf8');
      const settle = renderer.functions.find(({ ranges: [range] }) =>
        source.slice(range.startOffset, range.endOffset) ===
          'function () {\n      return resolve();\n    }');
      paths.settle = settle?.ranges[0].count ?? 0;
    }
    return paths;
  }

  async function render(input, slices, dispatches, policy) {
    const { yields, surplus, profile, terminal } = input;
    const count = yields.length + 1 + surplus;
    const terminalKind = longFields ? (input.name === 'one' ? 'one-field' : 'two-fields') : 'undefined';
    const kinds = Object.freeze([...yields.map(value =>
      Array.isArray(value) ? 'array' : typeof value === 'string' ? 'string' :
        Object.hasOwn(value, 'leaf') ? 'record' : 'xy'),
      terminalKind, ...Array(surplus).fill('undefined')]);
    const terminalText = longFields ? longFieldText(terminal.first, terminal.middle,
      input.name === 'one' ? '' : '|' + terminal.last) : '';
    const expected = [...yields.map((value, i) => ['p', 'yield:' +
      (kinds[i] === 'record' ? value.leaf : kinds[i] === 'xy' ? value.x + '|' + value.y : value)]),
      ['p', 'done:' + terminalText], ...Array(surplus).fill(['p', 'done:'])];
    const container = document.createElement('div');
    document.body.append(container);
    const react = createRoot(container);
    const stream = new PassThrough();
    const mutations = new dom.window.MutationObserver(() => {});
    mutations.observe(container, { subtree: true, childList: true, characterData: true });
    const cells = [];
    const rows = [];
    const demand = [];
    let root, frame = -1, regular = 0, eof = false, submitted = false, suspended;
    const closeRow = longFields ? dispatches.filter(([, row]) => row[1] !== 72).length : 3 + (profile?.rows.length ?? yields.length);
    const writer = profile && 2 + profile.fill;
    const pending = ['root', 'intermediate', 'definition', 'writer'].includes(policy);
    const wakes = [];
    let sequence;
    function request(n) {
      while (cells.length < n) {
        cells.push(sequence.next());
        demand.push({ ordinal: cells.length, frame, regular, eof });
      }
    }
    function submit() {
      assert.equal(cells.length, count);
      assert.equal(new Set(cells).size, count);
      assert(!submitted);
      submitted = true;
      react.render(h(App, { C: Object.freeze(cells), kinds }));
    }
    globalThis.__rtlaFlightClient = (event, ...args) => {
      if (event === 'row') {
        if (args[1] !== 72) regular++;
        rows.push([frame, args]);
      }
      if (event === 'close') {
        assert(!eof);
        assert.equal(regular, closeRow);
        eof = true;
      }
    };
    try {
      await rendererPaths();
      createFromNodeStream(stream, manifest).then(value => {
        assert.equal(root, undefined);
        if (longFields) assert.equal(value.h, null);
        root = value;
        sequence = root.sequence;
        if (policy === 'root') {
          request(count);
          submit();
        }
      });
      for (const [index, bytes] of slices.entries()) {
        frame = index;
        const observe = profile && suspended && regular < writer;
        if (observe) await rendererPaths();
        const before = rows.length;
        if (bytes.length) stream.write(bytes);
        assert.equal(mutations.takeRecords().length, 0);
        if (observe) {
          const paths = await rendererPaths();
          wakes.push({ regular, ...paths });
          const [[, [id, tag]] = []] = rows.slice(before);
          if (tag === 84 && id !== 1) assert.equal(paths.settle, 0);
          if (regular === writer) {
            assert(paths.settle > 0, 'selected writer did not deliver a React wake');
          }
        }
        if (!root) continue;
        if (policy === 'intermediate' && regular === 2) request(1);
        if (policy === 'intermediate' && !submitted && regular === 3 && regular < closeRow) {
          request(count);
          submit();
        }
        if (profile && regular === 2 && ['definition', 'model', 'close'].includes(policy)) {
          request(count);
        }
        if ((policy === 'definition' && regular === writer - 1) ||
            (policy === 'model' && regular === writer)) submit();

        if (policy === 'writer' && regular === 4) request(2);
        if (policy === 'writer' && regular === closeRow - 1 && !submitted) {
          request(count);
          submit();
        }
        if (policy === 'split-EOF' && regular === 2) request(1);
        if (longFields && policy === 'split-EOF' && regular === closeRow) request(2);
        if (policy === 'close' && regular === closeRow && !submitted) {
          request(count);
          submit();
        }
        if (pending && submitted && !suspended) {
          await until(() => profile
            ? container.firstElementChild?.children[profile.focus - 1]?.localName === 'i'
            : container.querySelector('main > i'), 'owed fallback did not commit');
          suspended = await rendererPaths();
          assert(suspended.trackUsedThenable > 0);
          assert(suspended.attachContextPreservingListener > 0);
          assert.equal(suspended.pingSuspendedRoot ?? 0, 0);
        }
        if (longFields && pending && submitted && regular === closeRow - 1) {
          const positions = container.querySelector('main')?.children;
          assert.equal(positions?.[1]?.localName, 'i', 'terminal visible before C');
          assert.equal(positions?.[2]?.localName, 'i', 'surplus visible before C');
        }
      }
      const closed = finished(stream, { signal: AbortSignal.timeout(2000) });
      stream.end();
      await closed;
      assert(eof && root);
      if (!submitted) {
        assert.equal(cells.length, policy === 'split-EOF' ? (longFields ? 2 : 1) : 0);
        assert.equal(container.childNodes.length, 0);
        request(count);
        submit();
      }
      await until(() => container.querySelectorAll('main > p').length === count,
        'owed primary tree did not commit');
      if (longFields) await setTimeout(0);
      const paths = await rendererPaths();
      if (pending) assert([paths, ...wakes].some(sample =>
        sample.pingSuspendedRoot > 0 || sample.resolveRetryWakeable > 0));
      assert(paths.trackUsedThenable > 0);
      assert.deepEqual(rows, dispatches);
      assert.equal(container.children.length, 1);
      assert.equal(container.firstElementChild.localName, 'main');
      const tree = Array.from(container.firstElementChild.children, node =>
        [node.localName, node.textContent]);
      assert.deepEqual(tree, expected);
      return { demand, rows, suspended, wakes, paths, tree };
    } finally {
      delete globalThis.__rtlaFlightClient;
      mutations.disconnect();
      stream.destroy();
      react.unmount();
      container.remove();
    }
  }

  function split(bytes, cuts) {
    return cuts.map((end, i) => bytes.subarray(cuts[i - 1] ?? 0, end));
  }

  function dispatches(recipe, slices) {
    let end = 0;
    const cuts = slices.map(bytes => end += bytes.length);
    return recipe.map(({ dispatch, row }) => [cuts.findIndex(cut => cut >= dispatch), row]);
  }

  let runs = 0;
  try {
    for (const input of inputs) {
      const recipe = frames(input.bytes);
      if (longFields) assert.deepEqual(recipe.map(({ row }) => row), longFieldsRows(input.terminal));
      const cuts = [...new Set(recipe.flatMap(({ end, dispatch }) => [end, dispatch]))].sort((a, b) => a - b);
      const original = split(input.bytes, cuts);
      const variants = [['authored', original]];
      if (longFields) {
        assert.equal(recipe[0].row[1], 72);
        variants.push(['erased', [Buffer.alloc(0), ...original.slice(1)]]);
      }
      if (recordYields) {
        assert.deepEqual(recipe.map(({ row }) => row), [
          [0, 72, 'D"https://example.test"'],
          [1, 120, ''], [0, 0, '{"h":null,"sequence":"$1"}'],
          ...input.profile.rows, [1, 67, ''],
        ]);
        variants.push(['erased', [Buffer.alloc(0), ...original.slice(1)]]);
      } else if (input.name.startsWith('hint-')) {
        const hint = recipe.findIndex(({ row }) => row[1] === 72);
        assert.equal(hint, 0);
        assert.equal(original[0].length, recipe[hint].end);
        variants.push(['erased', [Buffer.alloc(0), ...original.slice(1)]]);
        // The admitted client placement after the empty header uses the
        // same captured legal rows. Move the C row's first byte into
        // the vacated hint callback when erasing that successor.
        const [hintBytes, ...regular] = original;
        const close = Buffer.concat(regular.slice(-2));
        assert.equal(close.toString(), '1:C\n');
        const prefix = regular.slice(0, -2);
        variants.push(['successor', [...prefix, hintBytes, close.subarray(0, 1), close.subarray(1)]]);
        variants.push(['resplit', [...prefix, close.subarray(0, 1), Buffer.alloc(0), close.subarray(1)]]);
      }
      const policies = recordYields ? ['root', 'definition', 'model', 'close', 'split-EOF', 'EOF'] :
        ['root', 'intermediate', 'close', 'split-EOF', 'EOF'];
      if (longFields) policies.push('writer');
      for (const policy of policies) {
        if (input.name === 'zero' && policy === 'intermediate') continue;
        const results = {};
        for (const [name, slices] of variants) {
          results[name] = await render(input, slices,
            dispatches(frames(Buffer.concat(slices)), slices), policy);
          runs++;
        }
        for (const [a, b] of [['authored', 'erased'], ['successor', 'resplit']]) {
          if (!results[b]) continue;
          assert.deepEqual(results[a].rows.filter(([, row]) => row[1] !== 72), results[b].rows);
          assert.deepEqual(results[a].demand, results[b].demand);
          assert.deepEqual(results[a].tree, results[b].tree);
        }
        writeFileSync(join(report, input.name + '-' + policy + '.json'),
          JSON.stringify(results, null, 2) + '\n');
      }
    }
  } finally {
    await inspector.post('Profiler.stopPreciseCoverage');
    inspector.disconnect();
  }
  console.log(runs + ' pinned Flight/React DOM composition replays passed');
}

if (composition) {
  await checkComposition();
} else {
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
}
