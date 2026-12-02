import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadReact } from '../../../harness/load-react.mjs';
import { makeGestureHost } from './gesture-host.mjs';

const pin = 'f732f2ad70f3334c7631b4cf7da413b0471521ea';

function hostText(container) {
  const child = container.children[0];
  return child?.props?.text ?? null;
}

function lanesOf(root) {
  return {
    pendingLanes: root.pendingLanes,
    suspendedLanes: root.suspendedLanes,
    pingedLanes: root.pingedLanes,
    warmLanes: root.warmLanes,
    expiredLanes: root.expiredLanes,
    callbackNode: root.callbackNode !== null,
    callbackPriority: root.callbackPriority,
    cancelPendingCommit: root.cancelPendingCommit !== null,
  };
}

function walkFibers(fiber, visit) {
  while (fiber) {
    visit(fiber);
    walkFibers(fiber.child, visit);
    fiber = fiber.sibling;
  }
}

function hookUpdates(root) {
  const found = [];
  const visitTree = (fiber, tree) => {
    walkFibers(fiber, (node) => {
      let hook = node.memoizedState;
      for (let guard = 0; hook && guard < 8; guard += 1) {
        const pending = hook.queue?.pending ?? null;
        const base = hook.baseQueue ?? null;
        if (pending || base) {
          found.push({
            tree,
            tag: node.tag,
            pendingLane: pending ? pending.lane : null,
            pendingRevertLane: pending ? pending.revertLane : null,
            baseLane: base ? base.lane : null,
            baseRevertLane: base ? base.revertLane : null,
          });
        }
        hook = hook.next ?? null;
      }
    });
  };
  visitTree(root.current, 'current');
  visitTree(root.current?.alternate, 'alternate');
  return found;
}

