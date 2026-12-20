import assert from 'node:assert/strict';
import { loadHost } from './host.mjs';

function queue(hook, field) {
  const tail = hook[field];
  if (tail === null) return [];
  const entries = [];
  let entry = tail;
  do {
    entry = entry.next;
    entries.push([entry.action, entry.lane]);
  } while (entry !== tail && entries.length < 4);
  assert.equal(entry, tail);
  return entries;
}

export function captureQueue(source, arrival) {
  const internal = source === 'main';
  const rows = [];
  const failures = [];
  let recording = false;
  const masks = { submitted: [], rendered: [], committed: [] };
  const invocations = { yielded: null, claimed: [], published: [] };
  let invocation = 0;
  let attempt = 0;
  let renderingLanes;
  let commitLanes;
  let pendingAfterDispatch;
  let reportedYield = false;
  let renderFrame = [];
  let dispatch;
  let injected = false;
  let submittedSync = false;
  let paused = false;
  let transitionLane;
  const profile = {
    markStateUpdateScheduled(_fiber, lane) {
      pendingAfterDispatch = lane;
    },
    markRenderStarted(lanes) {
      renderingLanes = lanes;
      if (recording) {
        const kind = paused && lanes === transitionLane && !submittedSync ? 'resume' : 'start';
        if (kind === 'start') attempt++;
        paused = false;
        masks.rendered.push(lanes);
        rows.push([kind, laneClass(lanes), attempt]);
      }
    },
    markRenderYielded() { reportedYield = true; },
    markCommitStarted(lanes) {
      commitLanes = lanes;
      if (recording) masks.committed.push(lanes);
    },
  };
  const { react, reconciler, scheduler, constants, root, host, sync, flush } =
    loadHost(source, profile, error => failures.push(error));

  function laneClass(lane) {
    if (lane === constants.DiscreteEventPriority) return 'sync';
    if (lane === transitionLane) return 'd';
    if (lane === 0) return 'none';
    assert.fail('Unexpected lane mask ' + lane);
  }

  function hostFrame() {
    return host.container.children[0].props.ids;
  }

  function hook(fiber) {
    return fiber.child.memoizedState;
  }

  function details(fiber) {
    const state = hook(fiber);
    return [state.memoizedState, state.baseState, queue(state, 'baseQueue').map(
      ([id, lane]) => [id, laneClass(lane)],
    )];
  }

  function pending() {
    const lanes = root.pendingLanes;
    const known = transitionLane | constants.DiscreteEventPriority;
    assert.equal(lanes & ~known, 0);
    return [transitionLane, constants.DiscreteEventPriority].filter(lane => lanes & lane).map(laneClass);
  }

  function submit(id) {
    const urgent = id === 2;
    pendingAfterDispatch = undefined;
    if (urgent) {
      submittedSync = true;
      sync(() => dispatch(id));
    } else {
      react.startTransition(() => dispatch(id));
      if (internal) {
        transitionLane = pendingAfterDispatch;
        assert(transitionLane > 0 && (transitionLane & (transitionLane - 1)) === 0);
        assert.notEqual(transitionLane, constants.DiscreteEventPriority);
        assert.notEqual(transitionLane, constants.DefaultEventPriority);
      }
    }
    if (internal) {
      assert.equal(laneClass(pendingAfterDispatch), urgent ? 'sync' : 'd');
      masks.submitted.push(pendingAfterDispatch);
    }
    rows.push(internal ? ['submit', id, laneClass(pendingAfterDispatch), pending()] : ['submit', id]);
  }

  function Panel() {
    const renderId = recording ? ++invocation : 0;
    const [ids, update] = react.useReducer((prior, id) => [...prior, id], []);
    dispatch = update;
    renderFrame = ids;
    if (recording) scheduler.log(ids);
    react.useLayoutEffect(() => {
      if (recording) {
        rows.push(internal
          ? ['layout', hostFrame(), ids, ...details(root.current), pending()]
          : ['layout', hostFrame(), ids]);
      }
      return () => { if (recording && ids.length) rows.push(['layout-clean', ids]); };
    }, [ids]);
    react.useEffect(() => {
      if (recording) rows.push(['passive', hostFrame(), ids]);
      return () => { if (recording && ids.length) rows.push(['passive-clean', ids]); };
    }, [ids]);
    return react.createElement('row', { ids, last: ids.at(-1) ?? 0, renderId });
  }

  function drain() {
    for (let turn = 0; turn < 6; turn++) flush();
    assert.deepEqual(failures, []);
  }

  try {
    sync(() => reconciler.updateContainer(react.createElement(Panel), root, null, null));
    drain();
    assert.deepEqual(hostFrame(), []);
    host.setCommitObserver(stage => {
      if (stage === 'begin') {
        invocations.claimed.push(invocation);
        rows.push(internal
          ? ['begin', hostFrame(), renderFrame, laneClass(commitLanes), ...details(root.current.alternate), attempt]
          : ['begin', hostFrame(), renderFrame]);
        if (arrival === 'commit' && !injected) {
          injected = true;
          submit(2);
        }
      } else {
        invocations.published.push(host.container.children[0].props.renderId);
        rows.push(['publish', hostFrame(), host.container.children[0].props.last,
          ...(internal ? [details(root.current)[0], attempt] : [])]);
      }
    });
    recording = true;
    submit(1);
    host.drainMicrotasks();
    scheduler.unstable_flushNumberOfYields(1);
    assert.deepEqual(scheduler.unstable_clearLog(), [[1]]);
    assert.deepEqual(hostFrame(), []);
    if (internal) assert(reportedYield);
    invocations.yielded = invocation;
    paused = true;
    rows.push(internal
      ? ['yield', hostFrame(), renderFrame, laneClass(renderingLanes), ...details(root.current.alternate), pending()]
      : ['yield', hostFrame(), renderFrame]);
    if (arrival === 'before') submit(2);
    drain();
    assert.deepEqual(hostFrame(), [1, 2]);
    return { version: react.version, rows, masks, invocations };
  } finally {
    recording = false;
    host.setCommitObserver(null);
    sync(() => reconciler.updateContainer(null, root, null, null));
    drain();
  }
}
