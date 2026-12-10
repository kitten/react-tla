---- MODULE WireCatchUpWitness ----
EXTENDS WireCatchUp

USE Inst

PairState == <<B!vars, Sm!vars>>

\* Build complete post-state tuples in the order of the live vars.
SchedPost(dest0, piped0, job0, phase0, fd0, cap0) ==
  <<sst, dest0, piped0, job0, phase0, fd0, sbatch, spinged, sfirstQ,
    sopenQ, swMic, swMac, sresQ, srs, smodel, smode, sresd, cap0>>

PairPost(schedule, ghosts) ==
  <<B!vars, <<Sm!callerV, schedule, Sm!clientV, Sm!joinV, ghosts>>>>

ExitPost(phase0, job0, fd0, skip0) ==
  PairPost(SchedPost(sdest, spiped, job0, phase0, fd0, sncap),
           <<skip0, searly, sseen, swres, sflowBy, sdrainW, sheld>>)

ImpDonePost == ExitPost("reg", sjob, sfd, sskip)

\* This is a sufficient assignment for the actual edge, not an ENABLED
\* theorem. No Sched or scheduler branch is assumed.
THEOREM ImpDoneAssignment ==
  ASSUME Detached("imp"), PairState' = ImpDonePost
  PROVE Selected /\ Sm!S!ImpDone
<1>1. UNCHANGED B!vars /\ UNCHANGED <<Sm!callerV, Sm!clientV, Sm!joinV>>
      /\ Sm!schedV' = SchedPost(sdest, spiped, sjob, "reg", sfd, sncap)
      /\ Sm!ghostV' = <<sskip, searly, sseen, swres, sflowBy, sdrainW, sheld>>
  BY DEF PairState, ImpDonePost, ExitPost, PairPost, Sm!vars
<1>2. scpc = "idle" /\ sph = "imp" /\ ~sfd
  BY DEF Detached
<1>3. sph' = "reg" /\ UNCHANGED <<sjob, sst, sdest, spiped, sfd, sbatch,
          spinged, sfirstQ, sopenQ, swMic, swMac, sresQ, srs, smodel, smode,
          sresd, sncap>>
  BY ONLY <1>1 DEF SchedPost, Sm!schedV
<1>4. UNCHANGED <<Sm!SI, Sm!SR, Sm!SS, Sm!K(srcur, "rcur"),
                   Sm!K(snci, "nci"), Sm!K(spend, "pend")>>
  BY ONLY <1>1, <1>2 DEF Sm!callerV, Sm!SI, Sm!SR, Sm!SS, Sm!K
<1>5. Sm!S!ImpDone
  BY ONLY <1>2, <1>3, <1>4 DEF Sm!S!ImpDone
<1>6. UNCHANGED Sm!ghostV
  BY ONLY <1>1 DEF Sm!ghostV
<1>7. Sm!Sched
  BY ONLY <1>1, <1>2, <1>3, <1>5, <1>6 DEF Sm!ghostV, Sm!Sched, Sm!FlushStart
<1>. QED BY ONLY <1>1, <1>5, <1>7 DEF Selected

THEOREM ImpDoneAssignmentEndpoint ==
  ASSUME Detached("imp"), PairState' = ImpDonePost
  PROVE Detached("reg")' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
BY ImpDoneAssignment, CatchUpImpDone

====
