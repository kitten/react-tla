import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';

const build = resolve(process.argv[2]);
const manifest = JSON.parse(readFileSync(new URL('../flight-date-roundtrip/pin.json', import.meta.url)));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
assert.equal(manifest.pin, pin);
assert.equal(process.env.NODE_ENV, 'production');
for (const stamp of ['built', 'flight']) {
  assert.equal(readFileSync(join(build, '.react', stamp + '.sha'), 'utf8').trim(), pin);
}
const bundles = join(build, '.react/source/build/node_modules');
const load = createRequire(join(bundles, 'resolver.cjs'));
const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
for (const [stem, hash] of Object.entries(manifest.artifacts)) {
  const files = stem.includes('/') ? [load.resolve(stem)] :
    Object.keys(load.cache).filter(file => file.endsWith('/cjs/' + stem + '.production.js'));
  assert.equal(files.length, 1);
  assert(files[0].startsWith(bundles + '/'));
  assert.equal(createHash('sha256').update(readFileSync(files[0])).digest('hex'), hash);
}

const labels = ['s', 'h', 'again', 'd', 't'];
const shape = (dense, keys, entries) => dense ? entries :
  Object.fromEntries(keys.map((key, i) => [key, entries[i]]));
const epoch = 253402300800000;
const keys = ['L'.repeat(1500) + '\nλ', '$Sshort\ud800'];
const [s, t] = keys.map(Symbol.for);
const line = (id, payload) => id + ':' + JSON.stringify(payload) + '\n';

async function produce(author, first, cut) {
  const { rooted, dense, variant } = author;
  const d = new Date(epoch);
  const e = variant === 0 ? d : new Date(epoch + Number(variant === 2));
  const h = shape(dense, ['d', 't'], [d, t]);
  const deferred = [Promise.withResolvers(), Promise.withResolvers()];
  const [p, q] = deferred.map(x => x.promise);
  const root = [p, q, p, q, ...(rooted ? [s, h, h, d] : [])];
  // Swap which result is dense. H independently has a dense or record layout
  // across the two profiles, including an H that is dense inside a record.
  const results = [shape(dense, labels, [s, h, h, d, t]),
    shape(!dense, labels, [s, h, h, e, t])];
  const chunks = [];
  const accepted = Array.from({ length: 3 }, () => Promise.withResolvers());
  let rest = '';
  let falseWrites = 0;
  let drains = 0;
  const sink = new Writable({
    highWaterMark: cut ? 1024 : 16384,
    write(chunk, _, done) {
      chunks.push(Buffer.from(chunk));
      const rows = (rest + chunk.toString('utf8')).split('\n');
      rest = rows.pop();
      for (const row of rows) {
        const i = Number(row.split(':', 1)[0]);
        if (i < 3) accepted[i].resolve();
      }
      setImmediate(done);
    },
  });
  const write = sink.write.bind(sink);
  sink.write = (...args) => {
    const flowing = write(...args);
    if (!flowing) falseWrites++;
    return flowing;
  };
  sink.on('drain', () => { drains++; });
  const errors = [];
  const complete = finished(sink);
  renderToPipeableStream(root, {}, { onError(error) { errors.push(error); } }).pipe(sink);
  await accepted[0].promise;
  deferred[first-1].resolve(results[first-1]);
  await accepted[first].promise;
  deferred[2-first].resolve(results[2-first]);
  await complete;
  assert.deepEqual(errors, []);
  assert.equal(rest, '');
  assert.equal(falseWrites > 0, cut);
  assert.equal(drains > 0, cut);

  const home = rooted ? 0 : first;
  const homeSlot = rooted ? '5' : [null, dense, !dense][home] ? '1' : 'h';
  const path = '$' + home + ':' + homeSlot;
  const date = n => '$D' + new Date(n).toISOString();
  const own = shape(dense, ['d', 't'], [date(epoch), '$4']);
  const resultRow = i => line(i, shape(i === 1 ? dense : !dense, labels, [
    '$3', i === home ? own : path, path, date(i === 1 ? epoch : e.getTime()), '$4',
  ]));
  const row0 = line(0, ['$@1', '$@2', '$@1', '$@2', ...(rooted ? ['$3', own, path, date(epoch)] : [])]);
  const row3 = line(3, '$S' + keys[0]);
  const row4 = line(4, '$S' + keys[1]);
  const models = [row0, resultRow(first), resultRow(3-first)];
  const rows = rooted ?
    (cut ? [row3, models[0], row4, ...models.slice(1)] : [row3, row4, ...models]) :
    (cut ? [row0, row3, models[1], row4, models[2]] : [row0, row3, row4, ...models.slice(1)]);
  const word = Buffer.concat(chunks);
  assert.deepEqual(word, Buffer.from(rows.join('')));
  return { rows, word, authored: { root, results, h }, home };
}

