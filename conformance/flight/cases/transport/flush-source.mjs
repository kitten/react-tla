// @ref LLP 0135#b8
// @ref LLP 0134#b10
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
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
const file = flightProductionNodeBundlePath(load, 'server');
let js = readFileSync(file, 'utf8');
function edit(anchor, code) {
  assert.equal(js.split(anchor).length, 2, anchor);
  js = js.replace(anchor, () => code);
}
// Collect the loop's start, each call to the writer, and the final staged view.
const before = '    destinationHasCapacity = !0;\n    try {';
edit(before, before + '\n      observe("begin", request, NEXT_TWO_CHUNKS_ARE_ATOMIC);');
const after = '(request.flushScheduled = !1),\n        currentView &&';
edit(after, 'observe("final",request,writtenBytes);\n      ' + after);
const sample = 'writeChunk(destination, chunk);\n  return destinationHasCapacity;';
edit(
  sample,
  'writeChunk(destination, chunk);\n  observe("sample", chunk, destinationHasCapacity, writtenBytes);\n  return destinationHasCapacity;'
);
const submit = 'function writeChunk(destination, chunk) {';
edit(submit, submit + '\n  observe("submit", chunk);');
const flow = 'function startFlowing(request, destination) {';
edit(flow, flow + '\n  observe("flow", request,destination);');
let log;
const api = process.argv[2] === 'stock' ? null : compileFlightNodeProbe(file, js, (...args) => log(...args));
const frames = [];
const words = [];
const wire = (chunk) => Buffer.from(chunk);
const stockServer = process.argv[2] === 'stock' ? load('react-server-dom-webpack/server.node') : null;

