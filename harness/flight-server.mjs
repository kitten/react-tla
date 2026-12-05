import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Writable } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const target = process.argv[2];
assert(['release', 'pin'].includes(target));
assert(['development', 'production'].includes(process.env.NODE_ENV));
const root = new URL('../', import.meta.url);
const pin = readFileSync(new URL('react.sha', root), 'utf8').trim();
const release = createRequire(import.meta.url);
const load = target === 'pin'
  ? createRequire(new URL('.react/source/build/node_modules/', root))
  : release;
const packages = {
  react: '19.3.1', 'react-dom': '19.3.1', 'react-server-dom-webpack': '19.3.1',
  'react-reconciler': '0.34.0', scheduler: '0.28.0',
};
const versions = Object.fromEntries(Object.keys(packages).map(pkg => [
  pkg, load(pkg + '/package.json').version,
]));
if (target === 'pin') {
  for (const stamp of ['built.sha', 'flight.sha']) {
    assert.equal(readFileSync(new URL('.react/' + stamp, root), 'utf8').trim(), pin);
  }
} else {
  assert.deepEqual(versions, packages);
}
const server = load('react-server-dom-webpack/server.node');
const React = load('react');
assert.equal(typeof React.use, 'function');
const artifactNames = [
  'react-server-dom-webpack-server.node', 'react.react-server', 'react-dom.react-server',
];
const artifacts = artifactNames.map(name => {
  const suffix = `/cjs/${name}.${process.env.NODE_ENV}.js`;
  const entries = Object.keys(load.cache).filter(file => file.endsWith(suffix));
  assert.equal(entries.length, 1, `Expected one loaded ${suffix}`);
  const [file] = entries;
  if (target === 'pin') {
    assert(file.startsWith(fileURLToPath(new URL('.react/source/build/', root))));
  }
  return { name, sha256: createHash('sha256').update(readFileSync(file)).digest('hex') };
});
const provenance = { pin: target === 'pin' ? pin : null, versions, artifacts };
const manifest = Object.freeze({});
const deferred = () => Promise.withResolvers();

