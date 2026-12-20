import assert from 'node:assert/strict';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
const pin = source === 'main', dev = mode === 'development';
if (pin) assertPinnedReactHead();

function observe(seedFirst) {
  const box = classHost({source, mode, hostMode: 'mutation', instrumentMain: false});
  const {react: R, root, reconciler, host} = box;
  const context = R.createContext(0);
  const fulfilled = {status: 'fulfilled', value: 3, then() {}};
  const lookup = R.unstable_getCacheForType;
  assert.equal(typeof lookup, pin ? 'function' : 'undefined');
  const seed = {};
  const identities = new Map([[seed, 17]]);
  let calls = 0, renders = 0, warnings = 0, bypass = 0;
  let refresh, ref, stable = true;
  function build() {
    const value = {};
    identities.set(value, ++calls);
    return value;
  }
  const memo = R.cache(() => { bypass++; return {}; });
  function Reader({active}) {
    renders++;
    const cell = R.useRef(active);
    const reading = active ? [R.use(context), R.use(fulfilled)] : [];
    const [initial] = R.useState(active);
    assert.equal(initial, false);
    if (!ref) ref = cell;
    assert.equal(ref, cell);
    const callback = R.unstable_useCacheRefresh();
    if (!refresh) refresh = callback;
    stable &&= refresh === callback;
    const value = lookup?.(build);
    if (lookup) assert.equal(lookup(build), value);
    assert.notEqual(memo(), memo());
    return R.createElement('value', {reading, resource: pin ? identities.get(value) : 0,
      uncached: [bypass, R.cacheSignal() === null]});
  }
  const trace = [{state: {pin, dev, seedFirst, step: 0}}];
  const previous = console.error;
  try {
    console.error = message => {
      assert.match(message, /seed argument is not enabled outside experimental channels/);
      warnings++;
    };
    for (let step = 1; step <= 6; step++) {
      box.sync(() => {
        if (step === 3 || step === 5) {
          if ((step === 3) === seedFirst) refresh(build, seed);
          else refresh();
        } else {
          const child = R.createElement(Reader, {active: step === 2 || step === 6});
          reconciler.updateContainer(R.createElement(context.Provider, {value: 4}, child), root, null, null);
        }
      });
      box.flush();
      assert(!box.scheduler.unstable_hasPendingWork());
      const {reading, resource, uncached} = host.container.children[0].props;
      trace.push({state: {step, renders, calls, resource, stable, warnings, reading, uncached}});
    }
    box.sync(() => reconciler.updateContainer(null, root, null, null));
    box.flush();
    assert.equal(host.container.children.length, 0);
  } finally {
    console.error = previous;
  }
  return trace;
}

const traces = [observe(false), observe(true)];
const rejects = [];
for (const change of [
  trace => { trace[1].state.uncached[0] = 1; },
  trace => { trace[3].state.resource = 1; },
  trace => { trace[3].state.stable = false; },
  trace => { trace[6].state.reading = []; },
]) {
  const bad = structuredClone(traces[0]);
  change(bad);
  rejects.push(bad);
}
checkObservations('l0/request-cache/ClientCache', traces, {rejects});
console.log(JSON.stringify({source, mode, traces, controls: rejects.length}));
