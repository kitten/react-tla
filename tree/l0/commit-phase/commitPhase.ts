/* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberWorkLoop.js:3721, 3798, 3866, 4158, 4637.
   One commit is before-mutation, then mutation, then layout.
   A passive flush is scheduled with the commit and runs only after layout.
   The input list has at most three nodes. */

type Id = "n1" | "n2" | "n3" | "none";
type Phase = "idle" | "before-mutation" | "mutation";
type Snapshot = {
  phase: Phase;
  commits: number;
  layouts: number;
  owed: number;
  passive: boolean;
  count: number;
  n0: Id;
  n1: Id;
  n2: Id;
  finished: boolean;
  ran: boolean;
  flushes: number;
  snapCount: number;
  snap0: Id;
  snap1: Id;
  snap2: Id;
};

let phase: Phase = "idle";
let commits = 0;
let layouts = 0;
let owed = 0;
let passive = false;
let count = 0;
let n0: Id = "none";
let n1: Id = "none";
let n2: Id = "none";
let finished = true;
let ran = false;
let flushes = 0;
let snapCount = 0;
let snap0: Id = "none";
let snap1: Id = "none";
let snap2: Id = "none";

const treeOk = (size: 0 | 1 | 2 | 3, a: Id, b: Id, c: Id) =>
  (size === 0 && a === "none" && b === "none" && c === "none") ||
  (size === 1 && a !== "none" && b === "none" && c === "none") ||
  (size === 2 && a !== "none" && b !== "none" && c === "none" && a !== b) ||
  (size === 3 && a !== "none" && b !== "none" && c !== "none" && a !== b && a !== c && b !== c);

export const begin = (size: 0 | 1 | 2 | 3, a: Id, b: Id, c: Id, hasPassive: boolean) => {
  if (phase !== "idle") return;
  if (commits !== layouts) return;
  if (owed !== 0) return;
  if (!treeOk(size, a, b, c)) return;
  phase = "before-mutation";
  commits = commits + 1;
  finished = false;
  ran = false;
  passive = hasPassive;
  owed = hasPassive ? 1 : 0;
  count = size;
  n0 = a;
  n1 = b;
  n2 = c;
  snapCount = size;
  snap0 = a;
  snap1 = b;
  snap2 = c;
};

export const mutate = () => {
  if (phase !== "before-mutation") return;
  phase = "mutation";
  ran = false;
};

export const layout = () => {
  if (phase !== "mutation") return;
  phase = "idle";
  layouts = commits;
  finished = true;
};

export const flush = () => {
  if (phase !== "idle" || commits !== layouts || owed !== 1) return;
  owed = 0;
  ran = true;
  flushes = flushes + 1;
};

// Keep the generated standalone check finite without restricting begin.
const StandaloneMaxCommits = 2;

/** @actionConstraint */
export const CheckedCommitCount = (_before: Snapshot) => commits <= StandaloneMaxCommits;

export const checkedPause = () => {
  if (commits !== StandaloneMaxCommits || phase !== "idle" || owed !== 0) return;
  commits = commits;
};

/* @ref LLP 0015#b2 @source COMMENTED */
export const PassiveNotDuringMutation = () =>
  (phase !== "mutation" || !ran) &&
  (phase === "idle" || !passive || owed === 1);

/* @ref LLP 0015#b3 @source COMMENTED */
export const NextCommitAfterLayout = () =>
  commits <= layouts + 1 && (phase !== "idle" || commits === layouts);

/** @always */
/* @ref LLP 0015#b4 @source COMMENTED */
export const PassiveFlushBeforeNextMutation = (before: Snapshot) =>
  !(before.phase === "idle" && before.owed === 1 && phase === "before-mutation");

/* @ref LLP 0015#b5 @source DERIVED */
export const SameTree = () =>
  phase === "idle" ||
  (count === snapCount && n0 === snap0 && n1 === snap1 && n2 === snap2);
