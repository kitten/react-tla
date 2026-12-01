// graphql-tla-style mutants for tla/updateQueue.ts: each is a plausible bug and
// names the one property that must catch it on its own. All four were caught
// on 2026-12-01 (see ../README.md).
export default [
  { name: "drops the NoLane clone of an applied update after a skipped one",
    find: 'acc.skipped ? acc.baseQueue.concat([{ id: q[i].id, lane: "none" }]) : acc.baseQueue',
    replace: "acc.baseQueue", property: "screenMatchesReference" },
  { name: "same bug, caught by convergence alone",
    find: 'acc.skipped ? acc.baseQueue.concat([{ id: q[i].id, lane: "none" }]) : acc.baseQueue',
    replace: "acc.baseQueue", property: "convergesToInsertionOrder" },
  { name: "merges pending updates into the work-in-progress queue only (lost on discard)",
    find: "  curBaseQueue = q;\n", replace: "", property: "convergesToInsertionOrder" },
  { name: "takes the base state after the whole pass instead of before the first skip",
    find: "baseState: acc.skipped ? acc.baseState : acc.state,", replace: "baseState: acc.state,",
    property: "screenMatchesReference" },
];
