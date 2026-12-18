import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {PassThrough} from 'node:stream';
import {finished} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import {
  flightNodePairHashes, loadHarnessPair, openPinnedFlightNode,
} from '../../../scripts/flight/shared/node-artifacts.mjs';
import {checkOverlap} from './overlap.mjs';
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
const {React: R, renderToPipeableStream, createFromNodeStream} = loadHarnessPair(pin ? 'pin' : 'release', load);
flightNodePairHashes(load, mode);
const client = createRequire(load.resolve('react/package.json'))('./index.js');
const context = client.createContext(4);
const ready = {status: 'fulfilled', value: 'ready', then() {}};
const lookup = R.unstable_getCacheForType;
assert.equal(typeof lookup, pin ? 'function' : 'undefined');

function transition() {
  let entered = false;
  if (!Object.hasOwn(R, 'startTransition')) return {entered, transition: 'absent'};
  try {
    R.startTransition(() => { entered = true; });
    return {entered, transition: 'scope'};
  } catch (error) {
    assert(error instanceof TypeError);
    assert.match(error.message, /undefined.*types/);
    return {entered, transition: 'types-error'};
  }
}

function invalid(input) {
  try {
    R.use(input);
    return 'accepted';
  } catch (error) {
    if (error instanceof TypeError && /null.*\$\$typeof/.test(error.message)) return 'null-error';
    if (/Cannot read a Client Context/.test(error.message)) return 'context';
    assert.match(error.message, /unsupported type was passed to use\(\): 17/);
    return 'unsupported';
  }
}

async function observe(outcome) {
  const factory = () => ({});
  const outside = R.cache(factory);
  const trace = [{state: {pin, dev, outcome, phase: 'outside', ...transition(),
    outside: [outside() !== outside(), R.cacheSignal() === null, lookup?.(factory) !== lookup?.(factory)]}}];
  const a = {}, b = {};
  const word = [[a, NaN], [a, NaN], [b, NaN], [a, -0], [a, 0], [a], [a, undefined],
    [a, 'error'], [a, 'error']];
  const identities = new Map();
  let calls = 0;
  const read = R.cache((object, suffix) => {
    const value = suffix === 'error' ? new Error('cached failure') : {object, suffix};
    identities.set(value, ++calls);
    if (value instanceof Error) throw value;
    return value;
  });
  function token(args) {
    try {
      const value = read(...args);
      assert(identities.has(value));
      return identities.get(value);
    } catch (error) {
      assert(identities.has(error));
      return -identities.get(error);
    }
  }
  const resources = new Map(), signals = new Set();
  function build() {
    const value = {};
    resources.set(value, resources.size + 1);
    return value;
  }
  const second = () => build();
  for (let request = 1; request <= 2; request++) {
    const gate = Promise.withResolvers(), started = Promise.withResolvers();
    const failure = new Error('caller');
    const reads = [], events = [], errors = [];
    let attempts = 0, signal, resource;
    function App() {
      attempts++;
      const current = R.cacheSignal();
      assert(current instanceof AbortSignal && !current.aborted);
      if (attempts === 1) {
        signal = current;
        signals.add(signal);
        signal.addEventListener('abort', () => {
          events.push(signal.reason === failure ? 'caller' : 'complete');
        });
        const factories = [];
        if (lookup) {
          let misses = 0;
          const missing = () => { misses++; };
          resource = lookup(build);
          const values = [resource, lookup(second), lookup(build)];
          assert.equal(lookup(missing), undefined);
          assert.equal(lookup(missing), undefined);
          factories.push(...values.map(value => resources.get(value)), misses);
        }
        const uses = [invalid(context), invalid(17), invalid(null), R.use(ready)];
        trace.push({state: {phase: 'read', request, ...transition(), attempts, uses,
          signal: signals.size, events: [...events], factories, reads: [], calls}});
        for (const args of word) {
          reads.push(token(args));
          trace.push({state: {phase: 'read', reads: [...reads], calls}});
        }
        started.resolve();
      } else {
        assert.equal(current, signal);
        if (lookup) assert.equal(lookup(build), resource);
        assert.equal(R.use(ready), 'ready');
        reads.push(token(word[0]), token(word.at(-1)));
      }
      return outcome === 'skip' ? 'skipped' : R.use(gate.promise);
    }
    const sink = new PassThrough();
    const done = finished(sink);
    const root = createFromNodeStream(sink, {moduleMap: {}, serverModuleMap: null, moduleLoading: null});
    const decoded = Promise.resolve(root).catch(error => {
      assert.equal(error.digest, 'request-error');
      return 'error';
    });
    const stream = renderToPipeableStream(R.createElement(App), {}, {
      onError(error) { errors.push(error); return 'request-error'; },
    });
    stream.pipe(sink);
    if (outcome !== 'skip') {
      await started.promise;
      assert.equal(signal.aborted, false);
      trace.push({state: {phase: 'pending', attempts, events: [...events], reads: [...reads], calls}});
      if (outcome === 'abort') stream.abort(failure);
      else if (outcome === 'reject') gate.reject(failure);
      else gate.resolve('value');
    }
    await done;
    const result = await decoded;
    assert.equal(errors.length, result === 'error' ? 1 : 0);
    if (errors.length) assert.equal(errors[0], failure);
    assert(signal.aborted);
    if (outcome !== 'abort') assert.match(signal.reason.message, /render completed successfully/);
    assert.equal(R.cacheSignal(), null);
    trace.push({state: {phase: 'end', events: [...events], attempts, calls, reads: [...reads], result}});
  }
  return trace;
}

const traces = [], rejects = [];
for (const outcome of ['skip', 'fulfill', 'reject', 'abort']) traces.push(await observe(outcome));
for (const change of [
  trace => { trace.at(-1).state.reads[10] = -13; },
  trace => { trace.at(-1).state.events = ['caller']; },
  trace => { trace[1].state.factories = pin ? [1, 2, 3, 2] : [1]; },
  trace => { trace[1].state.entered = true; },
  trace => { trace.at(-1).state.attempts = 1; },
]) {
  const bad = structuredClone(traces[1]);
  change(bad);
  rejects.push(bad);
}
checkObservations('l0/request-cache/RequestCache', traces, {rejects});
const overlap = await checkOverlap({React: R, renderToPipeableStream, createFromNodeStream});
console.log(JSON.stringify({source, mode, traces, controls: rejects.length, overlap}));
