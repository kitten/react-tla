import assert from 'node:assert/strict';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['production', 'development'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
if (source === 'main') assertPinnedReactHead();
const options = {source, mode, hostMode: 'mutation', instrumentMain: false};

function exercise(kind, fail) {
  const {react: R, reconciler: api, host, root, constants, flush, scheduler} = classHost(options);
  const h = R.createElement;
  const trace = [{state: {kind, fail}}];
  const events = [];
  const check = label => {
    events.push([label, api.isAlreadyRendering(), api.flushSyncWork()]);
  };
  const ref = R.createRef();
  class Parent extends R.Component {
    render() {
      check('render');
      return h(Child, {n: this.props.n});
    }
  }
  function Child({n}) {
    R.useLayoutEffect(() => {
      check('layout');
      assert.equal(api.flushSyncFromReconciler(() => api.isAlreadyRendering()), true);
      scheduler.log('layout');
    }, [n]);
    R.useEffect(() => {
      check('passive');
      return () => check('cleanup');
    }, [n]);
    return h('value', {n});
  }
  const visible = () => host.container.children[0]?.props.n ?? 0;
  const rows = [];
  function callback() {
    assert.equal(this, ref.current);
    rows.push(visible());
    check('callback');
  }
  const names = ['Default', 'Discrete', 'Continuous', 'No'];
  const priority = n => {
    const name = names.find(key => constants[key + 'EventPriority'] === n);
    assert(name, String(n));
    return name;
  };
  const current = () => priority(host.config.getCurrentUpdatePriority());
  host.config.setCurrentUpdatePriority(constants.ContinuousEventPriority);
  const fields = {prior: current(), empty: api.flushPassiveEffects()};
  const token = {};
  const failure = new Error('scope');
  const args = [1, 2, 3, 4];
  function task(...passed) {
    fields.entered = current();
    fields.args = passed;
    const inner = kind === 'deferredUpdates' ? 'discreteUpdates' : 'deferredUpdates';
    fields.inner = api[inner](current);
    fields.returned = current();
    fields.lane = priority(api.updateContainer(h(Parent, {n: 1, ref}), root, null, callback));
    fields.inside = visible();
    if (fail) throw failure;
    return token;
  }
  try {
    fields.result = api[kind](task, ...args) === token ? 'token' : 'other';
  } catch (error) {
    assert.equal(error, failure);
    fields.result = 'throw';
  }
  fields.restored = current();
  fields.after = visible();
  fields.sync = api.flushSyncWork();
  fields.flushed = visible();
  trace.push({state: {phase: 'scope', ...fields}});
  if (kind === 'deferredUpdates') {
    host.drainMicrotasks();
    scheduler.unstable_flushNumberOfYields(1);
  }
  const record = (phase, extra) => {
    trace.push({state: {phase, published: visible(), events: events.splice(0),
      callbacks: rows.splice(0), ...extra}});
  };
  record('paint', {outside: api.isAlreadyRendering()});
  const first = api.flushPassiveEffects();
  record('effects', {first, second: api.flushPassiveEffects()});
  flush();
  const parent = ref.current;
  assert(parent);
  const lane = api.updateContainerSync(h(Parent, {n: 2, ref}), root, parent, callback);
  const before = visible();
  const flushed = api.flushSyncWork();
  assert.equal(ref.current, parent);
  record('update', {syncLane: priority(lane), before, flushedWork: flushed});
  api.updateContainerSync(null, root, null, null);
  assert.equal(api.flushSyncFromReconciler(), undefined);
  flush();
  record('removed', {detached: ref.current === null});
  return trace;
}

const traces = ['deferredUpdates', 'discreteUpdates', 'flushSyncFromReconciler']
  .flatMap(kind => [false, true].map(fail => exercise(kind, fail)));
for (const trace of traces) {
  for (const entry of trace.slice(1)) {
    const {phase, ...sample} = entry.state;
    entry.state = {phase, sample};
  }
}
const rejects = [
  [1, 1, out => out.returned = 'Discrete'],
  [2, 1, out => out.args.pop()],
  [5, 1, out => out.after = 0],
  [0, 2, out => out.events[0][2] = false],
  [0, 2, out => out.events[1][1] = false],
  [0, 3, out => out.first = false],
  [2, 2, out => out.callbacks = []],
  [0, 4, out => out.syncLane = 'Continuous'],
].map(([index, step, change]) => {
  const trace = structuredClone(traces[index]);
  change(trace[step].state.sample);
  return trace;
});
checkObservations('l3/reconciler-priority/PriorityEntries', traces, {rejects});
console.log(JSON.stringify(traces));
