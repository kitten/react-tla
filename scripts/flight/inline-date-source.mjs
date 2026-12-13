import { requireFlightRunner } from './worker.mjs';
// LLP 0166 B6. Execute the local pinned function bodies against the
// producer/observer projection, without rebuilding or loading a bundle.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

requireFlightRunner(import.meta.url);

const [repo] = process.argv.slice(2);
assert(repo, 'usage: pnpm flight inline-date-source -- <local React checkout>');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
const strip = createRequire(resolve(repo, 'package.json'))('flow-remove-types');
const load = (side, file) => strip(execFileSync('git', ['-C', repo, 'show',
  `${pin}:packages/react-${side}/src/${file}.js`], {
  encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
})).toString();
const functions = (source, names) => names.map(name => {
  const body = source.match(new RegExp(`^function ${name}(?:<[^\\n]*>)?\\s*\\([\\s\\S]*?^}\\s*$`, 'm'));
  assert(body, name);
  return body[0];
}).join('\n');

const server = load('server', 'ReactFlightServer');
const producer = functions(server, [
  'tryStreamTask', 'tryStreamTaskWithRequest', 'queueRegularRow', 'emitChunk', 'emitModelRowForWire', 'emitModelChunk',
  'pushModelChunk', 'resolveModel', 'renderModel', 'renderModelDestructive',
  'serializeDateFromDateJSON', 'escapeStringValue', 'serializeBlob',
  'createTask', 'resolveCreatorUnit', 'createTaskWithID', 'writeToDedupeMap',
  'serializeByValueID', 'renderFragment', 'currentUnitForRequest', 'createUnit',
]);
// serializeAsyncIterable's progress is nested and closes over the stream
// task and iterator. Keep its actual item reservation and emit order.
const progress = server.split('\n').slice(2031, 2087).join('\n');
assert.match(progress, /function progress\(/);
assert.match(progress, /tryStreamTask\(request, streamTask\)/);
const consumer = functions(load('client', 'ReactFlightClient'), [
  'parseModelString', 'getOutlinedModel', 'createBlob', 'waitForReference', 'fulfillReference',
  'isElementFields', 'initializeChunkIfUnblocked', 'initializeBlockedChunk',
  'parseModel', 'reviveModel', 'initializeModelChunk', 'beginChunkInitialization',
  'completeChunkInitialization', 'resolveModelChunk', 'wakeChunkIfInitialized',
  'wakeChunk', 'reactPromiseThen',
]);

function producerFor(source, initialSize, pingTask) {
  return new Function('initialSize', 'pingTask', `
    'use strict';
    const __DEV__ = false, enableFlightTee = false, enableTaint = false,
      enableFlightObjectReferences = false, enableFlightLedgers = true, supportsRequestStorage = true,
      enableProfilerTimer = false;
    const PENDING = 0, ABORTING = 12, SuspenseException = Symbol(), REACT_ELEMENT_TYPE = Symbol(), REACT_LAZY_TYPE = Symbol(),
      REACT_LEGACY_ELEMENT_TYPE = Symbol(), REACT_LEDGER_DATA_TYPE = Symbol(), REACT_LEDGER_TOTAL_TYPE = Symbol();
    const __PROTO__ = '__proto__', isArray = Array.isArray,
      hasOwnProperty = Object.prototype.hasOwnProperty,
      isClientReference = () => false, isServerReference = () => false;
    const logRecoverableError = (r, x) => { throw x; };
    const getPrototypeOf = Object.getPrototypeOf, ObjectPrototype = Object.prototype;
    const getIteratorFn = x => x[Symbol.iterator], ASYNC_ITERATOR = Symbol.asyncIterator;
    const stringify = JSON.stringify, stringToChunk = x => x,
      byteLengthOfChunk = Buffer.byteLength, teeWireRow = () => {},
      createRootFormatContext = () => null;
    let serializedSize = initialSize, canEmitDebugInfo = false, modelRoot = null;
    const runWithRequest = (r, fn, t) => fn(r, t);
    const resolveRunningUnit = () => null;
    const completeWork = () => {}, enqueueFlush = () => {},
      iterator = {next: () => new Promise(() => {})};
    const error = e => { throw e; };
    ${source}
    return { emit(request, streamTask, value) {
      ${progress}
      progress({ done: false, value });
    }, size: () => serializedSize };
  `)(initialSize, pingTask);
}

function observe(source, word, models, pending, early) {
  const parse = new Function('pending', 'models', 'events', 'early', 'word', `
    'use strict';
    const __DEV__ = false, enableProfilerTimer = false;
    let dates = 0;
    const Date = new Proxy(globalThis.Date, {
      construct(target, args) { dates++; return new target(...args); },
    });
    const EMPTY_REFERENCE_PATH = [], INITIALIZED = 'initialized', PENDING = 'pending',
      PENDING_WEAK = 'pending_weak', BLOCKED = 'blocked', RESOLVED_MODEL = 'resolved_model',
      RESOLVED_MODULE = 'resolved_module', RESOLVED_LEDGER = 'resolved_ledger',
      HALTED = 'halted', ERRORED = 'errored';
    function getChunk(response, id) {
      if (!models.has(id)) throw Error('wrong Blob writer');
      const waiting = pending.has(id);
      const model = models.get(id);
      const chunk = { status: waiting ? PENDING : INITIALIZED,
        value: waiting ? null : model, reason: null, id };
      events.push({ chunk, model });
      return chunk;
    }
    const __PROTO__ = '__proto__', usedWithSSR = false, REACT_LAZY_TYPE = Symbol();
    const ELEMENT_FIELDS = {}, RESPONSE_SYMBOL = Symbol(), REACT_ELEMENT_TYPE = Symbol();
    const isArray = Array.isArray, hasOwnProperty = Object.prototype.hasOwnProperty;
    const releasePendingChunk = () => {};
    const rejectReference = (r, h, x) => { throw x; };
    let initializingHandler = null, initializingChunk = null, isInitializingDebugInfo = false;
    ${source}
    const response = {};
    const cell = {status: PENDING, value: null, reason: null};
    const observed = [];
    const subscribe = () => reactPromiseThen.call(cell,
      value => observed.push(value), error => { throw error; });
    if (early) subscribe();
    resolveModelChunk(response, cell, word);
    if (!early) subscribe();
    const handler = events.find(({chunk}) => chunk.status === PENDING)?.chunk.value[0].handler;
    return {
      observed,
      subscribe,
      status: () => cell.status,
      value: () => handler ? handler.value : cell.value,
      wake({chunk, model}) {
        const listeners = chunk.value;
        chunk.status = INITIALIZED;
        chunk.value = model;
        chunk.reason = null;
        wakeChunk(response, listeners, model, chunk);
      },
      deps: () => handler?.deps ?? 0,
      dates: () => dates,
    };
  `);
  const events = [];
  return {...parse(pending, models, events, early, word), events};
}

const leavesOf = value => Array.isArray(value) ? value.flatMap(leavesOf) :
  value !== null && value.constructor === Object ? Object.values(value).flatMap(leavesOf) : [value];
const assertDecoded = async (actual, authored) => {
  const seen = new Set();
  for (const [i, original] of authored.entries()) {
    const value = actual[i];
    if (original === null) {
      assert.equal(value, null);
    } else {
      assert.notEqual(value, original, 'decoded allocation must be fresh');
      assert(!seen.has(value), 'different sites must not alias');
      seen.add(value);
      if (original instanceof Date) {
        assert(value instanceof Date);
        assert.equal(value.getTime(), original.getTime(), 'Date epoch');
      } else {
        assert(value instanceof Blob);
        assert.equal(value.type, original.type, 'Blob type');
        assert.equal(await value.text(), await original.text(), 'Blob bytes');
      }
    }
  }
};

async function check(server, client) {
  const kinds = ['null', 'D', 'B'];
  let cases = 0;
  for (const first of kinds)
    for (const second of kinds)
      for (const shape of ['record', 'array', 'nested'])
        for (const initialSize of [0, 2048]) {
          const authored = [first, second].map((kind, i) => kind === 'D'
            ? new Date(i === 0 ? 0 : -62198755200000)
            : kind === 'B' ? new Blob([String(i)], {type: `text/x-${i}`}) : null);
          const base = authored.map(x => x instanceof Date ? null : x);
          const item = values => shape === 'record' ? {longKey: values[0], 'with:colon': values[1]} :
            shape === 'array' ? values : {nested: [null, values]};
          const blobCount = authored.filter(x => x instanceof Blob).length;
          const startID = initialSize === 0 ? 18 : 255;
          const run = async values => {
            const request = { nextChunkId: startID, pendingChunks: 4, writtenObjects: new Map(),
              abortableTasks: new Set(), completedRegularChunks: ['prefix'],
              cacheController: new AbortController() };
            request.rootUnit = {id: 0, request};
            const models = new Map();
            let done;
            const read = new Promise(resolve => { done = resolve; });
            const code = producerFor(server, initialSize, (r, writer) => {
              assert.equal(r, request);
              assert(!models.has(writer.id), 'one done ping per Blob task');
              models.set(writer.id, writer.model);
              if (models.size === blobCount) done();
            });
            const task = {id: 1, status: 0, keyPath: null, implicitSlot: false};
            code.emit(request, task, item(values));
            assert.equal(code.size(), initialSize, 'frame scratch');
            assert.equal(request.nextChunkId, startID + blobCount, 'next ID');
            assert.equal(request.pendingChunks, 5 + blobCount, 'pending units');
            assert.equal(request.abortableTasks.size, blobCount, 'Blob tasks');
            const expected = [];
            let id = startID;
            for (const leaf of values) {
              if (leaf instanceof Date) {
                expected.push('$D' + leaf.toISOString());
              } else if (leaf instanceof Blob) {
                const writer = [...request.abortableTasks][id - startID];
                assert.equal(writer.id, id);
                assert.equal(writer.unit.id, id);
                assert.equal(writer.unit.creator, request.rootUnit);
                assert.equal(writer.unit.totals, null);
                assert.deepEqual(writer.model, [leaf.type], 'read must not finish inside item frame');
                assert.deepEqual(request.writtenObjects.get(writer.model), {
                  id, reference: '$' + id.toString(16),
                });
                expected.push('$B' + id.toString(16));
                id++;
              } else expected.push(null);
            }
            assert.equal(request.writtenObjects.size, blobCount, 'no Date or holder dedupe entry');
            assert.equal(request.completedRegularChunks[0], 'prefix');
            assert.equal(request.completedRegularChunks.length, 2, 'one item row');
            const row = request.completedRegularChunks[1];
            assert.match(row, /^1:.*\n$/);
            const word = row.slice(2);
            assert.deepEqual(JSON.parse(word), item(expected), 'item role and markers');
            if (blobCount) {
              let timeout;
              try {
                await Promise.race([read, new Promise((_, reject) => {
                  timeout = setTimeout(() => reject(Error('missing Blob read/ping')), 1000);
                })]);
              } finally {
                clearTimeout(timeout);
              }
            }
            assert.equal(request.completedRegularChunks.length, 2, 'reads do not queue rows');
            assert.equal(request.pendingChunks, 5 + blobCount, 'reads do not add pending units');
            assert.equal(request.nextChunkId, startID + blobCount, 'reads do not reserve IDs');
            return { word, models };
          };
          const t = await run(authored);
          const b = await run(base);
          for (let mask = 0; mask < 2 ** blobCount; mask++) {
            const pending = new Set();
            for (let i = 0; i < blobCount; i++) if (mask & (1 << i)) pending.add(startID + i);
            for (const [run, input] of [[t, authored], [b, base]])
              for (const early of [false, true]) {
                const a = observe(client, run.word, run.models, pending, early);
                const getLeaves = () => leavesOf(a.value()).slice(shape === 'nested' ? 1 : 0);
                const initial = getLeaves();
                const dateCount = input.filter(x => x instanceof Date).length;
                assert.equal(a.dates(), dateCount, 'one Date allocation per site');
                assert.deepEqual(a.events.map(x => x.chunk.id),
                  Array.from({length: blobCount}, (_, i) => startID + i), 'only Blob looks up its writer');
                assert.equal(a.deps(), pending.size, 'one dependency per pending Blob');
                assert.equal(a.status(), pending.size ? 'blocked' : 'initialized');
                assert.equal(a.observed.length, Number(pending.size === 0));
                for (const event of a.events.toReversed()) if (pending.has(event.chunk.id)) {
                  const deps = a.deps();
                  a.wake(event);
                  assert.equal(a.deps(), deps - 1, 'wake pays one debt');
                  assert.equal(a.observed.length, Number(deps === 1), 'release only after last wake');
                }
                assert.equal(a.status(), 'initialized');
                a.subscribe();
                assert.deepEqual(a.observed, [a.value(), a.value()], 'one original and one later observation');
                assert.equal(a.observed[0], a.observed[1], 'retain the parsed cell');
                assert.equal(a.events.length, blobCount, 'later observation does not parse again');
                assert.equal(a.dates(), dateCount, 'later observation does not allocate a Date');
                const completed = getLeaves();
                for (const [i, x] of input.entries()) if (x instanceof Date)
                  assert.equal(completed[i], initial[i], 'wake retains Date allocation');
                await assertDecoded(completed, input);
                cases++;
              }
          }
        }
  return cases;
}

function replace(source, from, to) {
  assert.equal(source.split(from).length, 2, `expected one mutation anchor: ${from}`);
  return source.replace(from, to);
}

console.log(`Pinned item/leaf projection: ${await check(producer, consumer)} cases`);
const controls = [
  ['extra Date ID', replace(producer, 'return serializeDateFromDateJSON(value);',
    'request.nextChunkId++; return serializeDateFromDateJSON(value);'), consumer, /next ID/],
  ['scratch leak', replace(producer, 'serializedSize = parentSerializedSize;',
    'serializedSize = parentSerializedSize + 1;'), consumer, /frame scratch/],
  ['wrong Blob reference', replace(producer, "return '$B' + newTask.id.toString(16);",
    "return '$B' + (newTask.id + 1).toString(16);"), consumer, /item role and markers/],
  ['Date lookup', producer, replace(consumer, 'return new Date(Date.parse(value.slice(2)));',
    'getChunk(response, 18); return new Date(Date.parse(value.slice(2)));'), /wrong Blob writer|only Blob looks up/],
  ['Date parse allocates twice', producer, replace(consumer, 'return new Date(Date.parse(value.slice(2)));',
    'new Date(0); return new Date(Date.parse(value.slice(2)));'), /one Date allocation per site/],
  ['wake clobbers adjacent Date', producer, replace(consumer, 'parentObject[key] = mappedValue;',
    "parentObject[key] = mappedValue; for (const k of Object.keys(parentObject)) if (parentObject[k] instanceof Date) parentObject[k] = null;"), /wake retains Date allocation/],
];
for (const [label, s, c, failure] of controls) {
  await assert.rejects(check(s, c), failure, label);
  console.log(`Caught source control: ${label}`);
}
