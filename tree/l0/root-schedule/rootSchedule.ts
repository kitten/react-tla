/* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberRootScheduler.js:304, 412, 483.
   An update puts a root on the schedule and ensures one microtask.
   Sync, default and continuous work on a sync root flush in that microtask. A transition on the same root
   keeps one task. A gesture update schedules a task and is not flushed.
   An unclaimed walk selects a gesture only if no ordinary lane blocks it. A sync commit ensures
   another walk in the same host drain, after the event claim resets. */

type Root = "r1" | "r2";
type Lane = "sync" | "gesture" | "concurrent" | "both" | "none" | "ordinary";
type Outcome = "same" | "fresh" | "sync" | "gesture" | "idle";

const Limit = 6;

let steps = 0;
let microtasks = 0;
let mint = 1;
let eventClaimed = false;
let gestureWalk = 0;
let gesture1 = false;
let gesture2 = false;
let ordinaryPending1 = false;
let lane1: Lane = "none";
let ordinaryPending2 = false;
let lane2: Lane = "none";
let node1 = 0;
let node2 = 0;
let count1 = 0;
let count2 = 0;
let scheduled1 = false;
let scheduled2 = false;
let flushed1 = false;
let flushed2 = false;
// A rendered active gesture is awaiting commit and owns no root task.
let gestureRendered1 = false;
let detached1 = 0;
let gestureRendered2 = false;
let detached2 = 0;
let callback: Root | "none" = "none";
let seen = 0;
let continued = false;
let continuedRoot: Root = "r1";

const ensure = (pending: number) => (pending === 0 ? 1 : pending);

const nextLane = (current: Lane, lane: Lane): Lane => {
  if (lane === "gesture" || lane === "ordinary") return current;
  if (current === "none" || current === lane) return lane;
  if (
    (current === "sync" || current === "concurrent" || current === "both") &&
    (lane === "sync" || lane === "concurrent")
  ) return "both";
  return lane;
};

export const update = (root: Root, lane: Lane, claimsTransition: boolean) => {
  if (callback !== "none" || steps >= Limit || lane === "none" || lane === "both") return;
  steps = steps + 1;
  microtasks = ensure(microtasks);
  continued = false;
  eventClaimed = eventClaimed || claimsTransition;
  if (root === "r1") {
    ordinaryPending1 = ordinaryPending1 || lane === "ordinary";
    lane1 = nextLane(lane1, lane);
    gesture1 = gesture1 || lane === "gesture";
    scheduled1 = true;
    flushed1 = false;
    gestureRendered1 = false;
  } else {
    ordinaryPending2 = ordinaryPending2 || lane === "ordinary";
    lane2 = nextLane(lane2, lane);
    gesture2 = gesture2 || lane === "gesture";
    scheduled2 = true;
    flushed2 = false;
    gestureRendered2 = false;
  }
};

const hasSync = (lane: Lane) => lane === "sync" || lane === "both";

const ordinaryAfter = (lane: Lane): Lane =>
  lane === "sync" ? "none" : lane === "both" ? "concurrent" : lane;

export const runMicrotask = () => {
  if (microtasks === 0 || callback !== "none" || steps >= Limit) return;
  const flush1 = hasSync(lane1) || (eventClaimed && ordinaryPending1);
  const flush2 = hasSync(lane2) || (eventClaimed && ordinaryPending2);
  const syncFollowup = flush1 || flush2;
  const keepOrdinary1 = ordinaryPending1 && !flush1;
  const keepOrdinary2 = ordinaryPending2 && !flush2;
  const gestureFirstWalk = !eventClaimed;
  // A sync commit queues an unclaimed follow-up walk in the same drain.
  const gesturePhase = gestureFirstWalk ? 1 : syncFollowup ? 2 : 0;
  const render1 = scheduled1 && gesture1 && !keepOrdinary1 && gesturePhase !== 0;
  const render2 = scheduled2 && gesture2 && !keepOrdinary2 && gesturePhase !== 0;
  gestureWalk = render1 || render2 ? gesturePhase : 0;
  if (scheduled1) {
    const ordinary1 = ordinaryAfter(lane1);
    const installs1 = (ordinary1 === "concurrent" || ordinaryPending1 || gesture1) && (count1 === 0 || flush1);
    if (eventClaimed && !hasSync(lane1) && ordinaryPending1) detached1 = detached1 + 1;
    flushed1 = flush1;
    ordinaryPending1 = keepOrdinary1;
    const remains1 = !render1 && (ordinary1 !== "none" || ordinaryPending1 || gesture1);
    lane1 = ordinary1;
    gestureRendered1 = gestureRendered1 || render1;
    // Cleanup clears the root callback for a suspended gesture commit
    // even with co-pending lanes. It does not consume the active gesture.
    node1 = remains1 ? (installs1 ? mint : node1) : 0;
    count1 = remains1 ? 1 : 0;
    scheduled1 = remains1;
    mint = installs1 ? mint + 1 : mint;
  }
  if (scheduled2) {
    const ordinary2 = ordinaryAfter(lane2);
    const installs2 = (ordinary2 === "concurrent" || ordinaryPending2 || gesture2) && (count2 === 0 || flush2);
    if (eventClaimed && !hasSync(lane2) && ordinaryPending2) detached2 = detached2 + 1;
    flushed2 = flush2;
    ordinaryPending2 = keepOrdinary2;
    const remains2 = !render2 && (ordinary2 !== "none" || ordinaryPending2 || gesture2);
    lane2 = ordinary2;
    gestureRendered2 = gestureRendered2 || render2;
    node2 = remains2 ? (installs2 ? mint : node2) : 0;
    count2 = remains2 ? 1 : 0;
    scheduled2 = remains2;
    mint = installs2 ? mint + 1 : mint;
  }
  eventClaimed = false;
  microtasks = 0;
  continued = false;
  steps = steps + 1;
};

