import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {PassThrough} from 'node:stream';
import {finished} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import {
  flightNodePairHashes, loadHarnessPair, openPinnedFlightNode,
} from '../../../scripts/flight/shared/node-artifacts.mjs';
import {checkObservations} from '../../../scripts/model/check-observations.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
const pin = source === 'main', dev = mode === 'development';
const load = pin
  ? openPinnedFlightNode(fileURLToPath(new URL('../../../.react/', import.meta.url))).load
  : createRequire(new URL('../../../harness/package.json', import.meta.url));
assert(load.resolve('react').endsWith('/react.react-server.js'));
const {React, renderToPipeableStream, createFromNodeStream} = loadHarnessPair(pin ? 'pin' : 'release', load);
flightNodePairHashes(load, mode);

const factories = ['createBitLedger', 'createMaskLedger', 'createMaxLedger', 'createMinLedger', 'createSetLedger'];
const available = ['addToLedger', 'captureLedgers', ...factories].map(name => {
  if (Object.hasOwn(React, name)) assert.equal(typeof React[name], 'function');
  return Object.hasOwn(React, name);
});
const probe = [{state: {pin, dev}}, {state: {phase: 'exports', available}}];

function fails(call, pattern) {
  try {
    call();
    return false;
  } catch (error) {
    assert.match(error.message, pattern);
    return true;
  }
}

// Each nonempty row writes once to each ledger. Include wraparound,
// signed high bit, repeated writes, and entries with SameValueZero equality.
const batches = {
  empty: [],
  pos: [[2, 0x100000001, 'a'], [7, -0x80000000, NaN], [4, 1, 'a']],
  neg: [[-2, 2, 'b'], [-5, 1, NaN], [-3, 2, 'b']],
  zero: [[-0, 0, -0], [0, 0, 0], [-0, 0, -0]],
};

function project([bit, mask, high, low, tags]) {
  const bits = [1, 2, 0x80000000].map(flag => (mask & flag) !== 0);
  assert.equal(mask, Number(bits[0]) + 2 * bits[1] + 0x80000000 * bits[2]);
  const number = n => {
    if (n === undefined) return 10;
    assert(Number.isInteger(n) && n >= -5 && n <= 7 && !Object.is(n, -0));
    return n;
  };
  assert(tags instanceof Set);
  const members = ['a', 'b', NaN, 0].map(value => tags.has(value));
  assert.equal(tags.size, members.filter(Boolean).length);
  return {bit, mask: bits, high: number(high), low: number(low), members};
}

async function observe(inputs, first) {
  const trace = [...probe];
  const create = () => factories.map(name => React[name]());
  const types = create();
  const [bit, mask, max, min, tags] = types;
  const allTypes = [...types, ...create()];
  const fresh = new Set(allTypes).size === allTypes.length;
  const frozen = allTypes.every(Object.isFrozen);
  assert.equal(allTypes.some(Object.isFrozen), frozen);
  const tasks = [Promise.withResolvers(), Promise.withResolvers()];
  const pair = React.captureLedgers(tasks.map(task => task.promise), types);
  const single = React.captureLedgers(tasks[0].promise, types);
  const handles = [...pair.ledgers, ...single.ledgers];
  assert.equal(new Set(handles).size, 10);
  const unreadable = handles.filter(handle =>
    fails(() => handle.then(() => {}), /cannot be read in a Server Components environment|#669\b/)).length;
  const rejected = [
    ...[max, min].map(type => fails(() => React.addToLedger(type, NaN), /NaN cannot be added|#673\b/)),
    ...[{}, () => {}].map(entry => fails(() => React.addToLedger(tags, entry), /Only a primitive|#668\b/)),
    fails(() => React.addToLedger(tags, Symbol('local')), /Only a global symbol|#672\b/),
  ];
  // Valid writes before a request and in a sibling must never enter these totals.
  let outsideCalls = 0;
  function Outside() {
    outsideCalls++;
    for (const [i, value] of [undefined, 4, 99, -99, 'outside'].entries()) {
      assert.equal(React.addToLedger(types[i], value), undefined);
    }
    return null;
  }
  Outside();
  trace.push({state: {phase: 'captured', inputs, fresh, frozen, unreadable, rejected}});

  const stream = new PassThrough();
  const sink = new PassThrough();
  sink.pipe(stream, {end: false});
  const sent = finished(sink);
  const root = createFromNodeStream(stream, {moduleMap: {}, serverModuleMap: null, moduleLoading: null});
  const author = {handles, pair: pair.data, single: single.data, sibling: React.createElement(Outside)};
  const errors = [];
  renderToPipeableStream(author, {}, {onError(error) { errors.push(error); }}).pipe(sink);
  const client = await root;
  const shared = client.single === client.pair[0];
  assert.equal(new Set(client.handles).size, 10);
  let resolved = 0;
  const waiting = client.handles.map(handle => new Promise((resolve, reject) => {
    handle.then(value => { resolved++; resolve(value); }, reject);
  }));
  const done = [], writes = [];
  function record() {
    trace.push({state: {phase: 'stream', shared, resolved, done: [...done], writes: [...writes]}});
  }
  record();
  for (const t of [first, 3 - first]) {
    let count = 0;
    function Write() {
      for (const [n, bits, entry] of batches[inputs[t - 1]]) {
        for (const [type, value] of [[bit, undefined], [mask, bits], [max, n], [min, n], [tags, entry]]) {
          assert.equal(React.addToLedger(type, value), undefined);
          count++;
        }
      }
      return t;
    }
    tasks[t - 1].resolve(React.createElement(Write));
    done.push(await client.pair[t - 1]);
    writes.push(count);
    record();
  }
  await sent;
  assert.deepEqual(errors, []);
  assert.equal(outsideCalls, 2);
  assert.deepEqual(done, [first, 3 - first]);
  assert.equal(await client.single, 1);
  assert.equal(resolved, 0);
  stream.end();
  const values = await Promise.all(waiting);
  const totals = [project(values.slice(0, 5)), project(values.slice(5))];
  trace.push({state: {phase: 'closed', resolved, totals}});
  return trace;
}

const traces = [], rejects = [];
if (pin) {
  for (const a of Object.keys(batches)) {
    for (const b of Object.keys(batches)) {
      for (const first of [1, 2]) traces.push(await observe([a, b], first));
    }
  }
  const both = traces.find(trace => trace[2].state.inputs.join('/') === 'pos/neg');
  for (const change of [
    trace => { trace[2].state.rejected[0] = false; },
    trace => { trace[4].state.resolved = 1; },
    trace => { trace.at(-1).state.totals[0].bit = false; },
    trace => { trace.at(-1).state.totals[0].mask[2] = false; },
    trace => { trace.at(-1).state.totals[0].high = 4; },
    trace => { trace.at(-1).state.totals[0].low = -3; },
    trace => { trace.at(-1).state.totals[1].members[1] = true; },
  ]) {
    const bad = structuredClone(both);
    change(bad);
    rejects.push(bad);
  }
} else {
  traces.push(probe);
  const bad = structuredClone(probe);
  bad[1].state.available[0] = true;
  rejects.push(bad);
}
checkObservations('l0/ledger-aggregation/LedgerAggregation', traces, {rejects});
console.log(JSON.stringify({source, mode, traces, controls: rejects.length}));
