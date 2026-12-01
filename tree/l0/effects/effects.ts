/* React f732f2ad70f3334c7631b4cf7da413b0471521ea: one component's effect list.
   At most three effects. Kinds are layout and passive. Deps are 0, 1, and 2. */

/** @noDeadlock */
type Kind = "none" | "layout" | "passive";
type Cause = "none" | "mount" | "update" | "unmount";
type Stage = "open" | "layout" | "settled" | "gone";

let arranged = false;
let mounted = false;
let stage: Stage = "open";
let cause: Cause = "none";
let kind0: Kind = "none";
let kind1: Kind = "none";
let kind2: Kind = "none";
let dep0 = 0;
let dep1 = 0;
let dep2 = 0;
let prev0 = 0;
let prev1 = 0;
let prev2 = 0;
let installed0 = false;
let installed1 = false;
let installed2 = false;
let l0 = 0;
let l1 = 0;
let l2 = 0;
let l3 = 0;
let l4 = 0;
let l5 = 0;
let p0 = 0;
let p1 = 0;
let p2 = 0;
let p3 = 0;
let p4 = 0;
let p5 = 0;

const isLayout = (kind: Kind) => kind === "layout";

const isPassive = (kind: Kind) => kind === "passive";

const pack = (
  index: number,
  c0: boolean,
  c1: boolean,
  c2: boolean,
  s0: boolean,
  s1: boolean,
  s2: boolean,
) => {
  const n0 = c0 ? 1 : 0;
  const n1 = n0 + (c1 ? 1 : 0);
  const n2 = n1 + (c2 ? 1 : 0);
  const n3 = n2 + (s0 ? 1 : 0);
  const n4 = n3 + (s1 ? 1 : 0);
  if (c0 && index === 0) return 1;
  if (c1 && index === n0) return 2;
  if (c2 && index === n1) return 3;
  if (s0 && index === n2) return 4;
  if (s1 && index === n3) return 5;
  if (s2 && index === n4) return 6;
  return 0;
};

const kindAt = (slot: number): Kind => (slot === 0 ? kind0 : slot === 1 ? kind1 : kind2);

const depAt = (slot: number) => (slot === 0 ? dep0 : slot === 1 ? dep1 : dep2);

const prevAt = (slot: number) => (slot === 0 ? prev0 : slot === 1 ? prev1 : prev2);

const seen = (code: number, a: number, b: number, c: number, d: number, e: number, f: number) =>
  a === code || b === code || c === code || d === code || e === code || f === code;

const inLayout = (code: number) => seen(code, l0, l1, l2, l3, l4, l5);

const inPassive = (code: number) => seen(code, p0, p1, p2, p3, p4, p5);

const mentioned = (slot: number) =>
  inLayout(slot + 1) || inLayout(slot + 4) || inPassive(slot + 1) || inPassive(slot + 4);

const stepOk = (left: number, right: number) => right === 0 || (left !== 0 && left < right);

const orderOk = (a: number, b: number, c: number, d: number, e: number, f: number) =>
  stepOk(a, b) && stepOk(b, c) && stepOk(c, d) && stepOk(d, e) && stepOk(e, f);

const slotOf = (code: number) =>
  code === 1 || code === 4 ? 0 : code === 2 || code === 5 ? 1 : code === 3 || code === 6 ? 2 : -1;

const layoutCode = (code: number) => {
  if (code === 0) return true;
  const slot = slotOf(code);
  return slot >= 0 && kindAt(slot) === "layout";
};

const passiveCode = (code: number) => {
  if (code === 0) return true;
  const slot = slotOf(code);
  return slot >= 0 && kindAt(slot) === "passive";
};

export const arrange = (k0: Kind, k1: Kind, k2: Kind) => {
  if (arranged) return;
  kind0 = k0;
  kind1 = k1;
  kind2 = k2;
  arranged = true;
};

