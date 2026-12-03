import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadReact } from '../../../harness/load-react.mjs';
import { makeGestureHost } from './gesture-host.mjs';
import { onGestureHost } from './host-trace.mjs';
import { neighbourhoodFixtures } from './neighbourhood.mjs';
import { rr8Fixtures } from './rr8-neighbourhood.mjs';
import { rr9Fixtures, rr9OutsideFixtures } from './rr9-neighbourhood.mjs';

const gestureTaskOrders = [
  ['gesture', 'urgent', 'concurrent'], ['gesture', 'concurrent', 'urgent'],
  ['urgent', 'gesture', 'concurrent'], ['urgent', 'concurrent', 'gesture'],
  ['concurrent', 'gesture', 'urgent'], ['concurrent', 'urgent', 'gesture'],
];

export const fixtures = [
  ...JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url))),
  ...['default', 'blocking', 'sync'].flatMap((priority) => gestureTaskOrders.flatMap((order, index) => {
    // The first sync order is already the discrete no-residue control.
    if (priority === 'sync' && index === 0) return [];
    const id = priority === 'default' && index === 0 ? 'gesture-ordinary-keeps-detached-transition-task'
      : `gesture-${priority}-transition-flush-order-${index + 1}`;
    return [{
      id, gesture: true, gestureTaskOrder: true,
      steps: [...order.map((lane) => ({ op: 'update', root: 'r1', lane: lane === 'urgent' ? priority : lane })),
        { op: 'microtask' }, { op: 'flush' }],
    }];
  })),
  ...neighbourhoodFixtures,
  ...rr8Fixtures,
  ...rr9Fixtures,
];
// Observed, but outside this leaf: the gate does not grade these.
export const outsideFixtures = rr9OutsideFixtures;
export const claimedOrdinaryFixtures = JSON.parse(
  readFileSync(new URL('./claimed-ordinary-fixtures.json', import.meta.url)),
);

export async function drive(exchange, fixture) {
  await exchange({ op: 'mount', fixture: fixture.id }, 'mounted');
  await exchange({ op: 'drain' }, 'stepped');
  for (const step of fixture.steps) await exchange(step, 'stepped');
}

export function makeScheduleFixture({ react, scheduler, reconciler, constants }, host, root, emit) {
  const containers = { r1: host.container, r2: { children: [] } };
  const roots = {
    r1: root,
    r2: reconciler.createContainer(
      containers.r2, constants.ConcurrentRoot, null, false, null, '',
      () => {}, () => {}, () => {}, () => {}, null,
    ),
  };
  const setters = {};

  function Value({ id, text }) {
    scheduler.log(`${id}:${text}`);
    return react.createElement('schedule-value', { id, text });
  }

  function Parent({ id, text }) {
    scheduler.log(`${id}:parent`);
    return react.createElement(Value, { id, text });
  }

  function Screen({ id }) {
    const [text, setText] = react.useState('');
    setters[id] = setText;
    return react.createElement(Parent, { id, text });
  }

  const mount = (id) => reconciler.updateContainer(
    react.createElement(Screen, { id }), roots[id], null, null,
  );
  mount('r1');
  mount('r2');

  let inspectOrdinary = false;
  const view = (op, id) => {
    const pending = scheduler.unstable_hasPendingWork();
    const log = scheduler.unstable_clearLog();
    emit('schedule-view', {
      op, root: id ?? 'r1', pending: pending ? 1 : 0, log: log.join('|'),
      ...(inspectOrdinary ? {
        task1: roots.r1.callbackNode !== null,
        task2: roots.r2.callbackNode !== null,
        lanes1: roots.r1.pendingLanes,
        lanes2: roots.r2.pendingLanes,
      } : {}),
    });
    return { pending, log };
  };

  const withPriority = (priority, run) => {
    const previous = host.config.getCurrentUpdatePriority();
    host.config.setCurrentUpdatePriority(priority);
    try {
      run();
    } finally {
      host.config.setCurrentUpdatePriority(previous);
    }
  };

  return {
    step({ op, root = 'r1', lane = 'sync' }) {
      if (!setters[root] && op !== 'drain') {
        host.drainMicrotasks();
        scheduler.unstable_flushAllWithoutAsserting();
        host.drainMicrotasks();
        scheduler.unstable_clearLog();
      }
      switch (op) {
        case 'drain':
          host.drainMicrotasks();
          scheduler.unstable_flushAllWithoutAsserting();
          host.drainMicrotasks();
          scheduler.unstable_clearLog();
          break;
        case 'update':
          if (lane === 'blocking' || lane === 'default') inspectOrdinary = true;
          if (lane === 'gesture') throw new Error('Gesture fixtures run on the gesture host');
          if (lane === 'sync') withPriority(constants.DiscreteEventPriority, () => setters[root](root));
          else if (lane === 'blocking') withPriority(constants.ContinuousEventPriority, () => setters[root]('blocking'));
          else if (lane === 'default') withPriority(constants.DefaultEventPriority, () => setters[root]('default'));
          else react.startTransition(() => setters[root](root));
          break;
        case 'microtask':
          host.drainMicrotasks();
          view(op, root);
          break;
        case 'yield':
          host.drainMicrotasks();
          scheduler.unstable_clearLog();
          scheduler.unstable_flushNumberOfYields(1);
          view(op, root);
          break;
        case 'resume':
          scheduler.unstable_flushNumberOfYields(1);
          view(op, root);
          break;
        case 'preempt':
          withPriority(constants.ContinuousEventPriority, () => setters.r1('preempt'));
          host.drainMicrotasks();
          view(op, 'r1');
          break;
        default:
          throw new Error(`Unknown schedule fixture step: ${op}`);
      }
    },
  };
}

