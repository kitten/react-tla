import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';

const [build, out] = process.argv.slice(2).map(path => resolve(path));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
assert.equal(process.env.NODE_ENV, 'production');
assert(process.execArgv.includes('--conditions=react-server'));
for (const stamp of ['built', 'flight']) {
  assert.equal(readFileSync(join(build, '.react', stamp + '.sha'), 'utf8').trim(), pin);
}
const bundles = join(build, '.react/source/build/node_modules');
const load = createRequire(join(bundles, 'resolver.cjs'));
const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const artifactHashes = {};
for (const stem of ['react-server-dom-webpack-server.node', 'react-server-dom-webpack-client.node',
  'react.react-server', 'react-dom.react-server']) {
  const files = Object.keys(load.cache).filter(file => file.endsWith('/cjs/' + stem + '.production.js'));
  assert.equal(files.length, 1);
  assert(files[0].startsWith(bundles + '/'));
  artifactHashes[stem] = createHash('sha256').update(readFileSync(files[0])).digest('hex');
}
const manifest = { pin, node: process.version, artifactHashes, runs: [] };
const epoch = 253402300800000;
const string = ['L'.repeat(1500) + '\n$S', '$Sshort\ud800'];
const [s, t] = string.map(Symbol.for);
const names = key => {
  const k = string.indexOf(key) + 1;
  assert(k > 0);
  return k;
};
const defer = () => Promise.withResolvers();

function row(line) {
  const match = /^([0-9a-f]+):(.*)$/.exec(line);
  assert(match, line);
  const id = Number.parseInt(match[1], 16);
  const value = JSON.parse(match[2]);
  const token = v => {
    assert.equal(typeof v, 'string');
    if (v.startsWith('$D')) {
      const time = Date.parse(v.slice(2));
      assert([epoch, epoch + 1].includes(time));
      assert.equal(v, '$D' + new Date(time).toISOString());
      return ['date', time - epoch, 0];
    }
    if (/^\$@[1-3]$/.test(v)) return ['promise', Number(v[2]), 0];
    if (/^\$[12]:h$/.test(v)) return ['path', Number(v[1]), 0];
    assert(/^\$[45]$/.test(v), v);
    return ['ref', Number(v[1]), 0];
  };
  const fields = obj => Object.entries(obj).map(([name, v]) => [
    name, name === 'h' && typeof v === 'object' ? ['path', id, 0] : token(v),
  ]);
  if (typeof value === 'string' && value.startsWith('$S')) {
    return { id, key: names(value.slice(2)), own: [], fields: [] };
  }
  return {
    id, key: 0, own: value?.h && typeof value.h === 'object' ? fields(value.h) : [],
    fields: fields(typeof value === 'string' ? { '': value } : value),
  };
}

