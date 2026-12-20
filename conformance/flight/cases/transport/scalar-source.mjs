// @ref LLP 0173#b12
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import {
  openPinnedFlightNode,
  compileFlightNodeProbe,
  flightProductionNodeBundlePath,
} from '../../../../src/flight/shared/node-artifacts.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { load } = openPinnedFlightNode('.react');
const stock = process.argv[2] === 'stock';
let observe;
function bundle(role, probes) {
  if (stock) return load('react-server-dom-webpack/' + role + '.node');
  const file = flightProductionNodeBundlePath(load, role);
  let js = readFileSync(file, 'utf8');
  for (const [anchor, replacement] of probes) {
    assert.equal(js.split(anchor).length, 2, anchor);
    js = js.replace(anchor, () => replacement);
  }
  return compileFlightNodeProbe(file, js, (...args) => observe(...args));
}
const server = bundle('server', [
  [
    'writeChunk(destination, chunk);\n  return destinationHasCapacity;',
    'writeChunk(destination, chunk);\n  observe("capacity",chunk,destinationHasCapacity);\n  return destinationHasCapacity;',
  ],
]);
const client = bundle('client', [
  [
    '  id = getChunk(response, id);',
    '  const originalID = id; id = getChunk(response, id); observe("chunk",id,originalID);',
  ],
  [
    'referencedChunk.reason.push(parentObject);',
    'referencedChunk.reason.push(parentObject);\n  observe("wait",key,response.deps,referencedChunk,referencedChunk.value.length);',
  ],
  ['\n  handler.deps--;', '\n  handler.deps--;\n  observe("wake",key,handler.deps,parentObject[key]);'],
]);
const dict = ['a'.repeat(1500), 'second', 'third', 'fourth'];
const cases = [
  [0, 1],
  [0, 0],
  [0, 1, 1, 2],
  [0, 1, 2, 1, 3, 2],
  [0, 1, 1, 3],
  [1, 2, 1, 3],
];
async function run(keys) {
  const fields = keys.map((_, i) => String.fromCharCode(97 + i));
  const author = Object.fromEntries(fields.map((f, i) => [f, Symbol.for(dict[keys[i]])]));
  const distinct = [...new Set(keys)];
  // IDs follow the first occurrence of each registry key.
  const ids = keys.map((k) => distinct.indexOf(k) + 1);
  const imports = distinct.map((k, i) => i + 1 + ':"$S' + dict[k] + '"\n');
  const row = '0:' + JSON.stringify(Object.fromEntries(fields.map((f, i) => [f, '$' + ids[i]]))) + '\n';
  const pressure = keys[0] === 0;
  const expected = pressure
    ? [imports[0], row, ...(imports.length > 1 ? [imports.slice(1).join('')] : [])]
    : [imports.join('') + row];
  const input = new PassThrough();
  const chunks = new WeakMap();
  const waits = [],
    wakes = [],
    samples = [],
    releases = [],
    events = [];
  let drains = 0;
  observe = (kind, key, n, value, count) => {
    if (kind === 'chunk') chunks.set(key, n);
    else if (kind === 'capacity') samples.push([parseInt(Buffer.from(key).toString(), 16), n]);
    else if (kind === 'wait') waits.push([fields.indexOf(key) + 1, chunks.get(value), n, count]);
    else {
      assert.equal(kind, 'wake');
      wakes.push([fields.indexOf(key) + 1, distinct.indexOf(dict.indexOf(Symbol.keyFor(value))) + 1, n]);
    }
  };
  const root = client.createFromNodeStream(input, {
    moduleMap: {},
    serverModuleMap: {},
    moduleLoading: null,
  });
  const sink = new Writable({
    highWaterMark: 1024,
    write(bytes, enc, cb) {
      setImmediate(cb);
    },
  });
  const write = sink.write;
  let index = 0;
  sink.write = function (bytes) {
    const ret = write.call(this, bytes);
    const part = Buffer.from(bytes);
    assert.equal(part.toString(), expected[index]);
    assert.equal(ret, !pressure || index === 2);
    index++;
    events.push(['write', part.length, ret]);
    input.write(part);
    events.push(['status', root.status]);
    if (root.status === 'resolved_model') {
      root.then(
        (value) => {
          assert.deepEqual(value, author);
          releases.push([wakes.length, drains]);
          events.push(['release']);
        },
        (e) => {
          throw e;
        }
      );
      events.push(['read', root.status]);
    }
    return ret;
  };
  const blocked = pressure && distinct.length > 1;
  sink.on('drain', () => {
    assert.equal(root.status, blocked ? 'blocked' : 'fulfilled');
    drains++;
    events.push(['drain', root.status]);
  });
  const done = finished(sink);
  server
    .renderToPipeableStream(
      author,
      {},
      {
        onError(e) {
          throw e;
        },
      }
    )
    .pipe(sink);
  await done;
  assert.equal(index, expected.length);
  assert.equal(drains, Number(pressure));
  assert.equal(root.status, 'fulfilled');
  assert.equal(releases.length, 1);
  const end = finished(input);
  input.end();
  await end;
  assert.equal(releases.length, 1);
  return { events, trace: { ids, pressure, waits, wakes, samples, releases, imports: imports.length } };
}
const observations = [];
for (const keys of cases) observations.push(await run(keys));
const history = observations.map((o) => o.events);
if (stock) console.log(JSON.stringify(history));
else {
  const baseline = JSON.parse(
    execFileSync(process.execPath, ['--conditions=react-server', fileURLToPath(import.meta.url), 'stock'], {
      encoding: 'utf8',
    })
  );
  assert.deepEqual(history, baseline);
  const traces = observations.map((o) => o.trace);
  const compare = traceCheck(
    new URL('../../../../tree/l4/flight-wire/', import.meta.url),
    'TraceScalarSource',
    []
  );
  const result = await compare(traces);
  assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 1100));
  assert.equal(result.distinctStates, cases.length);
  // Keep the backpressure import, both occurrences of the second key and
  // the last waking key. Reindex the retained slots and import IDs.
  const kept = [1, 2, 4, 5];
  const big = traces[3],
    small = traces[4];
  assert.deepEqual(
    kept.map((i) => cases[3][i - 1]),
    cases[4]
  );
  assert.deepEqual(
    [2, 3, 4, 5].map((i) => cases[3][i - 1]),
    cases[5]
  );
  const project = (events) =>
    events
      .filter(([i]) => kept.includes(i))
      .map(([i, id]) => [kept.indexOf(i) + 1, [1, 2, 4].indexOf(id) + 1]);
  for (const field of ['waits', 'wakes']) {
    assert.deepEqual(
      project(big[field]),
      small[field].map(([i, id]) => [i, id])
    );
  }
  assert.equal(traces[5].waits.length, 0);
  for (const [property, change] of [
    ['Latched', (r) => (r[0].samples[1][1] = true)],
    ['Listeners', (r) => (r[0].waits[0][1] = 1)],
    ['Listeners', (r) => (r[2].waits[1][3] = 1)],
    ['Listeners', (r) => r[3].wakes.splice(1, 1)],
    ['Listeners', (r) => r[4].wakes.splice(1, 1)],
    ['Listeners', (r) => r[3].wakes.reverse()],
    ['Release', (r) => r[3].releases[0][0]--],
    ['Release', (r) => (r[1].releases[0][1] = 1)],
  ]) {
    const bad = structuredClone(traces);
    change(bad);
    const rejected = await compare(bad);
    assert.equal(rejected.status, 'invariant-violation');
    assert.equal(rejected.violation.name, property);
  }
  console.log('PASS six scalar roots, projected listeners and eight controls');
}
