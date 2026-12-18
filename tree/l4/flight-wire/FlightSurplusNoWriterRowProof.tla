-------------------- MODULE FlightSurplusNoWriterRowProof --------------------
\* LLP 0176 B6: the no-writer entry map of FlightPublicationBlocks.
\* The reduction supplies no cutoff: deleting an item or definition can shift later
\* row ordinals and counted IDs. No violation-preserving reduction is known.
\* The pinned slice is constant-level. NoWriterWord checks the authored
\* prefixes with empty dispatch, not live steps, reachability or fairness.
EXTENDS FlightYieldJobsProof, Sequences, FiniteSets

CONSTANT RPair
Chunks(k) == IF k \in RPair THEN <<<<"P", k>>, <<"C", k>>>> ELSE <<<<"R", k>>>>

Stream == 1
ItemWidth(a) == IF IsRec(a) THEN P(a) + 1 ELSE 1
\* The layout facts of the blocks are proved in FlightItemLayoutProof.
Lay == INSTANCE FlightItemLayout WITH N <- NItems, Width <- ItemWidth
EStart(a) == Lay!EStart(a)
ELast(a) == IF a = NItems + 1 THEN EStart(a) ELSE EStart(a + 1) - 1
JobNReg == EStart(NItems + 1)
ItemOf(k) == CHOOSE a \in 1 .. NItems + 1 : EStart(a) <= k /\ k <= ELast(a)
IsOwner(k) == k \in 3 .. JobNReg - 1 /\ IsRec(ItemOf(k)) /\ k = ELast(ItemOf(k))
JobRPair == {k \in 3 .. JobNReg - 1 : ~IsOwner(k)}

DefIdOf(k) == 1 + Cardinality({m \in 3 .. k : m \in JobRPair /\ IsRec(ItemOf(m))})
\* A constant table, computed once: DefId(k) = DefIdOf(k) for every k.
DefIdT == [k \in 1 .. JobNReg |-> DefIdOf(k)]
DefId(k) == IF k \in 1 .. JobNReg THEN DefIdT[k] ELSE DefIdOf(k)
CRowOf(k) ==
  IF k = 1 THEN Row(Stream, "X", {}, 0, 1)
  ELSE IF k = 2 THEN Row(0, "M0", {}, 0, 1)
  ELSE IF k = JobNReg THEN Row(Stream, "C", {}, NItems + 1, 1)
  ELSE IF k \notin 3 .. JobNReg THEN Row(0, "bad", {}, 0, 0)
  ELSE IF ~IsRec(ItemOf(k)) THEN Row(Stream, "V", {}, ItemOf(k), Len(Chunks(k)))
  ELSE IF IsOwner(k)
    THEN Row(Stream, "Y", {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}, ItemOf(k),
               Len(Chunks(k)))
    ELSE Row(DefId(k), "T", {}, ItemOf(k), Len(Chunks(k)))
\* A constant table, computed once: CRow(k) = CRowOf(k) for every k.
CRowT == [k \in 1 .. JobNReg |-> CRowOf(k)]
CRow(k) == IF k \in 1 .. JobNReg THEN CRowT[k] ELSE CRowOf(k)
CRows(s) == [j \in 1 .. Len(s) |-> CRow(s[j])]

\* LiveWord uses only explicit word arguments. The state substitutions are
\* unused by its statement or premises.
LR == INSTANCE FlightSurplusLiveRowProof WITH
        M <- NItems, Recs <- RecItems, Ret <- "none", RefHasDefs <- TRUE, PW <- P, RetP <- 0, U <- U,
        Units <- LAMBDA k : Len(Chunks(k)), DefId <- DefId,
        WR <- {}, CR <- {}, K <- 0, WitnessKind <- "off",
        drows <- <<>>, qbuf <- <<>>, qwi <- 0, qcr <- 0, qlatch <- FALSE,
        qsites <- <<>>, qobjs <- 0, qwake <- -1, qbump <- FALSE, qdefs <- {},
        qwst <- "none", qwrefs <- {}, qroot <- FALSE, qbad <- FALSE, qwobj <- 0,
        pw <- <<>>, pit <- 1, pwd <- FALSE, pdone <- FALSE

LP == INSTANCE FlightItemLayoutProof WITH N <- NItems, Width <- ItemWidth

THEOREM LiveWidths == LP!LayoutConsts
<1>1 JobLaws BY JobsHold, YieldJobs
<1> QED BY <1>1 DEF LP!LayoutConsts, ItemWidth, RecItems, JobLaws