export async function gestureTrace(mode, hostMode, fixture, source = 'main') {
  if (process.env.NODE_ENV !== mode) {
    throw new Error(`NODE_ENV (${process.env.NODE_ENV}) must match mode (${mode})`);
  }
  let host = null;
  const containers = { r2: { children: [] } };
  const build = loadReact(source, mode, (react, constants) => {
    host = makeGestureHost(react, constants, () => {}, hostMode);
    if (typeof host.config.startViewTransition === 'function') {
      throw new Error('gesture host must not define startViewTransition');
    }
    if (host.config.shouldAttemptEagerTransition()) {
      throw new Error('gesture host leaves the eager transition off');
    }
    containers.r1 = host.container;
    return host.config;
  });
  const { react, reconciler, constants, scheduler } = build;
  if (fixture.gesture && typeof react.unstable_startGestureTransition !== 'function') {
    throw new Error('Release 19.3.1 has no gesture entry');
  }
  const trace = [];
  const setters = {};
  let roots = null;
  let mark = 0;
  // React drops an update that repeats the current state when the fiber has
  // no pending lanes. An update it keeps marks the fiber at once
  // (ReactFiberConcurrentUpdates.js enqueueUpdate).
  let updates = 0;
  let dropped = [];
  const kept = (root) => {
    const fiber = roots[root].current.child;
    return (fiber.lanes | (fiber.alternate?.lanes ?? 0)) !== 0;
  };
  // A dropped update stays in the hook queue with its lane. A later commit
  // at other lanes skips it and makes that lane pending on the root, with
  // no update call. This is a rebase in the update queue, outside this
  // leaf. The view records it so that the replay does not grade it.
  const laneBit = { sync: 2, blocking: 8, default: 32 };
  const latent = { r1: 0, r2: 0 };
  let requeued = false;
  const noteRequeue = (root) => {
    if (roots[root].pendingLanes & latent[root]) requeued = true;
  };
  const view = (op, root, walks, flushLog) => {
    noteRequeue('r1');
    noteRequeue('r2');
    const pending = scheduler.unstable_hasPendingWork();
    const log = walks ? walks.flatMap((walk) => walk.log) : flushLog;
    const calls = host.calls.slice(mark);
    mark = host.calls.length;
    trace.push({
      event: 'host:schedule-view',
      op,
      root,
      pending: pending ? 1 : 0,
      log: log.join('|'),
      gesture: calls.filter((call) => call === 'startGestureTransition').length,
      task1: roots.r1.callbackNode !== null,
      task2: roots.r2.callbackNode !== null,
      ...(walks?.length ? { walks } : {
        ...(walks ? { walks } : {}),
        lanes1: roots.r1.pendingLanes,
        lanes2: roots.r2.pendingLanes,
      }),
      ...(dropped.length ? { dropped } : {}),
      ...(requeued ? { requeued } : {}),
      seq: trace.length,
    });
    updates = 0;
    dropped = [];
  };
  function GestureScreen() {
    const [text, setOptimistic] = react.useOptimistic('mounted');
    const [ordinary, setOrdinary] = react.useState('mounted');
    setters.gesture = setOptimistic;
    setters.r1 = setOrdinary;
    if (roots) noteRequeue('r1');
    scheduler.log(`r1:${text}:${ordinary}`);
    return react.createElement('schedule-value', { id: 'r1', text });
  }
  function OtherScreen() {
    const [text, setText] = react.useState('mounted');
    setters.r2 = setText;
    if (roots) noteRequeue('r2');
    scheduler.log(`r2:${text}`);
    return react.createElement('schedule-value', { id: 'r2', text });
  }
  const report = () => {};
  roots = {
    r1: reconciler.createContainer(
      containers.r1, constants.ConcurrentRoot, null, false, null, '',
      report, report, report, report, null,
    ),
    r2: reconciler.createContainer(
      containers.r2, constants.ConcurrentRoot, null, false, null, '',
      report, report, report, report, null,
    ),
  };
  reconciler.updateContainer(react.createElement(GestureScreen), roots.r1, null, null);
  reconciler.updateContainer(react.createElement(OtherScreen), roots.r2, null, null);
  host.drainMicrotasks();
  scheduler.unstable_flushAllWithoutAsserting();
  host.drainMicrotasks();
  scheduler.unstable_clearLog();
  mark = host.calls.length;

  const withPriority = (priority, run) => {
    const previous = host.config.getCurrentUpdatePriority();
    host.config.setCurrentUpdatePriority(priority);
    try {
      run();
    } finally {
      host.config.setCurrentUpdatePriority(previous);
    }
  };

  for (const step of fixture.steps) {
    const root = step.root ?? 'r1';
    if (step.op === 'update' && step.lane === 'gesture') {
      react.unstable_startGestureTransition({ name: 'timeline' }, () => {
        setters.gesture('gesture');
      });
    } else if (step.op === 'update' && step.lane === 'sync') {
      withPriority(constants.DiscreteEventPriority, () => setters[root]('discrete'));
    } else if (step.op === 'update' && (step.lane === 'default' || step.lane === 'blocking')) {
      const priority = step.lane === 'default' ? constants.DefaultEventPriority : constants.ContinuousEventPriority;
      withPriority(priority, () => setters[root](step.lane));
    } else if (step.op === 'update') {
      react.startTransition(() => setters[root](step.text ?? 'transition'));
    }
    if (step.op === 'update') {
      const bit = laneBit[step.lane] ?? 0;
      if (kept(root)) latent[root] &= ~bit;
      else {
        dropped.push(updates);
        latent[root] |= bit;
      }
      updates += 1;
    } else if (step.op === 'microtask') {
      const walks = [];
      let walkMark = host.calls.length;
      host.drainMicrotasks(() => {
        walks.push({
          gesture: host.calls.slice(walkMark).includes('startGestureTransition'),
          log: scheduler.unstable_clearLog(),
          r1: { lanes: roots.r1.pendingLanes, task: roots.r1.callbackNode !== null },
          r2: { lanes: roots.r2.pendingLanes, task: roots.r2.callbackNode !== null },
        });
        walkMark = host.calls.length;
      });
      view(step.op, root, walks);
    } else if (step.op === 'flush' || step.op === 'slice') {
      const before = roots[root].callbackNode;
      if (step.op === 'flush') scheduler.unstable_flushAllWithoutAsserting();
      else if (step.untilPaint) scheduler.unstable_flushUntilNextPaint();
      else scheduler.unstable_flushNumberOfYields(1);
      const schedulerLog = scheduler.unstable_clearLog();
      const schedulerGesture = host.calls.slice(mark).filter((call) => call === 'startGestureTransition').length;
      host.drainMicrotasks();
      const drainLog = scheduler.unstable_clearLog();
      view(step.op, root, null, [...schedulerLog, ...drainLog]);
      Object.assign(trace.at(-1), {
        schedulerLog: schedulerLog.join('|'), drainLog: drainLog.join('|'),
        schedulerGesture,
        ...(step.op === 'slice' ? { sameTask: before !== null && before === roots[root].callbackNode } : {}),
      });
    } else {
      throw new Error(`Unknown gesture fixture step: ${step.op}`);
    }
  }
  return trace;
}

