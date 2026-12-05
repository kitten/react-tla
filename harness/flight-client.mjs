import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PassThrough, Writable } from 'node:stream';
import { mock } from 'node:test';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';

const target = process.argv[2];
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(process.env.NODE_ENV));
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
const built = new URL('../.react/source/build/node_modules/', import.meta.url);
const load = createRequire(target === 'pin' ? built : import.meta.url);
const expectedVersions = {
  react: '19.3.1', 'react-dom': '19.3.1', 'react-server-dom-webpack': '19.3.1',
  'react-reconciler': '0.34.0', scheduler: '0.28.0',
};
const versions = Object.fromEntries(Object.keys(expectedVersions).map(pkg => [
  pkg, load(pkg + '/package.json').version,
]));
if (target === 'pin') {
  for (const stamp of ['built', 'flight']) {
    assert.equal(readFileSync(new URL('../.react/' + stamp + '.sha', import.meta.url), 'utf8').trim(), pin);
  }
} else {
  assert.deepEqual(versions, expectedVersions);
}
const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const artifacts = [
  'react-server-dom-webpack-server.node', 'react-server-dom-webpack-client.node',
  'react.react-server', 'react-dom.react-server',
].map(name => {
  const files = Object.keys(load.cache).filter(file => file.endsWith(`/cjs/${name}.${process.env.NODE_ENV}.js`));
  assert.equal(files.length, 1, name);
  if (target === 'pin') assert(files[0].startsWith(decodeURIComponent(built.pathname)));
  return { name, sha256: createHash('sha256').update(readFileSync(files[0])).digest('hex') };
});
const provenance = { pin: target === 'pin' ? pin : null, versions, artifacts };
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
const digest = 'fixture-error';
const escaped = '$🍐';
const value = (kind, token = '', ref = 0) => ({ kind, value: token, ref });
const row = (kind, slot, token = '', ref = 0) => ({ kind, slot, value: token, ref });

async function produce(input, settle, reject) {
  const chunks = [];
  const errors = [];
  const sink = new Writable({ write(bytes, _, done) { chunks.push(Buffer.from(bytes)); done(); } });
  const done = finished(sink);
  renderToPipeableStream(input, {}, { onError(e) { errors.push(e.message); return digest; } }).pipe(sink);
  if (settle) {
    await setImmediate();
    settle();
  }
  await done;
  assert.deepEqual(errors, reject ? [digest] : []);
  const bytes = Buffer.concat(chunks);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  assert(text.endsWith('\n'));
  return text.slice(0, -1).split('\n').map(line => {
    const match = /^([0-9a-f]+|):(.*)$/.exec(line);
    assert(match, line);
    const [, hex, body] = match;
    return { line: line + '\n', id: parseInt(hex,16), body };
  });
}

