---- MODULE RetryExitStep ----
EXTENDS RetryEntryStep

\* On a detached retry both destination fields are false. The three
\* equations specify every successor field without selecting an arrival.
LOCAL ExitSchedFields ==
  UNCHANGED <<st, dest, piped, batch, pinged, firstQ, openQ, wMic, wMac,
              resQ, rs, model, mode, resd>>

ExitFrame == FlowFrame /\ ExitSchedFields /\ UNCHANGED <<ncap, wres, flowBy, held>>

\* Symbolic action equations, with no Q60 state-space or schedule cutoff.
DetachedExitGuard(p) == cpc = "idle" /\ ph = p /\ ~dest /\ ~fd

THEOREM DetachedEntryGuard ==
  ASSUME Sched, S!EndRetry, ~dest
  PROVE DetachedExitGuard("imp")' /\ UNCHANGED <<st, piped, imp, reg, pend>>
BY RetrySuccessor DEF DetachedExitGuard, RetryGuard, RetryUpdates, FlowFrame, callerV

\* Keep the other scheduler disjuncts opaque. These exit transitions
\* do not start a flush or a flow job. Only the idle transition clears skip.
THEOREM ExitShell ==
  ASSUME cpc = "idle", S!ImpDone \/ S!RegDone \/ S!FlushEnd,
         ph' # ph, ph' \in {"reg", "end", "idle"}, job' # "flow" \/ job' = job
  PROVE Sched <=> (FlowFrame /\ UNCHANGED <<ncap, wres, flowBy, held>>
                   /\ skip' = IF ph' = "idle" THEN {} ELSE skip)
BY DEF Sched, FlowFrame, FlushStart

THEOREM ImpDoneSuccessor ==
  (Sched /\ S!ImpDone /\ ~dest /\ ~fd)
    <=> (DetachedExitGuard("imp") /\ ph' = "reg" /\ ExitFrame
         /\ UNCHANGED <<job, fd, skip>>)
<1>1. CASE FlowFrame /\ cpc = "idle" /\ ~dest /\ ~fd
  <2>1. S!ImpDone <=> (ph = "imp" /\ ph' = "reg" /\ ExitSchedFields /\ UNCHANGED <<job, fd>>)
    BY <1>1 DEF S!ImpDone, ExitSchedFields, SI, SR, SS, K, FlowFrame, callerV
  <2>2. S!ImpDone => (Sched <=> (UNCHANGED <<ncap, wres, flowBy, held, skip>>))
    BY ONLY <1>1, <2>1, ExitShell
  <2>. QED BY <1>1, <2>1, <2>2 DEF DetachedExitGuard, ExitFrame, ExitSchedFields
<1>2. CASE ~(FlowFrame /\ cpc = "idle" /\ ~dest /\ ~fd)
  BY <1>2, SchedFrame DEF DetachedExitGuard, ExitFrame
<1>. QED BY <1>1, <1>2

THEOREM RegDoneSuccessor ==
  (Sched /\ S!RegDone /\ ~dest /\ ~fd)
    <=> (DetachedExitGuard("reg") /\ ph' = "end" /\ ExitFrame
         /\ UNCHANGED <<job, fd, skip>>)
<1>1. CASE FlowFrame /\ cpc = "idle" /\ ~dest /\ ~fd
  <2>1. S!RegDone <=> (ph = "reg" /\ ph' = "end" /\ ExitSchedFields /\ UNCHANGED <<job, fd>>)
    BY <1>1 DEF S!RegDone, ExitSchedFields, SI, SR, SS, K, FlowFrame, callerV
  <2>2. S!RegDone => (Sched <=> (UNCHANGED <<ncap, wres, flowBy, held, skip>>))
    BY ONLY <1>1, <2>1, ExitShell
  <2>. QED BY <1>1, <2>1, <2>2 DEF DetachedExitGuard, ExitFrame, ExitSchedFields
<1>2. CASE ~(FlowFrame /\ cpc = "idle" /\ ~dest /\ ~fd)
  BY <1>2, SchedFrame DEF DetachedExitGuard, ExitFrame
<1>. QED BY <1>1, <1>2

THEOREM FlushEndSuccessor ==
  (Sched /\ S!FlushEnd /\ ~dest /\ ~fd)
    <=> (DetachedExitGuard("end") /\ ph' = "idle" /\ job' = "none"
         /\ fd' = FALSE /\ skip' = {} /\ ExitFrame)
<1>1. CASE FlowFrame /\ cpc = "idle" /\ ~dest /\ ~fd
  <2>1. S!FlushEnd <=> (ph = "end" /\ ph' = "idle" /\ job' = "none" /\ fd' = FALSE /\ ExitSchedFields)
    BY <1>1 DEF S!FlushEnd, ExitSchedFields, SI, SR, SS, K, FlowFrame, callerV
  <2>2. S!FlushEnd => (Sched <=> (UNCHANGED <<ncap, wres, flowBy, held>> /\ skip' = {}))
    BY ONLY <1>1, <2>1, ExitShell
  <2>. QED BY <1>1, <2>1, <2>2 DEF DetachedExitGuard, ExitFrame, ExitSchedFields
<1>2. CASE ~(FlowFrame /\ cpc = "idle" /\ ~dest /\ ~fd)
  BY <1>2, SchedFrame DEF DetachedExitGuard, ExitFrame
<1>. QED BY <1>1, <1>2

\* Each exact successor supplies the next local guard. At idle the only
\* obstruction to both flow choices is the unchanged closed status
\* (for Boolean piped). The individual choices still test piped.
THEOREM AfterImpDone ==
  ASSUME Sched, S!ImpDone, ~dest, ~fd
  PROVE DetachedExitGuard("reg")'
BY ImpDoneSuccessor DEF DetachedExitGuard, ExitFrame, ExitSchedFields, FlowFrame, callerV

THEOREM AfterRegDone ==
  ASSUME Sched, S!RegDone, ~dest, ~fd
  PROVE DetachedExitGuard("end")'
BY RegDoneSuccessor DEF DetachedExitGuard, ExitFrame, ExitSchedFields, FlowFrame, callerV

THEOREM AfterFlushEnd ==
  ASSUME Sched, S!FlushEnd, ~dest, ~fd
  PROVE /\ (PipeGuard' <=> (~piped /\ st # "closed"))
        /\ (DrainGuard' <=> (piped /\ st # "closed"))
        /\ (~(PipeGuard' \/ DrainGuard') <=> st = "closed")
<1>1. /\ ph' = "idle" /\ job' = "none" /\ cpc' = "idle" /\ ~dest'
      /\ UNCHANGED <<st, piped>>
  BY FlushEndSuccessor DEF DetachedExitGuard, ExitFrame, ExitSchedFields, FlowFrame, callerV
<1>. QED BY ONLY <1>1 DEF PipeGuard, DrainGuard

====
