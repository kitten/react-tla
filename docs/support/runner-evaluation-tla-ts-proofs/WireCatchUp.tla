---- MODULE WireCatchUp ----
EXTENDS WireRetryExit, RootClosePair

USE Inst

\* Five consecutive selected follower actions with driver stutter.
\* The contracts are implications about actual edges, not ENABLED
\* claims or existential witnesses. No Q60 cutoff, fairness, arrival
\* order, or existence of a paired behavior is assumed or derived.
Selected == UNCHANGED B!vars /\ Sm!Sched
DriverHead == bimp # <<>> /\ Head(bimp).ref[2] \in KK
Carry == Ty /\ WRelP /\ KeptHead /\ spiped \in BOOLEAN /\ sst # "closed"
Detached(p) == Carry /\ scpc = "idle" /\ sph = p /\ ~sdest /\ ~sfd
AtFlow ==
  /\ Carry
  /\ (FollowerPipeGuard <=> ~spiped)
  /\ (FollowerDrainGuard <=> spiped)

LEMMA CatchUpFrame ==
  ASSUME Selected
  PROVE UNCHANGED <<Ty, WRel, WRelP, IKq, IKp, bimp, simp, KeptHead>>
<1>1. UNCHANGED <<WRel, WRelP, IKq, IKp>> BY EntryTransportFrame DEF Selected
<1>2. UNCHANGED <<bimp, breg, bwire, biq, brq, bdpc, bdlab, bafter>>
  BY DEF Selected, B!vars, B!callerV, B!clientV, B!joinV, B!dlocals
<1>3. UNCHANGED <<simp, sreg, swire, siq, srq, sdpc, sdlab, safter>>
  BY DEF Selected, Sm!Sched, Sm!callerV, Sm!clientV, Sm!joinV, Sm!dlocals
<1>4. UNCHANGED <<Ty, KeptHead>>
  BY ONLY <1>2, <1>3 DEF Ty, KeptHead, B!Al, B!SelI, B!SelR, Sm!Al, Sm!SelI, Sm!SelR
<1>. QED BY ONLY <1>1, <1>2, <1>3, <1>4

RetryCatchUp ==
  Ty /\ WRelP /\ DriverHead /\ spiped \in BOOLEAN /\ ~sdest /\ Selected /\ Sm!S!EndRetry
  => Detached("imp")' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>

LEMMA StartCatchUp ==
  ASSUME Ty, WRelP, DriverHead, spiped \in BOOLEAN, sst # "closed",
         ~sdest, Selected, Sm!S!EndRetry
  PROVE Detached("imp")' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
<1>1. KeptHead' /\ ~sfd' /\ ~sdest' /\ sph' = "imp" /\ scpc' = "idle"
  BY KeptAtDetachedEntry DEF Selected, DriverHead
<1>2. UNCHANGED <<sst, spiped>> BY DEF Sm!S!EndRetry
<1>. QED BY <1>1, <1>2, CatchUpFrame DEF Detached, Carry, Selected

\* Only the follower live projection SP!Spec and its CP are used.
\* Driver typing and queue projection are premises at the retry edge.
THEOREM LiveStartCatchUp ==
  ASSUME SP!CP
  PROVE SP!Spec => []RetryCatchUp
<1>1. SP!Spec => [](Ty /\ WRelP /\ bimp # <<>> /\ Head(bimp).ref[2] \in KK =>
                       sst # "closed")
  BY FollowerKeptHeadNotClosed
<1>2. (Ty /\ WRelP /\ bimp # <<>> /\ Head(bimp).ref[2] \in KK =>
         sst # "closed") => RetryCatchUp
  BY StartCatchUp DEF RetryCatchUp, DriverHead
<1>. QED BY ONLY <1>1, <1>2, PTL

THEOREM CatchUpImpDone ==
  ASSUME Detached("imp"), Selected, Sm!S!ImpDone
  PROVE Detached("reg")' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
<1>1. scpc' = "idle" /\ sph' = "reg" /\ UNCHANGED <<sdest, sfd, sst, spiped>>
  BY DEF Selected, Sm!Sched, Sm!callerV, Sm!S!ImpDone
<1>. QED BY <1>1, CatchUpFrame DEF Selected, Detached, Carry

THEOREM CatchUpRegDone ==
  ASSUME Detached("reg"), Selected, Sm!S!RegDone
  PROVE Detached("end")' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
<1>1. scpc' = "idle" /\ sph' = "end" /\ UNCHANGED <<sdest, sfd, sst, spiped>>
  BY DEF Selected, Sm!Sched, Sm!callerV, Sm!S!RegDone
<1>. QED BY <1>1, CatchUpFrame DEF Selected, Detached, Carry

THEOREM CatchUpFlushEnd ==
  ASSUME Detached("end"), Selected, Sm!S!FlushEnd
  PROVE AtFlow' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
<1>1. (FollowerPipeGuard' <=> (~spiped /\ sst # "closed"))
      /\ (FollowerDrainGuard' <=> (spiped /\ sst # "closed"))
  BY KeptAtLocalFlowGuard DEF Selected, Detached, Carry
<1>2. UNCHANGED <<sst, spiped>> BY DEF Detached, Sm!S!FlushEnd
<1>. QED BY <1>1, <1>2, CatchUpFrame DEF Selected, Detached, Carry, AtFlow

\* Select the actual Pipe or Drain edge according to the idle guard.
\* Readiness admits both results; no import is executed here.
THEOREM CatchUpFlow ==
  ASSUME AtFlow, Selected, Sm!S!Pipe \/ Sm!S!Drain
  PROVE /\ Carry' /\ UNCHANGED <<WRel, WRelP, IKq, IKp, bimp, simp>>
        /\ (Sm!S!Pipe <=> ~spiped) /\ (Sm!S!Drain <=> spiped)
        /\ SImportReady' /\ FALSE \in Sm!Results' /\ TRUE \in Sm!Results'
<1>1. Sm!FlushStart /\ UNCHANGED sst /\ spiped' = TRUE
      /\ (Sm!S!Pipe <=> ~spiped) /\ (Sm!S!Drain <=> spiped)
  BY DEF AtFlow, Carry, FollowerPipeGuard, FollowerDrainGuard,
         Sm!S!Pipe, Sm!S!Drain, Sm!S!Idle, Sm!S!Flow, Sm!FlushStart
<1>2. SImportReady' /\ FALSE \in Sm!Results' /\ TRUE \in Sm!Results'
  BY <1>1, ReadyAfterFollowerFlow DEF AtFlow, Carry, KeptHead, Selected
<1>. QED BY <1>1, <1>2, CatchUpFrame DEF AtFlow, Carry, Selected

====
