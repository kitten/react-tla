---- MODULE RootDeliveryProj ----
EXTENDS RootCloseProj

\* Three separate components. Producer queues are emptied at the
\* audited close boundary. Delivery still includes unread kept entries
\* and at most one active (including returned but not released) row.
BRow == bdpc # "idle" /\ bdlab \in {"imp", "reg"}
SRow == sdpc # "idle" /\ sdlab \in {"imp", "reg"}
BKeptRow == BRow /\ (bdlab = "reg" \/ bdrid \in KI)

\* One-way active-slot coverage, separate from the FIFO relation. This
\* does not follow from WRel: BeginRow removed the active row from it.
ActiveCover ==
  SRow => BRow /\ sdlab = bdlab /\ sdrid = sg[bdrid] /\ BKeptRow

BNoKeptDelivery ==
  /\ \A j \in DOMAIN bwire : ~KeptW(bwire[j])
  /\ ~BKeptRow
SNoDelivery ==
  /\ swire = <<>>
  /\ ~SRow

\* Q60: no finite cutoff for the combined product. WRNone is symbolic
\* in the wire length and the active-slot check is independent of it.
THEOREM EmptyKeptDelivery ==
  ASSUME Ty, WRel, ActiveCover, BNoKeptDelivery
  PROVE SNoDelivery /\ siq = <<>> /\ srq = <<>>
<1>1. /\ WW!IsSeq(bwire) /\ WW!IsSeq(swire)
      /\ DOMAIN bwire = WW!Idx(bwire)
  BY TySel, SqIs, WW!SeqFacts
<1>2. swire = <<>> BY <1>1, WW!WRNone DEF WRel, BNoKeptDelivery, KeptW
<1>3. ~SRow BY DEF ActiveCover, BNoKeptDelivery
<1>4. Sm!SelI = siq /\ Sm!SelR = srq BY <1>3 DEF Sm!SelI, Sm!SelR, SRow
<1>5. /\ Sm!WI!IsSeq(swire) /\ Sm!WG!IsSeq(swire)
      /\ Sm!WI!IsSeq(siq) /\ Sm!WG!IsSeq(srq)
      /\ Sm!WI!WR(swire, siq) /\ Sm!WG!WR(swire, srq)
  BY <1>4, SqIs DEF Ty, Sm!Al, Sm!Sq, Sq
<1>6. Sm!WI!Idx(swire) = {} /\ Sm!WG!Idx(swire) = {}
  BY <1>2, <1>5, Sm!WI!SeqFacts, Sm!WG!SeqFacts DEF Sm!WI!Idx, Sm!WG!Idx
<1>7. Sm!WI!Idx(siq) = {}
  <2>1. PICK f \in [Sm!WI!Idx(siq) -> Sm!WI!Idx(swire)] : Sm!WI!PW(swire, siq, f)
    BY <1>5 DEF Sm!WI!WR
  <2>. QED BY <1>6, <2>1
<1>8. Sm!WG!Idx(srq) = {}
  <2>1. PICK f \in [Sm!WG!Idx(srq) -> Sm!WG!Idx(swire)] : Sm!WG!PW(swire, srq, f)
    BY <1>5 DEF Sm!WG!WR
  <2>. QED BY <1>6, <2>1
<1>9. WP!IsSeq(siq) /\ WP!IsSeq(srq) BY <1>5, SqIs
<1>10. Len(siq) \in Nat /\ Len(srq) \in Nat BY <1>9, WP!SeqFacts
<1>11. Len(siq) = 0 /\ Len(srq) = 0
  BY <1>7, <1>8, <1>10 DEF Sm!WI!Idx, Sm!WG!Idx
<1>12. siq = <<>> /\ srq = <<>> BY <1>9, <1>11, WP!SeqFacts
<1>. QED BY <1>2, <1>3, <1>12 DEF SNoDelivery

