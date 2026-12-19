import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';

const artifacts = join(resolve(process.argv[2]), '.react');
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const prior = JSON.parse(readFileSync(new URL('../flight-date-roundtrip/pin.json', import.meta.url)));
const captured = prior.pin === pin ? prior :
  JSON.parse(readFileSync(new URL('./artifacts.json', import.meta.url)));
assert.equal(captured.pin, pin);
assert.deepEqual(Object.keys(captured.artifacts).sort(), Object.keys(prior.artifacts).sort());
assert.equal(process.env.NODE_ENV, 'production');
assert(process.execArgv.includes('--conditions=react-server'));
for (const file of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, file), 'utf8').trim(), pin);
}
const bundles = join(artifacts, 'source/build/node_modules');
const load = createRequire(join(bundles, 'resolver.cjs'));
const server = 'react-server-dom-webpack/server.node';
const client = 'react-server-dom-webpack/client.node';
const { renderToPipeableStream } = load(server);
const { createFromNodeStream } = load(client);
for (const [name, hash] of Object.entries(captured.artifacts)) {
  const files = name.includes('/') ? [load.resolve(name)] : Object.keys(load.cache)
    .filter(file => file.endsWith('/cjs/' + name + '.production.js'));
  assert.equal(files.length, 1, name);
  assert(files[0].startsWith(bundles + '/'), files[0]);
  assert.equal(createHash('sha256').update(readFileSync(files[0])).digest('hex'), hash, name);
}

const epoch = 253402300800000;
const date = n => new Date(epoch + n);
const dateToken = n => '$D' + date(n).toISOString();
const keys = ['sym-ordinary-λ', '$Sline\n\ud800'];
const [s, t] = keys.map(Symbol.for);
const sentinel = Symbol.for('react.transitional.element');
const model = (id, payload) => id + ':' + JSON.stringify(payload) + '\n';
const def = (id, key) => model(id, '$S' + key);
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };

function author(profile, tasks) {
  const d = date(0);
  const [p, q] = tasks.map(task => task.promise);
  const root = [p, q, p, q];
  switch (profile) {
    case 'B4': {
      const h = { d };
      return [root, [{ h, d, s }, { h, d, e: date(0), t, s }]];
    }
    case 'BareDates': return [root, [d, d]];
    case 'BareSymbols': return [root, [s, s]];
    case 'DateRoot': return [d];
    case 'SymbolRoot': return [s];
    case 'DenseRoot': return [[d, s, date(1), s, sentinel]];
    case 'SentinelRoot': return [sentinel];
    default: throw new Error(profile);
  }
}

function expectedWord(profile, first, separate) {
  const root = model(0, ['$@1', '$@2', '$@1', '$@2']);
  const d = dateToken(0);
  const [a, b] = [first, 3 - first];
  switch (profile) {
    case 'B4': {
      const definitions = a === 1 ? [def(3, keys[0]), def(4, keys[1])]
        : [def(3, keys[1]), def(4, keys[0])];
      const rows = {
        1: model(1, { h: a === 1 ? { d } : '$2:h', d, s: a === 1 ? '$3' : '$4' }),
        2: model(2, { h: a === 2 ? { d } : '$1:h', d, e: d, t: a === 2 ? '$3' : '$4',
          s: a === 2 ? '$4' : '$3' }),
      };
      return separate && a === 1 ? [root, definitions[0], rows[a], definitions[1], rows[b]]
        : [root, ...definitions, rows[a], rows[b]];
    }
    case 'BareDates': return [root, model(a, d), model(b, d)];
    case 'BareSymbols': return [root, def(3, keys[0]), model(a, '$3'), model(b, '$3')];
    case 'DateRoot': return [model(0, d)];
    case 'SymbolRoot': return [def(1, keys[0]), model(0, '$1')];
    case 'DenseRoot': return [def(1, keys[0]), model(0, [d, '$1', dateToken(1), '$1', '$'])];
    case 'SentinelRoot': return [model(0, '$')];
    default: throw new Error(profile);
  }
}

async function produce(root, outcomes, tasks, first, separate) {
  const initial = Promise.withResolvers();
  const firstResult = Promise.withResolvers();
  const parts = [];
  let prefix = '';
  const sink = new Writable({
    highWaterMark: 16384,
    write(bytes, _, done) {
      parts.push(bytes);
      prefix += bytes.toString('utf8');
      if (/^0:.*\n/m.test(prefix)) initial.resolve();
      if (new RegExp('^' + first + ':.*\n', 'm').test(prefix)) firstResult.resolve();
      done();
    },
  });
  const end = finished(sink);
  const errors = [];
  const write = sink.write.bind(sink);
  sink.write = (...args) => {
    const accepted = write(...args);
    assert(accepted, 'expected an accepting writable');
    return accepted;
  };
  renderToPipeableStream(root, {}, { onError(error) { errors.push(error); } }).pipe(sink);
  if (outcomes) {
    await Promise.race([initial.promise, end]);
    assert(!sink.writableEnded, 'root cannot complete the held tasks');
    tasks[first - 1].resolve(outcomes[first - 1]);
    if (separate) await Promise.race([firstResult.promise, end]);
    tasks[2 - first].resolve(outcomes[2 - first]);
  }
  await end;
  assert.deepEqual(errors, []);
  return Buffer.concat(parts);
}

