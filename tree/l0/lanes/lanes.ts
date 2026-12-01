/* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberLane.js:43, 177, 199, 243, 720, 782.
   LaneSelection is the class contract. This module keeps the real lane sets. */

type Lane = "sync" | "d1" | "d2";
type Deferred = "d1" | "d2";
type Root = "none" | Lane;

/** @noDeadlock */
type UpdateBound = 4;

let nextId = 1;
let counter: 0 | 1;
let pending = new Set<Lane>();
let suspended = new Set<Lane>();
let pinged = new Set<Lane>();
let expired = new Set<Lane>();
let claimed: { sync: number; d1: number; d2: number } = { sync: 0, d1: 0, d2: 0 };
let root: Root = "none";
let selected = new Set<Lane>();
let lanesChosen = new Set<Lane>();
let entangled = new Set<Lane>();

const open = (lane: Lane) =>
  pending.has(lane) && (suspended.has(lane) === false || pinged.has(lane));

const nextRoot = (): Root => {
  if (open("sync")) return "sync";
  if (open("d1")) return "d1";
  if (open("d2")) return "d2";
  return "none";
};

const isSubsetOfLanes = (group: Set<Lane>, lane: Lane) => group.has(lane);

const addDeferred = (base: Set<Lane>, extra: Set<Deferred>): Set<Lane> =>
  base.union(extra.has("d1") ? new Set<Lane>(["d1"]) : new Set<Lane>())
    .union(extra.has("d2") ? new Set<Lane>(["d2"]) : new Set<Lane>());

export const requestSync = () => {
  if (nextId > 4) return;
  pending = pending.union(new Set<Lane>(["sync"]));
  claimed = { sync: nextId, d1: claimed.d1, d2: claimed.d2 };
  nextId = nextId + 1;
};

export const requestTransition = () => {
  if (nextId > 4) return;
  const lane: Deferred = counter === 0 ? "d1" : "d2";
  pending = pending.union(new Set<Lane>([lane]));
  claimed = {
    sync: claimed.sync,
    d1: lane === "d1" ? nextId : claimed.d1,
    d2: lane === "d2" ? nextId : claimed.d2,
  };
  counter = counter === 0 ? 1 : 0;
  nextId = nextId + 1;
};

export const suspend = (lane: Deferred) => {
  if (pending.has(lane) === false) return;
  suspended = suspended.union(new Set<Lane>([lane]));
  pinged = pinged.difference(new Set<Lane>([lane]));
};

export const ping = (lane: Deferred) => {
  if (suspended.has(lane) === false) return;
  pinged = pinged.union(new Set<Lane>([lane]));
};

export const expire = (lane: Lane) => {
  if (pending.has(lane) === false) return;
  expired = expired.union(new Set<Lane>([lane]));
};

export const choose = (extra: Set<Deferred>) => {
  const choice = nextRoot();
  if (choice === "none") return;
  const chosen = addDeferred(new Set<Lane>([choice]), extra);
  lanesChosen = chosen;
  selected = chosen;
  entangled = addDeferred(new Set<Lane>(), extra);
  root = choice;
  pending = pending.difference(new Set<Lane>([choice]));
  suspended = suspended.difference(new Set<Lane>([choice]));
  pinged = pinged.difference(new Set<Lane>([choice]));
  expired = expired.difference(new Set<Lane>([choice]));
};

const lanes: Lane[] = ["sync", "d1", "d2"];

/* @ref LLP 0011#b1 @source COMMENTED */
export const syncBeforeDeferred = () => open("sync") === false || nextRoot() === "sync";

/* @ref LLP 0011#b2 @source COMMENTED */
export const oneDeferredClass = () => {
  if (root === "none") return lanesChosen.size === 0;
  const rest = lanes.filter((lane) => lanesChosen.has(lane) && lane !== root);
  return lanesChosen.has(root) && rest.every((lane) => entangled.has(lane));
};

/* @ref LLP 0011#b3 @source DERIVED */
export const laterDeferredCanWin = () => {
  if (open("sync") || open("d1") === false || open("d2") === false || claimed.d1 <= claimed.d2) return true;
  return nextRoot() === "d1";
};

/* @ref LLP 0011#b4 @source COMMENTED */
export const suspendedNeedsPing = () => {
  const choice = nextRoot();
  if (choice === "none") return true;
  return suspended.has(choice) === false || pinged.has(choice);
};

/* @ref LLP 0011#b5 @source COMMENTED */
export const classOfLaneAgrees = () =>
  lanes.every((lane) => isSubsetOfLanes(lanesChosen, lane) === selected.has(lane));

/* @ref LLP 0011#b6 @source DERIVED */
export const entanglementKeepsRoot = () => {
  if (root === "none") return selected.size === 0;
  return selected.has(root) && lanes.every((lane) =>
    selected.has(lane) === false || lane === root || entangled.has(lane));
};

/* @ref LLP 0011#b7 @source DERIVED */
export const expiredDoesNotChangeRoot = () => {
  const expected = open("sync") ? "sync" : open("d1") ? "d1" : open("d2") ? "d2" : "none";
  return nextRoot() === expected;
};
