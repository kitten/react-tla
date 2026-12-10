---- MODULE WireCatchUpSuccessor ----
EXTENDS WireCatchUpWitness

USE Inst

\* Equations on a complete post-state value, with no action operators.
\* The transfer below is exact for the selected live ImpDone edge at
\* Detached("imp"). Existence of this value is not a checked ENABLED.
ImpDoneSuccessor(post) ==
  /\ post = PairPost(post[2][2], post[2][5])
  /\ post[2][2] = <<sst, sdest, spiped, sjob, "reg", sfd, sbatch, spinged,
                    sfirstQ, sopenQ, swMic, swMac, sresQ, srs, smodel, smode,
                    sresd, sncap>>
  /\ post[2][5] = Sm!ghostV

THEOREM ImpDoneSuccessorExists ==
  ASSUME Detached("imp")
  PROVE \E post : ImpDoneSuccessor(post)
<1>1. ImpDoneSuccessor(ImpDonePost)
  BY ONLY DEF ImpDoneSuccessor, ImpDonePost, ExitPost, PairPost, SchedPost, Sm!ghostV
<1>2. WITNESS ImpDonePost
<1>. QED BY ONLY <1>1

LEMMA ImpDoneLivePost ==
  ASSUME Selected, Sm!S!ImpDone
  PROVE PairState' = ImpDonePost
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
<1>2. sph' = "reg" /\ UNCHANGED <<sst, sdest, spiped, sjob, sfd, sbatch,
        spinged, sfirstQ, sopenQ, swMic, swMac, sresQ, srs, smodel, smode, sresd>>
  BY DEF Sm!S!ImpDone
<1>3. Sm!schedV' = SchedPost(sdest, spiped, sjob, "reg", sfd, sncap)
  BY ONLY <1>1, <1>2 DEF SchedPost, Sm!schedV, Sm!FlushStart
<1>4. UNCHANGED Sm!ghostV
  BY ONLY <1>1, <1>2 DEF Sm!ghostV, Sm!FlushStart
<1>. QED BY ONLY <1>1, <1>3, <1>4 DEF PairState, ImpDonePost, ExitPost, PairPost, Sm!vars, Sm!ghostV

THEOREM ImpDoneSuccessorExact ==
  ASSUME Detached("imp")
  PROVE ImpDoneSuccessor(PairState') <=> (Selected /\ Sm!S!ImpDone)
<1>1. ImpDoneSuccessor(PairState') <=> (PairState' = ImpDonePost)
  BY ONLY DEF ImpDoneSuccessor, ImpDonePost, ExitPost, PairPost, SchedPost, Sm!ghostV
<1>2. Detached("imp") OBVIOUS
<1>. QED BY ONLY <1>1, <1>2, ImpDoneLivePost, ImpDoneAssignment

====
