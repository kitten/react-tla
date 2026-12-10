---- MODULE WireRetryEntry ----
EXTENDS WireFlushEntry

USE Inst

\* Project the follower's actual retry entry while the driver stutters.
\* No assumption relates the two jobs or the two destinations.
THEOREM FollowerRetryEntry ==
  ASSUME UNCHANGED B!vars, Sm!Sched, Sm!S!EndRetry
  PROVE  /\ UNCHANGED <<WRel, WRelP, IKq, IKp>>
         /\ scpc' = "idle" /\ sph' = "imp" /\ sncap' = TRUE /\ simp' = simp
         /\ sfd' = sdest /\ sdest' = sdest /\ sjob' = sjob
<1>1. UNCHANGED <<WRel, WRelP, IKq, IKp>> BY EntryTransportFrame
<1>2. sph = "retry" /\ sph' = "imp" /\ sfd' = sdest /\ sdest' = sdest /\ sjob' = sjob
  BY DEF Sm!S!EndRetry, Sm!S!InRetry
<1>3. scpc' = "idle" /\ sncap' = TRUE /\ simp' = simp
  BY <1>2 DEF Sm!Sched, Sm!FlushStart, Sm!callerV
<1>. QED BY <1>1, <1>2, <1>3

\* Readiness is the state guard for FlushImp, not an ENABLED or progress
\* claim. Both results are available at the reset latch, but neither
\* result admits a write if the local destination is absent.
THEOREM ReadyAfterFollowerRetry ==
  ASSUME Ty, WRelP, bimp # <<>>, Head(bimp).ref[2] \in KK,
         UNCHANGED B!vars, Sm!Sched, Sm!S!EndRetry
  PROVE  /\ SImportReady' <=> sdest
         /\ (SImportReady' /\ FALSE \in Sm!Results') <=> sdest
         /\ (SImportReady' /\ TRUE \in Sm!Results') <=> sdest
<1>1. scpc' = "idle" /\ sph' = "imp" /\ sncap' = TRUE /\ simp' = simp /\ sfd' = sdest
  BY FollowerRetryEntry
<1>2. simp # <<>> BY KeptImportHead
<1>. QED BY ONLY <1>1, <1>2 DEF SImportReady, SImportPhase, Sm!Results

\* A detached retry leaves an idle caller in imp with fd false. The
\* ImpDone branch can leave imp without writing, even with imports left.
THEOREM DetachedRetry ==
  ASSUME UNCHANGED B!vars, Sm!Sched, Sm!S!EndRetry, ~sdest
  PROVE  /\ ~SImportReady'
         /\ (scpc = "idle" /\ sph = "imp" /\ (Sm!SI = 0 \/ ~sfd))'
<1>1. scpc' = "idle" /\ sph' = "imp" /\ ~sfd' BY FollowerRetryEntry
<1>. QED BY ONLY <1>1 DEF SImportReady, SImportPhase

====
