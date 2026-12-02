/* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberWorkLoop.js:2573, 2722, 2729, 3023, 3031, 3318, 3383.
   A chain of at most four nodes. The render class and the yield flag are inputs.
   Two attempts: a third attempt did not add a rule this leaf can state. */

type RenderClass = "sync" | "d1" | "d2";
type TreeSize = 1 | 2 | 3 | 4;
type Phase = "idle" | "open" | "paused" | "unwound" | "finished";
type ClassName = "none" | RenderClass;

type Snapshot = {
  span: TreeSize;
  renderClass: ClassName;
  yieldFlag: boolean;
  phase: Phase;
  begun: number;
  done: number;
  attempt: number;
  recorded: number;
};

let span: TreeSize = 1;
let renderClass: ClassName = "none";
let yieldFlag = false;
let phase: Phase = "idle";
let begun = 0;
let done = 0;
let attempt = 0;
let recorded = 0;

const walking = () => phase === "open" || phase === "paused";

export const setYield = (flag: boolean) => {
  if (phase === "paused") return;
  if (yieldFlag === flag) return;
  yieldFlag = flag;
};

export const start = (className: RenderClass, size: TreeSize) => {
  if (phase !== "idle" && phase !== "unwound" && phase !== "finished") return;
  if (attempt >= 2) return;
  attempt = attempt + 1;
  span = size;
  renderClass = className;
  phase = "open";
  begun = 0;
  done = 0;
};

export const begin = () => {
  if (phase !== "open") return;
  if (begun >= span) return;
  begun = begun + 1;
};

export const complete = () => {
  if (phase !== "open") return;
  if (begun !== span) return;
  if (done !== 0) return;
  done = span;
  phase = "finished";
  recorded = attempt;
};

export const yieldWalk = () => {
  if (phase !== "open") return;
  if (renderClass === "sync" || renderClass === "none") return;
  if (!yieldFlag) return;
  if (begun >= span) return;
  phase = "paused";
};

export const resume = () => {
  if (phase !== "paused") return;
  phase = "open";
};

export const unwind = () => {
  if (!walking()) return;
  if (begun <= 0) return;
  if (done !== 0) return;
  phase = "unwound";
  begun = 0;
};

export const restart = (className: RenderClass, size: TreeSize) => {
  if (!walking()) return;
  if (className === renderClass) return;
  if (attempt >= 2) return;
  attempt = attempt + 1;
  span = size;
  renderClass = className;
  phase = "open";
  begun = 0;
  done = 0;
};

/* @ref LLP 0014#b1 @source DERIVED */
export const wholeTreeOrNothing = () =>
  (done === 0 || done === span) && begun >= 0 && begun <= span;

/* @ref LLP 0014#b2 @source DERIVED */
export const recordedWalkIsComplete = () =>
  recorded === 0 ||
  (recorded <= attempt && (recorded !== attempt || (phase === "finished" && done === span)));

/* @ref LLP 0014#b3 @source COMMENTED */
export const pausedWalkIsResumable = () =>
  phase !== "paused" ||
  (renderClass !== "sync" &&
    renderClass !== "none" &&
    yieldFlag &&
    begun < span &&
    done === 0 &&
    recorded !== attempt);

/* @ref LLP 0014#b4 @source DERIVED */
export const unwoundRecordsNothing = () => phase !== "unwound" || recorded !== attempt;

/* @ref LLP 0014#b6 @source COMMENTED */
export const syncDoesNotYield = () => renderClass !== "sync" || phase !== "paused";

/** @always */
/* @ref LLP 0014#b3 @source COMMENTED */
export const resumeKeepsWalk = (before: Snapshot) =>
  !(
    before.phase === "paused" &&
    phase === "open" &&
    attempt === before.attempt &&
    (span !== before.span ||
      renderClass !== before.renderClass ||
      begun !== before.begun ||
      done !== before.done ||
      recorded !== before.recorded)
  );

/** @always */
/* @ref LLP 0014#b5 @source DERIVED */
export const restartDropsTheWalk = (before: Snapshot) =>
  !(
    attempt > before.attempt &&
    phase === "open" &&
    (before.phase === "open" || before.phase === "paused") &&
    recorded === attempt
  );

/** @always */
/* @ref LLP 0014#b6 @source DERIVED */
export const classIsAnInput = (before: Snapshot) =>
  renderClass === before.renderClass || attempt !== before.attempt;