async function run(other, whole, first, service, cut) {
  const label = [other, whole, first, service, cut ? 'cut' : 'flow'].join('-');
  const d = new Date(epoch);
  const e = other === 'aliased' ? d : new Date(epoch + Number(other === 'different'));
  const h = { d, s: t };
  const p = { s, h, d, again: t };
  const q = { s: t, h, d, e, again: s };
  const ps = [defer(), defer(), defer()];
  const [P, Q, R] = ps.map(x => x.promise);
  const rootWritten = defer(), firstWritten = defer();
  const input = new PassThrough();
  const model = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: null, moduleLoading: null });
  const received = finished(input);
  const result = defer();
  const wire = [];
  let cursor = 0, rest = '', fulfilledFirst = false, falseWrites = 0, drains = 0;
  const trace = [{ state: { author: { other, whole }, demand: false } }];
  const observe = (state, action) => trace.push(action ? { action, state } : { state });
  const subscribe = () => {
    observe({ demand: true }, 'Demand');
    model.then(root => {
      const values = [defer(), defer(), defer()];
      for (const [index, handle] of [root[0], root[1], root[3]].entries()) {
        handle.then(value => {
          if (index === first - 1) fulfilledFirst = true;
          values[index].resolve(value);
        }, values[index].reject);
      }
      result.resolve(Promise.all(values.map(x => x.promise)).then(results => [root, ...results]));
    }, result.reject);
  };
  if (service === 'early') subscribe();
  const sink = new Writable({
    highWaterMark: cut ? 1024 : 16384,
    write(bytes, _, done) {
      rest += bytes.toString('utf8');
      const lines = rest.split('\n');
      rest = lines.pop();
      for (const line of lines) {
        const r = row(line);
        wire.push(r);
        observe({ cursor: ++cursor, recipes: { [r.id]: r, '...': 0 } }, 'Receive');
        input.write(line + '\n');
        if (r.id === 0) rootWritten.resolve();
        if (r.id === first) {
          if (service === 'early') {
            assert.equal(fulfilledFirst, !cut, label);
            const state = { cells: { [first]: { ready: !cut, '...': 0 }, '...': 0 } };
            // A subscribed model is parsed on receipt, even when it cannot publish.
            if (cut) trace.push({ action: 'Parse', params: [first], state });
            else observe(state);
          }
          firstWritten.resolve();
        }
        if (cut && r.key === 2) {
          assert(fulfilledFirst, 'last definition wakes pending result');
          observe({ cells: { [first]: { ready: true, '...': 0 }, '...': 0 } });
        }
      }
      // Keep the long write in flight while the writer samples capacity.
      setImmediate(done);
    },
  });
  const write = sink.write.bind(sink);
  sink.write = (...args) => {
    const keepWriting = write(...args);
    if (!keepWriting) falseWrites++;
    return keepWriting;
  };
  sink.on('drain', () => { drains++; });
  const errors = [];
  const produced = finished(sink);
  renderToPipeableStream([P, Q, P, R], {}, { onError(error) { errors.push(error); } }).pipe(sink);
  await rootWritten.promise;
  ps[first - 1].resolve(first === 1 ? p : q);
  await firstWritten.promise;
  ps[2 - first].resolve(first === 1 ? q : p);
  ps[2].resolve(whole === 'D' ? d : s);
  await produced;
  assert.equal(rest, '');
  assert.deepEqual(errors, []);
  assert.equal(wire.length, 6);
  assert.equal(wire[0].id, 0);
  assert.deepEqual(wire.slice(1, cut ? 4 : 3).map(r => r.key),
    cut ? [1, 0, 2] : first === 1 ? [1, 2] : [2, 1]);
  assert.equal(falseWrites > 0, cut);
  assert.equal(drains > 0, cut);
  input.end();
  await received;
  observe({ wire, eof: true }, 'End');
  if (service === 'late') subscribe();
  const [root, a, b, c] = await result.promise;
  assert(Array.isArray(root));
  assert.deepEqual(Object.keys(root), ['0', '1', '2', '3']);
  assert.equal(root[0], root[2]);
  assert.equal(new Set([root[0], root[1], root[3]]).size, 3);
  assert.deepEqual(Object.keys(a), Object.keys(p));
  assert.deepEqual(Object.keys(b), Object.keys(q));
  assert.deepEqual(Object.keys(a.h), Object.keys(h));
  assert.equal(a.h, b.h);
  assert.equal(a.s, b.again);
  assert.equal(a.again, b.s);
  assert.equal(a.h.s, t);
  assert.equal(a.s, s);
  assert.equal(b.s, t);
  assert.notEqual(s, t);
  const authored = [h.d, p.d, q.d, q.e, ...(whole === 'D' ? [d] : [])];
  const dates = [a.h.d, a.d, b.d, b.e, ...(whole === 'D' ? [c] : [])];
  assert.equal(new Set(authored).size, other === 'aliased' ? 1 : 2);
  assert.equal(new Set(dates).size, dates.length);
  for (const [i, date] of dates.entries()) {
    assert(date instanceof Date);
    assert.equal(date.getTime(), authored[i].getTime());
  }
  if (whole === 'S') assert.equal(c, s);
  for (const [handle, decoded] of [[root[0], a], [root[1], b], [root[3], c]]) {
    assert.equal(await handle, decoded);
  }
  // Wire at EOF is actual source data. At publication just require every
  // modeled owner to be ready; JS assertions above check concrete identities.
  observe({ cells: Object.fromEntries([0, 1, 2, 3].map(i => [i, { ready: true, '...': 0 }])) });
  writeFileSync(join(out, label + '.jsonl'), trace.map(x => JSON.stringify(x)).join('\n') + '\n');
  manifest.runs.push({
    label, rows: wire.map(r => r.key ? 'S' + r.key + '@' + r.id : r.id), falseWrites, drains,
  });
}

for (const other of ['aliased', 'equal', 'different']) {
  for (const whole of ['D', 'S']) {
    await run(other, whole, 1, 'early', true);
    await run(other, whole, 2, 'early', false);
    await run(other, whole, 1, 'late', false);
    await run(other, whole, 2, 'late', false);
  }
}
console.log(JSON.stringify(manifest, null, 2));