async function replay({ rows, word, authored, home }, author, first, mode) {
  const input = new PassThrough();
  const ended = finished(input);
  const model = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: null, moduleLoading: null });
  const rootResult = Promise.withResolvers();
  const results = Array.from({ length: 4 }, () => Promise.withResolvers());
  const counts = [0, 0, 0, 0, 0];
  const subscribeHandle = (root, position) => root[position].then(value => {
    counts[position+1]++;
    results[position].resolve(value);
  }, results[position].reject);
  const subscribe = () => model.then(root => {
    counts[0]++;
    if (mode === 'foreign') subscribeHandle(root, 2-first);
    else for (const i of [0, 1, 2, 3]) subscribeHandle(root, i);
    rootResult.resolve(root);
  }, rootResult.reject);
  if (mode !== 'late') subscribe();
  if (mode === 'late') input.write(word);
  else {
    const received = new Set();
    for (const row of rows) {
      const id = Number(row[0]);
      const bytes = Buffer.from(row);
      // Check every incomplete prefix on the bytewise route, as well as the
      // whole-row boundaries used for the foreign-demand route.
      const before = counts.slice();
      if (mode === 'bytewise') {
        for (let i = 0; i < bytes.length - 1; i++) input.write(bytes.subarray(i, i+1));
        assert.deepEqual(counts, before);
        input.write(bytes.subarray(-1));
      } else input.write(bytes);
      received.add(id);
      const ready = i => received.has(i) && received.has(3) && received.has(4) && received.has(home);
      const rootReady = received.has(0) && (!author.rooted || ready(0));
      assert.deepEqual(counts, [Number(rootReady), ...[0, 1, 2, 3].map(i =>
        Number(rootReady && ready(i % 2 + 1) && (mode !== 'foreign' || i === 2-first)))]);
    }
  }
  input.end();
  await ended;
  if (mode === 'late') subscribe();
  const root = await rootResult.promise;
  if (mode === 'foreign') for (const i of [0, 1, 2, 3]) {
    if (i !== 2-first) subscribeHandle(root, i);
  }
  const [p, q, pAgain, qAgain] = await Promise.all(results.map(r => r.promise));
  assert.deepEqual(counts, [1, 1, 1, 1, 1]);
  const sameShape = (actual, expected) => {
    assert.equal(Array.isArray(actual), Array.isArray(expected));
    assert.deepEqual(Object.keys(actual), Object.keys(expected));
  };
  sameShape(root, authored.root);
  assert.equal(root[0], root[2]);
  assert.equal(root[1], root[3]);
  assert.notEqual(root[0], root[1]);
  assert.equal(p, pAgain);
  assert.equal(q, qAgain);
  assert.notEqual(p, q);
  const h = Object.values(p)[1];
  sameShape(h, authored.h);
  const [hd, ht] = Object.values(h);
  assert.equal(ht, t);
  const dates = [hd];
  const expected = [Object.values(authored.h)[0]];
  for (const [i, actual] of [p, q].entries()) {
    sameShape(actual, authored.results[i]);
    const [a, h1, h2, d, b] = Object.values(actual);
    assert.equal(a, s);
    assert.equal(b, t);
    assert.equal(h1, h);
    assert.equal(h2, h);
    dates.push(d);
    expected.push(Object.values(authored.results[i])[3]);
  }
  if (author.rooted) {
    assert.equal(root[4], s);
    assert.equal(root[5], h);
    assert.equal(root[6], h);
    dates.push(root[7]);
    expected.push(authored.root[7]);
  }
  assert.equal(new Set(dates).size, dates.length);
  dates.forEach((d, i) => {
    assert(d instanceof Date);
    assert.equal(d.getTime(), expected[i].getTime());
  });
}

let productions = 0, replays = 0;
for (const rooted of [false, true]) for (const dense of [false, true]) {
  for (const variant of [0, 1, 2]) for (const first of [1, 2]) for (const cut of [false, true]) {
    const author = { rooted, dense, variant };
    const deadline = setTimeout(() => {
      throw Error('Fixture did not complete: ' + JSON.stringify({ author, first, cut }));
    }, 5000);
    try {
      const run = await produce(author, first, cut);
      productions++;
      for (const mode of ['bytewise', 'foreign', 'late']) {
        await replay(run, author, first, mode);
        replays++;
      }
    } finally {
      clearTimeout(deadline);
    }
  }
}
console.log({ pin, node: process.version, productions, replays });
