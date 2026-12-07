const yieldFile = 'FlightSurplusYield.tla';
const returnFile = 'FlightSurplusReturn.tla';
const recordFile = 'FlightSurplusRecordReturn.tla';
const client = 'FlightSurplusClient.tla';
const alt = 'FlightSurplusYield.alt.cfg';
// LLP 0155 B11. The yield cfg has one record item and four calls, the
// alternate cfg a record and a text item and four calls; the return cfg has
// one record item, the plain writer row and four calls; the record return
// cfg one record item, one return definition, the writer row and four calls.
const witnesses = ['early', 'terminal', 'late', 'reentrant', 'loopwake'];
export default [
  { name: 'surplus-yield-records-as-texts', file: yieldFile,
    find: 'Recs <- RecItems, Ret <- "none"', replace: 'Recs <- {}, Ret <- "none"',
    property: 'SurplusRefines' },
  { name: 'surplus-yield-records-as-texts-alt', file: yieldFile, config: alt,
    find: 'Recs <- RecItems, Ret <- "none"', replace: 'Recs <- {}, Ret <- "none"',
    property: 'SurplusRefines' },
  { name: 'surplus-yield-input-in-wake', file: yieldFile,
    find: "(rd' # rd => SC!Idle)", replace: 'TRUE', property: 'SurplusRefines' },
  { name: 'surplus-yield-definition-unrecorded', file: client, module: yieldFile,
    find: "/\\ qdefs' = qdefs \\cup {r.id} /\\", replace: "/\\ qdefs' = qdefs /\\",
    property: 'DispatchReady' },
  { name: 'surplus-yield-terminal-appended', file: client, module: yieldFile,
    find: 'Fill(qwi, r, "close")', replace: 'Fill(Len(qbuf), r, "close")', property: 'MappedLaws' },
  ...witnesses.map((kind) => ({ name: `surplus-yield-${kind}-witness`, file: yieldFile,
    find: 'CWitness == "off"', replace: `CWitness == "${kind}"`, property: 'ExcludeWitness' })),
  { name: 'surplus-return-writer-as-ref', file: returnFile,
    find: 'Ret <- "plain"', replace: 'Ret <- "ref"', property: 'SurplusRefines' },
  { name: 'surplus-return-writer-unresolved', file: client, module: returnFile,
    find: "/\\ qwst' = \"resolved\" /\\", replace: "/\\ qwst' = qwst /\\", property: 'DispatchReady' },
  { name: 'surplus-return-writer-as-none', file: returnFile,
    find: 'Ret <- "plain"', replace: 'Ret <- "none"', property: 'MappedLaws' },
  ...witnesses.map((kind) => ({ name: `surplus-return-${kind}-witness`, file: returnFile,
    find: 'CWitness == "off"', replace: `CWitness == "${kind}"`, property: 'ExcludeWitness' })),
  { name: 'surplus-record-writer-as-plain', file: recordFile,
    find: 'Ret <- "ref"', replace: 'Ret <- "plain"', property: 'SurplusRefines' },
  { name: 'surplus-record-definition-unrecorded', file: client, module: recordFile,
    find: "/\\ qdefs' = qdefs \\cup {r.id} /\\", replace: "/\\ qdefs' = qdefs /\\",
    property: 'DispatchReady' },
  { name: 'surplus-record-writer-as-none', file: recordFile,
    find: 'Ret <- "ref"', replace: 'Ret <- "none"', property: 'MappedLaws' },
  ...witnesses.map((kind) => ({ name: `surplus-record-${kind}-witness`, file: recordFile,
    find: 'CWitness == "off"', replace: `CWitness == "${kind}"`, property: 'ExcludeWitness' })),
];
