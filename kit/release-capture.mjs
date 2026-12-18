import {rememberCapture} from '../scripts/evidence.mjs';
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
function releaseHost(source, mode, onError, onCaughtError, onRecoverableError) {
  const cache = Module._cache;
  const isolated = Object.create(null);
  const previous = process.env.NODE_ENV;
  try {
    Module._cache = isolated;
    process.env.NODE_ENV = mode;
    return classHost({ source, mode, hostMode: 'mutation', instrumentMain: false, moveOnAppend: true, onCaughtError, onRecoverableError }, onError);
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

// @ref LLP 0443#b1
function visibleText(nodes) {
  return nodes.map(node => node.hidden ? '' : node.text ?? visibleText(node.children)).join('');
}

function startCapture({
  source = 'release', mode = 'production', maxRounds = 100, component, read = () => ({}),
  artifact, observe, strict = false, onReplayGap, snapshotToken = value => value, onCaughtError,
}) {
  if (!['main', 'release'].includes(source)) throw new TypeError('Invalid React source');
  if (!['production', 'development'].includes(mode)) throw new TypeError('Invalid release mode');
  if (!Number.isSafeInteger(maxRounds) || maxRounds < 1) throw new RangeError('maxRounds must be a positive integer');
  if (typeof component !== 'function' || typeof read !== 'function') {
    throw new TypeError('component and read must be functions');
  }
  if (onReplayGap && (!strict || mode !== 'development')) {
    throw new TypeError('onReplayGap needs a development StrictMode capture');
  }

  const errors = [];
  const { react, reconciler, root, host, constants, scheduler, sync, flush } =
    releaseHost(source, mode, error => { emit('uncaught', {message: String(error)}); errors.unshift(error); },
      error => { emit('caught', {message: String(error)}); onCaughtError?.(error); },
      error => {
        // Preserve the strict default when no observer owns the recovery report.
        if (observe) emit('recoverable', {message: String(error)});
        else errors.unshift(error);
      });
  const rows = [];
  const inputs = [];
  let drainedInput = -1;
  const emit = (kind, detail) => observe?.({kind, input: inputs.length, ...detail});
  function input(label, run) {
    if (typeof label !== 'string' || !label || typeof run !== 'function') throw new TypeError('Expected an input label and callback');
    inputs.push(label);
    emit('input', {label});
    return run();
  }
  const readers = new Map();
  const gapTrace = [];
  let subscriptions = 0;
  let gapReader;
  if (observe) {
    for (const name of ['useInsertionEffect', 'useLayoutEffect', 'useEffect']) {
      const hook = react[name];
      react[name] = (setup, ...args) => hook(() => {
        emit('setup', {label: name});
        const release = setup();
        if (typeof release !== 'function') return release;
        return () => { emit('cleanup', {label: name}); return release(); };
      }, ...args);
    }
  }
  const { useSyncExternalStore, useInsertionEffect } = react;
  react.useSyncExternalStore = (subscribe, getSnapshot, getServerSnapshot) => {
    const reader = react.useRef(null);
    const listen = react.useMemo(() => {
      if (!onReplayGap) return subscribe;
      return notify => {
        const unsubscribe = subscribe(notify);
        subscriptions++;
        if (subscriptions <= 2) gapTrace.push(['setup', 'store']);
        if (subscriptions === 2) {
          if (reader !== gapReader) throw new Error('onReplayGap requires one mounted store reader');
          // A disconnected selector can advance its version only when it reconnects.
          rows[0].gap.push(structuredClone(snapshotToken(getSnapshot())));
        }
        return () => {
          unsubscribe();
          if (subscriptions === 1 && rows.length === 1 && !gapReader) {
            gapReader = reader;
            gapTrace.push(['cleanup', 'store']);
            onReplayGap();
          }
        };
      };
    }, [subscribe]);
    const value = useSyncExternalStore(listen, getSnapshot, getServerSnapshot);
    if (onReplayGap && rows.length === 0) gapTrace.push(['render', snapshotToken(value)]);
    // Only the render whose insertion effects ran may annotate this publication.
    // A later getSnapshot call can already see a different store version.
    useInsertionEffect(() => {
      readers.set(reader, structuredClone(snapshotToken(value)));
      return () => { readers.delete(reader); };
    });
    return value;
  };
  react.ErrorBoundary = class ErrorBoundary extends react.Component {
    state = { failed: false };
    static getDerivedStateFromError(error) { return { failed: true, error }; }
    componentDidCatch(error) { this.props.onError?.(error); }
    render() {
      if (!this.state.failed) return this.props.children;
      const { fallback } = this.props;
      return typeof fallback === 'function' ? fallback(this.state.error) : fallback;
    }
  };

  function record(kind) {
    const children = host.container.children;
    const snapshots = [...readers.values()];
    const text = visibleText(children);
    if (onReplayGap && rows.length === 0) gapTrace.push(['publish', snapshots[0]]);
    const fields = { ...structuredClone(read(children)) };
    // Only the recorder can supply evidence of a replayed subscription.
    delete fields.gapTrace;
    rows.push({
      ...fields, kind, snapshots,
      snapshot: snapshots.length === 1 ? snapshots[0] : '', text, gap: [],
    });
    if (kind === 'drained') drainedInput = inputs.length;
    emit(kind, {index: rows.length - 1, text});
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
  function idle() {
    return !scheduler.unstable_hasPendingWork() && root.pendingLanes === 0;
  }
  function settle(allowPending = false) {
    for (let round = 0; round < maxRounds; round++) {
      runRound();
      if (idle()) return true;
      if (allowPending && rows.length && !scheduler.unstable_hasPendingWork() &&
          root.pendingLanes !== 0 && (root.pendingLanes & ~root.suspendedLanes) === 0) {
        return false;
      }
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
  function finish(allowPending) {
    const drained = settle(allowPending);
    if (onReplayGap && (!gapReader || subscriptions < 2)) {
      throw new Error('Missing replay cleanup or second subscription');
    }
    if (!drained) record('pending');
    else if (rows.at(-1)?.kind !== 'drained' || drainedInput !== inputs.length) record('drained');
    if (onReplayGap) rows[0].gapTrace = structuredClone(gapTrace);
    freezeTrace(rows);
    rememberCapture(rows, typeof artifact === 'string' ? artifact : null, inputs);
    if (source === 'release') capturedRows.add(rows);
    return { rows, reactVersion: react.version };
  }
  function close() {
    emit('teardown');
    host.setCommitObserver(null);
    reconciler.updateContainer(null, root, null, null);
    flush();
    emit('closed', {text: visibleText(host.container.children)});
  }
  const tree = react.createElement(Render);
  reconciler.updateContainer(strict ? react.createElement(react.StrictMode, null, tree) : tree, root, null, null);
  return { scheduler, settle, finish, close, steps: { input, dispatch, yield: yieldRender, flush: runRound, drain } };
}

export function captureReleaseTrace(options) {
  const session = startCapture(options);
  try {
    if (options.steps) {
      session.settle();
      const result = options.steps(session.steps);
      if (result?.then) throw new TypeError('Capture steps must be synchronous');
    }
    return session.finish();
  } finally {
    session.close();
  }
}

// @ref LLP 0443#b2
export async function captureReleaseTraceAsync(options) {
  const session = startCapture(options);
  try {
    session.steps.flush();
    session.scheduler.unstable_advanceTime(1000);
    await options.steps?.(session.steps);
    await new Promise(resolve => setImmediate(resolve));
    return session.finish(options.allowPending === true);
  } finally {
    session.close();
  }
}

// @ref LLP 0443#b3
export function checkHookOrder({ component, before, after, remount = false, source = 'release' }) {
  if (!['main', 'release'].includes(source)) throw new TypeError('Invalid React source');
  const diagnostics = [];
  const warnings = [];
  const original = console.error;
  const hooks = [[], []];
  let step = 0;
  let recording = false;
  const exceptions = [];
  const commits = [];
  const attempts = [];
  const report = error => exceptions.push(String(error));
  const { react, reconciler, root, flush, host } = releaseHost(source, 'development', report);
  host.setCommitObserver(stage => {
    if (stage === 'publish') commits.push({step, text: visibleText(host.container.children)});
  });
  const wrapped = { ...react };
  for (const [name, hook] of Object.entries(react)) {
    if (/^use[A-Z]/.test(name) && typeof hook === 'function') {
      wrapped[name] = (...args) => {
        if (recording) attempts.at(-1).hooks.push(name);
        return hook(...args);
      };
    }
  }
  function Render({ input }) {
    const attempt = {step, completed: false, hooks: []};
    attempts.push(attempt);
    recording = true;
    try {
      const result = component(wrapped, input);
      attempt.completed = true;
      hooks[step] = attempt.hooks;
      return result;
    } finally { recording = false; }
  }
  console.error = (...args) => {
    const message = args.map(String).join(' ');
    const hookError = /order of Hooks|Rendered (more|fewer) hooks|Expected static flag was missing|Invalid hook call/i;
    (hookError.test(message) ? diagnostics : warnings).push(message);
  };
  try {
    for (const input of [before, after]) {
      reconciler.updateContainer(react.createElement(Render, { input, key: remount ? step : 0 }), root, null, null);
      flush();
      if (exceptions.length) break;
      step = 1;
    }
  } catch (error) {
    report(error);
  } finally {
    try {
      host.setCommitObserver(null);
      reconciler.updateContainer(null, root, null, null);
      flush();
    } catch (error) { report(error); }
    finally { console.error = original; }
  }
  const completed = [0, 1].every(i => attempts.some(a => a.step === i && a.completed));
  const changed = !remount && completed && hooks[0].join(',') !== hooks[1].join(',');
  return { pass: completed && !changed && !diagnostics.length && !exceptions.length,
    changed, hooks, diagnostics, exceptions, warnings, attempts, commits };
}
