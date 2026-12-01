/* React f732f2ad70f3334c7631b4cf7da413b0471521ea: Scheduler.js:193, 220, 335, 459.
   Abstract time. Priority selects a timeout; the ready heap orders expiration, then id.
   Two tasks: three tasks with five priorities did not finish in seconds. */

type Id = "t1" | "t2";
type Priority = "immediate" | "user-blocking" | "normal" | "low" | "idle";
type Place = "free" | "delayed" | "ready" | "running";
type Task = { priority: Priority; start: number; expiration: number; place: Place; callback: boolean };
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
let t1: Task = { priority: "normal", start: 0, expiration: 0, place: "free", callback: false };
let t2: Task = { priority: "normal", start: 0, expiration: 0, place: "free", callback: false };

const timeout = (priority: Priority) =>
  priority === "immediate" ? 0 :
  priority === "user-blocking" ? 1 :
  priority === "normal" ? 3 :
  priority === "low" ? 4 : 9;

const blank = (): Task => ({ priority: "normal", start: 0, expiration: 0, place: "free", callback: false });

const rank = (id: Id) => id === "t1" ? 1 : 2;

const task = (id: Id): Task => id === "t1" ? t1 : t2;

const live = (item: Task) => item.callback && item.place === "ready";

const earlier = (left: Id, right: Id) => {
  const a = task(left);
  const b = task(right);
  if (!live(a)) return false;
  if (!live(b)) return true;
  if (a.expiration !== b.expiration) return a.expiration < b.expiration;
  return rank(left) < rank(right);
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
  };
};

const at = (time: number, item: Task): Task =>
  item.place === "delayed" && item.start <= time
    ? item.callback
      ? { priority: item.priority, start: item.start, expiration: item.expiration, place: "ready", callback: true }
      : blank()
    : item;

const busy = () => t1.place === "running" || t2.place === "running";

export const schedule = (id: Id, priority: Priority, delay: 0 | 1) => {
  if (busy()) return;
  const startAt = now + delay;
  const next: Task = {
    priority,
    start: startAt,
    expiration: startAt + timeout(priority),
    place: delay === 0 ? "ready" : "delayed",
    callback: true,
  };
  if (id === "t1") {
    if (t1.place !== "free") return;
    t1 = next;
  } else {
    if (t2.place !== "free") return;
    t2 = next;
  }
  checkingContinue = false;
};

export const cancel = (id: Id) => {
  if (id === "t1") {
    if ((t1.place !== "ready" && t1.place !== "delayed") || !t1.callback) return;
    t1 = { priority: t1.priority, start: t1.start, expiration: t1.expiration, place: t1.place, callback: false };
  } else {
    if ((t2.place !== "ready" && t2.place !== "delayed") || !t2.callback) return;
    t2 = { priority: t2.priority, start: t2.start, expiration: t2.expiration, place: t2.place, callback: false };
  }
  checkingContinue = false;
};

export const reap = () => {
  if (t1.place === "ready" && !t1.callback) t1 = blank();
  else if (t2.place === "ready" && !t2.callback) t2 = blank();
  else return;
  checkingContinue = false;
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
  checkingContinue = false;
};

export const flushSync = () => {
  if (!syncPending) return;
  const callbackOpen = busy();
  if (callbackOpen) return;
  syncPending = false;
  checkingContinue = false;
};

export const start = () => {
  if (syncPending === true) return;
  if (busy()) return;
  if (!live(t1) && !live(t2)) return;
  const id = chosen();
  const item = task(id);
  if (hostYield && now < item.expiration) return;
  const runningTask: Task = {
    priority: item.priority,
    start: item.start,
    expiration: item.expiration,
    place: "running",
    callback: item.callback,
  };
  if (id === "t1") t1 = runningTask;
  else t2 = runningTask;
  checkingContinue = false;
};

export const yieldTask = () => {
  if (!hostYield) return;
  if (t1.place === "running" && now < t1.expiration) {
    t1 = { priority: t1.priority, start: t1.start, expiration: t1.expiration, place: "ready", callback: t1.callback };
  } else if (t2.place === "running" && now < t2.expiration) {
    t2 = { priority: t2.priority, start: t2.start, expiration: t2.expiration, place: "ready", callback: t2.callback };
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

/* @ref LLP 0012#b1 @source DERIVED */
export const EarliestRuns = () => {
  const runningId = t1.place === "running" ? 1 : t2.place === "running" ? 2 : 0;
  if (runningId === 0) return true;
  const runningExpiration = runningId === 1 ? t1.expiration : t2.expiration;
  const ahead = (item: Task, id: number) =>
    item.place === "ready" && item.callback &&
    (item.expiration < runningExpiration || (item.expiration === runningExpiration && id < runningId));
  return !ahead(t1, 1) && !ahead(t2, 2);
};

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