THEOREM DoneNat == JobNReg \in Nat /\ JobNReg >= 3
<1>1 Lay!EStartF = LP!EStartF BY DEF Lay!EStartF, LP!EStartF, Lay!Body, LP!Body
<1>2 LP!EStart(NItems + 1) \in Nat /\ LP!EStart(NItems + 1) >= 3
  BY JobCount, LiveWidths, LP!EStartNat
<1> QED BY <1>1, <1>2 DEF JobNReg, EStart, Lay!EStart, LP!EStart

THEOREM RecMembership == \A a : IsRec(a) <=> a \in RecItems
<1>1 \A a : IsRec(a) => a \in 1 .. NItems BY JobRecs DEF IsRec
<1> QED BY <1>1 DEF RecItems

THEOREM SameLayout == Lay!EStartF = LR!ER!Lay!EStartF
<1>1 \A a : ItemWidth(a) = LR!ER!ItemWidth(a) BY RecMembership DEF ItemWidth, LR!ER!ItemWidth
<1>2 \A g, a : Lay!Body(g, a) = LR!ER!Lay!Body(g, a) BY <1>1 DEF Lay!Body, LR!ER!Lay!Body
<1> QED BY <1>2 DEF Lay!EStartF, LR!ER!Lay!EStartF


THEOREM SameBounds == JobNReg = LR!ER!RetStart /\ JobNReg = LR!ER!Writer /\ JobNReg = LR!ER!Done
<1>1 JobNReg = LR!ER!RetStart
  BY SameLayout DEF JobNReg, EStart, Lay!EStart, LR!ER!EStart, LR!ER!Lay!EStart, LR!ER!RetStart
<1> QED BY <1>1, DoneNat DEF LR!ER!Writer, LR!ER!Done

LEMMA SameStarts == \A a : EStart(a) = LP!EStart(a) /\ EStart(a) = LR!ER!EStart(a)
<1>1 Lay!EStartF = LP!EStartF BY DEF Lay!EStartF, LP!EStartF, Lay!Body, LP!Body
<1> QED BY <1>1, SameLayout DEF EStart, Lay!EStart, LP!EStart, LR!ER!EStart, LR!ER!Lay!EStart

LEMMA SameLast == \A a \in 1 .. NItems : ELast(a) = LP!ELast(a) /\ ELast(a) = LR!ER!ELast(a)
<1> SUFFICES ASSUME NEW a \in 1 .. NItems
  PROVE ELast(a) = LP!ELast(a) /\ ELast(a) = LR!ER!ELast(a) OBVIOUS
<1>1 a # NItems + 1 BY JobCount
<1> QED BY <1>1, SameStarts DEF ELast, LP!ELast, LR!ER!ELast, LR!ER!Lay!ELast, LR!ER!EStart

\* The extra CHOOSE candidate is the singleton terminal block. It cannot
\* satisfy the predicate on the item interval.
THEOREM SameItem == \A k \in 3 .. JobNReg - 1 :
  ItemOf(k) \in 1 .. NItems /\ ItemOf(k) = LR!ER!ItemOf(k)
<1> SUFFICES ASSUME NEW k \in 3 .. JobNReg - 1
  PROVE ItemOf(k) \in 1 .. NItems /\ ItemOf(k) = LR!ER!ItemOf(k) OBVIOUS
<1>1 LP!LayoutLaws BY LP!Layout, LiveWidths
<1>2 \E a \in 1 .. NItems : EStart(a) <= k /\ k <= ELast(a)
  BY <1>1, SameStarts, SameLast, JobCount DEF LP!LayoutLaws, JobNReg
<1>3 ItemOf(k) \in 1 .. NItems + 1 /\ EStart(ItemOf(k)) <= k /\ k <= ELast(ItemOf(k))
  BY <1>2, JobCount DEF ItemOf
<1>4 ItemOf(k) \in 1 .. NItems BY <1>3, JobCount, DoneNat DEF JobNReg
<1>5 Lay!EStartF = LP!EStartF BY DEF Lay!EStartF, LP!EStartF, Lay!Body, LP!Body
<1>6 LR!ER!ItemOf(k) = LP!ItemOf(k)
  BY <1>5, SameLayout DEF LR!ER!ItemOf, LR!ER!Lay!ItemOf, LP!ItemOf,
    LR!ER!Lay!EStart, LR!ER!Lay!ELast, LP!EStart, LP!ELast
