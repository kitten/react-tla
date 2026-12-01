/* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberNewContext.js. */

type Role = "provider" | "consumer" | "plain";
type ContextName = "a" | "b";

let arranged = false;
let parent1 = 0;
let parent2 = 0;
let role0: Role = "plain";
let role1: Role = "plain";
let role2: Role = "plain";
let context0: ContextName = "a";
let context1: ContextName = "a";
let context2: ContextName = "a";
let pending0 = 0;
let pending1 = 0;
let pending2 = 0;
let value0 = 0;
let value1 = 0;
let value2 = 0;
let previous0 = 0;
let previous1 = 0;
let previous2 = 0;
let reading0 = 0;
let reading1 = 0;
let reading2 = 0;
let revised0 = false;
let revised1 = false;
let revised2 = false;

const parentOf = (node: number) =>
  node <= 0 ? -1 : node === 1 ? (parent1 === 1 ? 0 : -1) : parent2 === 1 ? 0 : parent2 === 2 ? 1 : -1;

const wanted = (fiber: 0 | 1 | 2): ContextName =>
  fiber === 0 ? context0 : fiber === 1 ? context1 : context2;

const provides = (node: number, wantedContext: ContextName) =>
  (node === 0 && role0 === "provider" && context0 === wantedContext) ||
  (node === 1 && role1 === "provider" && context1 === wantedContext) ||
  (node === 2 && role2 === "provider" && context2 === wantedContext);

const oracleNearest = (node: number, wantedContext: ContextName): number =>
  node < 0 ? -1 : provides(node, wantedContext) ? node : oracleNearest(parentOf(node), wantedContext);

const publishedMatch = (node: number, wantedContext: ContextName) => {
  const same = node === 0 ? context0 === wantedContext : node === 1 ? context1 === wantedContext : context2 === wantedContext;
  const provider = node === 0 ? role0 === "provider" : node === 1 ? role1 === "provider" : role2 === "provider";
  return provider && same;
};

const publishedNearest = (node: number, wantedContext: ContextName, skip: boolean): number =>
  node < 0 ? -1 :
  !skip && publishedMatch(node, wantedContext) ? node :
  publishedNearest(parentOf(node), wantedContext, false);

const oracleFound = (fiber: 0 | 1 | 2) => oracleNearest(parentOf(fiber), wanted(fiber));

const valueAt = (found: number) => found === 0 ? value0 : found === 1 ? value1 : value2;

const previousAt = (found: number) =>
  found === 0 ? previous0 : found === 1 ? previous1 : previous2;

const oracleReading = (fiber: 0 | 1 | 2) => {
  const found = oracleFound(fiber);
  return found < 0 ? 0 : valueAt(found);
};

const moved = (found: number) =>
  found >= 0 && (found === 0 ? pending0 !== value0 : found === 1 ? pending1 !== value1 : pending2 !== value2);

const readPublished = (found: number) =>
  found < 0 ? 0 : found === 0 ? pending0 : found === 1 ? pending1 : pending2;

export const arrange = (
  p1: 0 | 1,
  p2: 0 | 1 | 2,
  r0: Role,
  r1: Role,
  r2: Role,
  c0: ContextName,
  c1: ContextName,
  c2: ContextName,
) => {
  if (arranged) return;
  parent1 = p1;
  parent2 = p2;
  role0 = r0;
  role1 = r1;
  role2 = r2;
  context0 = c0;
  context1 = c1;
  context2 = c2;
  arranged = true;
};

export const offer = (fiber: 0 | 1 | 2, next: 1 | 2) => {
  if (!arranged) return;
  if (fiber === 0 && role0 !== "provider") return;
  if (fiber === 1 && role1 !== "provider") return;
  if (fiber === 2 && role2 !== "provider") return;
  pending0 = fiber === 0 ? next : pending0;
  pending1 = fiber === 1 ? next : pending1;
  pending2 = fiber === 2 ? next : pending2;
};

