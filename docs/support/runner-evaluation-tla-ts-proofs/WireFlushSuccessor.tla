---- MODULE WireFlushSuccessor ----
EXTENDS WireFlushFollow

USE Inst

ImpDest(keep) == IF keep THEN sdest ELSE FALSE
ImpPhase(keep) == IF keep THEN sph ELSE "reg"
ImpSkip(keep) == IF keep THEN sskip ELSE {Tail(simp)[k].id : k \in DOMAIN Tail(simp)}
ImpDrain == IF sflowBy = "drain" THEN sdrainW \cup {Head(simp).id} ELSE sdrainW
ImpWire == Append(swire, [tag |-> "imp", json |-> Sm!ImpJ(Head(simp))])
ImpIQ == Append(siq, Sm!ImpRow(Head(simp)))

ImpDequeue ==
  /\ simp' = Tail(simp) /\ spend' = spend - 1
  /\ swire' = ImpWire /\ siq' = ImpIQ /\ UNCHANGED srq

ImpResult(keep) ==
  /\ sdest' = ImpDest(keep) /\ sph' = ImpPhase(keep) /\ sncap' = keep
  /\ swres' = Append(swres, <<"imp", keep>>) /\ sskip' = ImpSkip(keep)
  /\ sdrainW' = ImpDrain

ImpFrame ==
  /\ UNCHANGED <<slab, sin, scpc, srcur, srtoks, srid, srdone, sptask, sdone,
                 sreg, stid, stok, spc, sws, snci, sv, seid, ssid, sname, sret, sa0, sp0>>
  /\ UNCHANGED <<sst, spiped, sjob, sfd, sbatch, spinged, sfirstQ, sopenQ,
                 swMic, swMac, sresQ, srs, smodel, smode, sresd>>
  /\ UNCHANGED <<sdlab, sdpc, Sm!dstate, Sm!dlocals, Sm!dwake, sck, sckc,
                 schead, scraw, sdem0, searly, sseen, sflowBy, sheld>>

\* One real follower write, selected by the result stored in ncap'.
\* The equation does not assume projection, a driver step, or a true latch.
THEOREM FlushImpEquations ==
  ASSUME NEW keep
  PROVE (Sm!FlushImp /\ sncap' = keep)
    <=> (SImportReady /\ keep \in Sm!Results /\ ImpDequeue /\ ImpResult(keep) /\ ImpFrame)
BY DEF Sm!FlushImp, Sm!Write, SImportReady, SImportPhase, ImpDequeue, ImpResult,
       ImpFrame, ImpDest, ImpPhase, ImpSkip, ImpDrain, ImpWire, ImpIQ

\* This value covers every follower variable in Sm!vars. It is independent
\* of any paired projection or assumption about the next driver step.
FlushImpPost(keep) ==
  << <<slab, sin, scpc, srcur, srtoks, srid, srdone, sptask, sdone, sreg, stid, stok,
        spc, sws, snci, spend - 1, Tail(simp), sv, seid, ssid, sname, sret, sa0, sp0>>,
     <<sst, ImpDest(keep), spiped, sjob, ImpPhase(keep), sfd, sbatch, spinged,
       sfirstQ, sopenQ, swMic, swMac, sresQ, srs, smodel, smode, sresd, keep>>,
     <<sdlab, sdpc, Sm!dstate, ImpIQ, srq, Sm!dlocals, Sm!dwake>>,
     <<sck, sckc, schead, ImpWire, scraw, sdem0>>,
     <<ImpSkip(keep), searly, sseen, Append(swres, <<"imp", keep>>), sflowBy, ImpDrain, sheld>> >>

FlushImpSuccessor(keep, post) ==
  SImportReady /\ keep \in Sm!Results /\ post = FlushImpPost(keep)

THEOREM FlushImpSuccessorExists ==
  ASSUME NEW keep, SImportReady, keep \in Sm!Results
  PROVE \E post : FlushImpSuccessor(keep, post)
<1>1. FlushImpSuccessor(keep, FlushImpPost(keep)) BY DEF FlushImpSuccessor
<1>2. WITNESS FlushImpPost(keep)
<1>. QED BY ONLY <1>1

THEOREM FlushImpSuccessorExact ==
  ASSUME NEW keep
  PROVE FlushImpSuccessor(keep, Sm!vars') <=> (Sm!FlushImp /\ sncap' = keep)
<1>1. (ImpDequeue /\ ImpResult(keep) /\ ImpFrame) <=> (Sm!vars' = FlushImpPost(keep))
  BY DEF ImpDequeue, ImpResult, ImpFrame, FlushImpPost, Sm!vars, Sm!callerV,
         Sm!schedV, Sm!clientV, Sm!joinV, Sm!ghostV
<1>. QED BY FlushImpEquations, <1>1 DEF FlushImpSuccessor

\* Projection consumes a real same-result pair. The value witness above
\* does not construct a pair of runs or establish that a write is scheduled.
THEOREM KeptImportSuccessorProjection ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, B!FlushImp,
         Head(bimp).ref[2] \in KK, FlushImpSuccessor(bncap', Sm!vars')
  PROVE /\ WRel' /\ WRelP' /\ IKq' /\ IKp'
        /\ sph' = bph'
        /\ PhL => PhL'
        /\ bncap' = FALSE => sskip' = {sg[x] : x \in bskip' \cap KI}
<1>1. Sm!FlushImp /\ sncap' = bncap' BY FlushImpSuccessorExact
<1>. QED BY <1>1, KeptImportPair

====