<1> QED BY <1>3, <1>4, <1>6, <1>1, SameStarts, SameLast DEF LP!LayoutLaws

THEOREM SameOwner == \A k \in 3 .. JobNReg - 1 : IsOwner(k) = LR!ER!IsOwner(k)
BY SameBounds, SameItem, SameLast, RecMembership DEF IsOwner, LR!ER!IsOwner, LR!ER!IsItemEntry

THEOREM SameDef == \A k : DefId(k) = LR!ER!DefId(k)
<1>1 \A m : (m \in JobRPair /\ IsRec(ItemOf(m))) = LR!ER!IsItemDef(m)
  BY RecMembership, SameBounds, SameItem, SameOwner DEF JobRPair, LR!ER!IsItemDef, LR!ER!IsItemEntry
<1>2 \A S : Cardinality(S) = LR!ER!Cardinality(S) BY DEF Cardinality, LR!ER!Cardinality
<1>3 \A k : DefIdOf(k) = LR!ER!DefId(k) BY <1>1, <1>2 DEF DefIdOf, LR!ER!DefId
<1> QED BY <1>3 DEF DefId, DefIdT

THEOREM NoWriterRows == /\ JobNReg = LR!ER!Done
                        /\ \A k : CRow(k) = LR!ER!EntryRow(k)
<1> SUFFICES ASSUME NEW k PROVE CRow(k) = LR!ER!EntryRow(k) BY SameBounds
<1>1 \A id, kd, rf, j, u : Row(id, kd, rf, j, u) = LR!ER!Row(id, kd, rf, j, u)
  BY DEF Row, LR!ER!Row
<1>2 ~LR!ER!IsRetDef(k) /\ LR!ER!CRefs = {} /\ LR!ER!RObj = NItems + 1
  BY SameBounds, DoneNat DEF LR!ER!IsRetDef, LR!ER!CRefs, LR!ER!RObj
<1>3 k \in 3 .. JobNReg - 1 =>
  {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}
  = {LR!ER!DefId(m) : m \in LR!ER!EStart(LR!ER!ItemOf(k)) .. k - 1}
  BY SameItem, SameStarts, SameDef
<1>4 k \in 3 .. JobNReg <=> k \in 3 .. JobNReg - 1 \/ k = JobNReg BY DoneNat
<1>5 CRowOf(k) = LR!ER!EntryRow(k)
  BY <1>1, <1>2, <1>3, <1>4, SameBounds, SameItem, SameOwner, SameDef, RecMembership
  DEF CRowOf, LR!ER!EntryRow, LR!ER!IsItemEntry, Stream, LR!ER!Stream
<1> QED BY <1>5 DEF CRow, CRowT

THEOREM NoWriterConsts == LR!LiveRowConsts
<1>1 JobLaws BY JobsHold, YieldJobs
<1>2 LR!ClientConsts BY <1>1 DEF LR!ClientConsts, JobLaws
<1>3 \A k \in Nat : Len(Chunks(k)) \in Nat
  <2> SUFFICES ASSUME NEW k \in Nat PROVE Len(Chunks(k)) \in Nat OBVIOUS
  <2>1 Len(Chunks(k)) = (IF k \in RPair THEN 2 ELSE 1) BY DEF Chunks
  <2> QED BY <2>1
<1> QED BY <1>1, <1>2, <1>3, SameDef DEF JobLaws, LR!LiveRowConsts, LR!CRefs, LR!RetIdSet

THEOREM NoWriterWord == /\ LR!WriterConsts
  /\ \A n \in 0 .. JobNReg :
       LR!InvOf(SubSeq(CRows([k \in 1 .. JobNReg |-> k]), 1, n),
                LR!ItAt(n), LR!WdAt(n), LR!DnAt(n), <<>>)
<1>1 CRows([k \in 1 .. JobNReg |-> k]) = [k \in 1 .. JobNReg |-> CRow(k)]
  BY DoneNat DEF CRows
<1>2 JobNReg = LR!ER!Done /\ CRows([k \in 1 .. JobNReg |-> k]) = [k \in 1 .. LR!ER!Done |-> LR!ER!EntryRow(k)]
  BY <1>1, NoWriterRows
<1>3 LR!LiveRowConsts BY NoWriterConsts
<1> QED BY <1>2, <1>3, LR!LiveWord
=============================================================================
