---- MODULE WireRetryExit ----
EXTENDS WireRetryEntry

USE Inst

ExitBranches == Sm!S!ImpDone \/ Sm!S!RegDone \/ Sm!S!FlushEnd

KeptHead ==
  /\ bimp # <<>> /\ Head(bimp).ref[2] \in KK
  /\ simp # <<>> /\ Head(simp).ref = Head(bimp).ref
  /\ Head(simp).id = sg[Head(bimp).id]

\* Reuse the audited entry and kept-head lemmas. The same head then
\* survives each selected exit action, including a non-closing FlushEnd.
THEOREM KeptAtDetachedEntry ==
  ASSUME Ty, WRelP, bimp # <<>>, Head(bimp).ref[2] \in KK,
         UNCHANGED B!vars, Sm!Sched, Sm!S!EndRetry, ~sdest
  PROVE /\ KeptHead' /\ ~sfd' /\ ~sdest' /\ sph' = "imp" /\ scpc' = "idle"
        /\ UNCHANGED <<WRel, WRelP, IKq, IKp>>
<1>1. simp # <<>> /\ Head(simp).ref = Head(bimp).ref /\ Head(simp).id = sg[Head(bimp).id]
  BY KeptImportHead
<1>2. UNCHANGED bimp BY DEF B!vars, B!callerV
<1>. QED BY <1>1, <1>2, FollowerRetryEntry DEF KeptHead

THEOREM KeptAcrossExit ==
  ASSUME UNCHANGED B!vars, Sm!Sched, ExitBranches
  PROVE UNCHANGED <<bimp, simp, KeptHead, WRel, WRelP, IKq, IKp>>
<1>1. UNCHANGED <<WRel, WRelP, IKq, IKp>> BY EntryTransportFrame
<1>2. UNCHANGED <<bimp, simp>> BY DEF B!vars, B!callerV, Sm!Sched, Sm!callerV
<1>. QED BY ONLY <1>1, <1>2 DEF KeptHead

FollowerPipeGuard ==
  sph # "imp" /\ scpc = "idle" /\ sjob = "none" /\ ~spiped /\ sst # "closed"
FollowerDrainGuard ==
  sph # "imp" /\ scpc = "idle" /\ sjob = "none" /\ spiped /\ ~sdest /\ sst # "closed"

\* The local flow guard and the kept head can coexist. This neither
\* takes a Pipe/Drain action nor requires a paired service arrival.
THEOREM KeptAtLocalFlowGuard ==
  ASSUME KeptHead, UNCHANGED B!vars, Sm!Sched, Sm!S!FlushEnd, ~sdest, ~sfd
  PROVE /\ KeptHead' /\ UNCHANGED <<WRel, WRelP, IKq, IKp>>
        /\ scpc' = "idle" /\ sph' = "idle" /\ sjob' = "none" /\ ~sdest'
        /\ (FollowerPipeGuard' <=> (~spiped /\ sst # "closed"))
        /\ (FollowerDrainGuard' <=> (spiped /\ sst # "closed"))
        /\ (~(FollowerPipeGuard' \/ FollowerDrainGuard') <=> sst = "closed")
<1>1. KeptHead' /\ UNCHANGED <<WRel, WRelP, IKq, IKp>>
  BY KeptAcrossExit DEF ExitBranches
<1>2. scpc' = "idle" BY DEF Sm!Sched, Sm!callerV
<1>3. sph' = "idle" /\ sjob' = "none" /\ ~sdest' /\ UNCHANGED <<sst, spiped>>
  BY DEF Sm!S!FlushEnd
<1>. QED BY ONLY <1>1, <1>2, <1>3 DEF FollowerPipeGuard, FollowerDrainGuard

====