export const mount = (d0: 0 | 1 | 2, d1: 0 | 1 | 2, d2: 0 | 1 | 2) => {
  if (!arranged || mounted || stage !== "open") return;
  dep0 = kind0 === "none" ? 0 : d0;
  dep1 = kind1 === "none" ? 0 : d1;
  dep2 = kind2 === "none" ? 0 : d2;
  prev0 = dep0;
  prev1 = dep1;
  prev2 = dep2;
  const setup0 = isLayout(kind0);
  const setup1 = isLayout(kind1);
  const setup2 = isLayout(kind2);
  l0 = pack(0, false, false, false, setup0, setup1, setup2);
  l1 = pack(1, false, false, false, setup0, setup1, setup2);
  l2 = pack(2, false, false, false, setup0, setup1, setup2);
  l3 = pack(3, false, false, false, setup0, setup1, setup2);
  l4 = pack(4, false, false, false, setup0, setup1, setup2);
  l5 = pack(5, false, false, false, setup0, setup1, setup2);
  p0 = 0;
  p1 = 0;
  p2 = 0;
  p3 = 0;
  p4 = 0;
  p5 = 0;
  installed0 = setup0;
  installed1 = setup1;
  installed2 = setup2;
  mounted = true;
  cause = "mount";
  stage = "layout";
};

export const update = (d0: 0 | 1 | 2, d1: 0 | 1 | 2, d2: 0 | 1 | 2) => {
  if (!mounted || stage !== "settled") return;
  prev0 = dep0;
  prev1 = dep1;
  prev2 = dep2;
  dep0 = kind0 === "none" ? 0 : d0;
  dep1 = kind1 === "none" ? 0 : d1;
  dep2 = kind2 === "none" ? 0 : d2;
  const changed0 = kind0 !== "none" && dep0 !== prev0;
  const changed1 = kind1 !== "none" && dep1 !== prev1;
  const changed2 = kind2 !== "none" && dep2 !== prev2;
  const clean0 = isLayout(kind0) && installed0 && changed0;
  const clean1 = isLayout(kind1) && installed1 && changed1;
  const clean2 = isLayout(kind2) && installed2 && changed2;
  const setup0 = isLayout(kind0) && changed0;
  const setup1 = isLayout(kind1) && changed1;
  const setup2 = isLayout(kind2) && changed2;
  l0 = pack(0, clean0, clean1, clean2, setup0, setup1, setup2);
  l1 = pack(1, clean0, clean1, clean2, setup0, setup1, setup2);
  l2 = pack(2, clean0, clean1, clean2, setup0, setup1, setup2);
  l3 = pack(3, clean0, clean1, clean2, setup0, setup1, setup2);
  l4 = pack(4, clean0, clean1, clean2, setup0, setup1, setup2);
  l5 = pack(5, clean0, clean1, clean2, setup0, setup1, setup2);
  p0 = 0;
  p1 = 0;
  p2 = 0;
  p3 = 0;
  p4 = 0;
  p5 = 0;
  installed0 = isLayout(kind0) ? true : installed0;
  installed1 = isLayout(kind1) ? true : installed1;
  installed2 = isLayout(kind2) ? true : installed2;
  cause = "update";
  stage = "layout";
};

export const unmount = () => {
  if (!mounted || stage !== "settled") return;
  const drop0 = isLayout(kind0) && installed0;
  const drop1 = isLayout(kind1) && installed1;
  const drop2 = isLayout(kind2) && installed2;
  l0 = pack(0, drop0, drop1, drop2, false, false, false);
  l1 = pack(1, drop0, drop1, drop2, false, false, false);
  l2 = pack(2, drop0, drop1, drop2, false, false, false);
  l3 = pack(3, drop0, drop1, drop2, false, false, false);
  l4 = pack(4, drop0, drop1, drop2, false, false, false);
  l5 = pack(5, drop0, drop1, drop2, false, false, false);
  p0 = 0;
  p1 = 0;
  p2 = 0;
  p3 = 0;
  p4 = 0;
  p5 = 0;
  installed0 = isLayout(kind0) ? false : installed0;
  installed1 = isLayout(kind1) ? false : installed1;
  installed2 = isLayout(kind2) ? false : installed2;
  cause = "unmount";
  stage = "layout";
};

