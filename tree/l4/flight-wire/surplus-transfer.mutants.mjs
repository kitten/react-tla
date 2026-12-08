const yieldFile = 'FlightSurplusYieldOwed.tla';
const returnFile = 'FlightSurplusReturnOwed.tla';
// LLP 0155 B16. Both cfgs have one record item and three owed calls, so one
// owed surplus call, and a then owed on every site.
const yieldCalls = 'OCalls == OW(SC!QCall /\\ Len(qsites) < NeedCalls /\\ UNCHANGED vars)';
const returnCalls = 'OCalls == OW(SC!QCall /\\ Len(qsites) < NeedCalls /\\ UNCHANGED dvars)';
const thens = 'OThens == \\A k \\in NeedThens : OW(';
const noSurplusThen = 'OThens == \\A k \\in NeedThens \\ {NItems + 2} : OW(';
const witness = 'OWitness == "off"';
const client = 'FlightSurplusClient.tla';
export default [
  { name: 'transfer-yield-terminal-calls', file: yieldFile, find: yieldCalls,
    replace: yieldCalls.replace('< NeedCalls', '<= NItems'), property: 'OwedCalls' },
  { name: 'transfer-yield-no-surplus-then', file: yieldFile,
    find: thens, replace: noSurplusThen, property: 'OwedThens' },
  { name: 'transfer-yield-def-unrecorded', file: client, module: yieldFile,
    find: "qdefs' = qdefs \\cup {r.id}", replace: "qdefs' = qdefs", property: 'SurplusRelation' },
  { name: 'transfer-yield-route-fast', file: yieldFile,
    find: witness, replace: 'OWitness == "fast"', property: 'OwedWitness' },
  { name: 'transfer-yield-route-loop', file: yieldFile,
    find: witness, replace: 'OWitness == "loop"', property: 'OwedWitness' },
  { name: 'transfer-yield-route-late', file: yieldFile,
    find: witness, replace: 'OWitness == "late"', property: 'OwedWitness' },
  { name: 'transfer-return-terminal-calls', file: returnFile, find: returnCalls,
    replace: returnCalls.replace('< NeedCalls', '<= NItems'), property: 'OwedCalls' },
  { name: 'transfer-return-no-surplus-then', file: returnFile,
    find: thens, replace: noSurplusThen, property: 'OwedThens' },
  { name: 'transfer-return-writer-unresolved', file: client, module: returnFile,
    find: "qwst' = \"resolved\" /\\ qwrefs' = r.refs", replace: "qwst' = qwst /\\ qwrefs' = r.refs",
    property: 'SurplusRelation' },
  { name: 'transfer-return-route-fast', file: returnFile,
    find: witness, replace: 'OWitness == "fast"', property: 'OwedWitness' },
  { name: 'transfer-return-route-loop', file: returnFile,
    find: witness, replace: 'OWitness == "loop"', property: 'OwedWitness' },
  { name: 'transfer-return-route-late', file: returnFile,
    find: witness, replace: 'OWitness == "late"', property: 'OwedWitness' },
];