export const commit = () => {
  if (!arranged) return;
  const found0 = publishedNearest(parentOf(0), wanted(0), false);
  const found1 = publishedNearest(parentOf(1), wanted(1), false);
  const found2 = publishedNearest(parentOf(2), wanted(2), false);
  reading0 = role0 === "consumer" ? readPublished(found0) : 0;
  reading1 = role1 === "consumer" ? readPublished(found1) : 0;
  reading2 = role2 === "consumer" ? readPublished(found2) : 0;
  revised0 = role0 === "consumer" && moved(found0);
  revised1 = role1 === "consumer" && moved(found1);
  revised2 = role2 === "consumer" && moved(found2);
  previous0 = value0;
  previous1 = value1;
  previous2 = value2;
  value0 = role0 === "provider" ? pending0 : 0;
  value1 = role1 === "provider" ? pending1 : 0;
  value2 = role2 === "provider" ? pending2 : 0;
};

/* @ref LLP 0018#b1 @source COMMENTED */
export const readsNearest = () =>
  (role0 !== "consumer" || reading0 === oracleReading(0)) &&
  (role1 !== "consumer" || reading1 === oracleReading(1)) &&
  (role2 !== "consumer" || reading2 === oracleReading(2));

/* @ref LLP 0018#b2 @source COMMENTED */
export const unchangedKeepsReading = () =>
  (role0 !== "consumer" || (oracleFound(0) < 0 ? !revised0 : valueAt(oracleFound(0)) === previousAt(oracleFound(0)) ? !revised0 : true)) &&
  (role1 !== "consumer" || (oracleFound(1) < 0 ? !revised1 : valueAt(oracleFound(1)) === previousAt(oracleFound(1)) ? !revised1 : true)) &&
  (role2 !== "consumer" || (oracleFound(2) < 0 ? !revised2 : valueAt(oracleFound(2)) === previousAt(oracleFound(2)) ? !revised2 : true));

/* @ref LLP 0018#b2 @source COMMENTED */
export const changedValueReachesConsumers = () =>
  (role0 !== "consumer" || oracleFound(0) < 0 || valueAt(oracleFound(0)) === previousAt(oracleFound(0)) || (reading0 === valueAt(oracleFound(0)) && revised0)) &&
  (role1 !== "consumer" || oracleFound(1) < 0 || valueAt(oracleFound(1)) === previousAt(oracleFound(1)) || (reading1 === valueAt(oracleFound(1)) && revised1)) &&
  (role2 !== "consumer" || oracleFound(2) < 0 || valueAt(oracleFound(2)) === previousAt(oracleFound(2)) || (reading2 === valueAt(oracleFound(2)) && revised2));

/* @ref LLP 0018#b3 @source COMMENTED */
export const contextsDoNotInterfere = () =>
  (role0 !== "consumer" || oracleNearest(parentOf(0), context0 === "a" ? "b" : "a") < 0 || valueAt(oracleNearest(parentOf(0), context0 === "a" ? "b" : "a")) === oracleReading(0) || reading0 === oracleReading(0)) &&
  (role1 !== "consumer" || oracleNearest(parentOf(1), context1 === "a" ? "b" : "a") < 0 || valueAt(oracleNearest(parentOf(1), context1 === "a" ? "b" : "a")) === oracleReading(1) || reading1 === oracleReading(1)) &&
  (role2 !== "consumer" || oracleNearest(parentOf(2), context2 === "a" ? "b" : "a") < 0 || valueAt(oracleNearest(parentOf(2), context2 === "a" ? "b" : "a")) === oracleReading(2) || reading2 === oracleReading(2));

/* @ref LLP 0018#b4 @invariant INV-TEAR @source DERIVED */
export const oneCommitOneValue = () =>
  (role0 !== "consumer" || role1 !== "consumer" || oracleFound(0) !== oracleFound(1) || reading0 === reading1) &&
  (role0 !== "consumer" || role2 !== "consumer" || oracleFound(0) !== oracleFound(2) || reading0 === reading2) &&
  (role1 !== "consumer" || role2 !== "consumer" || oracleFound(1) !== oracleFound(2) || reading1 === reading2);
