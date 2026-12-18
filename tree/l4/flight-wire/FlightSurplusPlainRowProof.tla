----------------------- MODULE FlightSurplusPlainRowProof -----------------------
\* LLP 0176 B6: the plain writer of FlightReturnDemand, with RetP = 0.
\* The reduction does not give a cutoff here: removing an item or definition shifts
\* later entry positions, definition IDs, or U. No violation-preserving
\* reduction is known for these exact row fields, so prove equality directly.
\* The runner pins the live declarations. This slice has no producer or
\* client steps. PlainWord certifies prefixes of the authored word only.
EXTENDS FlightYieldJobsProof, Sequences, FiniteSets

CONSTANTS RPair, K
Chunks(k) == IF k \in RPair THEN <<<<"P", k>>, <<"C", k>>>> ELSE <<<<"R", k>>>>

Stream == 1
ItemWidth(a) == IF IsRec(a) THEN P(a) + 1 ELSE 1
\* The layout facts of the blocks are proved in FlightItemLayoutProof.
Lay == INSTANCE FlightItemLayout WITH N <- NItems, Width <- ItemWidth
EStart(a) == Lay!EStart(a)
ELast(a) == Lay!ELast(a)
Writer == EStart(NItems + 1)
Done == Writer + 1
RetNReg == Done
ItemOf(k) == Lay!ItemOf(k)
IsOwner(k) == k \in 3 .. Writer - 1 /\ IsRec(ItemOf(k)) /\ k = ELast(ItemOf(k))
RetRPair == {k \in 3 .. Writer - 1 : ~IsOwner(k)}

DefId(k) == 1 + Cardinality({m \in 3 .. k : m \in RetRPair /\ IsRec(ItemOf(m))})
CRow(k) ==
  IF k = 1 THEN Row(Stream, "X", {}, 0, 1)
  ELSE IF k = 2 THEN Row(0, "M0", {}, 0, 1)
  ELSE IF k = Writer THEN Row(U, "W", {}, NItems + 1, 1)
  ELSE IF k = Done THEN Row(Stream, "C", {U}, NItems + 1, 1)
  ELSE IF k \notin 3 .. Writer - 1 THEN Row(0, "bad", {}, 0, 0)
  ELSE IF ~IsRec(ItemOf(k)) THEN Row(Stream, "V", {}, ItemOf(k), Len(Chunks(k)))
  ELSE IF IsOwner(k)
    THEN Row(Stream, "Y", {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}, ItemOf(k),
               Len(Chunks(k)))
    ELSE Row(DefId(k), "T", {}, ItemOf(k), Len(Chunks(k)))
CRows(s) == [j \in 1 .. Len(s) |-> CRow(s[j])]

\* LiveWord uses only explicit word arguments. The state substitutions are
\* unused by its statement or premises.
LR == INSTANCE FlightSurplusLiveRowProof WITH
        M <- NItems, Recs <- RecItems, Ret <- "plain", RefHasDefs <- TRUE, PW <- P, RetP <- 0, U <- U,
        Units <- LAMBDA k : Len(Chunks(k)), DefId <- DefId,
        WR <- {}, CR <- {U}, WitnessKind <- "off",
        drows <- <<>>, qbuf <- <<>>, qwi <- 0, qcr <- 0, qlatch <- FALSE,
        qsites <- <<>>, qobjs <- 0, qwake <- -1, qbump <- FALSE, qdefs <- {},
        qwst <- "none", qwrefs <- {}, qroot <- FALSE, qbad <- FALSE, qwobj <- 0,
        pw <- <<>>, pit <- 1, pwd <- FALSE, pdone <- FALSE

LP == INSTANCE FlightItemLayoutProof WITH N <- NItems, Width <- ItemWidth

THEOREM LiveWidths == LP!LayoutConsts
<1>1 JobLaws BY JobsHold, YieldJobs
<1> QED BY <1>1 DEF LP!LayoutConsts, ItemWidth, RecItems, JobLaws

THEOREM WriterNat == Writer \in Nat /\ Writer >= 3
<1>1 Lay!EStartF = LP!EStartF BY DEF Lay!EStartF, LP!EStartF, Lay!Body, LP!Body
<1>2 LP!EStart(NItems + 1) \in Nat /\ LP!EStart(NItems + 1) >= 3
  BY JobCount, LiveWidths, LP!EStartNat
<1> QED BY <1>1, <1>2 DEF Writer, EStart, Lay!EStart, LP!EStart

THEOREM RecMembership == \A a : IsRec(a) <=> a \in RecItems
<1>1 \A a : IsRec(a) => a \in 1 .. NItems BY JobRecs DEF IsRec
<1> QED BY <1>1 DEF RecItems

THEOREM SameLayout == Lay!EStartF = LR!ER!Lay!EStartF
<1>1 \A a : ItemWidth(a) = LR!ER!ItemWidth(a) BY RecMembership DEF ItemWidth, LR!ER!ItemWidth
<1>2 \A g, a : Lay!Body(g, a) = LR!ER!Lay!Body(g, a) BY <1>1 DEF Lay!Body, LR!ER!Lay!Body
<1> QED BY <1>2 DEF Lay!EStartF, LR!ER!Lay!EStartF

