import assert from 'node:assert/strict';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['production', 'development'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
if (source === 'main') assertPinnedReactHead();
const settings = {source, mode, hostMode: 'mutation', instrumentMain: false};

function session(raise) {
  const box = classHost(settings, raise);
  function publish(element) {
    box.sync(() => box.reconciler.updateContainer(element, box.root, null, null));
    box.flush();
    assert(!box.scheduler.unstable_hasPendingWork());
    return box.host.container.children;
  }
  return {R: box.react, h: box.react.createElement, publish};
}

function client() {
  const {R, h, publish} = session();
  const Context = R.createContext(0);
  const shape = [Context.Provider === Context, Context.Consumer !== Context,
    Context.$$typeof === Symbol.for('react.context'), Context.Consumer.$$typeof === Symbol.for('react.consumer')];
  const ref = R.createRef();
  const events = [], warnings = [], records = [];
  let previous, previousCreated;
  function render(props, forwarded) {
    const created = R.createRef();
    const cell = R.useRef(props.input);
    const hook = R.useContext(Context);
    const stack = R.captureOwnerStack?.();
    const before = warnings.length;
    const alias = R.experimental_useOptimistic;
    const [optimistic] = (alias ?? R.useOptimistic)(props.input);
    const record = {
      fresh: [created !== previousCreated, created.current === null, Object.isSealed(created)],
      cell: [cell === previous, cell.current],
      forward: [forwarded === ref, Object.hasOwn(props, 'ref'), ref.current !== null],
      owner: stack === undefined ? 'absent' : stack?.trim().split('\n').slice(0, 2)
        .map(frame => /^\s*at (\S+) /.exec(frame)?.[1] ?? 'unknown') ?? [],
      alias: [typeof alias === 'function', warnings.length - before, optimistic],
      hook,
    };
    records.push(record);
    previous = cell;
    previousCreated = created;
    created.current = props.input;
    R.useInsertionEffect(() => {
      events.push(['setup', props.dep, ref.current !== null]);
      return () => events.push(['cleanup', props.dep, ref.current !== null]);
    }, [props.dep]);
    R.useLayoutEffect(() => {
      events.push(['layout', props.dep, ref.current !== null]);
      cell.current = props.input + 10;
    });
    return h('value', {ref: forwarded, legacy: props.legacy, hook, optimistic});
  }
  const Forward = R.forwardRef(render);
  const wrapper = [Forward.$$typeof === Symbol.for('react.forward_ref'), Forward.render === render];
  function WrapOwner({input, dep, provided}) {
    const child = value => h(Forward, {ref, input, dep, legacy: value});
    const consumer = h(Context.Consumer, null, child);
    // Keep the provider mounted while changing its value.
    return h(Context.Provider, {value: provided}, consumer);
  }
  function Default() {
    const hook = R.useContext(Context);
    return h(Context.Consumer, null, legacy => h('value', {hook, legacy}));
  }
  const outside = R.captureOwnerStack === undefined ? 'absent' : R.captureOwnerStack() === null ? 'null' : 'stack';
  const [control] = publish(h(Default));
  const trace = [{state: {source, dev: mode === 'development', phase: 0, shape, wrapper, outside,
    fallback: [control.props.hook, control.props.legacy]}}];
  const log = console.error;
  try {
    console.error = (...args) => warnings.push(args[0]);
    for (const [input, dep, provided] of [[1, 1, 2], [2, 1, 3], [3, 2, 4]]) {
      events.length = 0;
      const [node] = publish(h(WrapOwner, {input, dep, provided}));
      assert.equal(records.length, input);
      const record = records.at(-1);
      assert.equal(node.props.hook, record.hook);
      assert.equal(node.props.optimistic, record.alias[2]);
      trace.push({state: {phase: input, ...record, legacy: node.props.legacy,
        attached: ref.current === node, events: [...events]}});
    }
    events.length = 0;
    assert.equal(publish(null).length, 0);
    trace.push({state: {phase: 4, attached: ref.current !== null, events}});
  } finally {
    console.error = log;
  }
  for (const warning of warnings) assert.match(warning, /useOptimistic.*experimental_ prefix/);
  return trace;
}

async function lazy(reject) {
  const failure = new Error('lazy failure');
  const caught = [];
  const {R, h, publish} = session(error => {
    assert.equal(error, failure);
    caught.push(error);
  });
  let calls = 0;
  const gate = Promise.withResolvers();
  const Lazy = R.lazy(() => { calls++; return gate.promise; });
  class Boundary extends R.Component {
    state = {failed: false};
    static getDerivedStateFromError(error) {
      assert.equal(error, failure);
      return {failed: true};
    }
    render() { return this.state.failed ? h('rejected') : this.props.children; }
  }
  const trace = [{state: {reject, lazyBrand: Lazy.$$typeof === Symbol.for('react.lazy'), step: 0, calls}}];
  for (let step = 1; step <= 4; step++) {
    if (step === 3) {
      if (reject) gate.reject(failure);
      else gate.resolve({default: () => h('resolved')});
      await Promise.resolve();
    }
    // A new boundary on each render prevents reuse of a committed error.
    const [node] = publish(h(Boundary, {key: step}, h(R.Suspense, {fallback: h('pending')}, h(Lazy))));
    trace.push({state: {step, calls, shown: node.type, caught: caught.length}});
  }
  publish(null);
  return trace;
}

const renders = client();
const loads = [await lazy(false), await lazy(true)];

const missedCleanup = structuredClone(renders);
missedCleanup[3].state.events.shift();
const repeatedLoad = structuredClone(loads[1]);
repeatedLoad[4].state.calls++;
const rejects = [missedCleanup];
if (mode === 'development') {
  const ancestorOnly = structuredClone(renders);
  ancestorOnly[1].state.owner.shift();
  rejects.push(ancestorOnly);
}
checkObservations('l0/client-wrappers/ClientWrappers', [renders], {rejects});
checkObservations('l0/client-wrappers/LazyLoader', loads, {rejects: [repeatedLoad]});
console.log(JSON.stringify({renders, loads}));
