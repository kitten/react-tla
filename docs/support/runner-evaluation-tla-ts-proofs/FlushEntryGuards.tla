---- MODULE FlushEntryGuards ----
EXTENDS FlightScalarRunWake, TLAPS

\* Before any write, the only live entries are pipe, drain and end of retry.
\* Admission below states the exact state guards (not a temporal ENABLED
\* claim). None reads a producer queue, capacity, client state or value.
PipeGuard == ph # "imp" /\ cpc = "idle" /\ job = "none" /\ ~piped /\ st # "closed"
DrainGuard == ph # "imp" /\ cpc = "idle" /\ job = "none" /\ piped /\ ~dest /\ st # "closed"
RetryGuard == cpc = "idle" /\ job \in {"first", "work"} /\ ph = "retry" /\ batch = {}

THEOREM EntryKinds ==
  ASSUME Sched, FlushStart
  PROVE  S!Pipe \/ S!Drain \/ S!EndRetry
<1>1. ph' = "imp" BY DEF FlushStart
<1>2. CASE S!RunFirst \/ S!RunWorkMic \/ S!RunWorkMac
  BY ONLY <1>1, <1>2 DEF S!RunFirst, S!RunWorkMic, S!RunWorkMac, S!Snapshot
<1>3. CASE S!RunOpen \/ S!RetryRoot
  BY <1>1, <1>3 DEF FlushStart, S!RunOpen, S!RetryRoot
<1>4. CASE S!ImpDone \/ S!RegDone \/ S!FlushEnd
  BY ONLY <1>1, <1>4 DEF S!ImpDone, S!RegDone, S!FlushEnd
<1>5. CASE S!Pipe \/ S!Drain \/ S!EndRetry BY ONLY <1>5
<1>. QED BY <1>2, <1>3, <1>4, <1>5 DEF Sched

\* Exact live action decomposition: the guards plus the updates.
\* Flow entry sets dest and fd; retry entry samples dest without changing it.
PipeUpdates == /\ piped' = TRUE /\ dest' = TRUE /\ job' = "flow"
               /\ ph' = "imp" /\ fd' = TRUE
               /\ UNCHANGED <<st, batch, pinged, firstQ, openQ, wMic, wMac,
                              resQ, rs, rcur, model, mode, resd>>
DrainUpdates == /\ UNCHANGED piped /\ dest' = TRUE /\ job' = "flow"
                /\ ph' = "imp" /\ fd' = TRUE
                /\ UNCHANGED <<st, batch, pinged, firstQ, openQ, wMic, wMac,
                               resQ, rs, rcur, model, mode, resd>>
RetryUpdates == /\ ph' = "imp" /\ fd' = dest
                /\ UNCHANGED <<st, dest, piped, job, batch, pinged, firstQ,
                               openQ, wMic, wMac, resQ, rs, rcur, model, mode, resd>>

THEOREM PipeEntryGuard ==
  ASSUME UNCHANGED callerV
  PROVE  (cpc = "idle" /\ FlushStart /\ S!Pipe) <=> (PipeGuard /\ PipeUpdates)
BY DEF FlushStart, S!Pipe, S!Flow, S!Idle, SI, SR, SS, K, callerV,
       PipeGuard, PipeUpdates

THEOREM DrainEntryGuard ==
  ASSUME UNCHANGED callerV
  PROVE  (cpc = "idle" /\ FlushStart /\ S!Drain) <=> (DrainGuard /\ DrainUpdates)
BY DEF FlushStart, S!Drain, S!Flow, S!Idle, SI, SR, SS, K, callerV,
       DrainGuard, DrainUpdates

THEOREM RetryEntryGuard ==
  ASSUME UNCHANGED callerV
  PROVE  (cpc = "idle" /\ FlushStart /\ S!EndRetry) <=> (RetryGuard /\ RetryUpdates)
BY DEF FlushStart, S!EndRetry, S!InRetry, SI, SR, SS, K, callerV,
       RetryGuard, RetryUpdates

\* Once a live run is in imp, caller-idle is local, not a pair premise.
\* This does not follow in arbitrary related states, or give phase arrival.
ImportCallerIdle == ph = "imp" => cpc = "idle"

THEOREM ImportCallerIdleInit == Init => ImportCallerIdle
BY DEF Init, ImportCallerIdle

THEOREM ImportCallerIdleStep ==
  ASSUME ImportCallerIdle, [Next]_vars
  PROVE  ImportCallerIdle'
<1>1. CASE Sched BY <1>1 DEF Sched, callerV, ImportCallerIdle
<1>2. CASE EndWalk BY <1>2 DEF EndWalk, ImportCallerIdle
<1>3. CASE BeginWalk BY <1>3 DEF BeginWalk, schedV, ImportCallerIdle
<1>4. CASE CallerStep
  <2>1. ph' = ph /\ cpc # "idle" BY <1>4 DEF CallerStep, schedV
  <2>. QED BY <2>1 DEF ImportCallerIdle
<1>5. CASE FlushImp \/ FlushReg
  BY <1>5 DEF FlushImp, FlushReg, ImportCallerIdle
<1>6. CASE Client \/ BeginRead \/ Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<ph, cpc>>
    BY <1>6 DEF Client, BeginRow, ClientStep, EndClient, BeginRead, Finished, vars, schedV, callerV
  <2>. QED BY <2>1 DEF ImportCallerIdle
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6 DEF Next, Producer

THEOREM LiveImportCallerIdle == Spec => []ImportCallerIdle
BY ImportCallerIdleInit, ImportCallerIdleStep, PTL DEF Spec

====
