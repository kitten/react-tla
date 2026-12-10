------------------------ MODULE FlightSurplusLiveRowProof ------------------------
\* LLP 0176 B6: a checked TLAPS proof that the live entry rows of
\* FlightSurplusEntryRows, which FlightRecordReturnDemand uses for its CRow,
\* are the entry rows of FlightSurplusLayoutWordProof, with the live
\* definition IDs. So the live entry word meets the producer certificate.
\* Checked by scripts/check-proofs.mjs.
EXTENDS FlightSurplusLayoutWordProof, FiniteSetTheorems

ER == INSTANCE FlightSurplusEntryRows

\* The hypotheses of LayoutWord, with the live definition IDs for DefId in
\* place of natural DefId.
LiveRowConsts ==
  /\ ClientConsts
  /\ \A a \in Recs : PW(a) \in Nat /\ PW(a) >= 1
  /\ RetP \in Nat /\ (RetP = 0) = (Ret \in {"none", "plain"})
  /\ Ret = "ref" => RefHasDefs
  /\ U \in Nat /\ \A k \in Nat : Units(k) \in Nat
  /\ WR = RetIdSet /\ CR = CRefs
  /\ \A k \in Nat : DefId(k) = ER!DefId(k)

THEOREM CardBridge == \A S : ER!Cardinality(S) = Cardinality(S)
BY DEF ER!Cardinality, Cardinality

LEMMA DefIdNat == \A k \in Nat : ER!DefId(k) \in Nat
<1> SUFFICES ASSUME NEW k \in Nat PROVE ER!DefId(k) \in Nat OBVIOUS
<1> DEFINE S == {m \in 3 .. k : ER!IsItemDef(m)}
<1>1 IsFiniteSet(3 .. k) BY FS_Interval
<1>2 IsFiniteSet(S) BY <1>1, FS_Subset
<1>3 Cardinality(S) \in Nat BY <1>2, FS_CardinalityType
<1> QED BY <1>3, CardBridge DEF ER!DefId

LEMMA LiveConsts == ASSUME LiveRowConsts PROVE LayoutWordConsts
<1>1 \A k \in Nat : DefId(k) \in Nat BY DefIdNat DEF LiveRowConsts
<1> QED BY <1>1 DEF LiveRowConsts, LayoutWordConsts

\* The layout of the live rows is that of LP.
LEMMA SameLayout == ER!Lay!EStartF = LP!EStartF
BY DEF ER!Lay!EStartF, LP!EStartF, ER!Lay!Body, LP!Body, ER!ItemWidth, ItemWidth

LEMMA SameDone == ER!RetStart = RetStart /\ ER!Writer = Writer /\ ER!Done = Done
BY SameLayout DEF ER!RetStart, ER!EStart, ER!Lay!EStart, RetStart, EStart, LP!EStart,
  ER!Writer, Writer, ER!Done, Done

THEOREM LiveRow == ASSUME LiveRowConsts PROVE ER!Done = Done /\ \A k \in 1 .. Done : ER!EntryRow(k) = EntryRow(k)
<1>0 \A k \in Nat : DefId(k) = ER!DefId(k) BY DEF LiveRowConsts
<1>1 \A a : ER!EStart(a) = EStart(a) /\ ER!ELast(a) = ELast(a)
  BY SameLayout DEF ER!EStart, ER!Lay!EStart, EStart, LP!EStart, ER!ELast, ER!Lay!ELast,
    ELast, LP!ELast
<1>2 \A k : ER!ItemOf(k) = ItemOf(k)
  BY SameLayout DEF ER!ItemOf, ER!Lay!ItemOf, ItemOf, LP!ItemOf, ER!Lay!EStart, LP!EStart,
    ER!Lay!ELast, LP!ELast
<1>3 ER!RetStart = RetStart /\ ER!Writer = Writer /\ ER!Done = Done BY SameDone
<1>4 \A k : /\ ER!IsItemEntry(k) = IsItemEntry(k) /\ ER!IsOwner(k) = IsOwner(k)
            /\ ER!IsRetDef(k) = IsRetDef(k) /\ ER!RetId(k) = RetId(k)
  BY <1>1, <1>2, <1>3 DEF ER!IsItemEntry, IsItemEntry, ER!IsOwner, IsOwner, ER!IsRetDef,
    IsRetDef, ER!RetId, RetId
<1>5 ER!RetIdSet = RetIdSet /\ ER!CRefs = CRefs /\ ER!RObj = RObj /\ ER!Stream = Stream
  BY DEF ER!RetIdSet, RetIdSet, ER!CRefs, CRefs, ER!RObj, RObj, ER!Stream, Stream
<1>6 \A id, kd, rf, j, u : ER!Row(id, kd, rf, j, u) = Row(id, kd, rf, j, u) BY DEF ER!Row, Row
<1> SUFFICES ASSUME NEW k \in 1 .. Done PROVE ER!EntryRow(k) = EntryRow(k) BY <1>3
<1>7 k \in Nat /\ ER!DefId(k) = DefId(k) BY <1>0
<1>8 IsItemEntry(k) => {ER!DefId(m) : m \in ER!EStart(ER!ItemOf(k)) .. k - 1}
                        = {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}
  <2> SUFFICES ASSUME IsItemEntry(k)
        PROVE {ER!DefId(m) : m \in ER!EStart(ER!ItemOf(k)) .. k - 1}
              = {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}
    OBVIOUS
  <2>0 ItemOf(k) \in 1 .. M /\ EStart(ItemOf(k)) \in Nat
    BY LiveConsts, InBlock, Shape DEF IsItemEntry
  <2>1 ER!EStart(ER!ItemOf(k)) = EStart(ItemOf(k)) BY <1>1, <1>2
  <2>2 \A m \in EStart(ItemOf(k)) .. k - 1 : m \in Nat BY <2>0
  <2> QED BY <2>1, <2>2, <1>0
<1> HIDE DEF ER!EStart, EStart, ER!ItemOf, ItemOf, ER!DefId
<1> QED BY <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8 DEF ER!EntryRow, EntryRow

THEOREM LiveWord == ASSUME LiveRowConsts
  PROVE /\ WriterConsts
        /\ \A n \in 0 .. ER!Done :
             InvOf(SubSeq([k \in 1 .. ER!Done |-> ER!EntryRow(k)], 1, n), ItAt(n), WdAt(n), DnAt(n), <<>>)
<1>1 LayoutWordConsts BY LiveConsts
<1>2 ER!Done = Done /\ \A k \in 1 .. Done : ER!EntryRow(k) = EntryRow(k) BY LiveRow
<1>3 [k \in 1 .. ER!Done |-> ER!EntryRow(k)] = EW BY <1>2 DEF EW
<1>4 WriterConsts /\ \A n \in 0 .. Done : PrefixOK(n) BY <1>1, LayoutWord
<1> QED BY <1>2, <1>3, <1>4 DEF PrefixOK
=============================================================================
