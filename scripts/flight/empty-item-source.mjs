import { requireFlightRunner } from './worker.mjs';
// LLP 0180 B7. Load statements from the local pinned object, never HEAD.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

requireFlightRunner(import.meta.url);

const [repo] = process.argv.slice(2);
assert(repo, 'usage: pnpm flight empty-item-source -- <local React checkout>');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
const show = (file) => execFileSync('git', ['-C', repo, 'show', `${pin}:packages/${file}`], {
  encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
}).split('\n');
const server = show('react-server/src/ReactFlightServer.js');
const nodeHost = show('react-server/src/ReactServerStreamConfigNode.js');
const client = show('react-client/src/ReactFlightClient.js');

const lines = (src, a, b) => src.slice(a - 1, b).join('\n');
// Supply untyped signatures and erase only the Flow annotations in these bodies.
const body = (src, name, args, a, b) =>
  `function ${name}(${args}) {\n${lines(src, a, b)}\n}`
    .replace(/: InitializedStreamChunk<any>|: HintCode|: number(?= =)| as any\b/g, '');

const producer = [
  lines(server, 582, 583),
  lines(nodeHost, 51, 51),
  lines(server, 676, 676).replace(': symbol', ''),
  body(server, 'progress', 'entry', 2037, 2086),
  body(server, 'tryStreamTask', 'request, task', 7873, 7873),
  body(server, 'tryStreamTaskWithRequest', 'request, task', 7877, 7893),
  body(server, 'emitChunk', 'request, task, value, byValue', 7570, 7663),
  body(server, 'emitTypedArrayChunk', 'request, id, tag, typedArray, debug', 6525, 6573),
  body(server, 'queueAtomicPair', 'request, debug, headerChunk, contentChunk', 5608, 5626),
  body(server, 'queueRegularRow', 'request, row', 5576, 5577),
  body(nodeHost, 'stringToChunk', 'content', 227, 227),
  body(nodeHost, 'typedArrayToBinaryChunk', 'content', 247, 303),
  body(nodeHost, 'byteLengthOfBinaryChunk', 'chunk', 313, 313),
].join('\n');

const consumer = [
  lines(client, 170, 174), lines(client, 178, 178), lines(client, 188, 188),
  body(client, 'processBinaryChunk', 'weakResponse, streamState, chunk', 6193, 6350),
  body(client, 'processFullBinaryRow', 'response, streamState, id, tag, buffer, chunk', 5867, 5998),
  body(client, 'processFullStringRow', 'response, streamState, id, tag, row', 6008, 6133),
  body(client, 'mergeBuffer', 'buffer, lastChunk', 5465, 5481),
  body(client, 'resolveBuffer', 'response, id, buffer, streamState', 3795, 3812),
  body(client, 'stopStream', 'response, id, row', 4239, 4255),
].join('\n');

function writer(source, streamTask, request) {
  return new Function('streamTask', 'request', `
    'use strict';
    const __DEV__ = false, enableFlightTee = false, enableTaint = false,
      enableFlightObjectReferences = false,
      canEmitDebugInfo = false;
    let serializedSize = 0;
    const noop = () => {};
    const completeWork = noop, enqueueFlush = noop, callOnAllReadyIfReady = noop,
      abortIterable = noop, teeWireRow = noop;
    const iterator = {next: () => ({then: noop})}; // settlement supplied by caller
    const runWithRequest = (r, fn, t) => fn(r, t);
    const error = (x) => { throw x; };
    ${source}
    return {progress, PENDING, COMPLETED, NEXT_TWO_CHUNKS_ARE_ATOMIC};
  `)(streamTask, request);
}

