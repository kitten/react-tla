/*
 * POC: a hook's update queue with lanes, rebase and double-buffered queues.
 *
 * Models packages/react-reconciler/src/ReactFiberHooks.js updateReducerImpl
 * (base state, base queue, pending queue merged into both current and
 * work-in-progress, NoLane clones of applied updates after the first skipped
 * one) at React main f732f2ad70f3. Only state updaters that append a letter.
 *
 * Reference, stated without the linked lists: a committed render at lanes R
 * shows every update visible to it, in insertion order, that either has a lane
 * in R or was already shown by an earlier commit. Source of the claim:
 * ReactFiberClassUpdateQueue.js header comment ("the final result is
 * deterministic regardless of priority").
 */

type Lane = "sync" | "transition";
type QLane = "sync" | "transition" | "none";
type Update = { id: number; lane: QLane };
type Plan = "sync" | "transition" | "both";

const MAX_UPDATES = 3;

// Implementation state (what React keeps)
let nextId = 1;
let pending: Update[] = [];
let curBaseState: number[] = [];
let curBaseQueue: Update[] = [];
let rendering = false;
let wipBaseState: number[] = [];
let wipBaseQueue: Update[] = [];
let wipState: number[] = [];
let wipApplied = new Set<number>();
let wipLanes = new Set<Lane>();
let wipVisibleBelow = 1;
let screen: number[] = [];

// Bookkeeping for the reference only (not React state)
let log: Update[] = [];
let shown = new Set<number>();
let shownBefore = new Set<number>();
let screenLanes = new Set<Lane>();
let screenVisibleBelow = 1;

const lanesOf = (p: Plan) =>
  p === "both" ? new Set<Lane>(["sync", "transition"]) : p === "sync" ? new Set<Lane>(["sync"]) : new Set<Lane>(["transition"]);

const included = (u: Update, lanes: Set<Lane>) => u.lane === "none" || (u.lane === "sync" ? lanes.has("sync") : lanes.has("transition"));

type Acc = { state: number[]; baseState: number[]; baseQueue: Update[]; skipped: boolean; applied: Set<number> };

// One pass over the queue, as updateReducerImpl's do/while loop.
const processQueue = (q: Update[], i: number, lanes: Set<Lane>, acc: Acc): Acc =>
  i >= q.length
    ? acc
    : processQueue(q, i + 1, lanes,
        !included(q[i], lanes)
          ? {
              state: acc.state,
              baseState: acc.skipped ? acc.baseState : acc.state,
              baseQueue: acc.baseQueue.concat([q[i]]),
              skipped: true,
              applied: acc.applied,
            }
          : {
              state: acc.state.concat([q[i].id]),
              baseState: acc.baseState,
              baseQueue: acc.skipped ? acc.baseQueue.concat([{ id: q[i].id, lane: "none" }]) : acc.baseQueue,
              skipped: acc.skipped,
              applied: acc.applied.union(new Set<number>([q[i].id])),
            });

export const enqueue = (lane: Lane) => {
  if (nextId > MAX_UPDATES) return;
  const u: Update = { id: nextId, lane: lane };
  pending = pending.concat([u]);
  log = log.concat([u]);
  nextId = nextId + 1;
};

export const beginRender = (plan: Plan) => {
  if (rendering) return;
  const lanes = lanesOf(plan);
  const q = curBaseQueue.concat(pending);
  const r = processQueue(q, 0, lanes, { state: curBaseState, baseState: curBaseState, baseQueue: [], skipped: false, applied: new Set<number>() });
  curBaseQueue = q;
  pending = [];
  wipState = r.state;
  wipBaseState = r.skipped ? r.baseState : r.state;
  wipBaseQueue = r.baseQueue;
  wipApplied = r.applied;
  wipLanes = lanes;
  wipVisibleBelow = nextId;
  rendering = true;
};

export const commit = () => {
  if (!rendering) return;
  const before = shown;
  curBaseState = wipBaseState;
  curBaseQueue = wipBaseQueue;
  screen = wipState;
  shownBefore = before;
  shown = before.union(wipApplied);
  screenLanes = wipLanes;
  screenVisibleBelow = wipVisibleBelow;
  rendering = false;
};

export const discard = () => {
  if (!rendering) return;
  rendering = false;
};

const reference = () =>
  log
    .filter((u) => u.id < screenVisibleBelow && (shownBefore.has(u.id) || included(u, screenLanes)))
    .map((u) => u.id);

// Every commit shows exactly what the reference allows.
export const screenMatchesReference = () => screen.length === reference().length && screen.every((x, k) => x === reference()[k]);

// Once nothing is pending or skipped, the screen is every update in insertion order.
export const convergesToInsertionOrder = () =>
  rendering || pending.length > 0 || curBaseQueue.length > 0 ||
  (screen.length === log.length && screen.every((x, k) => x === log[k].id));