async function render(name, input, drive, expected, expectedErrors = []) {
  const probes = [];
  const timeline = [];
  if (target === 'pin') globalThis.__rtlaFlight = (...event) => {
    probes.push(event);
    timeline.push(event);
  };
  const errors = [];
  const rows = [];
  const debugIds = [];
  const rootSeen = deferred();
  const firstErrorSeen = deferred();
  const ended = deferred();
  let partial = '';
  let writes = 0;
  const decoder = new TextDecoder();
  const sink = new Writable({
    highWaterMark: 1,
    write(bytes, encoding, done) {
      writes++;
      for (let start = 0; start < bytes.length; start += 3) {
        partial += decoder.decode(bytes.subarray(start, start + 3), { stream: true });
        const lines = partial.split('\n');
        partial = lines.pop();
        for (const line of lines) {
          const m = /^([0-9a-f]*):(.*)$/.exec(line);
          // These fixtures use only textual model, error and dev metadata rows.
          assert(m, `Unexpected row framing in ${name}`);
          const [, hex, body] = m;
          if (/^[DNWJ]/.test(body)) continue;
          assert(hex && /^(?:E\{|["{])/.test(body), `Unexpected row type in ${name}: ${body}`);
          const row = { id: Number.parseInt(hex, 16), error: body[0] === 'E',
            data: JSON.parse(body[0] === 'E' ? body.slice(1) : body) };
          if (name === 'retry-same-slot' && row.id !== 0 && !row.error &&
              row.data?.name === 'Retry' && row.data?.env === 'Server' && Array.isArray(row.data?.stack)) {
            debugIds.push(row.id);
            continue;
          }
          rows.push(row);
          timeline.push(['row', row.id]);
          if (row.error) firstErrorSeen.resolve(row);
          if (row.id === 0) rootSeen.resolve(row);
        }
      }
      setImmediate().then(() => done());
    },
  });
  sink.on('finish', () => { timeline.push(['end']); ended.resolve(); });
  sink.on('error', ended.reject);
  const stream = server.renderToPipeableStream(input, manifest, {
    onError(error) { errors.push(error.message); return error.message; },
  });
  try {
    await drive({ stream, pipe: () => stream.pipe(sink), rootSeen: rootSeen.promise, errorSeen: firstErrorSeen.promise, rows, ended: ended.promise });
    await ended.promise;
    assert.equal(partial + decoder.decode(), '');
    assert(writes > 0);
    assert.equal(new Set(rows.map(r => r.id)).size, rows.length, 'duplicate terminal rows');
    assert.deepEqual(errors, expectedErrors);
    const word = expected(rows, probes, writes, debugIds);
    const work = target === 'pin' ? projectWork(rows, debugIds, timeline, word) : [];
    console.log(JSON.stringify({ target, mode: process.env.NODE_ENV, name, provenance, rows, debugIds, writes, errors, probes, word, work }));
  } finally {
    delete globalThis.__rtlaFlight;
  }
}


const e = (kind, slot = 0, value = '') => ({ kind, slot, value });
function projectWork(rows, debugIds, timeline, word) {
  const slots = new Map([[0, 0]]);
  if (word.some(event => event.kind === 'reserve')) {
    references(rows[0]).forEach((id, index) => slots.set(id, index + 1));
  }
  const attempt = new Set();
  const terminal = new Set();
  const result = [];
  for (const [op, id] of timeline) {
    const slot = slots.get(id);
    if (op === 'end' || op === 'abort') {
      if (op === 'abort') for (const id of slots.keys()) terminal.add(id);
      result.push(e(op));
    } else if (debugIds.includes(id)) {
      continue;
    } else if (slot === undefined) {
      assert(rows.some(row => row.id === id && row.error && row.data.digest === 'cancelled-by-fixture') &&
        ['error', 'row'].includes(op), `Unmapped probe or row: ${op} ${id}`);
    } else if (op === 'new' && slot !== 0) {
      assert(attempt.has(0));
      result.push(e('reserve', slot, 'root'));
    } else if (op === 'attempt' || op === 'suspend') {
      assert(!terminal.has(id));
      if (op === 'attempt') attempt.add(id);
      result.push(e(op, slot));
    } else if (op === 'ping' && !terminal.has(id)) {
      result.push(e(op, slot));
    } else if (op === 'model' || op === 'error') {
      terminal.add(id);
      const ready = word.find(item => item.slot === slot && item.kind === (op === 'model' ? 'value' : 'error'));
      assert(ready);
      result.push(ready);
    } else if (op === 'row') {
      const emit = word.find(item => item.slot === slot && item.kind === 'emit');
      assert(emit);
      result.push(emit);
    } else {
      assert(['new', 'cancel', 'ping'].includes(op), `Unknown probe ${op}`);
    }
  }
  return result;
}

const rootValue = e('value', 0, 'root');
const rootEmit = e('emit', 0, 'root');
const end = e('end');
const deadline = setTimeout(() => { throw new Error('Flight fixture did not finish'); }, 8000);

await render('plain-late-pipe', { label: 'hello' }, async ({ pipe, rows }) => {
  await setImmediate();
  assert.deepEqual(rows, []);
  pipe();
}, (rows, probes) => {
  assert.deepEqual(rows, [{ id: 0, error: false, data: { label: 'hello' } }]);
  if (target === 'pin') assert.deepEqual(probes.filter(([op]) => ['new', 'attempt', 'model'].includes(op)),
    [['new', 0], ['attempt', 0], ['model', 0, '{"label":"hello"}']]);
  return [rootValue, rootEmit, end];
});

const a = deferred();
const b = deferred();
let attempts = 0;
const started = [deferred(), deferred()];
function Retry() {
  started[attempts++]?.resolve();
  return React.use(a.promise) + React.use(b.promise);
}
await render('retry-same-slot', React.createElement(Retry), async ({ pipe, rows }) => {
  pipe();
  await started[0].promise;
  assert.equal(attempts, 1);
  assert.deepEqual(rows, []);
  a.resolve('a');
  await started[1].promise;
  assert.equal(attempts, 2);
  assert.deepEqual(rows, []);
  b.resolve('b');
}, (rows, probes, writes, debugIds) => {
  assert.equal(attempts, 3);
  assert.deepEqual(rows, [{ id: 0, error: false, data: 'ab' }]);
  if (target === 'pin') assert.deepEqual(probes.filter(([op, id]) => !debugIds.includes(id) && ['new','attempt','suspend','ping','model'].includes(op)),
    [['new', 0], ['attempt', 0], ['suspend', 0], ['ping', 0], ['attempt', 0], ['suspend', 0],
      ['ping', 0], ['attempt', 0], ['model', 0, '"ab"']]);
  return [rootValue, rootEmit, end];
});

function references(row) {
  assert.equal(row.id, 0);
  assert.equal(row.error, false);
  assert.deepEqual(Object.keys(row.data), ['a', 'b']);
  return ['a', 'b'].map(key => {
    assert.match(row.data[key], /^\$@[0-9a-f]+$/);
    return Number.parseInt(row.data[key].slice(2), 16);
  });
}

for (const abort of [false, true]) {
  const a = deferred();
  const b = deferred();
  const reason = abort ? 'cancelled-by-fixture' : 'rejected-by-fixture';
  if (!abort) b.promise.catch(() => {});
  await render(abort ? 'abort-pending' : 'out-of-order-settle', { a: a.promise, b: b.promise },
    async ({ stream, pipe, rootSeen, errorSeen, ended }) => {
      pipe();
      await rootSeen;
      if (abort) {
        stream.abort(new Error(reason));
        stream.abort(new Error('ignored repeated abort'));
        await ended;
        a.resolve('late a');
        b.resolve('late b');
        await setImmediate();
      } else {
        b.reject(new Error(reason));
        await errorSeen;
        a.resolve('done');
      }
    }, (rows, probes, writes) => {
      const [idA, idB] = references(rows[0]);
      assert.equal(new Set([idA, idB, 0]).size, 3);
      assert(writes > 1, 'root and terminal promises must cross separate writes');
      if (target === 'pin') {
        assert.deepEqual(probes.filter(([op]) => op === 'new').map(([, id]) => id), [0, idA, idB]);
        assert.deepEqual(probes.filter(([op]) => op === 'attempt').map(([, id]) => id),
          abort ? [0] : [0, idA]);
      }
      const prefix = [e('reserve', 1), e('reserve', 2), rootValue, rootEmit];
      if (abort) {
        assert.equal(rows.length, 4);
        const shared = rows.find(row => row.error);
        assert.equal(shared?.data.digest, reason);
        const slots = new Map([[idA, 1], [idB, 2]]);
        const aliases = rows.slice(1).filter(row => !row.error);
        for (const row of aliases) {
          assert(slots.has(row.id));
          assert.equal(row.data, '$' + shared.id.toString(16));
        }
        if (target === 'pin') assert.deepEqual(probes.filter(([op]) => op === 'abort' || op === 'cancel'),
          [['abort', null], ['cancel', idA, shared.id], ['cancel', idB, shared.id]]);
        return [...prefix, e('abort'), ...aliases.map(row => e('emit', slots.get(row.id))), end];
      }
      assert.equal(rows.length, 3);
      assert.equal(rows[1].id, idB);
      assert.equal(rows[1].error && rows[1].data.digest, reason);
      assert.deepEqual(rows[2], { id: idA, error: false, data: 'done' });
      return [...prefix, e('error', 2, 'err'), e('emit', 2, 'err'),
        e('value', 1, 'done'), e('emit', 1, 'done'), end];
    }, [reason]);
}

clearTimeout(deadline);