export const passive = () => {
  if (stage !== "layout") return;
  const again0 = kind0 !== "none" && dep0 !== prev0;
  const again1 = kind1 !== "none" && dep1 !== prev1;
  const again2 = kind2 !== "none" && dep2 !== prev2;
  const clean0 = cause === "unmount" ? isPassive(kind0) && installed0 : cause === "update" ? isPassive(kind0) && installed0 && again0 : false;
  const clean1 = cause === "unmount" ? isPassive(kind1) && installed1 : cause === "update" ? isPassive(kind1) && installed1 && again1 : false;
  const clean2 = cause === "unmount" ? isPassive(kind2) && installed2 : cause === "update" ? isPassive(kind2) && installed2 && again2 : false;
  const setup0 = cause === "mount" ? isPassive(kind0) : cause === "update" ? isPassive(kind0) && again0 : false;
  const setup1 = cause === "mount" ? isPassive(kind1) : cause === "update" ? isPassive(kind1) && again1 : false;
  const setup2 = cause === "mount" ? isPassive(kind2) : cause === "update" ? isPassive(kind2) && again2 : false;
  p0 = pack(0, clean0, clean1, clean2, setup0, setup1, setup2);
  p1 = pack(1, clean0, clean1, clean2, setup0, setup1, setup2);
  p2 = pack(2, clean0, clean1, clean2, setup0, setup1, setup2);
  p3 = pack(3, clean0, clean1, clean2, setup0, setup1, setup2);
  p4 = pack(4, clean0, clean1, clean2, setup0, setup1, setup2);
  p5 = pack(5, clean0, clean1, clean2, setup0, setup1, setup2);
  installed0 = isPassive(kind0) ? cause !== "unmount" : installed0;
  installed1 = isPassive(kind1) ? cause !== "unmount" : installed1;
  installed2 = isPassive(kind2) ? cause !== "unmount" : installed2;
  stage = cause === "unmount" ? "gone" : "settled";
};

const mountedSlot = (slot: number) => {
  const kind = kindAt(slot);
  const clean = slot + 1;
  const setup = slot + 4;
  if (kind === "none") return !mentioned(slot);
  if (kind === "layout") return inLayout(setup) && !inLayout(clean) && !inPassive(setup) && !inPassive(clean);
  if (stage === "layout") return !mentioned(slot);
  return inPassive(setup) && !inPassive(clean) && !inLayout(setup) && !inLayout(clean);
};

const clearedSlot = (slot: number) => {
  const kind = kindAt(slot);
  const clean = slot + 1;
  const setup = slot + 4;
  if (kind === "none") return !mentioned(slot);
  if (kind === "layout") return inLayout(clean) && !inLayout(setup) && !inPassive(clean) && !inPassive(setup);
  if (stage === "layout") return !inLayout(clean) && !inLayout(setup) && !inPassive(clean) && !inPassive(setup);
  return inPassive(clean) && !inPassive(setup) && !inLayout(clean) && !inLayout(setup);
};

const skipped = (slot: number) => {
  if (kindAt(slot) === "none" || depAt(slot) !== prevAt(slot)) return true;
  return !mentioned(slot);
};

const paired = (slot: number) => {
  if (cause !== "update" || kindAt(slot) === "none" || depAt(slot) === prevAt(slot)) return true;
  const clean = slot + 1;
  const setup = slot + 4;
  if (kindAt(slot) === "layout") return inLayout(clean) && inLayout(setup);
  if (stage === "layout") return !inLayout(clean) && !inLayout(setup) && !inPassive(clean) && !inPassive(setup);
  return inPassive(clean) && inPassive(setup);
};

/* @ref LLP 0016#b1 @source COMMENTED */
export const mountRunsSetup = () => cause !== "mount" || (mountedSlot(0) && mountedSlot(1) && mountedSlot(2));

/* @ref LLP 0016#b2 @source COMMENTED */
export const equalDepsSkip = () => cause !== "update" || (skipped(0) && skipped(1) && skipped(2));

/* @ref LLP 0016#b3 @invariant INV-EFFECTS @source DERIVED */
export const cleanupThenSetup = () =>
  orderOk(l0, l1, l2, l3, l4, l5) && orderOk(p0, p1, p2, p3, p4, p5) && paired(0) && paired(1) && paired(2);

/* @ref LLP 0016#b4 @source COMMENTED */
export const unmountRunsCleanup = () => cause !== "unmount" || (clearedSlot(0) && clearedSlot(1) && clearedSlot(2));

/* @ref LLP 0016#b5 @source COMMENTED */
export const passiveNotInLayout = () =>
  layoutCode(l0) && layoutCode(l1) && layoutCode(l2) && layoutCode(l3) && layoutCode(l4) && layoutCode(l5) &&
  passiveCode(p0) && passiveCode(p1) && passiveCode(p2) && passiveCode(p3) && passiveCode(p4) && passiveCode(p5);
