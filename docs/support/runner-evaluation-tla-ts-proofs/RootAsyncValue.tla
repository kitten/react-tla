---- MODULE RootAsyncValue ----
EXTENDS RootListProj

CONSTANT vr

\* The same fieldwise relations as RootReleaseValue, expressed on the
\* RootListProj instance of the live statements.
F(k) == <<"f", k>>
Ren(x) == IF x.k = "sym" THEN [k |-> "sym", c |-> vr[x.c]] ELSE x
PVA == \A k \in kept : k < bpi => spv[pos[k]] = Ren(bpv[k])
VA == \A k \in kept : sobj[F(pos[k])] = Ren(bobj[F(k)])
BgEnded == \A k \in kept : spv[pos[k]] = Ren(bobj[F(k)])
SmEnded == \A k \in kept : sobj[F(pos[k])] = Ren(bpv[k])
NoKept == \A j \in DOMAIN bwl : bwl[j].h = Root => bwl[j].s[2] \notin kept

\* Only ranges matter at the end. Unlike KP, no injectivity is needed.
SlotsInRange == kept \subseteq 1 .. NFb /\ pos \in [kept -> 1 .. NFs]

LEMMA WidthsGiveSlots ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs
  PROVE SlotsInRange
BY DEF RowP, SlotsInRange

LEMMA CommitBg ==
  ASSUME B!ClientStep, bdpc = "P1237", SlotsInRange
  PROVE \A k \in kept : bobj'[F(k)] = bpv[k]
<1>1. B!P1237 BY Inst, B!ClientBy
<1>2. \A k \in kept : F(k) \in B!A!Slots /\ B!A!Rank(F(k)) = k
  BY DEF SlotsInRange, F, B!A!Slots, B!A!FSlots, B!A!PSlots, B!A!Rank
<1>. QED BY <1>1, <1>2 DEF B!P1237

LEMMA CommitSm ==
  ASSUME Sm!ClientStep, sdpc = "P1237", SlotsInRange
  PROVE \A k \in kept : sobj'[F(pos[k])] = spv[pos[k]]
<1>1. Sm!P1237 BY Inst, Sm!ClientBy
<1>2. \A k \in kept : F(pos[k]) \in Sm!A!Slots /\ Sm!A!Rank(F(pos[k])) = pos[k]
  BY DEF SlotsInRange, F, Sm!A!Slots, Sm!A!FSlots, Sm!A!PSlots, Sm!A!Rank
<1>. QED BY <1>1, <1>2 DEF Sm!P1237


\* Q60: this is symbolic, fieldwise safety over the existing product.
\* No finite exploration cutoff, extra ID generality or progress follows.

Ready == bdpc = "P1237" /\ sdpc = "P1237"
         /\ (\A k \in kept : k < bpi) /\ PVA
BgFirst == bdpc # "P1237" /\ sdpc = "P1237" /\ BgEnded
SmFirst == sdpc # "P1237" /\ bdpc = "P1237" /\ SmEnded

\* The comparison at loop exhaustion needs no new all-fields premise.
THEOREM EnterReady ==
  ASSUME RowP, PInv, Joint, bdpc \in FP, bpi > Len(BR), PVA
  PROVE  Ready'
<1>1. FPRel BY DEF PInv
<1>n. Len(BR) \in Nat /\ Len(SR) \in Nat BY RowFacts
<1>2. /\ bdpc = "P6542" /\ sdpc = "P6542"
       /\ bprow = BR /\ sprow = SR
       /\ bpi \in 1 .. Len(BR) + 1 /\ spi \in 1 .. Len(SR) + 1
       /\ \A k \in kept : k < bpi /\ pos[k] < spi
  BY <1>1, <1>n DEF FPRel, RowP
<1>3. spi > Len(SR) BY <1>2, <1>n, PosEnd
<1>4. B!D!P6542 /\ Sm!D!P6542 BY Inst, <1>2, B!ClientBy, Sm!ClientBy DEF Joint
<1>5. bdpc' = "P1237" /\ sdpc' = "P1237" /\ UNCHANGED <<bpv, spv, bpi>>
  BY <1>2, <1>3, <1>4 DEF B!D!P6542, Sm!D!P6542
<1>. QED BY <1>2, <1>5 DEF Ready, PVA

LEMMA RemovedWakeSlots ==
  ASSUME PInv, bdpc = "wake", bdrid \notin KI
  PROVE NoKept
<1>1. bdrid \in Ids /\ bwl = brefs[bdrid] /\ B!IsList(brefs[bdrid])
  BY Facts DEF PInv, B!RA, B!WakeInv
