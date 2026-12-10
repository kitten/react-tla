---- MODULE WireCatchUpExitSuccessor ----
EXTENDS WireCatchUpLaterWitness

USE Inst

\* Complete candidate values, including the unchanged driver.
RegDoneSuccessor(post) ==
  /\ post = PairPost(post[2][2], post[2][5])
  /\ post[2][2] = SchedPost(sdest, spiped, sjob, "end", sfd, sncap)
  /\ post[2][5] = Sm!ghostV

FlushEndSuccessor(post) ==
  /\ post = PairPost(post[2][2], post[2][5])
  /\ post[2][2] = SchedPost(sdest, spiped, "none", "idle", FALSE, sncap)
  /\ post[2][5] = <<{}, searly, sseen, swres, sflowBy, sdrainW, sheld>>

THEOREM RegDoneSuccessorExists ==
  ASSUME Detached("reg")
  PROVE \E post : RegDoneSuccessor(post)
<1>1. RegDoneSuccessor(RegDonePost)
  BY ONLY DEF RegDoneSuccessor, RegDonePost, ExitPost, PairPost, Sm!ghostV
<1>2. WITNESS RegDonePost
<1>. QED BY ONLY <1>1

THEOREM FlushEndSuccessorExists ==
  ASSUME Detached("end")
  PROVE \E post : FlushEndSuccessor(post)
<1>1. FlushEndSuccessor(FlushEndPost)
  BY ONLY DEF FlushEndSuccessor, FlushEndPost, ExitPost, PairPost
<1>2. WITNESS FlushEndPost
<1>. QED BY ONLY <1>1

LEMMA ExitLivePost ==
  ASSUME Selected,
         (Detached("reg") /\ Sm!S!RegDone) \/ (Detached("end") /\ Sm!S!FlushEnd)
  PROVE PairState' = IF sph = "reg" THEN RegDonePost ELSE FlushEndPost
<1>1. /\ (sph = "reg" /\ Sm!S!RegDone) \/ (sph = "end" /\ Sm!S!FlushEnd)
      /\ ~sdest
  BY DEF Detached
<1>2. /\ UNCHANGED B!vars /\ UNCHANGED <<Sm!callerV, Sm!clientV, Sm!joinV>>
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
<1>3. /\ sph' = IF sph = "reg" THEN "end" ELSE "idle"
      /\ sjob' = IF sph = "reg" THEN sjob ELSE "none"
      /\ sfd' = IF sph = "reg" THEN sfd ELSE FALSE
      /\ UNCHANGED <<sst, sdest, spiped, sbatch, spinged, sfirstQ, sopenQ, swMic,
                     swMac, sresQ, srs, smodel, smode, sresd>>
  BY ONLY <1>1 DEF Sm!S!RegDone, Sm!S!FlushEnd
<1>4. Sm!schedV' = IF sph = "reg"
         THEN SchedPost(sdest, spiped, sjob, "end", sfd, sncap)
         ELSE SchedPost(sdest, spiped, "none", "idle", FALSE, sncap)
  BY ONLY <1>2, <1>3 DEF SchedPost, Sm!schedV, Sm!FlushStart
<1>5. Sm!ghostV' = <<IF sph = "reg" THEN sskip ELSE {}, searly, sseen,
                    swres, sflowBy, sdrainW, sheld>>
  BY ONLY <1>1, <1>2, <1>3 DEF Sm!ghostV, Sm!FlushStart
<1>. QED BY ONLY <1>2, <1>4, <1>5 DEF PairState, RegDonePost, FlushEndPost,
                                      ExitPost, PairPost, Sm!vars

\* Detached excludes flush writes (~sfd) and the closing FlushEnd (~sdest).
THEOREM RegDoneSuccessorExact ==
  ASSUME Detached("reg")
  PROVE RegDoneSuccessor(PairState') <=> (Selected /\ Sm!S!RegDone)
<1>1. RegDoneSuccessor(PairState') <=> PairState' = RegDonePost
  BY ONLY DEF RegDoneSuccessor, RegDonePost, ExitPost, PairPost, Sm!ghostV
<1>2. sph = "reg" BY DEF Detached
<1>3. Detached("reg") OBVIOUS
<1>. QED BY ONLY <1>1, <1>2, <1>3, ExitLivePost, LaterExitAssignment

THEOREM FlushEndSuccessorExact ==
  ASSUME Detached("end")
  PROVE FlushEndSuccessor(PairState') <=> (Selected /\ Sm!S!FlushEnd)
<1>1. FlushEndSuccessor(PairState') <=> PairState' = FlushEndPost
  BY ONLY DEF FlushEndSuccessor, FlushEndPost, ExitPost, PairPost
<1>2. sph = "end" BY DEF Detached
<1>3. Detached("end") OBVIOUS
<1>. QED BY ONLY <1>1, <1>2, <1>3, ExitLivePost, LaterExitAssignment

THEOREM RegDoneSuccessorEndpoint ==
  ASSUME Detached("reg"), RegDoneSuccessor(PairState')
  PROVE Detached("end")' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
<1>1. RegDoneSuccessor(PairState') OBVIOUS
<1>2. PairState' = RegDonePost
  BY ONLY <1>1 DEF RegDoneSuccessor, RegDonePost, ExitPost, PairPost, Sm!ghostV
<1>3. Detached("reg") OBVIOUS
<1>. QED BY ONLY <1>2, <1>3, RegDoneAssignmentEndpoint

THEOREM FlushEndSuccessorEndpoint ==
  ASSUME Detached("end"), FlushEndSuccessor(PairState')
  PROVE AtFlow' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
<1>1. FlushEndSuccessor(PairState') OBVIOUS
<1>2. PairState' = FlushEndPost
  BY ONLY <1>1 DEF FlushEndSuccessor, FlushEndPost, ExitPost, PairPost
<1>3. Detached("end") OBVIOUS
<1>. QED BY ONLY <1>2, <1>3, FlushEndAssignmentEndpoint

====
