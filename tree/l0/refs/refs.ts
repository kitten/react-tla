/* React f732f2ad70f3334c7631b4cf7da413b0471521ea:
   ReactFiberCommitEffects.js attach, detach, and callback cleanup.
   One instance and one ref. Mount attaches. Unmount detaches.
   An update runs a callback cleanup before the next attach. */

type Kind = "object" | "callback" | "imperative" | "none";
type Handle = "h1" | "h2";

const Limit = 3;

let attached = false;
let kind: Kind = "none";
let held = "clear";
let cleanup = false;
let registered = 0;
let ran = 0;

export const mount = (next: Kind) => {
  if (attached) return;
  if ((next === "callback" || next === "imperative") && registered >= Limit) return;
  attached = true;
  kind = next;
  if (next === "object") {
    held = "instance";
    cleanup = false;
  } else if (next === "imperative") {
    held = "h1";
    cleanup = true;
    registered = registered + 1;
  } else if (next === "callback") {
    held = "instance";
    cleanup = true;
    registered = registered + 1;
  } else {
    held = "clear";
    cleanup = false;
  }
};

export const unmount = () => {
  if (!attached) return;
  ran = cleanup ? ran + 1 : ran;
  cleanup = false;
  held = "clear";
  kind = "none";
  attached = false;
};

export const retarget = (next: Kind) => {
  if (!attached || kind === "imperative" || next === "imperative") return;
  if (next === kind && kind !== "callback") return;
  if (next === "callback" && registered >= Limit) return;
  ran = cleanup ? ran + 1 : ran;
  kind = next;
  if (next === "callback") {
    held = "instance";
    cleanup = true;
    registered = registered + 1;
  } else if (next === "object") {
    held = "instance";
    cleanup = false;
  } else {
    held = "clear";
    cleanup = false;
  }
};

export const replaceHandle = (handle: Handle) => {
  if (!attached || kind !== "imperative" || !cleanup) return;
  if (handle === held || registered >= Limit) return;
  ran = ran + 1;
  held = handle;
  registered = registered + 1;
};

/* @ref LLP 0017#b1 @source DERIVED */
export const attachesWhileMounted = () =>
  (kind !== "object" && kind !== "callback") || held === "instance";

/* @ref LLP 0017#b2 @source DERIVED */
export const unmountDetaches = () => attached || kind === "none";

/* @ref LLP 0017#b3 @source DERIVED */
export const updateReplacesRef = () =>
  (kind !== "object" || (held === "instance" && !cleanup)) &&
  (kind !== "callback" || (held === "instance" && cleanup)) &&
  (kind !== "imperative" || ((held === "h1" || held === "h2") && cleanup)) &&
  (kind !== "none" || (held === "clear" && !cleanup));

/* @ref LLP 0017#b4 @source DERIVED */
export const cleanupBeforeAttach = () =>
  registered === ran + (cleanup ? 1 : 0) && registered <= Limit;

/* @ref LLP 0017#b5 @source DERIVED */
export const handleOnlyWhileAttached = () =>
  (held !== "h1" && held !== "h2") || (attached && kind === "imperative");

/* @ref LLP 0017#b6 @source DERIVED */
export const detachedIsNotCurrent = () => attached || held === "clear";

/* @ref LLP 0017#b6 @invariant INV-REFS @source DERIVED */
export const paired = () =>
  (attached || held === "clear") &&
  (attached || kind === "none") &&
  (attached || !cleanup) &&
  (attached || registered === ran);