<1>2. KC(bwl) = 0 BY <1>1 DEF PInv, RemZ
<1>3. IsFiniteSet(KPos(bwl)) BY <1>1, KCBound
<1>4. KPos(bwl) = {} BY <1>2, <1>3, FS_EmptySet DEF KC
<1>. QED BY <1>4 DEF KPos, NoKept, Root

LEMMA bValueFrame ==
  ASSUME UNCHANGED B!vars
  PROVE UNCHANGED <<bdpc, bobj, bpv, bpi>>
BY DEF B!vars, B!callerV, B!schedV, B!clientV, B!dstate, B!dlocals, B!dwake, B!joinV, B!ghostV

LEMMA bProducerValues ==
  ASSUME B!Producer
  PROVE UNCHANGED <<bdpc, bobj, bpv, bpi>>
BY DEF B!Producer, B!Sched, B!BeginWalk, B!Begin, B!CallerStep, B!EndWalk,
       B!FlushImp, B!FlushReg, B!clientV, B!dstate, B!dlocals

LEMMA bEdgeValues ==
  ASSUME B!BeginRow \/ B!BeginRead \/ B!EndClient
  PROVE /\ UNCHANGED bobj /\ bdpc # "P1237" /\ bdpc' # "P1237"
BY DEF B!BeginRow, B!BeginRead, B!EndClient, B!dstate

\* Dispatch only the statements admitted on the already-ended side.
LEMMA bGapClient ==
  ASSUME SlotsInRange, B!ClientStep,
         bdpc = "start" => bdlab \in {"imp", "reg", "read0"},
         bdpc \in {"D1019", "D1028", "D1040", "T370", "start", "wake"},
         bdpc = "wake" /\ brpc = "done" => NoKept
  PROVE /\ bdpc' # "P1237"
        /\ \A k \in kept : bobj'[F(k)] = bobj[F(k)]
<1>1. CASE bdpc = "start"
  <2>1. B!E3745 \/ B!D!T325 BY Inst, <1>1, B!ClientBy
  <2>. QED BY <2>1 DEF B!E3745, B!D!T325
<1>2. CASE bdpc \in {"D1019", "D1028", "D1040", "T370"}
  <2>1. B!D!D1019 \/ B!D!D1028 \/ B!D!D1040 \/ B!D!T370 BY Inst, <1>2, B!ClientBy
  <2>. QED BY <2>1 DEF B!D!D1019, B!D!D1028, B!D!D1040, B!D!T370, B!D!client, B!D!locals
<1>3. CASE bdpc = "wake" /\ brpc # "done"
  <2>1. B!D!WakeStep BY Inst, <1>3, B!ClientBy
  <2>. QED BY <1>3, <2>1 DEF B!D!WakeStep
<1>4. CASE bdpc = "wake" /\ brpc = "done"
  <2>1. B!WakeRet /\ NoKept BY Inst, <1>4, B!ClientBy
  <2>2. bdpc' = "ret" BY <2>1 DEF B!WakeRet
  <2>3. \A k \in kept : F(k) \in B!A!Slots BY DEF SlotsInRange, B!A!Slots, B!A!FSlots, F
  <2>4. \A k \in kept : ~\E j \in DOMAIN bwl : bwl[j].h = B!Root /\ bwl[j].s = F(k)
    BY <2>1, Facts DEF NoKept, Root, F
  <2>. QED BY <2>1, <2>2, <2>3, <2>4 DEF B!WakeRet

<1>. QED BY <1>1, <1>2, <1>3, <1>4

LEMMA sValueFrame ==
  ASSUME UNCHANGED Sm!vars
  PROVE UNCHANGED <<sdpc, sobj, spv, spi>>
BY DEF Sm!vars, Sm!callerV, Sm!schedV, Sm!clientV, Sm!dstate, Sm!dlocals, Sm!dwake, Sm!joinV, Sm!ghostV

LEMMA sProducerValues ==
  ASSUME Sm!Producer
  PROVE UNCHANGED <<sdpc, sobj, spv, spi>>
BY DEF Sm!Producer, Sm!Sched, Sm!BeginWalk, Sm!Begin, Sm!CallerStep, Sm!EndWalk,
       Sm!FlushImp, Sm!FlushReg, Sm!clientV, Sm!dstate, Sm!dlocals

LEMMA sEdgeValues ==
  ASSUME Sm!BeginRow \/ Sm!BeginRead \/ Sm!EndClient
  PROVE /\ UNCHANGED sobj /\ sdpc # "P1237" /\ sdpc' # "P1237"
BY DEF Sm!BeginRow, Sm!BeginRead, Sm!EndClient, Sm!dstate

