import Module from 'node:module';
import { classHost } from '../harness/adapter/class-host.mjs';
import { withUpdatePriority } from '../harness/adapter/drive.mjs';

const capturedRows = new WeakSet();

export function isCapturedRows(rows) {
  return capturedRows.has(rows);
}

// read() has already been cloned. Freeze records and arrays before descending
// so shared or cyclic references cannot cause repeated traversal.
function freezeTrace(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return;
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) {
    throw new TypeError('Trace fields must use plain records and arrays for structured values');
  }
  Object.freeze(value);
  for (const field of Object.values(value)) freezeTrace(field);
}

// The release entry points select a mode once at require time. Give each
// capture its own mock scheduler, including after a failed drain. Restore
// the caller's modules and environment before running any component code.
function releaseHost(mode, onError) {
  const cache = Module._cache;
  const isolated = Object.create(null);
  const previous = process.env.NODE_ENV;
  try {
    Module._cache = isolated;
    process.env.NODE_ENV = mode;
    return classHost({ source: 'release', mode, hostMode: 'mutation' }, onError);
  } finally {
    Module._cache = cache;
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;

    // The loader's long-lived createRequire parent also retains its children.
    for (const child of Object.values(isolated)) {
      const parent = child.parent;
      if (!parent) continue;
      const index = parent.children.indexOf(child);
      if (index !== -1) parent.children.splice(index, 1);
      Reflect.set(child, 'parent', null);
    }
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
    releaseHost(mode, error => errors.unshift(error));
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
  function dispatch(priority, run) {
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
  }

  reconciler.updateContainer(react.createElement(Render), root, null, null);
  try {
    if (steps) {
      settle();
      const result = steps({ dispatch, yield: yieldRender, flush: runRound, drain });
      if (result?.then) throw new TypeError('Capture steps must be synchronous');
    }
    settle();
    if (rows.at(-1)?.kind !== 'drained') record('drained');
    freezeTrace(rows);
    capturedRows.add(rows);
    return { rows, reactVersion: react.version };
  } finally {
    host.setCommitObserver(null);
    reconciler.updateContainer(null, root, null, null);
    flush();
  }
}
