const proof = 'FlightSurplusLiveRowProof.tla';
const rows = 'FlightSurplusEntryRows.tla';
const word = 'FlightSurplusLayoutWordProof.tla';
const layout = 'FlightItemLayoutProof.tla';
const live = 'FlightRecordReturnDemand.tla';
// LLP 0176 B6. FlightRecordReturnDemand does not load in the prover, so its
// layout, IDs and CRow are pinned to FlightSurplusEntryRows by text. Each
// mutant edits the shared rows or the hypotheses once and names the theorem
// that must fail.
export default {
  module: proof,
  instances: ['FlightSurplusEntryRows'],
  deps: [
    { file: rows, extends: 'EXTENDS Naturals, FiniteSets', instances: ['FlightItemLayout'] },
    { file: word, extends: 'EXTENDS FlightSurplusWordProof', instances: ['FlightItemLayoutProof'] },
    { file: 'FlightSurplusWordProof.tla', extends: 'EXTENDS FlightSurplusClientProof' },
    { file: 'FlightSurplusClientProof.tla', extends: 'EXTENDS FlightSurplusClient, TLAPS' },
    { file: 'FlightSurplusClient.tla', extends: 'EXTENDS Integers, Sequences', instances: ['FlightSurplusNext'] },
    { file: 'FlightSurplusNext.tla', extends: 'EXTENDS Integers, Sequences',
      assumption: "ASSUME SurplusConsts == M \\in Nat /\\ Recs \\subseteq 1 .. M /\\ Ret \\in {\"none\", \"plain\", \"ref\", \"text\"} /\\ K \\in Nat /\\ RefHasDefs \\in BOOLEAN" },
    { file: layout, extends: 'EXTENDS FlightItemLayout, TLAPS' },
    { file: 'FlightItemLayout.tla', extends: 'EXTENDS Naturals' },
  ],
  extends: 'EXTENDS FlightSurplusLayoutWordProof, FiniteSetTheorems',
  goal: "THEOREM LiveRow == ASSUME LiveRowConsts PROVE ER!Done = Done /\\ \\A k \\in 1 .. Done : ER!EntryRow(k) = EntryRow(k)",
  laws: "ER == INSTANCE FlightSurplusEntryRows\n\n\\* The hypotheses of LayoutWord, with the live definition IDs for DefId in\n\\* place of natural DefId.\n" + "LiveRowConsts ==\n  /\\ ClientConsts\n  /\\ \\A a \\in Recs : PW(a) \\in Nat /\\ PW(a) >= 1\n  /\\ RetP \\in Nat /\\ (RetP = 0) = (Ret \\in {\"none\", \"plain\"})\n  /\\ Ret = \"ref\" => RefHasDefs\n  /\\ U \\in Nat /\\ \\A k \\in Nat : Units(k) \\in Nat\n  /\\ WR = RetIdSet /\\ CR = CRefs\n  /\\ \\A k \\in Nat : DefId(k) = ER!DefId(k)\n",
  uses: [
    { file: word, goal: 'THEOREM LayoutWord == ASSUME LayoutWordConsts PROVE WriterConsts /\\ \\A n \\in 0 .. Done : PrefixOK(n)' },
    { file: layout, goal: 'THEOREM Layout == ASSUME LayoutConsts PROVE LayoutLaws' },
  ],
  premises: [
    { file: proof, text: "THEOREM LiveWord == ASSUME LiveRowConsts\n  PROVE /\\ WriterConsts\n        /\\ \\A n \\in 0 .. ER!Done :\n             InvOf(SubSeq([k \\in 1 .. ER!Done |-> ER!EntryRow(k)], 1, n), ItAt(n), WdAt(n), DnAt(n), <<>>)\n" },
    { file: rows, text: "CONSTANTS\n  M,       \\* the number of items\n  Recs,    \\* the record items\n  Ret,     \\* the writer kind: \"none\", \"plain\", \"ref\" or \"text\"\n  PW(_),   \\* the definitions of record item a\n  RetP,    \\* the return definitions\n  U,       \\* the ID of the writer row\n  Units(_) \\* the pending units of the item row or definition at entry k\n" },
  ],
  live: [
    { file: live, text: "\nER == INSTANCE FlightSurplusEntryRows WITH\n        M <- NItems, Recs <- {a \\in 1 .. NItems : IsRec(a)},\n        Ret <- IF RetText THEN \"text\" ELSE \"ref\", PW <- P, RetP <- RetP, U <- U,\n        Units <- LAMBDA k : Len(Chunks(k))\nEStart(a) == ER!EStart(a)\nELast(a) == ER!ELast(a)\nRetStart == ER!RetStart\nWriter == ER!Writer\nDone == ER!Done\n" },
    { file: live, text: "\nItemOf(k) == ER!ItemOf(k)\n" },
    { file: live, text: "\nDefIds == [k \\in 1 .. Done |-> ER!DefId(k)]\nDefId(k) == IF k \\in 1 .. Done THEN DefIds[k] ELSE ER!DefId(k)\nRetId(k) == ER!RetId(k)\nRetIdSet == ER!RetIdSet\nCRowF == [k \\in 1 .. Done |-> ER!EntryRow(k)]\nCRow(k) == IF k \\in 1 .. Done THEN CRowF[k] ELSE ER!EntryRow(k)\n" },
  ],
  mutants: [
    { name: "live-row-text-as-record", file: rows,
      find: "ELSE IF ItemOf(k) \\notin Recs THEN Row(Stream, \"V\"",
      replace: "ELSE IF ItemOf(k) \\notin Recs THEN Row(Stream, \"Y\"", theorem: "LiveRow" },
    { name: "live-row-owner-own-id", file: rows,
      find: "{DefId(m) : m \\in EStart(ItemOf(k)) .. k - 1}",
      replace: "{DefId(m) : m \\in EStart(ItemOf(k)) .. k}", theorem: "LiveRow" },
    { name: "live-row-writer-close-references", file: rows,
      find: "Row(U, \"W\", RetIdSet, RObj, 1)",
      replace: "Row(U, \"W\", CRefs, RObj, 1)", theorem: "LiveRow" },
    { name: "live-row-return-id-shift", file: rows,
      find: "RetId(k) == U + k - RetStart + 1",
      replace: "RetId(k) == U + k - RetStart", theorem: "LiveRow" },
    { name: "live-row-record-width-short", file: rows,
      find: "ItemWidth(a) == IF a \\in Recs THEN PW(a) + 1 ELSE 1",
      replace: "ItemWidth(a) == IF a \\in Recs THEN PW(a) ELSE 1", theorem: "SameLayout" },
    { name: "live-row-close-always-after-writer", file: rows,
      find: "Done == IF Ret = \"none\" THEN Writer ELSE Writer + 1",
      replace: "Done == Writer + 1", theorem: "SameDone" },
    { name: "live-row-id-below-one", file: rows,
      find: "DefId(k) == 1 + Cardinality({m \\in 3 .. k : IsItemDef(m)})",
      replace: "DefId(k) == Cardinality({m \\in 3 .. k : IsItemDef(m)}) - 1", theorem: "DefIdNat" },
    { name: "live-row-free-definition-ids", file: proof,
      find: "  /\\ \\A k \\in Nat : DefId(k) = ER!DefId(k)\n",
      replace: "  /\\ \\A k \\in Nat : DefId(k) \\in Nat\n", theorem: "LiveRow" },
  ],
};
