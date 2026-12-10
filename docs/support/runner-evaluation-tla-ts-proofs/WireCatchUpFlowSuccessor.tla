---- MODULE WireCatchUpFlowSuccessor ----
EXTENDS WireCatchUpLaterWitness

USE Inst

FlowSuccessor(post) ==
  /\ post = PairPost(post[2][2], post[2][5])
  /\ post[2][2] = SchedPost(TRUE, TRUE, "flow", "imp", TRUE, TRUE)
  /\ post[2][5] = <<{}, searly, sseen, <<>>, IF spiped THEN "drain" ELSE "pipe",
                    sdrainW, FlowHeld>>

THEOREM FlowSuccessorExists ==
  ASSUME AtFlow
  PROVE \E post : FlowSuccessor(post)
<1>1. FlowSuccessor(FlowPost) BY ONLY DEF FlowSuccessor, FlowPost, PairPost
<1>2. WITNESS FlowPost
<1>. QED BY ONLY <1>1

LEMMA FlowLivePost ==
  ASSUME AtFlow, Selected, Sm!S!Pipe \/ Sm!S!Drain
  PROVE PairState' = FlowPost
<1>1. /\ UNCHANGED B!vars /\ UNCHANGED <<Sm!callerV, Sm!clientV, Sm!joinV>>
      /\ UNCHANGED <<searly, sseen, sdrainW>>
      /\ sncap' = IF Sm!FlushStart THEN TRUE ELSE sncap
      /\ sskip' = IF sph' # sph /\ sph' \in {"imp", "idle"} THEN {} ELSE sskip
      /\ swres' = IF Sm!FlushStart THEN <<>> ELSE swres
      /\ sflowBy' = CASE sjob' = "flow" /\ sjob # "flow" ->
                            IF spiped THEN "drain" ELSE "pipe"
                       [] Sm!FlushStart -> "job" [] OTHER -> sflowBy
      /\ sheld' = IF sjob' = "flow" /\ sjob # "flow" /\ spiped
                  THEN sdpc = "idle" /\ scs[Sm!Root] = "blocked" /\ sfn[Sm!Root]
                  ELSE sheld
  BY DEF Selected, Sm!Sched
<1>2. spiped \in BOOLEAN /\ sph # "imp"
  BY DEF AtFlow, Carry, FollowerPipeGuard, FollowerDrainGuard
<1>3. Sm!S!Pipe \/ Sm!S!Drain OBVIOUS
<1>4. /\ sjob = "none" /\ sjob' = "flow" /\ sph' = "imp"
      /\ sdest' = TRUE /\ spiped' = TRUE /\ sfd' = TRUE
      /\ UNCHANGED <<sst, sbatch, spinged, sfirstQ, sopenQ, swMic,
                     swMac, sresQ, srs, smodel, smode, sresd>>
  BY ONLY <1>2, <1>3 DEF Sm!S!Pipe, Sm!S!Drain, Sm!S!Idle, Sm!S!Flow
<1>5. Sm!schedV' = SchedPost(TRUE, TRUE, "flow", "imp", TRUE, TRUE)
  BY ONLY <1>1, <1>2, <1>4 DEF SchedPost, Sm!schedV, Sm!FlushStart
<1>6. Sm!ghostV' = <<{}, searly, sseen, <<>>, IF spiped THEN "drain" ELSE "pipe",
                    sdrainW, FlowHeld>>
  BY ONLY <1>1, <1>2, <1>4 DEF Sm!ghostV, Sm!FlushStart, FlowHeld
<1>. QED BY ONLY <1>1, <1>5, <1>6 DEF PairState, FlowPost, PairPost, Sm!vars

\* AtFlow asserts the explicit Pipe/Drain guards match the current piped bit.
THEOREM FlowSuccessorExact ==
  ASSUME AtFlow
  PROVE FlowSuccessor(PairState') <=>
        (Selected /\ IF spiped THEN Sm!S!Drain ELSE Sm!S!Pipe)
<1>1. FlowSuccessor(PairState') <=> PairState' = FlowPost
  BY ONLY DEF FlowSuccessor, FlowPost, PairPost
<1>2. AtFlow OBVIOUS
<1>. QED BY ONLY <1>1, <1>2, FlowLivePost, FlowAssignment

THEOREM FlowSuccessorEndpoint ==
  ASSUME AtFlow, FlowSuccessor(PairState')
  PROVE /\ Carry' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
        /\ SImportReady' /\ FALSE \in Sm!Results' /\ TRUE \in Sm!Results'
<1>1. FlowSuccessor(PairState') OBVIOUS
<1>2. PairState' = FlowPost BY ONLY <1>1 DEF FlowSuccessor, FlowPost, PairPost
<1>3. AtFlow OBVIOUS
<1>. QED BY ONLY <1>2, <1>3, FlowAssignmentEndpoint

====