function dateAt(value, n) {
  assert.equal(Object.getPrototypeOf(value), Date.prototype);
  assert.equal(value.getTime(), epoch + n);
}
function keysAt(value, keys) {
  assert.deepEqual(Reflect.ownKeys(value), keys);
}
function verify(profile, authored, outcomes, root, values) {
  if (outcomes) {
    assert(Array.isArray(root));
    keysAt(root, ['0', '1', '2', '3', 'length']);
    assert.equal(root[0], root[2]);
    assert.equal(root[1], root[3]);
    assert.notEqual(root[0], root[1]);
    const [a, b, a2, b2] = values;
    assert.equal(a, a2);
    assert.equal(b, b2);
    if (profile === 'BareSymbols') {
      assert.equal(a, s);
      assert.equal(b, s);
    } else if (profile === 'BareDates') {
      assert.equal(outcomes[0], outcomes[1]);
      dateAt(a, 0);
      dateAt(b, 0);
      assert.notEqual(a, b);
    } else {
      const [p, q] = outcomes;
      assert.equal(p.h, q.h);
      assert.equal(p.h.d, p.d);
      assert.equal(p.d, q.d);
      assert.notEqual(q.d, q.e);
      assert.equal(q.d.getTime(), q.e.getTime());
      assert.notEqual(a, b);
      keysAt(a, ['h', 'd', 's']);
      keysAt(b, ['h', 'd', 'e', 't', 's']);
      keysAt(a.h, ['d']);
      assert.equal(a.h, b.h);
      assert.notEqual(a.h, a);
      assert.notEqual(a.h, b);
      assert.equal(a.h.d, b.h.d);
      assert.equal(a.s, s);
      assert.equal(b.s, s);
      assert.equal(b.t, t);
      const dates = [a.h.d, a.d, b.d, b.e];
      dates.forEach(value => dateAt(value, 0));
      assert.equal(new Set(dates).size, 4);
    }
  } else if (profile === 'DateRoot') {
    dateAt(root, 0);
  } else if (profile === 'SymbolRoot') {
    assert.equal(root, s);
  } else if (profile === 'SentinelRoot') {
    assert.equal(root, sentinel);
  } else {
    assert(Array.isArray(root));
    keysAt(root, ['0', '1', '2', '3', '4', 'length']);
    dateAt(root[0], 0);
    dateAt(root[2], 1);
    assert.notEqual(root[0], root[2]);
    assert.equal(root[1], s);
    assert.equal(root[3], s);
    assert.equal(root[4], sentinel);
  }
  if (typeof authored === 'object') assert.notEqual(root, authored);
}

async function receive(profile, authored, outcomes, word, mode) {
  const input = new PassThrough();
  const end = finished(input);
  const chunk = createFromNodeStream(input, manifest);
  const grants = [];
  const observe = (thenable, grant) => new Promise((accept, reject) =>
    thenable.then(value => { grants.push(grant); accept(value); }, reject));
  const done = mode === 'eager' ? observe(chunk, 0).then(async root => [
    root, outcomes && await Promise.all(root.map((handle, i) => observe(handle, i + 1))),
  ]) : undefined;
  if (mode === 'eager') {
    let delivered = '';
    const decoder = new TextDecoder();
    for (const byte of word) {
      input.write(Buffer.from([byte]));
      delivered += decoder.decode(Uint8Array.of(byte), { stream: true });
      if (byte === 10) {
        await setImmediate();
        const ids = new Set(delivered.trimEnd().split('\n').map(line => Number(line.split(':')[0])));
        const expected = [0, 1, 2, 3, 4].filter(site => ids.has(site === 0 ? 0 : site % 2 ? 1 : 2)
          && (site === 0 || outcomes));
        assert.deepEqual([...grants].sort(), expected, profile + ' publication at row boundary');
      }
    }
    input.end();
  } else {
    input.end(word);
  }
  await end;
  const [root, values] = done ? await done : await (async () => {
    const root = await observe(chunk, 0);
    const values = outcomes && await Promise.all(root.map((handle, i) => observe(handle, i + 1)));
    return [root, values];
  })();
  verify(profile, authored, outcomes, root, values);
  assert.equal(await chunk, root);
}

const words = [];
for (const profile of ['B4', 'BareDates', 'BareSymbols', 'DateRoot', 'SymbolRoot', 'DenseRoot', 'SentinelRoot']) {
  const pair = ['B4', 'BareDates', 'BareSymbols'].includes(profile);
  for (const first of pair ? [1, 2] : [0]) {
    for (const separate of profile === 'B4' ? [false, true] : [false]) {
      const tasks = pair ? [Promise.withResolvers(), Promise.withResolvers()] : [];
      const [root, outcomes] = author(profile, tasks);
      const word = await produce(root, outcomes, tasks, first, separate);
      assert.deepEqual(word, Buffer.from(expectedWord(profile, first, separate).join('')));
      for (const mode of ['eager', 'late']) await receive(profile, root, outcomes, word, mode);
      words.push({ profile, first, separate, bytes: word.length, rows: word.toString().trimEnd()
        .split('\n').map(line => Number(line.split(':')[0])) });
    }
  }
}
console.log(JSON.stringify({ pin, node: process.version, words, sampledReads: 2 * words.length }, null, 2));
