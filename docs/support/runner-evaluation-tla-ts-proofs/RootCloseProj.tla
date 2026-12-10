---- MODULE RootCloseProj ----
EXTENDS WireMatch

\* At a matched boundary, producer projections transport emptiness, not
\* equality of pendingChunks. In particular, the follower's close need
\* not wait for imports deleted from the driver.
\* At caller idle there is no in-progress symbol reservation. This
\* accounting equation is a premise, not a derived live invariant.
\* RootCloseCount!LiveCloseIdleCount derives the driver instance from
\* the live schedule count and root-completion agreement at FlushEnd.
\* Q60: no finite reduction or schedule cutoff is used.
IdleCount(p, done, i, r) == p = (IF done THEN 0 ELSE 1) + Len(i) + Len(r)

\* The follower need not take a step here, be in phase end, or have a
\* destination. Root-task alignment is needed only to turn empty
\* queues into zero pendingChunks, not to rule out a queued kept row.
THEOREM DriverClose ==
  ASSUME Ty, WRelP, B!Sched, B!S!FlushEnd,
         bst # "closed", bst' = "closed",
         IdleCount(bpend, brdone, bimp, breg)
  PROVE /\ brdone /\ bpend' = 0 /\ simp = <<>> /\ sreg = <<>>
        /\ scpc = "idle" /\ IdleCount(spend, srdone, simp, sreg) => (spend = 0 <=> srdone)
<1>1. bcpc = "idle" /\ bpend' = bpend BY DEF B!Sched, B!callerV
<1>2. bpend = 0 BY <1>1 DEF B!S!FlushEnd, B!K
<1>3. /\ WP!WR(bimp, simp) /\ WG!WR(breg, sreg)
      /\ WP!IsSeq(bimp) /\ WP!IsSeq(simp) /\ WG!IsSeq(breg) /\ WG!IsSeq(sreg)
  BY SqIs DEF Ty, WRelP
<1>4. Len(bimp) \in Nat /\ Len(breg) \in Nat BY <1>3, WP!SeqFacts, WG!SeqFacts
<1>5. brdone /\ Len(bimp) = 0 /\ Len(breg) = 0 BY <1>2, <1>4 DEF IdleCount
<1>6. bimp = <<>> /\ breg = <<>> BY <1>3, <1>5, WP!SeqFacts, WG!SeqFacts
<1>7. WP!Idx(bimp) = {} /\ WG!Idx(breg) = {} BY <1>5 DEF WP!Idx, WG!Idx
<1>8. simp = <<>> /\ sreg = <<>> BY <1>3, <1>7, WP!WRNone, WG!WRNone
<1>9. Len(simp) = 0 /\ Len(sreg) = 0 BY <1>8, <1>3, WP!SeqFacts, WG!SeqFacts
<1>. QED BY <1>1, <1>2, <1>5, <1>8, <1>9 DEF IdleCount

====
