const recordFile = 'FlightSurplusRecordOwed.tla';
const textFile = 'FlightSurplusTextOwed.tla';
// LLP 0155 B15. Both cfgs have one record item, the return writer and three
// owed calls, so one owed surplus call, and a then owed on every site.
const calls = 'OCalls == PW(SC!QCall /\\ Len(qsites) < NeedCalls /\\ UNCHANGED dvars)';
const terminalCalls = 'OCalls == PW(SC!QCall /\\ Len(qsites) <= NItems /\\ UNCHANGED dvars)';
const thens = 'OThens == \\A k \\in NeedThens : PW(';
const noSurplusThen = 'OThens == \\A k \\in NeedThens \\ {NItems + 2} : PW(';
const witness = 'OWitness == "off"';
export default [
  { name: 'surplus-owed-terminal-calls', file: recordFile,
    find: calls, replace: terminalCalls, property: 'OwedCalls' },
  { name: 'surplus-owed-no-surplus-then', file: recordFile,
    find: thens, replace: noSurplusThen, property: 'OwedThens' },
  { name: 'surplus-owed-route-fast', file: recordFile,
    find: witness, replace: 'OWitness == "fast"', property: 'OwedWitness' },
  { name: 'surplus-owed-route-loop', file: recordFile,
    find: witness, replace: 'OWitness == "loop"', property: 'OwedWitness' },
  { name: 'surplus-owed-route-late', file: recordFile,
    find: witness, replace: 'OWitness == "late"', property: 'OwedWitness' },
  { name: 'surplus-owed-text-terminal-calls', file: textFile,
    find: calls, replace: terminalCalls, property: 'OwedCalls' },
  { name: 'surplus-owed-text-no-surplus-then', file: textFile,
    find: thens, replace: noSurplusThen, property: 'OwedThens' },
  { name: 'surplus-owed-text-route-fast', file: textFile,
    find: witness, replace: 'OWitness == "fast"', property: 'OwedWitness' },
  { name: 'surplus-owed-text-route-loop', file: textFile,
    find: witness, replace: 'OWitness == "loop"', property: 'OwedWitness' },
  { name: 'surplus-owed-text-route-late', file: textFile,
    find: witness, replace: 'OWitness == "late"', property: 'OwedWitness' },
];
