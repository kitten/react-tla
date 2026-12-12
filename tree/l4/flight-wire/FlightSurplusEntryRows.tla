------------------------- MODULE FlightSurplusEntryRows -------------------------
\* LLP 0176 B6: the entry layout, the definition IDs and the certificate row
\* of each entry of a surplus producer with a return, over its constants.
\* FlightRecordReturnDemand takes its layout, IDs and CRow from here.
\* FlightSurplusLiveRowProof records the historical TLAPS link from EntryRow to the row map of
\* FlightSurplusLayoutWordProof. No operator is RECURSIVE, so the pinned
\* prover loads this module.
EXTENDS Naturals, FiniteSets

CONSTANTS
  M,       \* the number of items
  Recs,    \* the record items
  Ret,     \* the writer kind: "none", "plain", "ref" or "text"
  PW(_),   \* the definitions of record item a
  RetP,    \* the return definitions
  U,       \* the ID of the writer row
  Units(_) \* the pending units of the item row or definition at entry k

ItemWidth(a) == IF a \in Recs THEN PW(a) + 1 ELSE 1
Lay == INSTANCE FlightItemLayout WITH N <- M, Width <- ItemWidth

Row(id, k, refs, job, u) == [id |-> id, k |-> k, refs |-> refs, job |-> job, u |-> u]
Stream == 1
RObj == M + 1
EStart(a) == Lay!EStart(a)
ELast(a) == Lay!ELast(a)
ItemOf(k) == Lay!ItemOf(k)
RetStart == EStart(M + 1)
Writer == RetStart + RetP
Done == IF Ret = "none" THEN Writer ELSE Writer + 1
IsItemEntry(k) == k \in 3 .. RetStart - 1
IsOwner(k) == IsItemEntry(k) /\ ItemOf(k) \in Recs /\ k = ELast(ItemOf(k))
IsItemDef(k) == IsItemEntry(k) /\ ItemOf(k) \in Recs /\ ~IsOwner(k)
IsRetDef(k) == k \in RetStart .. Writer - 1
DefId(k) == 1 + Cardinality({m \in 3 .. k : IsItemDef(m)})
RetId(k) == U + k - RetStart + 1
RetIdSet == {U + j : j \in 1 .. RetP}
CRefs == IF Ret = "none" THEN {} ELSE {U}

EntryRow(k) ==
  IF k = 1 THEN Row(Stream, "X", {}, 0, 1)
  ELSE IF k = 2 THEN Row(0, "M0", {}, 0, 1)
  ELSE IF IsRetDef(k) THEN Row(RetId(k), "T", {}, RObj, 2)
  ELSE IF k = Writer /\ Ret # "none" THEN Row(U, "W", RetIdSet, RObj, 1)
  ELSE IF k = Done THEN Row(Stream, "C", CRefs, RObj, 1)
  ELSE IF ~IsItemEntry(k) THEN Row(0, "bad", {}, 0, 0)
  ELSE IF ItemOf(k) \notin Recs THEN Row(Stream, "V", {}, ItemOf(k), Units(k))
  ELSE IF IsOwner(k)
    THEN Row(Stream, "Y", {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}, ItemOf(k), Units(k))
    ELSE Row(DefId(k), "T", {}, ItemOf(k), Units(k))
=============================================================================
