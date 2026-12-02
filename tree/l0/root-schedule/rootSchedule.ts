/* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberRootScheduler.js:304, 412, 483.
   An update puts a root on the schedule and ensures one microtask.
   Sync work flushes inside that microtask. A transition on the same root
   keeps one task. A gesture update schedules a task and is not flushed.
   The next microtask from a discrete update on the other root renders the
   gesture and does not leave that task. */

type Root = "r1" | "r2";
type Lane = "sync" | "gesture" | "concurrent" | "both" | "none";
type Outcome = "same" | "fresh" | "sync" | "gesture" | "idle";

const Limit = 6;

let steps = 0;
let microtasks = 0;
let mint = 1;
let lane1: Lane = "none";
let lane2: Lane = "none";
let node1 = 0;
let node2 = 0;
let count1 = 0;
let count2 = 0;
let scheduled1 = false;
let scheduled2 = false;
let flushed1 = false;
let flushed2 = false;
let gestureRendered1 = false;
let gestureRendered2 = false;
let callback: Root | "none" = "none";
let seen = 0;
let continued = false;
let continuedRoot: Root = "r1";

const ensure = (pending: number) => (pending === 0 ? 1 : pending);

const nextLane = (current: Lane, lane: Lane): Lane => {
  if (current === "none" || current === lane) return lane;
  if (
    (current === "sync" || current === "concurrent" || current === "both") &&
    (lane === "sync" || lane === "concurrent")
  ) return "both";
  return lane;
};

export const update = (root: Root, lane: Lane) => {
  if (callback !== "none" || steps >= Limit || lane === "none" || lane === "both") return;
  steps = steps + 1;
  microtasks = ensure(microtasks);
  continued = false;
  if (root === "r1") {
    lane1 = nextLane(lane1, lane);
    scheduled1 = true;
    flushed1 = false;
    gestureRendered1 = false;
  } else {
    lane2 = nextLane(lane2, lane);
    scheduled2 = true;
    flushed2 = false;
    gestureRendered2 = false;
  }
};

export const runMicrotask = () => {
  if (microtasks === 0 || callback !== "none" || steps >= Limit) return;
  const otherSync1 = scheduled2 && lane2 === "sync";
  const otherSync2 = scheduled1 && lane1 === "sync";
  if (scheduled1) {
    if (lane1 === "sync") {
      lane1 = "none";
      node1 = 0;
      count1 = 0;
      scheduled1 = false;
      flushed1 = true;
    } else if (lane1 === "gesture" && count1 > 0 && otherSync1) {
      gestureRendered1 = true;
      node1 = 0;
      count1 = 0;
      scheduled1 = false;
      flushed1 = true;
    } else if (lane1 === "both" || lane1 === "concurrent" || lane1 === "gesture") {
      if (lane1 === "both") {
        lane1 = "concurrent";
        flushed1 = true;
      } else {
        flushed1 = false;
      }
      if (count1 === 0) {
        node1 = mint;
        count1 = 1;
        mint = mint + 1;
      }
    } else {
      node1 = 0;
      count1 = 0;
      scheduled1 = false;
    }
  }
  if (scheduled2) {
    if (lane2 === "sync") {
      lane2 = "none";
      node2 = 0;
      count2 = 0;
      scheduled2 = false;
      flushed2 = true;
    } else if (lane2 === "gesture" && count2 > 0 && otherSync2) {
      gestureRendered2 = true;
      node2 = 0;
      count2 = 0;
      scheduled2 = false;
      flushed2 = true;
    } else if (lane2 === "both" || lane2 === "concurrent" || lane2 === "gesture") {
      if (lane2 === "both") {
        lane2 = "concurrent";
        flushed2 = true;
      } else {
        flushed2 = false;
      }
      if (count2 === 0) {
        node2 = mint;
        count2 = 1;
        mint = mint + 1;
      }
    } else {
      node2 = 0;
      count2 = 0;
      scheduled2 = false;
    }
  }
  microtasks = 0;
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
      lane1 = "concurrent";
      scheduled1 = true;
      flushed1 = false;
    } else {
      node2 = mint;
      count2 = 1;
      lane2 = "concurrent";
      scheduled2 = true;
      flushed2 = false;
    }
    mint = mint + 1;
    return;
  }
  if (outcome === "sync" || outcome === "gesture") {
    microtasks = ensure(microtasks);
    if (root === "r1") {
      lane1 = outcome;
      node1 = 0;
      count1 = 0;
      scheduled1 = true;
      flushed1 = false;
    } else {
      lane2 = outcome;
      node2 = 0;
      count2 = 0;
      scheduled2 = true;
      flushed2 = false;
    }
    return;
  }
  if (root === "r1") {
    lane1 = "none";
    node1 = 0;
    count1 = 0;
    scheduled1 = false;
  } else {
    lane2 = "none";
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

const syncFlushClean = (flushed: boolean, lane: Lane, node: number, count: number) => {
  if (!flushed) return true;
  if (lane === "none") return node === 0 && count === 0;
  if (lane === "concurrent") return count === 1 && node !== 0;
  if (lane === "gesture") return node === 0 && count === 0;
  return false;
};

/* @ref LLP 0013#b2 @source COMMENTED */
export const SyncFlushLeavesNoTask = () =>
  syncFlushClean(flushed1, lane1, node1, count1) && syncFlushClean(flushed2, lane2, node2, count2);

/* @ref LLP 0013#b2 @source COMMENTED */
export const IdleScheduleHasNoSyncWork = () =>
  microtasks !== 0 ||
  ((!scheduled1 || (lane1 !== "sync" && lane1 !== "both")) &&
    (!scheduled2 || (lane2 !== "sync" && lane2 !== "both")));

/* @ref LLP 0013#b3 @source COMMENTED */
export const OneConcurrentTask = () => {
  const held = (scheduled: boolean, lane: Lane, count: number, node: number) =>
    microtasks !== 0 || callback !== "none" || !scheduled ||
    (lane !== "concurrent" && lane !== "gesture" && lane !== "both") ||
    (count === 1 && node !== 0);
  return count1 <= 1 && count2 <= 1 &&
    held(scheduled1, lane1, count1, node1) && held(scheduled2, lane2, count2, node2);
};

/* @ref LLP 0013#b4 @source COMMENTED */
export const ContinuationOnlyForSameNode = () =>
  !continued ||
  (seen !== 0 &&
    ((continuedRoot === "r1" && node1 === seen) || (continuedRoot === "r2" && node2 === seen)));

/* @ref LLP 0013#b7 @source COMMENTED */
export const GestureDiscreteClearsTask = () =>
  (!gestureRendered1 || (node1 === 0 && count1 === 0 && !scheduled1)) &&
  (!gestureRendered2 || (node2 === 0 && count2 === 0 && !scheduled2));
