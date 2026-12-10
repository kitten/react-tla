---- MODULE WireCatchUpLaterWitness ----
EXTENDS WireCatchUpWitness

USE Inst

RegDonePost == ExitPost("end", sjob, sfd, sskip)
FlushEndPost == ExitPost("idle", "none", FALSE, {})
FlowHeld == IF spiped THEN sdpc = "idle" /\ scs[Sm!Root] = "blocked" /\ sfn[Sm!Root] ELSE sheld
FlowPost == PairPost(SchedPost(TRUE, TRUE, "flow", "imp", TRUE, TRUE),
              <<{}, searly, sseen, <<>>, IF spiped THEN "drain" ELSE "pipe", sdrainW, FlowHeld>>)

THEOREM PairParts ==
  ASSUME NEW s, NEW g, PairState' = PairPost(s, g)
  PROVE UNCHANGED B!vars /\ UNCHANGED <<Sm!callerV, Sm!clientV, Sm!joinV>>
        /\ Sm!schedV' = s /\ Sm!ghostV' = g
BY DEF PairState, PairPost, Sm!vars

THEOREM CallerScheduleFrame ==
  ASSUME UNCHANGED <<Sm!callerV, Sm!joinV>>
  PROVE UNCHANGED <<Sm!SI, Sm!SR, Sm!SS, Sm!K(srcur, "rcur"),
                    Sm!K(snci, "nci"), Sm!K(spend, "pend")>>
BY DEF Sm!callerV, Sm!joinV, Sm!SI, Sm!SR, Sm!SS, Sm!K

THEOREM LaterExitAssignment ==
  ASSUME (Detached("reg") /\ PairState' = RegDonePost)
         \/ (Detached("end") /\ PairState' = FlushEndPost)
  PROVE /\ Selected
        /\ IF sph = "reg" THEN Sm!S!RegDone ELSE Sm!S!FlushEnd
<1>1. /\ UNCHANGED B!vars /\ UNCHANGED <<Sm!callerV, Sm!clientV, Sm!joinV>>
      /\ Sm!schedV' = IF sph = "reg"
          THEN SchedPost(sdest, spiped, sjob, "end", sfd, sncap)
          ELSE SchedPost(sdest, spiped, "none", "idle", FALSE, sncap)
      /\ Sm!ghostV' = <<IF sph = "reg" THEN sskip ELSE {}, searly, sseen,
                        swres, sflowBy, sdrainW, sheld>>
  BY PairParts DEF Detached, RegDonePost, FlushEndPost, ExitPost
<1>2. scpc = "idle" /\ ~sdest /\ ~sfd /\ sph \in {"reg", "end"}
  BY DEF Detached
<1>3. UNCHANGED <<Sm!SI, Sm!SR, Sm!SS, Sm!K(srcur, "rcur"),
                   Sm!K(snci, "nci"), Sm!K(spend, "pend")>>
  BY ONLY <1>1, CallerScheduleFrame
<1>4. IF sph = "reg" THEN Sm!S!RegDone ELSE Sm!S!FlushEnd
  BY ONLY <1>1, <1>2, <1>3 DEF SchedPost, Sm!schedV, Sm!S!RegDone, Sm!S!FlushEnd
<1>5. /\ sncap' = sncap /\ sph' # "imp" /\ sph' # sph
      /\ (sph' = "idle" <=> sph = "end")
      /\ (sjob' # "flow" \/ sjob' = sjob)
  BY ONLY <1>1, <1>2 DEF SchedPost, Sm!schedV
<1>6. /\ UNCHANGED <<searly, sseen, swres, sflowBy, sdrainW, sheld>>
      /\ sskip' = IF sph = "reg" THEN sskip ELSE {}
  BY ONLY <1>1 DEF Sm!ghostV
<1>7. /\ (Sm!S!RegDone \/ Sm!S!FlushEnd)
      /\ sskip' = IF sph' = "idle" THEN {} ELSE sskip
  BY ONLY <1>2, <1>4, <1>5, <1>6
<1>8. Sm!Sched
  BY ONLY <1>1, <1>2, <1>5, <1>6, <1>7 DEF Sm!Sched, Sm!FlushStart
<1>. QED BY ONLY <1>1, <1>4, <1>8 DEF Selected

THEOREM FlowAssignment ==
  ASSUME AtFlow, PairState' = FlowPost
  PROVE /\ Selected
        /\ IF spiped THEN Sm!S!Drain ELSE Sm!S!Pipe
<1>1. /\ UNCHANGED B!vars /\ UNCHANGED <<Sm!callerV, Sm!clientV, Sm!joinV>>
      /\ Sm!schedV' = SchedPost(TRUE, TRUE, "flow", "imp", TRUE, TRUE)
      /\ Sm!ghostV' = <<{}, searly, sseen, <<>>,
                        IF spiped THEN "drain" ELSE "pipe", sdrainW, FlowHeld>>
  BY PairParts DEF FlowPost
<1>2. /\ spiped \in BOOLEAN /\ scpc = "idle" /\ sjob = "none"
      /\ sph # "imp" /\ sst # "closed" /\ (spiped => ~sdest)
  BY DEF AtFlow, Carry, FollowerPipeGuard, FollowerDrainGuard
<1>3. UNCHANGED <<Sm!SI, Sm!SR, Sm!SS, Sm!K(srcur, "rcur"),
                   Sm!K(snci, "nci"), Sm!K(spend, "pend")>>
  BY ONLY <1>1, CallerScheduleFrame
<1>4. IF spiped THEN Sm!S!Drain ELSE Sm!S!Pipe
  BY ONLY <1>1, <1>2, <1>3 DEF SchedPost, Sm!schedV, Sm!S!Pipe, Sm!S!Drain,
                               Sm!S!Idle, Sm!S!Flow
<1>5. Sm!FlushStart /\ sjob' = "flow" /\ sph' = "imp" /\ sncap' = TRUE
  BY ONLY <1>1, <1>2 DEF Sm!FlushStart, SchedPost, Sm!schedV
<1>6. /\ UNCHANGED <<searly, sseen, sdrainW>>
      /\ sskip' = {} /\ swres' = <<>>
      /\ sflowBy' = IF spiped THEN "drain" ELSE "pipe"
      /\ sheld' = FlowHeld
  BY ONLY <1>1 DEF Sm!ghostV
<1>7. Sm!S!Pipe \/ Sm!S!Drain BY ONLY <1>4
<1>8. Sm!Sched
  BY ONLY <1>1, <1>2, <1>5, <1>6, <1>7 DEF Sm!Sched, FlowHeld, Sm!FlushStart
<1>. QED BY ONLY <1>1, <1>4, <1>8 DEF Selected

THEOREM RegDoneAssignmentEndpoint ==
  ASSUME Detached("reg"), PairState' = RegDonePost
  PROVE Detached("end")' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
BY LaterExitAssignment, CatchUpRegDone DEF Detached

THEOREM FlushEndAssignmentEndpoint ==
  ASSUME Detached("end"), PairState' = FlushEndPost
  PROVE AtFlow' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
BY LaterExitAssignment, CatchUpFlushEnd DEF Detached

THEOREM FlowAssignmentEndpoint ==
  ASSUME AtFlow, PairState' = FlowPost
  PROVE /\ Carry' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
        /\ SImportReady' /\ FALSE \in Sm!Results' /\ TRUE \in Sm!Results'
BY FlowAssignment, CatchUpFlow

====
