/* React f732f2ad70f3334c7631b4cf7da413b0471521ea: Scheduler.js:193, 220, 335, 383, 459.
   Abstract time. Priority selects a timeout; the ready heap orders expiration, then scheduling order.
   Two tasks: three tasks with five priorities did not finish in seconds. */

type Id = "t1" | "t2";
type Priority = "immediate" | "user-blocking" | "normal" | "low" | "idle";
type Place = "free" | "delayed" | "ready" | "running";
type Task = { priority: Priority; start: number; expiration: number; place: Place; callback: boolean; order: number };
type Snapshot = {
  now: number;
  hostYield: boolean;
  syncPending: boolean;
  checkingContinue: boolean;
  rememberedId: Id;
  rememberedExpiration: number;
  t1: Task;
  t2: Task;
};

let now = 0;
let hostYield = false;
let syncPending = false;
let checkingContinue = false;
let rememberedId: Id = "t1";
let rememberedExpiration = 0;
let t1: Task = { priority: "normal", start: 0, expiration: 0, place: "free", callback: false, order: 0 };
let t2: Task = { priority: "normal", start: 0, expiration: 0, place: "free", callback: false, order: 0 };

const timeout = (priority: Priority) =>
  priority === "immediate" ? 0 :
  priority === "user-blocking" ? 1 :
  priority === "normal" ? 3 :
  priority === "low" ? 4 : 9;

const blank = (): Task => ({ priority: "normal", start: 0, expiration: 0, place: "free", callback: false, order: 0 });

const slot = (id: Id): Task => id === "t1" ? t1 : t2;

const live = (item: Task) => item.callback && item.place === "ready";

const queued = (item: Task) => item.callback && item.place !== "free";

const earlier = (left: Id, right: Id) => {
  const a = slot(left);
  const b = slot(right);
  if (!live(a)) return false;
  if (!live(b)) return true;
  if (a.expiration !== b.expiration) return a.expiration < b.expiration;
  return a.order < b.order;
};

const chosen = (): Id => earlier("t1", "t2") ? "t1" : "t2";

const continued = (item: Task): Task => {
  const kept = item.expiration;
  return {
    priority: item.priority,
    start: item.start,
    expiration: kept,
    place: "ready",
    callback: true,
    order: item.order,
  };
};

const at = (time: number, item: Task): Task =>
  item.place === "delayed" && item.start <= time
    ? item.callback
      ? { priority: item.priority, start: item.start, expiration: item.expiration, place: "ready", callback: true, order: item.order }
      : blank()
    : item;

const busy = () => t1.place === "running" || t2.place === "running";

export const schedule = (id: Id, priority: Priority, delay: 0 | 1) => {
  const startAt = now + delay;
  const placed = (order: number): Task => ({
    priority,
    start: startAt,
    expiration: startAt + timeout(priority),
    place: delay === 0 ? "ready" : "delayed",
    callback: true,
    order,
  });
  if (id === "t1") {
    if (t1.place !== "free") return;
    const peerTaken = queued(t2);
    if (peerTaken) {
      t2 = { priority: t2.priority, start: t2.start, expiration: t2.expiration, place: t2.place, callback: t2.callback, order: 1 };
    }
    t1 = placed(peerTaken ? 2 : 1);
  } else {
    if (t2.place !== "free") return;
    const peerTaken = queued(t1);
    if (peerTaken) {
      t1 = { priority: t1.priority, start: t1.start, expiration: t1.expiration, place: t1.place, callback: t1.callback, order: 1 };
    }
    t2 = placed(peerTaken ? 2 : 1);
  }
  checkingContinue = false;
};

export const cancel = (id: Id) => {
  if (id === "t1") {
    if ((t1.place !== "ready" && t1.place !== "delayed") || !t1.callback) return;
    t1 = { priority: t1.priority, start: t1.start, expiration: t1.expiration, place: t1.place, callback: false, order: t1.order };
  } else {
    if ((t2.place !== "ready" && t2.place !== "delayed") || !t2.callback) return;
    t2 = { priority: t2.priority, start: t2.start, expiration: t2.expiration, place: t2.place, callback: false, order: t2.order };
  }
  checkingContinue = false;
};

export const reap = () => {
  if (t1.place === "ready" && !t1.callback) t1 = blank();
  else if (t2.place === "ready" && !t2.callback) t2 = blank();
};

export const tick = () => {
  if (now >= 3 || busy()) return;
  const time = now + 1;
  now = time;
  t1 = at(time, t1);
  t2 = at(time, t2);
  checkingContinue = false;
};

export const setYield = (flag: boolean) => {
  if (hostYield === flag) return;
  hostYield = flag;
  checkingContinue = false;
};

export const markSync = () => {
  if (syncPending) return;
  syncPending = true;
};