\* Dispatch only the statements admitted on the already-ended side.
LEMMA sGapClient ==
  ASSUME Sm!ClientStep,
         sdpc = "start" => sdlab \in {"imp", "reg", "read0"},
         sdpc \in {"D1019", "D1028", "D1040", "T370", "start", "wake"},
         sdpc = "wake" => srpc # "done"
  PROVE /\ sdpc' # "P1237"
        /\ \A k \in kept : sobj'[F(pos[k])] = sobj[F(pos[k])]
<1>1. CASE sdpc = "start"
  <2>1. Sm!E3745 \/ Sm!D!T325 BY Inst, <1>1, Sm!ClientBy
  <2>. QED BY <2>1 DEF Sm!E3745, Sm!D!T325
<1>2. CASE sdpc \in {"D1019", "D1028", "D1040", "T370"}
  <2>1. Sm!D!D1019 \/ Sm!D!D1028 \/ Sm!D!D1040 \/ Sm!D!T370 BY Inst, <1>2, Sm!ClientBy
  <2>. QED BY <2>1 DEF Sm!D!D1019, Sm!D!D1028, Sm!D!D1040, Sm!D!T370, Sm!D!client, Sm!D!locals
<1>3. CASE sdpc = "wake" /\ srpc # "done"
  <2>1. Sm!D!WakeStep BY Inst, <1>3, Sm!ClientBy
  <2>. QED BY <1>3, <2>1 DEF Sm!D!WakeStep

<1>. QED BY <1>1, <1>2, <1>3

\* Neither client can move jointly while one is poised at P1237.
LEMMA GapDispatch ==
  ASSUME PInv, bdpc = "P1237" \/ sdpc = "P1237", [PNext]_pv
  PROVE BProd \/ SProd \/ BEdge \/ SEdge \/ BAlone \/ SAlone \/ UNCHANGED pv
BY DEF PInv, FP, PNext, Joint, JOK

LEMMA GapProd ==
  ASSUME BProd \/ SProd \/ UNCHANGED pv
  PROVE UNCHANGED <<bdpc, sdpc, bobj, sobj, bpv, spv, bpi, spi>>
<1>1. CASE BProd BY <1>1, bProducerValues, sValueFrame DEF BProd
<1>2. CASE SProd BY <1>2, sProducerValues, bValueFrame DEF SProd
<1>3. CASE UNCHANGED pv BY <1>3, bValueFrame, sValueFrame DEF pv
<1>. QED BY <1>1, <1>2, <1>3

THEOREM FirstEnd ==
  ASSUME SlotsInRange, PInv, Ready, [PNext]_pv
  PROVE Ready' \/ BgFirst' \/ SmFirst'
<1>1. BProd \/ SProd \/ BAlone \/ SAlone \/ UNCHANGED pv
  BY GapDispatch, bEdgeValues, sEdgeValues DEF Ready, BEdge, SEdge
<1>2. CASE BProd \/ SProd \/ UNCHANGED pv
  BY <1>2, GapProd DEF Ready, PVA
<1>3. CASE BAlone
  <2>1. UNCHANGED <<sdpc, spv>> BY <1>3, sValueFrame DEF BAlone
  <2>2. B!ClientStep BY <1>3 DEF BAlone
  <2>p. bdpc = "P1237" BY DEF Ready
  <2>r. B!RA BY DEF PInv
  <2>3. B!P1237 /\ bafter \in {"D1040", "T370"}
    <3>1. B!P1237 BY Inst, <2>2, <2>p, B!ClientBy
    <3>2. bafter \in {"D1040", "T370"} BY <2>p, <2>r DEF B!RA, B!Parse
    <3>. QED BY <3>1, <3>2
  <2>4. BgEnded' BY <2>1, <2>2, CommitBg DEF Ready, BgEnded, PVA
  <2>5. bdpc' # "P1237" /\ sdpc' = "P1237" BY <2>1, <2>3 DEF B!P1237, Ready
  <2>. QED BY <2>4, <2>5 DEF BgFirst
<1>4. CASE SAlone
  <2>1. UNCHANGED <<bdpc, bpv>> BY <1>4, bValueFrame DEF SAlone
  <2>2. Sm!ClientStep BY <1>4 DEF SAlone
  <2>p. sdpc = "P1237" BY DEF Ready
  <2>r. Sm!RA BY DEF PInv
  <2>3. Sm!P1237 /\ safter \in {"D1040", "T370"}
    <3>1. Sm!P1237 BY Inst, <2>2, <2>p, Sm!ClientBy
    <3>2. safter \in {"D1040", "T370"} BY <2>p, <2>r DEF Sm!RA, Sm!Parse
    <3>. QED BY <3>1, <3>2
  <2>4. SmEnded' BY <2>1, <2>2, CommitSm DEF Ready, SmEnded, PVA
  <2>5. sdpc' # "P1237" /\ bdpc' = "P1237" BY <2>1, <2>3 DEF Sm!P1237, Ready
  <2>. QED BY <2>4, <2>5 DEF SmFirst
