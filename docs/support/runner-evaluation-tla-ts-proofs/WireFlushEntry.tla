---- MODULE WireFlushEntry ----
EXTENDS WireFlushFollow

USE Inst

\* A Sched entry needs neither a client move nor a transport change.
THEOREM EntryTransportFrame ==
  ASSUME B!Sched \/ UNCHANGED B!vars, Sm!Sched \/ UNCHANGED Sm!vars
  PROVE  UNCHANGED <<WRel, WRelP, IKq, IKp>>
<1>1. UNCHANGED <<bwire, B!SelI, B!SelR, bimp, breg>>
  BY DEF B!Sched, B!vars, B!callerV, B!clientV, B!joinV, B!SelI, B!SelR
<1>2. UNCHANGED <<swire, Sm!SelI, Sm!SelR, simp, sreg>>
  BY DEF Sm!Sched, Sm!vars, Sm!callerV, Sm!clientV, Sm!joinV, Sm!SelI, Sm!SelR
<1>. QED BY <1>1, <1>2 DEF WRel, WRelP, IKq, IKp

FlowPair == (B!S!Pipe \/ B!S!Drain) /\ (Sm!S!Pipe \/ Sm!S!Drain)
RetryPair == B!S!EndRetry /\ Sm!S!EndRetry

\* Flow gives job and destination alignment by construction. Retry frames
\* the respective jobs and copies the respective request destinations.
\* Neither a shared job nor a shared request destination is needed to
\* enter "imp"; in the retry case matching local fd requires equal dest.
THEOREM EntryPair ==
  ASSUME B!Sched, B!FlushStart, Sm!Sched, Sm!FlushStart, FlowPair \/ RetryPair
  PROVE  /\ UNCHANGED <<WRel, WRelP, IKq, IKp>>
         /\ bph' = "imp" /\ sph' = "imp" /\ bcpc' = "idle" /\ scpc' = "idle"
         /\ bncap' = TRUE /\ sncap' = TRUE
         /\ FlowPair => bfd' /\ sfd' /\ bdest' /\ sdest' /\ bjob' = "flow" /\ sjob' = "flow"
         /\ RetryPair => /\ bfd' = bdest /\ sfd' = sdest
                         /\ (bfd' = sfd' <=> bdest = sdest)
                         /\ (bjob' = sjob' <=> bjob = sjob)
<1>1. UNCHANGED <<WRel, WRelP, IKq, IKp>> BY EntryTransportFrame
<1>2. bph' = "imp" /\ sph' = "imp" /\ bcpc' = "idle" /\ scpc' = "idle"
      /\ bncap' = TRUE /\ sncap' = TRUE
  BY DEF B!Sched, Sm!Sched, B!FlushStart, Sm!FlushStart, B!callerV, Sm!callerV
<1>3. FlowPair => bfd' /\ sfd' /\ bdest' /\ sdest' /\ bjob' = "flow" /\ sjob' = "flow"
  BY DEF FlowPair, B!S!Pipe, Sm!S!Pipe, B!S!Drain, Sm!S!Drain, B!S!Flow, Sm!S!Flow
<1>4. RetryPair => /\ bfd' = bdest /\ sfd' = sdest
                   /\ (bfd' = sfd' <=> bdest = sdest)
                   /\ (bjob' = sjob' <=> bjob = sjob)
  BY DEF RetryPair, B!S!EndRetry, Sm!S!EndRetry
<1>. QED BY <1>1, <1>2, <1>3, <1>4

\* Queue projection supplies the kept head. The scheduler pair supplies
\* caller idle, phase, latch and local fd (retry needs its own live dest).
THEOREM ReadyAfterPairedEntry ==
  ASSUME Ty, WRelP, B!Sched, B!FlushStart, Sm!Sched, Sm!FlushStart,
         FlowPair \/ (RetryPair /\ sdest),
         bimp # <<>>, Head(bimp).ref[2] \in KK
  PROVE  /\ SImportReady'
         /\ FALSE \in Sm!Results' /\ TRUE \in Sm!Results'
<1>1. WRelP' /\ sph' = "imp" /\ scpc' = "idle" /\ sncap' = TRUE /\ sfd'
  BY EntryPair
<1>2. simp # <<>> BY KeptImportHead
<1>3. simp' = simp BY DEF Sm!Sched, Sm!callerV
<1>. QED BY ONLY <1>1, <1>2, <1>3 DEF Sm!Results, SImportReady, SImportPhase