export const flushSync = () => {
  if (!syncPending) return;
  const callbackOpen = busy();
  if (callbackOpen) return;
  syncPending = false;
};

export const start = () => {
  if (syncPending === true) return;
  if (busy()) return;
  if (!live(t1) && !live(t2)) return;
  const id = chosen();
  const item = slot(id);
  if (hostYield && now < item.expiration) return;
  const runningTask: Task = {
    priority: item.priority,
    start: item.start,
    expiration: item.expiration,
    place: "running",
    callback: item.callback,
    order: item.order,
  };
  if (id === "t1") t1 = runningTask;
  else t2 = runningTask;
  checkingContinue = false;
};

export const yieldTask = () => {
  if (!hostYield) return;
  if (t1.place === "running" && now < t1.expiration) {
    t1 = { priority: t1.priority, start: t1.start, expiration: t1.expiration, place: "ready", callback: t1.callback, order: t1.order };
  } else if (t2.place === "running" && now < t2.expiration) {
    t2 = { priority: t2.priority, start: t2.start, expiration: t2.expiration, place: "ready", callback: t2.callback, order: t2.order };
  } else return;
  checkingContinue = false;
};

export const continueTask = () => {
  if (t1.place === "running") {
    rememberedId = "t1";
    rememberedExpiration = t1.expiration;
    t1 = continued(t1);
  } else if (t2.place === "running") {
    rememberedId = "t2";
    rememberedExpiration = t2.expiration;
    t2 = continued(t2);
  } else return;
  checkingContinue = true;
};

export const finish = () => {
  if (t1.place === "running") t1 = blank();
  else if (t2.place === "running") t2 = blank();
  else return;
  checkingContinue = false;
};

/* @ref LLP 0012#b1 @source DERIVED */
export const TimeoutOrder = () =>
  now >= 0 &&
  timeout("immediate") < timeout("user-blocking") &&
  timeout("user-blocking") < timeout("normal") &&
  timeout("normal") < timeout("low") &&
  timeout("low") < timeout("idle");

/** @always */
/* @ref LLP 0012#b1 @source DERIVED */
export const EarliestRuns = (before: Snapshot) =>
  !(before.t1.place !== "running" && t1.place === "running" &&
    before.t2.place === "ready" && before.t2.callback &&
    (before.t2.expiration < before.t1.expiration ||
      (before.t2.expiration === before.t1.expiration && before.t2.order < before.t1.order))) &&
  !(before.t2.place !== "running" && t2.place === "running" &&
    before.t1.place === "ready" && before.t1.callback &&
    (before.t1.expiration < before.t2.expiration ||
      (before.t1.expiration === before.t2.expiration && before.t1.order < before.t2.order)));

/* @ref LLP 0012#b2 @source DERIVED */
export const DelayedWaits = () =>
  (t1.place !== "delayed" || t1.start > now) &&
  (t1.place !== "ready" && t1.place !== "running" || t1.start <= now) &&
  (t2.place !== "delayed" || t2.start > now) &&
  (t2.place !== "ready" && t2.place !== "running" || t2.start <= now);

/** @always */
/* @ref LLP 0012#b3 @source COMMENTED */
export const HostYieldSkipsUnexpired = (before: Snapshot) =>
  !(before.hostYield && before.t1.place === "ready" && t1.place === "running" && before.t1.expiration > before.now) &&
  !(before.hostYield && before.t2.place === "ready" && t2.place === "running" && before.t2.expiration > before.now);

/** @always */
/* @ref LLP 0012#b3 @source COMMENTED */
export const ExpiredDoesNotYield = (before: Snapshot) =>
  !(before.t1.place === "running" && t1.place === "ready" && before.now >= before.t1.expiration && !checkingContinue) &&
  !(before.t2.place === "running" && t2.place === "ready" && before.now >= before.t2.expiration && !checkingContinue);

/* @ref LLP 0012#b4 @source COMMENTED */
export const ContinuationKeepsExpiration = () => {
  if (!checkingContinue) return true;
  const item = rememberedId === "t1" ? t1 : t2;
  return item.place === "ready" && item.callback && item.expiration === rememberedExpiration;
};

/* @ref LLP 0012#b5 @source COMMENTED */
export const CancelledDoesNotRun = () =>
  (t1.place !== "running" || t1.callback) &&
  (t2.place !== "running" || t2.callback);

/** @always */
/* @ref LLP 0012#b6 @source DERIVED */
export const SyncBlocksStart = (before: Snapshot) =>
  !(before.syncPending && t1.place === "running" && before.t1.place !== "running") &&
  !(before.syncPending && t2.place === "running" && before.t2.place !== "running");

/** @always */
/* @ref LLP 0012#b6 @source DERIVED */
export const FlushOnlyBetweenCallbacks = (before: Snapshot) =>
  !((before.t1.place === "running" || before.t2.place === "running") && before.syncPending && !syncPending);