THEOREM SameBounds == Writer = LR!ER!RetStart /\ Writer = LR!ER!Writer /\ Done = LR!ER!Done
<1>1 Writer = LR!ER!RetStart
  BY SameLayout DEF Writer, EStart, Lay!EStart, LR!ER!EStart, LR!ER!Lay!EStart, LR!ER!RetStart
<1> QED BY <1>1, WriterNat DEF Writer, Done, LR!ER!Writer, LR!ER!Done

THEOREM SameItem == \A k : ItemOf(k) = LR!ER!ItemOf(k)
BY SameLayout DEF ItemOf, Lay!ItemOf, Lay!EStart, Lay!ELast, LR!ER!ItemOf, LR!ER!Lay!ItemOf, LR!ER!Lay!EStart, LR!ER!Lay!ELast

THEOREM SameOwner == \A k \in 3 .. Writer - 1 : IsOwner(k) = LR!ER!IsOwner(k)
<1> SUFFICES ASSUME NEW k \in 3 .. Writer - 1 PROVE IsOwner(k) = LR!ER!IsOwner(k) OBVIOUS
<1>3 ELast(ItemOf(k)) = LR!ER!ELast(LR!ER!ItemOf(k))
  BY SameLayout, SameItem DEF ELast, Lay!ELast, Lay!EStart, LR!ER!ELast, LR!ER!Lay!ELast, LR!ER!Lay!EStart
<1> QED BY <1>3, RecMembership, SameBounds, SameItem DEF IsOwner, LR!ER!IsOwner, LR!ER!IsItemEntry

THEOREM SameDef == \A k : DefId(k) = LR!ER!DefId(k)
<1>1 \A m : (m \in RetRPair /\ IsRec(ItemOf(m))) = LR!ER!IsItemDef(m)
  BY RecMembership, SameBounds, SameItem, SameOwner DEF RetRPair, LR!ER!IsItemDef, LR!ER!IsItemEntry
<1>2 \A S : Cardinality(S) = LR!ER!Cardinality(S) BY DEF Cardinality, LR!ER!Cardinality
<1> QED BY <1>1, <1>2 DEF DefId, LR!ER!DefId

THEOREM PlainRows == /\ Done = LR!ER!Done
                     /\ \A k \in 1 .. Done : CRow(k) = LR!ER!EntryRow(k)
<1> SUFFICES ASSUME NEW k \in 1 .. Done PROVE CRow(k) = LR!ER!EntryRow(k) BY SameBounds
<1>1 \A id, kd, rf, j, u : Row(id, kd, rf, j, u) = LR!ER!Row(id, kd, rf, j, u)
  BY DEF Row, LR!ER!Row
<1>2 ~LR!ER!IsRetDef(k) /\ LR!ER!RetIdSet = {} /\ LR!ER!CRefs = {U} /\ LR!ER!RObj = NItems + 1
  BY SameBounds, WriterNat DEF LR!ER!IsRetDef, LR!ER!RetIdSet, LR!ER!CRefs, LR!ER!RObj
<1>3 EStart(ItemOf(k)) = LR!ER!EStart(LR!ER!ItemOf(k))
  BY SameItem, SameLayout DEF EStart, Lay!EStart, LR!ER!EStart, LR!ER!Lay!EStart
<1>4 {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}
    = {LR!ER!DefId(m) : m \in LR!ER!EStart(LR!ER!ItemOf(k)) .. k - 1}
  BY <1>3, SameDef
<1> QED BY <1>1, <1>2, <1>4, SameBounds, SameItem, SameOwner, SameDef, RecMembership
  DEF CRow, LR!ER!EntryRow, LR!ER!IsItemEntry, Stream, LR!ER!Stream

THEOREM PlainConsts == ASSUME K \in Nat PROVE LR!LiveRowConsts
<1>1 JobLaws BY JobsHold, YieldJobs
<1>2 LR!ClientConsts BY <1>1 DEF LR!ClientConsts, JobLaws
<1>3 \A k \in Nat : Len(Chunks(k)) \in Nat
  <2> SUFFICES ASSUME NEW k \in Nat PROVE Len(Chunks(k)) \in Nat OBVIOUS
  <2>1 Len(Chunks(k)) = (IF k \in RPair THEN 2 ELSE 1) BY DEF Chunks
  <2> QED BY <2>1
<1> QED BY <1>1, <1>2, <1>3, SameDef DEF JobLaws, LR!LiveRowConsts, LR!CRefs, LR!RetIdSet

THEOREM PlainWord == ASSUME K \in Nat PROVE /\ LR!WriterConsts
  /\ \A n \in 0 .. Done :
       LR!InvOf(SubSeq(CRows([k \in 1 .. Done |-> k]), 1, n),
                LR!ItAt(n), LR!WdAt(n), LR!DnAt(n), <<>>)
<1>1 CRows([k \in 1 .. Done |-> k]) = [k \in 1 .. Done |-> CRow(k)]
  BY WriterNat DEF CRows, Done
<1>2 Done = LR!ER!Done /\ CRows([k \in 1 .. Done |-> k]) = [k \in 1 .. LR!ER!Done |-> LR!ER!EntryRow(k)]
  BY <1>1, PlainRows
<1>3 LR!LiveRowConsts BY PlainConsts
<1> QED BY <1>2, <1>3, LR!LiveWord
=============================================================================