export const runGestureCallback = (root: Root) => {
  if (microtasks !== 0 || callback !== "none" || steps >= Limit) return;
  if (root === "r1") {
    const tracked = node1 !== 0 && gesture1 && !ordinaryPending1 && !hasSync(lane1) && !gestureRendered1;
    const detached = detached1 > 0 && gestureRendered1 && gesture1 && lane1 === "concurrent";
    if (!tracked && !detached) return;
    const transition = detached || (tracked && detached1 >= 2 && lane1 === "concurrent");
    if (transition) lane1 = "none";
    node1 = 0;
    count1 = 0;
    scheduled1 = false;
    flushed1 = transition;
    gestureRendered1 = true;
    detached1 = 0;
  } else {
    const tracked = node2 !== 0 && gesture2 && !ordinaryPending2 && !hasSync(lane2) && !gestureRendered2;
    const detached = detached2 > 0 && gestureRendered2 && gesture2 && lane2 === "concurrent";
    if (!tracked && !detached) return;
    const transition = detached || (tracked && detached2 >= 2 && lane2 === "concurrent");
    if (transition) lane2 = "none";
    node2 = 0;
    count2 = 0;
    scheduled2 = false;
    flushed2 = transition;
    gestureRendered2 = true;
    detached2 = 0;
  }
  continued = false;
  gestureWalk = 0;
  steps = steps + 1;
};

export const consumeIdleDetachedTask = (root: Root) => {
  if (microtasks !== 0 || callback !== "none" || steps >= Limit) return;
  if (root === "r1") {
    if (detached1 === 0 || node1 !== 0 || lane1 !== "none" || ordinaryPending1 || (gesture1 && !gestureRendered1)) return;
    detached1 = 0;
  } else {
    if (detached2 === 0 || node2 !== 0 || lane2 !== "none" || ordinaryPending2 || (gesture2 && !gestureRendered2)) return;
    detached2 = 0;
  }
  steps = steps + 1;
};

export const runTrackedSlice = (root: Root, untilPaint: boolean) => {
  if (microtasks !== 0 || callback !== "none" || steps >= Limit) return;
  if (root === "r1") {
    if (node1 === 0 || gesture1 || (!ordinaryPending1 && lane1 !== "concurrent")) return;
    const replaces = ordinaryPending1 && lane1 === "concurrent";
    const keep = lane1 === "concurrent" && (ordinaryPending1 || !untilPaint);
    node1 = keep ? (ordinaryPending1 ? mint : node1) : 0;
    count1 = keep ? 1 : 0;
    scheduled1 = keep;
    lane1 = keep ? "concurrent" : "none";
    ordinaryPending1 = false;
    flushed1 = false;
    if (replaces) mint = mint + 1;
  } else {
    if (node2 === 0 || gesture2 || (!ordinaryPending2 && lane2 !== "concurrent")) return;
    const replaces = ordinaryPending2 && lane2 === "concurrent";
    const keep = lane2 === "concurrent" && (ordinaryPending2 || !untilPaint);
    node2 = keep ? (ordinaryPending2 ? mint : node2) : 0;
    count2 = keep ? 1 : 0;
    scheduled2 = keep;
    lane2 = keep ? "concurrent" : "none";
    ordinaryPending2 = false;
    flushed2 = false;
    if (replaces) mint = mint + 1;
  }
  continued = false;
  steps = steps + 1;
};

export const beginCallback = (root: Root) => {
  if (microtasks !== 0 || callback !== "none" || steps >= Limit) return;
  if (root === "r1" ? node1 === 0 : node2 === 0) return;
  steps = steps + 1;
  callback = root;
  seen = root === "r1" ? node1 : node2;
  continued = false;
};

