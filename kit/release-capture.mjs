import Module from 'node:module';
import { classHost } from '../harness/adapter/class-host.mjs';
import { withUpdatePriority } from '../harness/adapter/drive.mjs';

// The release entry points select a mode once at require time. Give each
// capture its own mock scheduler, including after a failed drain. Restore
// the caller's modules and environment before running any component code.
function releaseHost(mode, onError) {
  const cache = Module._cache;
  const previous = process.env.NODE_ENV;
  try {
    Module._cache = Object.create(null);
    process.env.NODE_ENV = mode;
    return classHost({ source: 'release', mode, hostMode: 'mutation' }, onError);
  } finally {
    Module._cache = cache;
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
}

export function captureReleaseTrace({ component, read, steps, mode = 'production', maxRounds = 100 }) {
  if (!['production', 'development'].includes(mode)) throw new TypeError('Invalid release mode');
  if (!Number.isSafeInteger(maxRounds) || maxRounds < 1) throw new RangeError('maxRounds must be a positive integer');

  if (typeof component !== 'function' || typeof read !== 'function') {
    throw new TypeError('component and read must be functions');
  }

  const errors = [];
  const { react, reconciler, root, host, constants, scheduler, sync, flush } =
    releaseHost(mode, error => errors.push(error));
  const rows = [];
  function record(kind) {
    rows.push({ ...structuredClone(read(host.container.children)), kind });
  }
  host.setCommitObserver(stage => {
    if (stage === 'publish') {
      try { record('frame'); } catch (error) { errors.push(error); }
    }
  });

  function Render() {
    scheduler.log('render');
    return component(react);
  }
  function runRound() {
    flush();
    if (errors.length) throw errors[0];
  }
  function settle() {
    for (let round = 0; round < maxRounds; round++) {
      runRound();
      if (!scheduler.unstable_hasPendingWork() && root.pendingLanes === 0) return;
    }
    throw new Error(`Release host still has pending work after ${maxRounds} flush rounds`);
  }
  let drained = false;
  function dispatch(priority, run) {
    drained = false;
    switch (priority) {
      case 'sync': return sync(run);
      case 'default': return withUpdatePriority(host, constants.DefaultEventPriority, run);
      case 'transition': return react.startTransition(run);
      default: throw new TypeError('Invalid dispatch priority');
    }
  }
  function yieldRender() {
    host.drainMicrotasks();
    scheduler.unstable_clearLog();
    scheduler.unstable_flushNumberOfYields(1);
    scheduler.unstable_clearLog();
    if (errors.length) throw errors[0];
  }
  function drain() {
    settle();
    record('drained');
    drained = true;
  }

  reconciler.updateContainer(react.createElement(Render), root, null, null);
  try {
    if (steps) {
      settle();
      const result = steps({ dispatch, yield: yieldRender, flush: runRound, drain });
      if (result?.then) throw new TypeError('Capture steps must be synchronous');
    }
    if (!drained) drain();
    return { rows, reactVersion: react.version };
  } finally {
    host.setCommitObserver(null);
    reconciler.updateContainer(null, root, null, null);
    flush();
  }
}
