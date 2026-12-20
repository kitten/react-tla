// @ref LLP 0097#b3
// @ref LLP 0242#b5
import assert from 'node:assert/strict';
import { Writable, PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
import {
  openPinnedFlightNode,
  flightProductionNodeBundlePath,
  compileFlightNodeProbe,
} from '../../../../src/flight/shared/node-artifacts.mjs';
const { load } = openPinnedFlightNode('.react');
const stock = process.argv[2] === 'stock';
let record;
function instrument(role, probes) {
  if (stock) return load('react-server-dom-webpack/' + role + '.node');
  const path = flightProductionNodeBundlePath(load, role);
  let js = readFileSync(path, 'utf8');
  for (const [anchor, code] of probes) {
    assert.equal(js.split(anchor).length, 2, anchor);
    js = js.replace(anchor, () => anchor + '\n  ' + code);
  }
  return compileFlightNodeProbe(path, js, (...args) => record(...args));
}
const server = instrument('server', [
  [
    'function serializeTypedArray(request, tag, typedArray) {',
    'observe("reserve",request.nextChunkId,request.pendingChunks);',
  ],
  [
    'function emitTypedArrayChunk(request, id, tag, typedArray, debug) {',
    'observe("emit",id,request.nextChunkId,request.pendingChunks);',
  ],
]);
const client = instrument('client', [
  [
    'function resolveBuffer(response, id, buffer) {',
    'observe("resolve",id,response._chunks.get(id)?.status??"absent",buffer);',
  ],
]);
const kinds = [
  ArrayBuffer,
  DataView,
  Int8Array,
  Uint8Array,
  Uint8ClampedArray,
  Int16Array,
  Uint16Array,
  Int32Array,
  Uint32Array,
  Float32Array,
  Float64Array,
  BigInt64Array,
  BigUint64Array,
];
const tags = 'AVOoUSsLlGgMm';
function value(kind, empty = false) {
  const n = empty ? 0 : 16;
  const data = new Uint8Array(n + 16).fill(238);
  for (let i = 0; i < n; i++) data[i + 8] = i + 1;
  return kind === ArrayBuffer
    ? data.buffer.slice(8, 8 + n)
    : new kind(data.buffer, 8, n / (kind.BYTES_PER_ELEMENT ?? 1));
}
async function run(i, pressure) {
  const kind = kinds[i],
    next = kinds[(i + 1) % 13];
  const a = value(kind);
  const b = value(kind);
  const empty = value(kind, true);
  const late = Promise.withResolvers();
  const step = Promise.withResolvers();
  const seq = {
    async *[Symbol.asyncIterator]() {
      await step.promise;
      yield value(kind);
      yield value(kind, true);
    },
  };
  const author = { a, b, again: a, empty, late: late.promise, seq };
  const reservations = [],
    emissions = [],
    chunks = [],
    writes = [];
  let drains = 0;
  record = (type, id, n, debt) => {
    if (type === 'reserve') reservations.push([id, n]);
    else emissions.push([id, n, debt]);
  };

  const sink = new Writable({
    highWaterMark: pressure ? 1 : 65536,
    write(bytes, enc, cb) {
      chunks.push(Buffer.from(bytes));
      setImmediate(cb);
    },
  });
  const write = sink.write;
  sink.write = function (bytes) {
    const accepted = write.call(this, bytes);
    writes.push(accepted);
    return accepted;
  };
  sink.on('drain', () => drains++);
  const done = finished(sink);
  async function stage(n) {
    const deadline = Date.now() + 5000;
    while (chunks.length < n || (pressure && drains < n)) {
      assert(Date.now() < deadline, 'missing writer stage');
      await turn();
    }
  }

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
  await stage(1);
  late.resolve({ alias: a, fresh: value(next), empty: value(next, true) });
  await stage(2);
  step.resolve();
  await done;
  const wire = Buffer.concat(chunks);
  const tag = tags[i],
    other = tags[(i + 1) % 13];
  const payload = String.fromCharCode(...Array.from({ length: 16 }, (_, j) => j + 1));
  const expected = [
    '1:' +
      tag +
      '10,' +
      payload +
      '2:' +
      tag +
      '10,' +
      payload +
      '3:' +
      tag +
      '0,5:X\n0:{"a":"$1","b":"$2","again":"$0:a","empty":"$3","late":"$@4","seq":"$5"}\n',
    '6:' + other + '10,' + payload + '7:' + other + '0,4:{"alias":"$0:a","fresh":"$6","empty":"$7"}\n',
    '5:' + tag + '10,' + payload + '5:' + tag + '0,5:C\n',
  ];
  assert.deepEqual(
    chunks,
    expected.map((v) => Buffer.from(v))
  );
  assert.deepEqual(writes, Array(3).fill(!pressure));
  assert.equal(drains, pressure ? 2 : 0);
  const profiles = [];
  for (const mode of ['whole', 'offset', 'bytes']) {
    const backing = new Uint8Array(wire.length + 16).fill(238);
    const offset = mode === 'offset' ? 3 : 0;
    backing.set(wire, offset);
    const view = backing.subarray(offset, offset + wire.length);
    const input = new PassThrough();
    const owned = [],
      instances = [];
    record = (event, id, status, value) => {
      assert.equal(event, 'resolve');
      owned.push([id, status]);
      instances.push(value);
    };
    const root = client.createFromNodeStream(input, {
      moduleMap: {},
      serverModuleMap: {},
      moduleLoading: null,
    });
    const ready = Promise.resolve(root);
    const end = finished(input);
    if (mode === 'bytes') for (let j = 0; j < view.length; j++) input.write(view.subarray(j, j + 1));
    else input.write(view);
    input.end();
    await end;
    const r = await ready;
    const child = await r.late;
    const items = [];
    for await (const item of r.seq) items.push(item);
    assert.equal(items.length, 2);
    const values = [r.a, r.b, r.empty, child.fresh, child.empty, ...items];
    assert.equal(new Set(values).size, 7);
    if (!stock) for (const [j, v] of values.entries()) assert.equal(v, instances[j]);
    const aliases = [r.again === r.a, child.alias === r.a, r.a !== r.b];
    const windows = [];
    // Payload offsets follow from the fixed three writes above. For an
    // empty row the input view starts at its successor byte.
    const starts = [6, 28, 49, 133, 154, 205, 226];
    for (const [j, v] of values.entries()) {
      const ctor = j === 3 || j === 4 ? next : kind;
      const empty = [2, 4, 6].includes(j);
      const width = ctor.BYTES_PER_ELEMENT ?? 1;
      assert.equal(Object.getPrototypeOf(v), ctor.prototype);
      const buffer = ctor === ArrayBuffer ? v : v.buffer;
      const start = v.byteOffset ?? 0;
      const actual = new Uint8Array(buffer, start, v.byteLength);
      assert.deepEqual(actual, empty ? new Uint8Array() : Uint8Array.from(Buffer.from(payload)));
      windows.push([
        start,
        buffer === backing.buffer,
        starts[j] + offset,
        width,
        ctor === ArrayBuffer,
        empty,
        buffer.byteLength,
        [...actual],
      ]);
    }
    profiles.push({ windows, aliases, owned, mode });
  }
  return {
    physical: {
      bytes: wire.toString('base64'),
      writes,
      drains,
      views: profiles.map(({ windows, aliases }) => [windows, aliases]),
    },
    profiles,
    reservations,
    emissions,
  };
}
const runs = [];
for (let i = 0; i < 13; i++) for (const pressure of [false, true]) runs.push(await run(i, pressure));
const histories = runs.map((r) => r.physical);
if (stock) console.log(JSON.stringify(histories));
else {
  const baseline = JSON.parse(
    execFileSync(process.execPath, ['--conditions=react-server', fileURLToPath(import.meta.url), 'stock'], {
      encoding: 'utf8',
    })
  );
  assert.deepEqual(histories, baseline);
  const cases = runs.flatMap(({ profiles, reservations, emissions }) =>
    profiles.map((p) => ({ ...p, reservations, emissions }))
  );
  const compare = traceCheck(
    new URL('../../../../tree/l4/flight-wire/', import.meta.url),
    'TraceMixedWindows',
    []
  );
  const result = await compare(cases);
  assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 520));
  assert.equal(result.distinctStates, 78);
  for (const [property, i, change] of [
    ['BinaryOwner', 0, (r) => r.reservations.pop()],
    ['BinaryOwner', 1, (r) => (r.owned[0][1] = 'pending')],
    ['BinaryOwner', 2, (r) => (r.owned[5][1] = 'absent')],
    ['BinaryOwner', 3, (r) => r.emissions[4][1]--],
    ['WindowPlacement', 18, (r) => (r.windows[0][7][0] = 238)],
    ['WindowPlacement', 18, (r) => r.windows[0][0]++],
    ['WindowPlacement', 18, (r) => (r.aliases[2] = false)],
    ['WindowPlacement', 20, (r) => (r.windows[0][1] = true)],
    ['WindowPlacement', 20, (r) => (r.windows[2][1] = false)],
  ]) {
    const bad = structuredClone(cases[i]);
    change(bad);
    const rejected = await compare([bad]);
    assert.equal(rejected.status, 'invariant-violation');
    assert.equal(rejected.violation.name, property);
  }
  console.log('PASS 26 mixed binary words, 78 deliveries and nine controls');
}