export function observeGesture(mode, hostMode, fixture, source = 'main') {
  if (process.env.NODE_ENV === mode && process.env.RTLA_GESTURE_IN_PROCESS === '1') {
    return gestureTrace(mode, hostMode, fixture, source);
  }
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [
      fileURLToPath(import.meta.url), 'gesture', mode, hostMode, fixture.id, source,
    ], {
      env: { ...process.env, NODE_ENV: mode, RTLA_GESTURE_IN_PROCESS: '1' },
    });
    let out = '';
    let err = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
    }, 15000);
    child.stdout.setEncoding('utf8').on('data', (chunk) => { out += chunk; });
    child.stderr.setEncoding('utf8').on('data', (chunk) => { err += chunk; });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        reject(new Error(err.trim() || out.trim() || `gesture fixture exited ${code}`));
        return;
      }
      try {
        resolve(JSON.parse(out));
      } catch (error) {
        reject(new Error(`gesture fixture returned ${error.message}`));
      }
    });
  });
}

const gestureMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (gestureMain && process.argv[2] === 'gesture') {
  const mode = process.argv[3];
  const hostMode = process.argv[4];
  const fixture = [...fixtures, ...outsideFixtures].find((item) => item.id === process.argv[5]);
  const source = process.argv[6] ?? 'main';
  if ((mode !== 'development' && mode !== 'production') ||
      (hostMode !== 'mutation' && hostMode !== 'persistence') || !onGestureHost(fixture ?? {}) ||
      !['main', 'release'].includes(source)) {
    throw new Error('Usage: NODE_ENV=<mode> node drive.mjs gesture <development|production> <mutation|persistence> <fixture> [main|release]');
  }
  const trace = await gestureTrace(mode, hostMode, fixture, source);
  process.stdout.write(`${JSON.stringify(trace)}\n`);
}