function reader(source, id, events) {
  return new Function('id', 'events', 'assert', `
    'use strict';
    const __DEV__ = false;
    const hasGCedResponse = () => false, unwrapWeakResponse = r => r;
    const incrementChunkDebugInfo = () => {};
    const createInitializedBufferChunk = () => assert.fail('item must use the established stream entry');
    const readPartialStringChunk = (d, c) => d.decode(c, {stream: true});
    const readFinalStringChunk = (d, c) => d.decode(c);
    ${source}
    const controller = {
      enqueueValue(value) {
        if (!(value instanceof ArrayBuffer)) throw Error('not an ArrayBuffer');
        events.push(['item', value.byteLength]);
      },
      close(value) { events.push(['close', value]); },
    };
    const response = {
      _chunks: new Map([[id, {status: INITIALIZED, reason: controller}]]),
      _stringDecoder: new TextDecoder(),
    };
    const state = {_rowState: ROW_ID, _rowID: 0, _rowTag: 0, _rowLength: 0, _buffer: []};
    return chunk => processBinaryChunk(response, state, chunk);
  `)(id, events, assert);
}

function check(s, c, id, count) {
  const prefix = Symbol('arbitrary queue prefix');
  const completedRegularChunks = [prefix];
  const streamTask = { id };
  const request = { completedRegularChunks, pendingChunks: 0, nextChunkId: id + 1,
    abortableTasks: new Set([streamTask]),
    cacheController: { signal: { removeEventListener() {} } },
  };
  const { progress, PENDING, COMPLETED, NEXT_TWO_CHUNKS_ARE_ATOMIC: pair } =
    writer(s, streamTask, request);
  streamTask.status = PENDING;
  const header = id.toString(16) + ':A0,';
  for (let k = 0; k < count; k++) {
    progress({ done: false, value: new ArrayBuffer(0) });
    assert.equal(streamTask.status, PENDING);
    assert.equal(request.nextChunkId, id + 1);
    const [sentinel, tag, value] = completedRegularChunks.slice(1 + 3 * k);
    assert.equal(sentinel, pair);
    assert.equal(tag, header);
    assert(value instanceof Uint8Array);
    assert.equal(value.byteLength, 0);
  }
  progress({ done: true, value: undefined });
  assert.equal(streamTask.status, COMPLETED);
  const close = id.toString(16) + ':C\n';
  assert.equal(completedRegularChunks[0], prefix);
  assert.equal(completedRegularChunks.at(-1), close);
  assert.equal(completedRegularChunks.length, 2 + 3 * count);
  progress({ done: false, value: new ArrayBuffer(0) });
  assert.equal(completedRegularChunks.length, 2 + 3 * count);

  const bytes = Buffer.concat(completedRegularChunks.slice(1).filter(x => x !== pair)
    .map(x => Buffer.from(x)));
  const expected = Array.from({ length: count }, () => ['item', 0]);
  expected.push(['close', '"$undefined"']);
  function feed(cuts) {
    const events = [];
    const parse = reader(c, id, events);
    let start = 0;
    for (const end of cuts) {
      parse(bytes.subarray(start, end));
      // The final item requires a byte *after* its comma, but not a
      // complete following row. The terminal needs the actual newline.
      const items = Math.min(count, Math.floor((end - 1) / header.length));
      const dispatches = items + Number(end === bytes.length);
      assert.deepEqual(events, expected.slice(0, dispatches));
      start = end;
    }
  }
  feed([bytes.length]);
  feed(Array.from({ length: bytes.length }, (_, i) => i + 1));
  for (let split = 1; split < bytes.length; split++) feed([split, bytes.length]);
}

for (const id of [0, 1, 0xf, 0x10, 0x123abcd, 0x7fffffff]) {
  for (const items of [1, 2, 5]) check(producer, consumer, id, items);
}

function edit(text, from, to) {
  assert.equal(text.split(from).length, 2, `control site: ${from}`);
  return text.replace(from, to);
}
const controls = [
  [edit(producer, "emitTypedArrayChunk(request, id, 'A'", "emitTypedArrayChunk(request, id + 1, 'A'"), consumer],
  [edit(producer, "endStreamRow = streamTask.id.toString(16) + ':C\\n';", "endStreamRow = '';"), consumer],
  [producer, edit(consumer, 'i = lastIdx;', 'i = lastIdx + (rowState === ROW_CHUNK_BY_LENGTH ? 1 : 0);')],
  [producer, edit(consumer, 'controller.enqueueValue(buffer);', 'return;')],
];
for (const [s, c] of controls) assert.throws(() => check(s, c, 0x10, 2), assert.AssertionError);
console.log(`Pinned React ${pin}: empty A item / C source slice passed; ${controls.length} controls rejected`);