\* The one-run PipeSuccessor and DrainSuccessor equations supply the
\* follower action here. No driver arrival, phase match, or retry premise
\* is needed. This transports the projection and admits both results;
\* it does not execute an import or establish that a flow guard will hold.
THEOREM ReadyAfterFollowerFlow ==
  ASSUME Ty, WRelP, bimp # <<>>, Head(bimp).ref[2] \in KK,
         UNCHANGED B!vars, Sm!Sched, Sm!FlushStart, Sm!S!Pipe \/ Sm!S!Drain
  PROVE  /\ UNCHANGED <<WRel, WRelP, IKq, IKp>>
         /\ SImportReady'
         /\ FALSE \in Sm!Results' /\ TRUE \in Sm!Results'
<1>1. UNCHANGED <<WRel, WRelP, IKq, IKp>> BY EntryTransportFrame
<1>2. scpc' = "idle" /\ sncap' = TRUE /\ sph' = "imp" /\ simp' = simp
  BY DEF Sm!Sched, Sm!FlushStart, Sm!callerV
<1>3. sfd' BY DEF Sm!S!Pipe, Sm!S!Drain, Sm!S!Flow
<1>4. simp # <<>> BY KeptImportHead
<1>. QED BY ONLY <1>1, <1>2, <1>3, <1>4 DEF SImportReady, SImportPhase, Sm!Results

THEOREM InitialTransport ==
  ASSUME B!Init, Sm!Init
  PROVE  WRel /\ WRelP /\ IKq /\ IKp
<1>1. bwire = <<>> /\ B!SelI = <<>> /\ B!SelR = <<>> /\ bimp = <<>> /\ breg = <<>>
  BY DEF B!Init, B!SelI, B!SelR
<1>2. swire = <<>> /\ Sm!SelI = <<>> /\ Sm!SelR = <<>> /\ simp = <<>> /\ sreg = <<>>
  BY DEF Sm!Init, Sm!SelI, Sm!SelR
<1>. QED BY <1>1, <1>2, WW!WREmpty, WQ!WREmpty, WG!WREmpty, WP!WREmpty
            DEF WRel, WRelP, IKq, IKp

\* Pipe can run before the other run takes any step, with no queue or
\* wire change. Thus transport alone cannot force simultaneous entry.
THEOREM PipeAhead ==
  ASSUME Sm!Init, B!Sched, B!S!Pipe, UNCHANGED Sm!vars, WRel, WRelP, IKq, IKp
  PROVE  /\ WRel' /\ WRelP' /\ IKq' /\ IKp'
         /\ bph' = "imp" /\ sph' = "idle"
         /\ bjob' = "flow" /\ sjob' = "none"
         /\ bfd' /\ ~sfd' /\ bdest' /\ ~sdest'
<1>1. UNCHANGED <<WRel, WRelP, IKq, IKp>> BY EntryTransportFrame
<1>2. bph' = "imp" /\ bjob' = "flow" /\ bfd' /\ bdest' BY DEF B!S!Pipe, B!S!Flow
<1>3. sph' = "idle" /\ sjob' = "none" /\ ~sfd' /\ ~sdest'
  BY DEF Sm!Init, Sm!S!Start, Sm!vars, Sm!schedV
<1>. QED BY <1>1, <1>2, <1>3

\* Caller-idle is not a transport fact either: starting a walk does not
\* yet move any row. Unlike pipe, this changes the caller PC.
THEOREM FollowerBeginsWalk ==
  ASSUME Sm!BeginWalk, UNCHANGED B!vars
  PROVE  UNCHANGED <<WRel, WRelP, IKq, IKp>> /\ scpc = "idle" /\ scpc' = "R3668"
<1>1. UNCHANGED <<bwire, B!SelI, B!SelR, bimp, breg>>
  BY DEF B!vars, B!callerV, B!clientV, B!joinV, B!SelI, B!SelR
<1>2. UNCHANGED <<swire, Sm!SelI, Sm!SelR, simp, sreg>>
       /\ scpc = "idle" /\ scpc' = "R3668"
  BY DEF Sm!BeginWalk, Sm!Begin, Sm!clientV, Sm!SelI, Sm!SelR
<1>. QED BY <1>1, <1>2 DEF WRel, WRelP, IKq, IKp

====
