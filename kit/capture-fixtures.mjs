import assert from 'node:assert/strict';
import { captureReleaseTrace, checkHookOrder } from './release-capture.mjs';
import { captureOutcomes } from './capture-outcomes.mjs';
import { replayStoreTrace, storeReplayModel } from './store-replay.mjs';
import { check } from '../src/models/engine/model-check.mjs';
import { tlaTraceValue } from './host-replay.mjs';

// @ref LLP 0443#b3
const ignore = () => () => {};
const get = () => 1;
const schedules = {
  observer(R, kind, fault) {
    const context = R.useRef(null);
    context.current ??= R.createContext('context');
    if (!fault || kind === 'function') {
      R.useContext(context.current);
      R.useMemo(get, []);
    }
    return String(R.useSyncExternalStore(ignore, get));
  },
  useObservable(R, deps, fault) {
    R.useRef(0);
    if (!fault || deps) R.useRef(deps);
    return 'observable';
  },
  useObserve(R, deps, fault) {
    R.useMemo(get, []);
    if (!fault || deps) R.useRef(deps);
    R.useEffect(() => {}, []);
    return 'observed';
  },
  For(R, each, fault) {
    if (!each && fault) return null;
    const count = R.useSyncExternalStore(ignore, get);
    return each ? String(count) : null;
  },
};
function hookChecks(source) {
  return Object.entries(schedules).map(([name, render]) => {
    const run = fault => checkHookOrder({
      source, before: name === 'observer' ? 'observable' : null, after: name === 'observer' ? 'function' : [1],
      component: (R, props) => render(R, props, fault),
    });
    const control = run(false);
    assert.equal(control.pass, true, JSON.stringify(control));
    const fault = run(true);
    assert(!fault.pass && (fault.changed || fault.exceptions.length > 0), name);
    const diagnostic = name === 'For' ? /Expected static flag was missing/ : /order of Hooks|Rendered more hooks/;
    assert.match([...fault.diagnostics, ...fault.exceptions].join(' '), diagnostic);
    return { name, hooks: fault.hooks, diagnostic: String(diagnostic) };
  });
}

// @ref LLP 0443#b1
const labels = ['before', 'after'];
const project = n => labels[n];
function captureStore(source, mode, strict, stale = false, reconnect = false) {
  let version = 0;
  let written = 0;
  const readers = new Set();
  const subscribe = notify => {
    readers.add(notify);
    if (reconnect && version !== written) {
      version = written;
      notify();
    }
    return () => readers.delete(notify);
  };
  function write() {
    assert.equal(readers.size, strict ? 0 : 1);
    written++;
    if (!reconnect) version = written;
    for (const notify of readers) notify();
  }
  const capture = captureReleaseTrace({
    source, mode, strict,
    onReplayGap: strict ? write : undefined,
    component(R) {
      const context = R.useRef(null);
      context.current ??= R.createContext('');
      const prefix = R.useContext(context.current);
      const selected = R.useMemo(() => labels[written], [stale ? 0 : written]);
      R.useSyncExternalStore(subscribe, () => version);
      return R.createElement('item', null, prefix, selected);
    },
    steps: strict ? undefined : s => { s.drain(); write(); },
  });
  assert.equal(readers.size, 0);
  return capture;
}

async function verifyStore(source, mode, strict, reconnect = false) {
  const capture = captureStore(source, mode, strict, false, reconnect);
  const { rows } = capture;
  assert.equal(rows[0].snapshot, 0);
  assert.equal(rows.at(-1).snapshot, 1);
  const model = storeReplayModel(rows, project);
  async function agrees(observed, valid) {
    const result = await check({
      source: model.renderModule(tlaTraceValue(observed)), config: model.safetyConfig,
      loadModule: name => model.modules[name + '.tla'],
    });
    if (valid) assert.equal(result.status, 'success', JSON.stringify(result));
    else {
      assert.equal(result.status, 'invariant-violation', JSON.stringify(result));
      assert.equal(result.violation.name, 'StoreAgreement');
    }
  }
  await agrees(rows, true);
  const stale = captureStore(source, mode, strict, true, reconnect);
  assert.equal(stale.rows.at(-1).text, 'before');
  await agrees(stale.rows, false);
  if (strict) {
    assert.deepEqual(rows[0].gap, [1]);
    const { gapTrace, ...mount } = rows[0];
    await agrees(rows.with(0, mount), false);
    await agrees(rows.with(0, { ...mount, gapTrace, gap: [] }), false);
    await agrees(rows.with(0, { ...mount, gapTrace, kind: 'drained' }), false);
    await agrees(rows.with(0, { ...rows[0], gapTrace: rows[0].gapTrace.slice(0, -1) }), false);
    await agrees(rows.with(1, { ...rows[1], snapshot: 0, snapshots: [0] }), false);
  }
  if (source === 'release') {
    const reactTlaRevision = process.env.REACT_TLA_REVISION;
    const replay = replayStoreTrace({ ...capture, project, reactTlaRevision });
    assert(replay.accepted && replay.rejectedTampered, replay.reason);
    assert.equal(replay.traceOrigin, 'captured in this process');
    const failure = replayStoreTrace({ ...stale, project, reactTlaRevision });
    assert(!failure.accepted);
    assert.match(failure.runs.pristine.output, /StoreAgreement/);
  }
  return rows;
}

// @ref LLP 0443#b2
function captureTransition(source, mode) {
  let change;
  const { rows } = captureReleaseTrace({
    source, mode,
    component(R) {
      const [label, set] = R.useState('old');
      const [pending, start] = R.useTransition();
      const [draft, patch] = R.useOptimistic({ label }, (prior, update) => ({ ...prior, ...update }));
      const deferred = R.useDeferredValue(label);
      change = () => start(() => { patch({ label: 'draft' }); set('new'); });
      return R.createElement('value', { pending, label, deferred }, draft.label);
    },
    read: ([{ props }]) => ({ pending: props.pending, label: props.label, deferred: props.deferred }),
    steps() { change(); },
  });
  const expected = [
    [false, 'old', 'old', 'old'], [true, 'old', 'old', 'draft'],
    [false, 'new', 'new', 'new'], [false, 'new', 'new', 'new'],
  ];
  const visible = observations => observations.map(r => [r.pending, r.label, r.deferred, r.text]);
  assert.deepEqual(visible(rows), expected);
  for (const fault of [{ pending: false }, { deferred: 'new' }, { text: 'old' }]) {
    assert.notDeepEqual(visible(rows.with(1, { ...rows[1], ...fault })), expected);
  }
  return rows;
}

const [source = 'release'] = process.argv.slice(2);
const result = { source, hooks: hookChecks(source), captures: [] };
for (const mode of ['development', 'production']) {
  const outcomes = await captureOutcomes(source, mode);
  for (const event of outcomes) {
    assert.equal(event.rows[0].view, 'fallback');
    assert.equal(event.view, event.outcome === 'fulfilled' ? 'content' : 'error');
    assert.equal(event.payload, event.expected);
    assert.equal(event.boundary, event.outcome === 'rejected');
  }
  const store = await verifyStore(source, mode, false);
  const strict = mode === 'development' ? await verifyStore(source, mode, true) : [];
  const reconnect = mode === 'development' ? await verifyStore(source, mode, true, true) : [];
  result.captures.push({ mode, store, strict, reconnect, transition: captureTransition(source, mode), outcomes: outcomes.map(({ expected, view }) => [expected, view]) });
}
console.log(JSON.stringify(result));