async function fixture(name, { strings, eager, child, reject, missing }) {
  const deferred = child && Promise.withResolvers();
  const rows = await produce(
    child ? { child: deferred.promise } : { label: escaped },
    child && (() => reject ? deferred.reject(new Error(digest)) : deferred.resolve({ label: 'child' })),
    reject,
  );
  const metadata = rows.filter(({ body }) => /^[NDWJ]/.test(body));
  const data = rows.filter(r => !metadata.includes(r));
  assert.equal(data.length, child ? 2 : 1);
  assert.equal(data[0].id, 0);
  const rootModel = JSON.parse(data[0].body);
  if (child) {
    assert.deepEqual(Object.keys(rootModel), ['child']);
    assert.match(rootModel.child, /^\$@[0-9a-f]+$/);
    assert.equal(data[1].id, parseInt(rootModel.child.slice(2),16));
    assert.notEqual(data[1].id, 0);
    if (reject) {
      assert.equal(data[1].body[0], 'E');
      assert.equal(JSON.parse(data[1].body.slice(1)).digest, digest);
    } else {
      assert.deepEqual(JSON.parse(data[1].body), { label: 'child' });
    }
  } else {
    assert.deepEqual(rootModel, { label: '$' + escaped });
  }

  const probes = [];
  const word = [];
  const expected = [value('waiting'), value('waiting')];
  const actual = [...expected];
  const stream = new PassThrough({ objectMode: true });
  let childHandle;
  let chunkStage;
  if (target === 'pin') globalThis.__rtlaFlightClient = (...e) => {
    if (e[0] === 'stages') {
      assert.equal(chunkStage, undefined);
      chunkStage = e[1];
    } else {
      probes.push(e);
    }
  };
  const stages = () => {
    if (target !== 'pin') return undefined;
    assert.equal(typeof chunkStage, 'function', 'missing pinned stage probe');
    // Translate wire IDs to fixture slots without creating chunks by lookup.
    return [chunkStage(data[0].id), child ? chunkStage(data[1].id) : 'absent'];
  };
  function compareProbes(from, prefix) {
    assert.deepEqual(probes.slice(from), target === 'pin' ? prefix : [], name);
  }
  // Freeze the optional profiling timer, not Node stream or promise turns.
  // Otherwise the development profiler may initialize a retained model.
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const root = createFromNodeStream(stream, manifest);
    compareProbes(0, [['create'], ['root']]);
    // Debug rows are checked for framing by the production projector and
    // passed through unchanged. They are outside the model's result alphabet.
    for (const item of metadata) stream.write(strings ? item.line : Buffer.from(item.line));
    await setImmediate();
    const initialStages = stages();
    const rootOutcome = child ? value('fulfilled', '', 1) : value('fulfilled', escaped);
    const childOutcome = missing ? value('missing') : reject ? value('rejected', digest) : value('fulfilled', 'child');
    const init = (slot) => [
      ['initialize', 'resolved_model', data[slot].body],
      ...(slot === 0 ? [['revive', child ? rootModel.child : '$' + escaped]] : []),
    ];
    let closed = false;
    const delivered = new Set();
    const read = new Set();
    async function step(kind, { slot = 0, logical, bytes, pinEvents = [], act } = {}) {
      const from = probes.length;
      if (act) act();
      else stream.write(bytes);
      await setImmediate();
      compareProbes(from, pinEvents);
      for (const i of read) {
        if (i === 0 && delivered.has(i)) expected[i] = rootOutcome;
        if (i === 1 && (delivered.has(i) || closed)) expected[i] = childOutcome;
      }
      assert.deepEqual(actual, expected, `${name} after ${kind}`);
      word.push({ kind, slot, row: logical, results: [...actual], stages: stages() });
    }
    const demand = slot => step('read', {
      slot,
      pinEvents: delivered.has(slot) && !(slot === 1 && reject) ? init(slot) : [],
      act() {
        read.add(slot);
        (slot === 0 ? root : childHandle).then(v => {
          assert.equal(actual[slot].kind, 'waiting', 'duplicate settlement');
          if (slot === 0 && child) {
            assert.deepEqual(Object.keys(v), ['child']);
            assert.equal(typeof v.child.then, 'function');
            childHandle = v.child;
            actual[slot] = value('fulfilled', '', 1);
          } else {
            assert.deepEqual(v, { label: slot === 0 ? escaped : 'child' });
            actual[slot] = value('fulfilled', v.label);
          }
        }, e => {
          assert.equal(slot, 1);
          assert.equal(actual[slot].kind, 'waiting', 'duplicate settlement');
          assert(e instanceof Error);
          if (missing) assert.match(e.message, /connection closed/i);
          else assert.equal(e.digest, digest);
          actual[slot] = missing ? value('missing') : value('rejected', e.digest);
        });
      },
    });
    async function deliver(slot) {
      const item = data[slot];
      const logical = slot === 0 ? (child ? row('reference', 0, '', 1) : row('escaped', 0, escaped))
        : reject ? row('error', 1, digest) : row('model', 1, 'child');
      const pinEvents = [
        ['row', item.id, slot === 1 && reject ? 69 : 0, slot === 1 && reject ? item.body.slice(1) : item.body],
        ...(slot === 1 && reject ? [] : [
          ['resolve', item.id, slot === 0 || read.has(0) ? 'pending' : 'absent'],
          ...(read.has(slot) ? init(slot) : []),
        ]),
      ];
      if (strings) {
        delivered.add(slot);
        await step('string', { logical, bytes: item.line, pinEvents: [['string', item.line.length], ...pinEvents] });
      } else {
        const bytes = Buffer.from(item.line);
        const multibyte = bytes.indexOf(0xf0);
        const cut = multibyte < 0 ? Math.floor(bytes.length / 2) : multibyte + 1;
        const prefix = [bytes.subarray(0,1), bytes.subarray(1,cut), bytes.subarray(cut,-1)];
        for (const [i, part] of prefix.entries()) {
          await step(i === 0 ? 'prefix' : 'continue', {
            logical: i === 0 ? logical : undefined, bytes: part, pinEvents: [['binary', part.length]],
          });
        }
        delivered.add(slot);
        await step('last', { logical, bytes: bytes.subarray(-1), pinEvents: [['binary', 1], ...pinEvents] });
      }
    }
    if (eager) await demand(0);
    await deliver(0);
    if (eager && child) await demand(1);
    if (child && !missing) await deliver(1);
    await step('end', { pinEvents: [['close']], act() { closed = true; stream.end(); } });
    if (!eager) {
      await demand(0);
      if (child) await demand(1);
    }
    assert.deepEqual(actual, [rootOutcome, child ? childOutcome : value('waiting')]);
    console.log(JSON.stringify({ target, mode: process.env.NODE_ENV, name, provenance, rows, initialStages, word, probes }));
  } finally {
    delete globalThis.__rtlaFlightClient;
    stream.destroy();
    mock.timers.reset();
  }
}

await fixture('binary-eager-escape', { eager: true });
await fixture('string-lazy-escape', { strings: true });
await fixture('binary-eager-child', { child: true, eager: true });
await fixture('string-lazy-child', { strings: true, child: true });
await fixture('string-rejected-child', { strings: true, child: true, eager: true, reject: true });
await fixture('binary-missing-pending-child', { child: true, eager: true, missing: true });
await fixture('string-missing-late-child', { strings: true, child: true, missing: true });
