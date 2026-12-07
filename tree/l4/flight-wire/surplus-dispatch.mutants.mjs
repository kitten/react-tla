const yieldFile = 'FlightSurplusYield.tla';
const returnFile = 'FlightSurplusReturn.tla';
const recordFile = 'FlightSurplusRecordReturn.tla';
const textFile = 'FlightSurplusTextReturn.tla';
const textAlt = 'FlightSurplusTextReturn.alt.cfg';
const client = 'FlightSurplusClient.tla';
const alt = 'FlightSurplusYield.alt.cfg';
// LLP 0155 B11. The yield cfg has one record item and four calls, the
// alternate cfg a record and a text item and four calls; the return cfg has
// one record item, the plain writer row and four calls; the record return
// cfg one record item, one return definition, the writer row and four calls.
// LLP 0155 B12. The text return cfg has one record item, the text pair,
// the writer row and four calls; its alternate cfg a record and an empty
// text item, with four calls.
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
  { name: 'surplus-record-writer-refs-dropped', file: client, module: recordFile,
    find: "qwrefs' = r.refs", replace: "qwrefs' = {}", property: 'SurplusRelation' },
  { name: 'surplus-record-writer-as-text', file: recordFile,
    find: 'Ret <- "ref"', replace: 'Ret <- "text"', property: 'WriterObjectMade' },
  ...witnesses.map((kind) => ({ name: `surplus-record-${kind}-witness`, file: recordFile,
    find: 'CWitness == "off"', replace: `CWitness == "${kind}"`, property: 'ExcludeWitness' })),
  { name: 'surplus-text-writer-as-plain', file: textFile,
    find: 'WriterKind == "text"', replace: 'WriterKind == "plain"', property: 'SurplusRefines' },
  { name: 'surplus-text-writer-as-plain-alt', file: textFile, config: textAlt,
    find: 'WriterKind == "text"', replace: 'WriterKind == "plain"', property: 'SurplusRefines' },
  { name: 'surplus-text-writer-as-ref', file: textFile,
    find: 'WriterKind == "text"', replace: 'WriterKind == "ref"', property: 'TextTerminalOnly' },
  { name: 'surplus-text-writer-makes-object', file: client, module: textFile,
    find: '/\\ qwst = "resolved" /\\ Ret = "ref"', replace: '/\\ qwst = "resolved" /\\ Ret \\in {"ref", "text"}',
    property: 'MappedLaws' },
  { name: 'surplus-text-item-reads-writer', file: client, module: textFile,
    find: 'CASE r.k = "Y" -> r.refs', replace: 'CASE r.k = "Y" -> r.refs \\cup qwrefs',
    property: 'TextTerminalOnly' },
  { name: 'surplus-text-writer-refs-dropped-alt', file: client, module: textFile, config: textAlt,
    find: "qwrefs' = r.refs", replace: "qwrefs' = {}", property: 'SurplusRelation' },
  { name: 'surplus-text-pair-unrecorded-alt', file: client, module: textFile, config: textAlt,
    find: "/\\ qdefs' = qdefs \\cup {r.id} /\\", replace: "/\\ qdefs' = qdefs /\\",
    property: 'DispatchReady' },
  ...witnesses.map((kind) => ({ name: `surplus-text-${kind}-witness`, file: textFile,
    find: 'CWitness == "off"', replace: `CWitness == "${kind}"`, property: 'ExcludeWitness' })),
];