export const finishCallback = (root: Root, outcome: Outcome) => {
  if (callback !== root || steps >= Limit) return;
  if (outcome === "same" && (root === "r1" ? node1 !== seen : node2 !== seen)) return;
  steps = steps + 1;
  callback = "none";
  if (outcome === "same") {
    continued = true;
    continuedRoot = root;
    return;
  }
  continued = false;
  if (outcome === "fresh") {
    if (root === "r1") {
      node1 = mint;
      count1 = 1;
      ordinaryPending1 = false;
      lane1 = "concurrent";
      scheduled1 = true;
      flushed1 = false;
    } else {
      node2 = mint;
      count2 = 1;
      ordinaryPending2 = false;
      lane2 = "concurrent";
      scheduled2 = true;
      flushed2 = false;
    }
    mint = mint + 1;
    return;
  }
  if (outcome === "sync" || outcome === "gesture") {
    microtasks = ensure(microtasks);
    eventClaimed = outcome === "gesture";
    if (root === "r1") {
      ordinaryPending1 = false;
      lane1 = outcome === "sync" ? "sync" : "none";
      gesture1 = gesture1 || outcome === "gesture";
      gestureRendered1 = false;
      node1 = 0;
      count1 = 0;
      scheduled1 = true;
      flushed1 = false;
    } else {
      ordinaryPending2 = false;
      lane2 = outcome === "sync" ? "sync" : "none";
      gesture2 = gesture2 || outcome === "gesture";
      gestureRendered2 = false;
      node2 = 0;
      count2 = 0;
      scheduled2 = true;
      flushed2 = false;
    }
    return;
  }
  if (root === "r1") {
    ordinaryPending1 = false;
    lane1 = "none";
    gestureRendered1 = gesture1;
    node1 = 0;
    count1 = 0;
    scheduled1 = false;
  } else {
    ordinaryPending2 = false;
    lane2 = "none";
    gestureRendered2 = gesture2;
    node2 = 0;
    count2 = 0;
    scheduled2 = false;
  }
};

// A bounded host slice returns to the event loop, with or without a continuation.
// A slice that finishes the root's other work renders an active gesture, whose
// commit is suspended. No callback outcome ends a gesture.
export const yieldCallback = (root: Root, retainsTask: boolean) => {
  if (microtasks !== 0 || callback !== "none" || steps >= Limit) return;
  const node = root === "r1" ? node1 : node2;
  if (node === 0) return;
  steps = steps + 1;
  seen = node;
  continued = retainsTask;
  if (retainsTask) {
    continuedRoot = root;
  } else if (root === "r1") {
    ordinaryPending1 = false;
    lane1 = "none";
    gestureRendered1 = gesture1;
    node1 = 0;
    count1 = 0;
    scheduled1 = false;
  } else {
    ordinaryPending2 = false;
    lane2 = "none";
    gestureRendered2 = gesture2;
    node2 = 0;
    count2 = 0;
    scheduled2 = false;
  }
};

export const pause = () => {
  if (steps < Limit) return;
  steps = steps;
};

/* @ref LLP 0013#b1 @source COMMENTED */
export const OnePendingMicrotask = () => microtasks <= 1;

const syncFlushClean = (flushed: boolean, suspendedCommit: boolean, gesture: boolean, ordinaryPending: boolean, lane: Lane, node: number, count: number) => {
  if (!flushed) return true;
  if (suspendedCommit) return node === 0 && count === 0;
  if (lane === "none" && !ordinaryPending && !gesture) return node === 0 && count === 0;
  if (lane === "concurrent" || ordinaryPending || gesture) return count === 1 && node !== 0;
  return false;
};

/* @ref LLP 0013#b2 @source COMMENTED */
export const SyncFlushLeavesNoTask = () =>
  syncFlushClean(flushed1, gestureRendered1, gesture1, ordinaryPending1, lane1, node1, count1) && syncFlushClean(flushed2, gestureRendered2, gesture2, ordinaryPending2, lane2, node2, count2);

/* @ref LLP 0013#b2 @source COMMENTED */
export const IdleScheduleHasNoSyncWork = () =>
  microtasks !== 0 ||
  ((!scheduled1 || (lane1 !== "sync" && lane1 !== "both")) &&
    (!scheduled2 || (lane2 !== "sync" && lane2 !== "both")));

/* @ref LLP 0013#b3 @source COMMENTED */
export const OneConcurrentTask = () => {
  const held = (scheduled: boolean, ordinaryPending: boolean, lane: Lane, gesture: boolean, count: number, node: number) =>
    microtasks !== 0 || callback !== "none" || !scheduled ||
    (!gesture && !ordinaryPending && lane !== "concurrent" && lane !== "both") ||
    (count === 1 && node !== 0);
  return count1 <= 1 && count2 <= 1 &&
    held(scheduled1, ordinaryPending1, lane1, gesture1, count1, node1) && held(scheduled2, ordinaryPending2, lane2, gesture2, count2, node2);
};

/* @ref LLP 0013#b4 @source COMMENTED */
export const ContinuationOnlyForSameNode = () =>
  !continued ||
  (seen !== 0 &&
    ((continuedRoot === "r1" && node1 === seen) || (continuedRoot === "r2" && node2 === seen)));

/* @ref LLP 0013#b7 @source COMMENTED */
export const RenderedGestureClearsTask = () =>
  (!gestureRendered1 || (gesture1 && node1 === 0 && count1 === 0 && !scheduled1)) &&
  (!gestureRendered2 || (gesture2 && node2 === 0 && count2 === 0 && !scheduled2));