export function replayGesture(mode) {
  if (process.env.NODE_ENV !== mode) {
    throw new Error(`NODE_ENV (${process.env.NODE_ENV}) must match mode (${mode})`);
  }
  const errors = [];
  const renders = [];
  let scheduler = null;
  let host = null;
  let roots = null;
  const containers = { r1: null, r2: null };
  let phase = 'setup';

  const build = loadReact('main', mode, (react, constants) => {
    host = makeGestureHost(react, constants, () => {});
    containers.r1 = host.container;
    containers.r2 = { children: [] };
    return host.config;
  });
  scheduler = build.scheduler;
  const { react, reconciler, constants } = build;
  if (typeof host.config.startViewTransition === 'function') {
    throw new Error('gesture host must not define startViewTransition');
  }

  const noteRender = (root, text) => {
    renders.push({
      phase,
      root,
      text,
      schedulerPending: scheduler.unstable_hasPendingWork(),
    });
  };

  function GestureScreen() {
    const [text, setOptimistic] = react.useOptimistic('mounted');
    setters.r1 = setOptimistic;
    noteRender('r1', text);
    return react.createElement('schedule-value', { id: 'r1', text });
  }

  function OtherScreen() {
    const [text, setText] = react.useState('mounted');
    setters.r2 = setText;
    noteRender('r2', text);
    return react.createElement('schedule-value', { id: 'r2', text });
  }

  const setters = {};
  const report = (error) => {
    errors.push(error instanceof Error ? error.message : String(error));
  };
  roots = {
    r1: reconciler.createContainer(
      containers.r1, constants.ConcurrentRoot, null, false, null, '',
      report, report, report, () => {}, null,
    ),
    r2: reconciler.createContainer(
      containers.r2, constants.ConcurrentRoot, null, false, null, '',
      report, report, report, () => {}, null,
    ),
  };

  const callsFrom = (mark) => host.calls.slice(mark);
  const snapshot = (name, mark) => ({
    name,
    schedulerPending: scheduler.unstable_hasPendingWork(),
    schedulerFlushed: false,
    r1: lanesOf(roots.r1),
    r2: lanesOf(roots.r2),
    committed: { r1: hostText(containers.r1), r2: hostText(containers.r2) },
    calls: callsFrom(mark),
    renders: renders.filter((entry) => entry.phase === phase),
  });

  phase = 'mount';
  reconciler.updateContainer(react.createElement(GestureScreen), roots.r1, null, null);
  reconciler.updateContainer(react.createElement(OtherScreen), roots.r2, null, null);
  host.drainMicrotasks();
  scheduler.unstable_flushAllWithoutAsserting();
  host.drainMicrotasks();
  const mounted = snapshot('mounted', host.calls.length);

  phase = 'gesture-scheduled';
  const beforeGestureCalls = host.calls.length;
  react.unstable_startGestureTransition({ name: 'timeline' }, () => {
    setters.r1('gesture');
  });
  const hooksBeforeMicrotask = hookUpdates(roots.r1);
  const beforeMicrotask = snapshot('gesture-before-microtask', beforeGestureCalls);

  phase = 'gesture-microtask';
  const beforeFirstDrain = host.calls.length;
  const firstDrain = host.drainMicrotasks();
  const afterFirstMicrotask = snapshot('gesture-after-microtask', beforeFirstDrain);

  phase = 'second-root-update';
  const beforeDiscreteCalls = host.calls.length;
  const previousPriority = host.config.getCurrentUpdatePriority();
  host.config.setCurrentUpdatePriority(constants.DiscreteEventPriority);
  try {
    setters.r2('discrete');
  } finally {
    host.config.setCurrentUpdatePriority(previousPriority);
  }
  const beforeSecondMicrotask = snapshot('second-root-before-microtask', beforeDiscreteCalls);

  phase = 'second-root-microtask';
  const beforeSecondDrain = host.calls.length;
  const secondDrain = host.drainMicrotasks();
  const afterSecondMicrotask = snapshot('second-root-after-microtask', beforeSecondDrain);
  const gestureRenders = afterSecondMicrotask.renders.filter(
    (entry) => entry.root === 'r1' && entry.text === 'gesture',
  );
  const hooksAfterSecondMicrotask = hookUpdates(roots.r1);
  const laneSet = (pick) => [...new Set(hooksAfterSecondMicrotask.flatMap(pick).filter((lane) => lane))];

  return {
    pin,
    mode,
    nodeEnv: process.env.NODE_ENV,
    shouldAttemptEagerTransition: host.config.shouldAttemptEagerTransition(),
    startViewTransitionDefined: false,
    schedulerFlushedDuringProbe: false,
    hooksBeforeMicrotask,
    hooksAfterSecondMicrotask,
    optimisticLanes: {
      updateLanes: laneSet((hook) => [hook.pendingLane, hook.baseLane]),
      revertLanes: laneSet((hook) => [hook.pendingRevertLane, hook.baseRevertLane]),
    },
    gestureKeepsTask: {
      before: beforeMicrotask,
      after: afterFirstMicrotask,
      microtasks: firstDrain,
      pendingLanes: afterFirstMicrotask.r1.pendingLanes,
      suspendedLanes: afterFirstMicrotask.r1.suspendedLanes,
      schedulerPending: afterFirstMicrotask.schedulerPending,
      callbackNode: afterFirstMicrotask.r1.callbackNode,
      callbackPriority: afterFirstMicrotask.r1.callbackPriority,
      hostStartGestureTransition: afterFirstMicrotask.calls.includes('startGestureTransition'),
      committedText: afterFirstMicrotask.committed.r1,
      gestureRendered: afterFirstMicrotask.renders.some((entry) => entry.text === 'gesture'),
    },
    secondRoot: {
      before: beforeSecondMicrotask,
      after: afterSecondMicrotask,
      microtasks: secondDrain,
      pendingLanes: afterSecondMicrotask.r1.pendingLanes,
      suspendedLanes: afterSecondMicrotask.r1.suspendedLanes,
      schedulerPendingAtGestureRender: gestureRenders.map((entry) => entry.schedulerPending),
      schedulerPendingAfter: afterSecondMicrotask.schedulerPending,
      gestureRendered: gestureRenders.length > 0,
      gestureRenderCount: gestureRenders.length,
      cloneCalled: afterSecondMicrotask.calls.some((name) => name.startsWith('clone')),
      calls: afterSecondMicrotask.calls,
      committed: afterSecondMicrotask.committed,
    },
    mounted,
    errors,
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const mode = process.argv[2];
  if (mode !== 'development' && mode !== 'production') {
    throw new Error('Usage: NODE_ENV=<mode> node gesture-replay.mjs <development|production>');
  }
  const log = replayGesture(mode);
  const name = `./gesture-replay.${mode}.json`;
  writeFileSync(new URL(name, import.meta.url), `${JSON.stringify(log, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(log, null, 2)}\n`);
}
