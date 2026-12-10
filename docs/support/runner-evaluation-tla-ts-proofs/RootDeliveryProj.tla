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

====