\* At an actual driver close the producer side is discharged, but the
\* delivery conclusion still requires BNoKeptDelivery independently.
\* All follower conclusions concern the sampled state, not a step.
THEOREM CloseWithEmptyKeptDelivery ==
  ASSUME Ty, WRelP, WRel, ActiveCover, BNoKeptDelivery,
         B!Sched, B!S!FlushEnd, bst # "closed", bst' = "closed",
         IdleCount(bpend, brdone, bimp, breg)
  PROVE brdone /\ bpend' = 0 /\ simp = <<>> /\ sreg = <<>>
        /\ SNoDelivery /\ siq = <<>> /\ srq = <<>>
BY DriverClose, EmptyKeptDelivery

THEOREM CoverAtPairedEntry ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, B!BeginRow, Sm!BeginRow, KeptW(Head(bwire)),
         Head(bwire).tag \in {"imp", "reg"}
  PROVE BKeptRow' /\ SRow' /\ ActiveCover'
<1>1. bdlab' = Head(bwire).tag BY DEF B!BeginRow
<1>2. /\ sdlab' = bdlab' /\ bdpc' = "start" /\ sdpc' = "start"
      /\ bdlab' = "imp" => bdrid' \in KI /\ sdrid' = sg[bdrid']
      /\ bdlab' = "reg" => sdrid' = sg[bdrid']
  BY BeginRowKept
<1>. QED BY <1>1, <1>2 DEF BRow, SRow, BKeptRow, ActiveCover

THEOREM CoverAtInit ==
  ASSUME B!Init, Sm!Init
  PROVE ActiveCover
BY DEF Sm!Init, SRow, ActiveCover

\* Non-entry moves allow either or both clients to retire. This is an
\* exact condition, not an assumption that the matcher orders releases.
RetirementOrder == (SRow /\ B!EndClient) => Sm!EndClient

THEOREM CoverNonEntry ==
  ASSUME ActiveCover, B!NonEntry, Sm!NonEntry,
         B!CaseP, Sm!CaseP, bafter \in B!AfterS, safter \in Sm!AfterS
  PROVE ActiveCover' <=> RetirementOrder
<1>1. /\ SRow' => SRow /\ UNCHANGED <<sdlab, sdrid>>
      /\ SRow => (SRow' <=> ~Sm!EndClient)
  BY Inst, Sm!NonEntrySlot DEF Sm!RowActive, SRow
<1>2. /\ BRow' => BRow /\ UNCHANGED <<bdlab, bdrid>>
      /\ BRow => (BRow' <=> ~B!EndClient)
  BY Inst, B!NonEntrySlot DEF B!RowActive, BRow
<1>. QED BY <1>1, <1>2 DEF ActiveCover, BKeptRow, RetirementOrder

\* Unpaired driver entry from idle is harmless to slot coverage only
\* because ActiveCover already forbids an outstanding follower row.
THEOREM CoverDriverEntry ==
  ASSUME ActiveCover, B!BeginRow, Sm!NonEntry, Sm!CaseP, safter \in Sm!AfterS
  PROVE ActiveCover'
<1>1. ~BRow BY DEF B!BeginRow, BRow
<1>2. SRow' => SRow BY Inst, Sm!NonEntrySlot DEF Sm!RowActive, SRow
<1>. QED BY <1>1, <1>2 DEF ActiveCover

\* The driver's solo EndClient is the EndClient arm of RootListProj's
\* BEdge. Its guard tests only bdpc = "ret"; it does not test sdpc.
THEOREM DriverRetiresFirst ==
  ASSUME ActiveCover, SRow, B!EndClient, UNCHANGED Sm!vars
  PROVE /\ SRow' /\ ~BKeptRow' /\ ~ActiveCover'
        /\ UNCHANGED <<bwire, swire>>
<1>1. bdpc' = "idle" /\ bwire' = bwire BY DEF B!EndClient, B!joinV
<1>2. UNCHANGED <<sdpc, sdlab, sdrid, swire>>
  BY DEF Sm!vars, Sm!clientV, Sm!dlocals, Sm!joinV
<1>. QED BY <1>1, <1>2 DEF SRow, BRow, BKeptRow, ActiveCover

\* A local debt certificate indexed by the retired driver row. It
\* deliberately does not require the driver to remain idle.
RetirementLag(tag, id) ==
  /\ tag \in {"imp", "reg"} /\ (tag = "reg" \/ id \in KI)
  /\ sdpc = "ret" /\ sdlab = tag /\ sdrid = sg[id]

SoloFollowerEnd == Sm!EndClient /\ UNCHANGED B!vars
RetireFrame == UNCHANGED <<bwire, swire, bobj, sobj, bcval, scval>>

THEOREM DriverCreatesRetirementLag ==
  ASSUME NEW CONSTANT tag, NEW CONSTANT id, tag = bdlab, id = bdrid,
         ActiveCover, SRow, sdpc = "ret", B!EndClient, UNCHANGED Sm!vars
  PROVE /\ RetirementLag(tag, id)' /\ RetireFrame
        /\ ~BRow' /\ ~ActiveCover'
<1>1. RetirementLag(tag, id)
  BY DEF RetirementLag, ActiveCover, SRow, BKeptRow, BRow
<1>2. UNCHANGED <<sdpc, sdlab, sdrid, swire, sobj, scval>>
  BY DEF Sm!vars, Sm!clientV, Sm!dlocals, Sm!joinV, Sm!dstate
<1>3. bdpc' = "idle" /\ UNCHANGED <<bwire, bobj, bcval>>
  BY DEF B!EndClient, B!joinV, B!dstate
<1>. QED BY <1>1, <1>2, <1>3, DriverRetiresFirst DEF BRow, RetireFrame, RetirementLag

\* No driver-side guard or arrival restriction is imposed while the
\* follower slot is framed. This is not an invariant of all PNext.
THEOREM RetirementLagFrame ==
  ASSUME NEW CONSTANT tag, NEW CONSTANT id, RetirementLag(tag, id),
         UNCHANGED <<sdpc, sdlab, sdrid>>
  PROVE RetirementLag(tag, id)'
BY DEF RetirementLag

\* Explicit successor witness. Each reset target occurs once, and all
\* other components stutter. The RHS uses only current-state values
\* and constants, so this witness can be chosen whenever sdpc = "ret".
FollowerEndWitness ==
  /\ <<sdpc', sdlab', sdrid', sown', sprow', scap', spi', spv',
        shcur', safter', sda0', srpc', srsst', sri', swl',
        sokind', soext', swfill', swost', swoval', swrelAt', swrelOK', swnrel'>>
     = <<"idle", "none", 0, 0, <<>>, FALSE, 1, Sm!NoneV,
         FALSE, "none", 0, "idle", "none", 0, <<>>,
         [h \in Sm!D!Ids |-> "obj"], [h \in Sm!D!Ids |-> 0], <<>>,
         [h \in Sm!D!Ids |-> "blocked"], [h \in Sm!D!Ids |-> "null"],
         [h \in Sm!D!Ids |-> 0], [h \in Sm!D!Ids |-> TRUE], [h \in Sm!D!Ids |-> 0]>>
  /\ UNCHANGED <<B!vars, Sm!callerV, Sm!schedV, Sm!dstate,
                 siq, srq, Sm!joinV, Sm!ghostV>>

THEOREM FollowerEndGuard ==
  SoloFollowerEnd <=> sdpc = "ret" /\ FollowerEndWitness
BY DEF SoloFollowerEnd, FollowerEndWitness, Sm!EndClient, Sm!ResetLocals

\* The same driver edge can leave unfinished follower work. It does
\* not produce ret debt, and the follower cannot take EndClient yet.
THEOREM DriverRetiresBeforeFollowerReturn ==
  ASSUME ActiveCover, SRow, sdpc # "ret", B!EndClient, UNCHANGED Sm!vars
  PROVE /\ SRow' /\ ~ActiveCover' /\ sdpc' # "ret" /\ RetireFrame
<1>1. UNCHANGED <<sdpc, swire, sobj, scval>>
  BY DEF Sm!vars, Sm!clientV, Sm!joinV, Sm!dstate
<1>2. UNCHANGED <<bwire, bobj, bcval>>
  BY DEF B!EndClient, B!joinV, B!dstate
<1>. QED BY <1>1, <1>2, DriverRetiresFirst DEF RetireFrame

\* This action is the EndClient arm of RootListProj's SEdge, hence is
\* admitted by PNext without SOK, JOK or any wire premise.
THEOREM FollowerClearsRetirementLag ==
  ASSUME SoloFollowerEnd
  PROVE /\ ~SRow' /\ ActiveCover'
        /\ sdpc' = "idle" /\ sdlab' = "none" /\ sdrid' = 0
        /\ RetireFrame
<1>1. /\ sdpc' = "idle" /\ sdlab' = "none" /\ sdrid' = 0
      /\ UNCHANGED <<swire, sobj, scval>>
  BY DEF SoloFollowerEnd, Sm!EndClient, Sm!joinV, Sm!dstate
<1>2. UNCHANGED <<bwire, bobj, bcval>>
  BY DEF SoloFollowerEnd, B!vars, B!joinV, B!clientV, B!dstate
<1>. QED BY <1>1, <1>2 DEF SRow, ActiveCover, RetireFrame

\* FIFO counts only unread work. The extra slot is a returned row,
\* identified by its retired driver tag and ID, not another wire entry.
SFollowerDebt == Len(swire) + (IF SRow THEN 1 ELSE 0)

DeliveryAccounting(tag, id, lag) ==
  /\ Sq(bwire) /\ Sq(swire) /\ WW!WR(bwire, swire)
  /\ IF lag THEN RetirementLag(tag, id) ELSE ActiveCover

THEOREM AccountDriverRetiresFirst ==
  ASSUME NEW CONSTANT tag, NEW CONSTANT id, tag = bdlab, id = bdrid,
         DeliveryAccounting(tag, id, FALSE), SRow, sdpc = "ret",
         B!EndClient, UNCHANGED Sm!vars
  PROVE /\ DeliveryAccounting(tag, id, TRUE)'
        /\ SFollowerDebt' = Len(swire') + 1
<1>1. RetirementLag(tag, id)' /\ RetireFrame /\ ~BRow'
  BY DriverCreatesRetirementLag DEF DeliveryAccounting
<1>2. UNCHANGED <<bwire, swire>> BY <1>1 DEF RetireFrame
<1>3. DeliveryAccounting(tag, id, TRUE)' BY <1>1, <1>2 DEF DeliveryAccounting
<1>4. SRow' BY <1>1 DEF RetirementLag, SRow
<1>. QED BY <1>3, <1>4 DEF SFollowerDebt

\* Apply at the later sample, with its current wire projection. Later
\* arrivals and even a new driver slot are not ruled out. This proves
\* retirement of a slot, not release of a root value or completion.
\* It is local to the guarded EndClient, not reachability, matcher
\* totality, a Q60 cutoff, source equivalence, or a Q62 result.
THEOREM AccountFollowerRetires ==
  ASSUME NEW CONSTANT tag, NEW CONSTANT id,
         DeliveryAccounting(tag, id, TRUE), SoloFollowerEnd
  PROVE DeliveryAccounting(tag, id, FALSE)'
<1>1. ~SRow' /\ ActiveCover' /\ RetireFrame BY FollowerClearsRetirementLag
<1>2. UNCHANGED <<bwire, swire>> BY <1>1 DEF RetireFrame
<1>. QED BY <1>1, <1>2 DEF DeliveryAccounting

====