async function run(server, keySize, width, highWaterMark) {
  const key = 'a'.repeat(keySize);
  const data = new Uint8Array(width).fill(43);
  const first = Symbol.for(key);
  const second = Symbol.for('second');
  const author = { o: { data, first, second }, first, second, alias: data };
  // Derive the entire byte word independently of the observed queues.
  const expected = [
    [[1, 1, 0], '2:"$S' + key + '"\n'],
    [[1, 2, 0], '3:"$Ssecond"\n'],
    [[5, 1, 1], '1:o' + width.toString(16) + ','],
    [[5, 1, 2], data],
    [
      [5, 2, 0],
      '0:{"o":{"data":"$1","first":"$2","second":"$3"},"first":"$2","second":"$3","alias":"$0:o:data"}\n',
    ],
  ];
  function identify(bytes) {
    const hits = expected.filter(([, word]) => wire(bytes).equals(wire(word)));
    assert.equal(hits.length, 1);
    return hits[0][0];
  }
  let marker;
  function queues(request) {
    const groups = [
      request.completedImportChunks,
      request.completedHintChunks,
      request.completedLedgerChunks,
      [],
      request.completedRegularChunks,
      request.completedErrorChunks,
    ];
    return groups.map((entries, index) => {
      const queue = [];
      for (let i = 0; i < entries.length; i++) {
        const entry =
          entries[i] === marker ? [identify(entries[++i]), identify(entries[++i])] : [identify(entries[i])];
        for (const row of entry) assert.equal(row[0], index + 1);
        queue.push(entry);
      }
      return queue;
    });
  }
  const accepted = [];
  const writes = [];
  const host = [];
  const sink = new Writable({
    highWaterMark,
    write(bytes, encoding, done) {
      accepted.push(wire(bytes));
      setImmediate(done);
    },
  });
  let frame,
    lastSample,
    submitted,
    written,
    final,
    resume = false;
  const startFrame = frames.length;
  const cuts = [];
  let flows = 0;

  const write = sink.write;
  sink.write = function (bytes) {
    const ret = write.call(this, bytes);
    const part = wire(bytes);
    writes.push([part.length, ret]);
    host.push(part);
    if (server === api) {
      written += part.length;
      if (final) {
        assert.equal(frame.finalWritten, 0);
        frame.finalWritten = part.length;
        assert.equal(part.length, frame.finalBytes);
        frame.finalAccepted = ret;
      }
      if (!ret) frame.pressure = true;
    }
    return ret;
  };
  let drains = 0;
  sink.on('drain', () => {
    drains++;
    resume = true;
  });
  log = (event, value, arg, staged) => {
    if (event === 'flow') {
      assert.equal(arg, sink);
      assert.equal(value.destination, null);
      assert.equal(drains, flows++);
      if (drains) assert(resume);
    } else if (event === 'begin') {
      assert.equal(value.destination, sink);
      if (frame?.submitted.length) {
        assert.equal(sink.writableEnded, false);
        cuts.push(host.length);
      }
      marker = arg;
      frame = {
        snap: queues(value),
        stop: { l: 0, k: 0 },
        submitted: [],
        samples: [],
        resume,
        pressure: false,
        finalAccepted: true,
      };
      lastSample = writes.length;
      submitted = written = 0;
      resume = final = false;
    } else if (event === 'submit') {
      frame.submitted.push(identify(value));
      submitted += wire(value).length;
    } else if (event === 'sample') {
      const [l, ordinal, part] = identify(value);
      assert.notEqual(part, 1);
      assert.deepEqual(frame.submitted.at(-1), [l, ordinal, part]);
      if (!arg && !frame.stop.l) {
        const first = frame.snap[l - 1][0][0][1];
        frame.stop = { l, k: ordinal - first + 1 };
      }
      frame.samples.push({
        offered: submitted,
        written,
        staged,
        capacity: arg,
        accepted: writes.slice(lastSample).every(([, ret]) => ret),
      });
      lastSample = writes.length;
    } else {
      assert.equal(event, 'final');
      final = true;
      if (!frame.submitted.length) {
        assert.equal(arg, 0);
        assert.deepEqual(queues(value), frame.snap);
        return;
      }

      assert.equal(frame.samples.length, frame.submitted.filter((row) => row[2] !== 1).length);
      Object.assign(frame, {
        remaining: queues(value),
        attached: value.destination === sink,
        pending: value.pendingChunks,
        finalBytes: arg,
        finalWritten: 0,
        closed: false,
      });
      frames.push(frame);
    }
  };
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
  assert.deepEqual(accepted, host);
  if (server === api) {
    assert.equal(frame, frames.at(-1));
    frame.closed = sink.writableFinished;
    assert.equal(flows, drains + 1);
    cuts.push(host.length);
    // Assign rows from the actual accepted bytes at each flush boundary.
    // The five tokens are distinct and prefix-free for these authors.
    const delivered = [];
    const word = [];
    let start = 0;
    assert.equal(cuts.length, frames.length - startFrame);
    for (const [index, end] of cuts.entries()) {
      let rest = Buffer.concat(accepted.slice(start, end));
      start = end;
      while (rest.length) {
        const matches = expected.filter(([, value]) =>
          rest.subarray(0, wire(value).length).equals(wire(value))
        );
        assert.equal(matches.length, 1);
        const [[id, value]] = matches;
        delivered.push(id);
        word.push(rest.subarray(0, wire(value).length));
        rest = rest.subarray(wire(value).length);
      }
      frames[startFrame + index].delivered = [...delivered];
    }
    const input = new PassThrough();
    const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
    const root = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: {}, moduleLoading: null });
    const seen = [];
    root.then(
      (value) => seen.push(value),
      (e) => {
        throw e;
      }
    );
    for (const [i, part] of accepted.entries()) {
      input.write(part);
      assert.equal(seen.length, i === accepted.length - 1 ? 1 : 0);
    }
    const eof = finished(input);
    input.end();
    await eof;
    assert.equal(seen.length, 1);
    assert.deepEqual(seen[0], author);
    assert.equal(seen[0].o.data, seen[0].alias);
    assert.equal(seen[0].o.first, first);
    assert.equal(seen[0].o.second, second);
    if (width === 1) {
      // Only this length satisfies FlightWordCertificate's nonempty binary bound.
      const rows = [];
      for (const [i, chunk] of word.entries()) {
        const [queue, , part] = delivered[i];
        if (part === 2) continue;
        const line = chunk.toString();
        const id = parseInt(line.split(':')[0], 16);
        const ref = ['N', 0];
        if (queue === 1) {
          const value = JSON.parse(line.slice(line.indexOf(':') + 1));
          rows.push({ kind: 'sym', who: ['S', value === '$S' + key ? 1 : 2], id, len: -1, ref });
        } else if (part === 1) {
          rows.push({
            kind: 'def',
            who: ['B', 1],
            id,
            len: parseInt(line.slice(line.indexOf(':') + 2, -1), 16),
            ref,
          });
        } else {
          rows.push({ kind: 'model', who: ['R', 0], id, len: -1, ref: ['R', 0] });
        }
      }
      words.push(rows);
    }
  }
  return { writes, drains, bytes: Buffer.concat(accepted).toString('base64') };
}
if (process.argv[2] === 'stock') {
  console.log(JSON.stringify(await run(stockServer, ...process.argv.slice(3).map(Number))));
} else {
  // Each uninstrumented server runs in a fresh process because React permits one RSC renderer.
  // Signed physical lengths encode each write's result. A negative length means false.
  for (const [size, width, hwm, drains, lengths] of [
    [1500, 5000, 65536, 0, [1507, 21, 5000, 96]],
    [1500, 5000, 1024, 1, [-1507, -8, -5000, 109]],
    [5, 2, 1, 0, [-128]],
    [1500, 1, 65536, 0, [1507, 115]],
    [1500, 1, 1024, 1, [-1507, -6, 109]],
  ]) {
    const observed = await run(api, size, width, hwm);
    assert.equal(observed.drains, drains);
    const stock = JSON.parse(
      execFileSync(
        process.execPath,
        [
          '--conditions=react-server',
          fileURLToPath(import.meta.url),
          'stock',
          String(size),
          String(width),
          String(hwm),
        ],
        { encoding: 'utf8' }
      )
    );
    assert.deepEqual(observed, stock);
    const expectedWrites = lengths.map(n => [Math.abs(n), n > 0]);
    assert.deepEqual(observed.writes, expectedWrites);
  }
  const base = new URL('../../../../tree/l4/flight-wire/', import.meta.url);
  const compare = traceCheck(base, 'TraceFlushCut', ['FlightFlushCut']);
  const result = await compare(frames);
  assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 500));
  assert.equal(result.distinctStates, 7);
  for (const [property, edit] of [
    ['ConcreteCut', (f) => f[1].submitted.push([1, 2, 0])],
    ['ConcreteCut', (f) => (f[2].snap[0] = [])],
    ['ConcreteCut', (f) => (f[1].attached = true)],
    ['ConcreteCut', (f) => f[1].delivered.pop()],
    ['WriterState', (f) => f[0].samples[1].staged++],
    ['WriterState', (f) => (f[1].samples[1].capacity = true)],
    ['WriterState', (f) => (f[3].finalWritten = 0)],
    ['WriterState', (f) => (f[3].finalAccepted = true)],
  ]) {
    const bad = structuredClone(frames);
    edit(bad);
    const rejected = await compare(bad);
    assert.equal(rejected.status, 'invariant-violation');
    assert.equal(rejected.violation.name, property);
  }
  console.log('PASS flush samples, 7 nonempty flushes and 8 controls');

  const cert = traceCheck(base, 'TraceProducerWord', ['FlightWordCertificate']);
  const checked = await cert(words);
  assert.equal(checked.status, 'success');
  assert.equal(checked.distinctStates, 12);
  assert.notDeepEqual(words[0], words[1]);
  for (const edit of [
    (w) => (w[0].who = ['S', 2]),
    (w) => (w[1].id = 2),
    (w) => w.splice(1, 1),
    (w) => (w.at(-1).ref = ['N', 0]),
    (w) => (w.find((r) => r.kind === 'def').len = 0),
  ]) {
    const changed = structuredClone(words[0]);
    edit(changed);
    const rejected = await cert([changed]);
    assert.equal(rejected.status, 'invariant-violation');
    assert.equal(rejected.violation.name, 'ProducerWord');
  }
  console.log('PASS producer words: 2 schedules and 5 controls');
}