<1>. QED BY <1>1, <1>2, <1>3, <1>4

\* Preservation is for every intervening product step, including stutter.
\* The second end establishes VA in its post-state, not forever after.
THEOREM BgFirstStep ==
  ASSUME SlotsInRange, PInv, BgFirst, [PNext]_pv
  PROVE IF SAlone THEN VA' ELSE BgFirst'
<1>1. ~(SEdge) /\ bdpc \notin FP /\ sdpc = "P1237"
  BY sEdgeValues DEF BgFirst, PInv, FP, SEdge
<1>2. BProd \/ SProd \/ BEdge \/ BAlone \/ SAlone \/ UNCHANGED pv BY <1>1, GapDispatch
<1>3. CASE SAlone
  <2>1. UNCHANGED bobj BY <1>3, bValueFrame DEF SAlone
  <2>2. Sm!ClientStep BY <1>3 DEF SAlone
  <2>. QED BY <1>3, <1>1, <2>1, <2>2, CommitSm DEF BgFirst, BgEnded, VA
<1>4. CASE ~SAlone
  <2>1. CASE BProd \/ SProd \/ UNCHANGED pv BY <1>4, <2>1, GapProd DEF BgFirst, BgEnded
  <2>2. CASE BEdge BY <1>4, <2>2, bEdgeValues, sValueFrame DEF BEdge, BgFirst, BgEnded
  <2>3. CASE BAlone
    <3>1. UNCHANGED <<sdpc, spv>> /\ B!ClientStep BY <2>3, sValueFrame DEF BAlone
    <3>2. bdpc \in {"D1019", "D1028", "D1040", "T370", "start", "wake"}
          /\ (bdpc = "start" => bdlab \in {"imp", "reg", "read0"})
          /\ (bdpc = "wake" /\ brpc = "done" => bdrid \notin KI)
      BY <1>1, <2>3 DEF BAlone, BOK, B!RSt, BgFirst
    <3>3. bdpc = "wake" /\ brpc = "done" => NoKept BY <3>2, RemovedWakeSlots
    <3>. QED BY <1>4, <3>1, <3>2, <3>3, bGapClient DEF BgFirst, BgEnded
  <2>. QED BY <1>2, <1>4, <2>1, <2>2, <2>3
<1>. QED BY <1>3, <1>4

THEOREM SmFirstStep ==
  ASSUME SlotsInRange, PInv, SmFirst, [PNext]_pv
  PROVE IF BAlone THEN VA' ELSE SmFirst'
<1>1. ~(BEdge) /\ sdpc \notin FP /\ bdpc = "P1237"
  BY bEdgeValues DEF SmFirst, PInv, FP, BEdge
<1>2. BProd \/ SProd \/ SEdge \/ BAlone \/ SAlone \/ UNCHANGED pv BY <1>1, GapDispatch
<1>3. CASE BAlone
  <2>1. UNCHANGED sobj BY <1>3, sValueFrame DEF BAlone
  <2>2. B!ClientStep BY <1>3 DEF BAlone
  <2>. QED BY <1>3, <1>1, <2>1, <2>2, CommitBg DEF SmFirst, SmEnded, VA
<1>4. CASE ~BAlone
  <2>1. CASE BProd \/ SProd \/ UNCHANGED pv BY <1>4, <2>1, GapProd DEF SmFirst, SmEnded
  <2>2. CASE SEdge BY <1>4, <2>2, sEdgeValues, bValueFrame DEF SEdge, SmFirst, SmEnded
  <2>3. CASE SAlone
    <3>1. UNCHANGED <<bdpc, bpv>> /\ Sm!ClientStep BY <2>3, bValueFrame DEF SAlone
    <3>2. sdpc \in {"D1019", "D1028", "D1040", "T370", "start", "wake"}
          /\ (sdpc = "start" => sdlab \in {"imp", "reg", "read0"})
          /\ (sdpc = "wake" => srpc # "done")
      BY <2>3 DEF SAlone, SOK, Sm!RSt, SmFirst
    <3>. QED BY <1>4, <3>1, <3>2, sGapClient DEF SmFirst, SmEnded
  <2>. QED BY <1>2, <1>4, <2>1, <2>2, <2>3
<1>. QED BY <1>3, <1>4
====
