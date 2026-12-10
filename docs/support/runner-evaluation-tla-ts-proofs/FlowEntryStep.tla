---- MODULE FlowEntryStep ----
EXTENDS FlushEntryGuards

\* Single-run action equations. No driver variables, projection or
\* reachable-state assumptions are needed to characterize the successor.
FlowFrame == UNCHANGED <<callerV, clientV, joinV, early, seen, drainW>>
FlowReset ==
  /\ ncap' = TRUE /\ skip' = {} /\ wres' = <<>>
  /\ flowBy' = IF piped THEN "drain" ELSE "pipe"
  /\ held' = IF piped THEN dpc = "idle" /\ cs[Root] = "blocked" /\ fn[Root] ELSE held

\* Keep Sched's action disjunction opaque. Only the outer frame and
\* conditional writes are needed in either direction.
THEOREM FlowShell ==
  ASSUME cpc = "idle", FlushStart, job = "none", job' = "flow",
         S!Pipe \/ S!Drain
  PROVE Sched <=> (FlowFrame /\ FlowReset)
BY DEF Sched, FlowFrame, FlowReset, FlushStart

THEOREM SchedFrame == Sched => cpc = "idle" /\ FlowFrame
BY DEF Sched, FlowFrame

THEOREM PipeSuccessor ==
  (Sched /\ S!Pipe /\ FlushStart)
    <=> (PipeGuard /\ PipeUpdates /\ FlowFrame /\ FlowReset)
<1>1. CASE FlowFrame
  <2>1. (cpc = "idle" /\ FlushStart /\ S!Pipe) <=> (PipeGuard /\ PipeUpdates)
    BY <1>1, PipeEntryGuard DEF FlowFrame
  <2>2. PipeGuard /\ PipeUpdates => job = "none" /\ job' = "flow"
    BY DEF PipeGuard, PipeUpdates
  <2>3. PipeGuard /\ PipeUpdates => (Sched <=> FlowFrame /\ FlowReset)
    BY ONLY <2>1, <2>2, FlowShell
  <2>. QED BY <1>1, <2>1, <2>3, SchedFrame
<1>2. CASE ~FlowFrame BY <1>2, SchedFrame
<1>. QED BY <1>1, <1>2

THEOREM DrainSuccessor ==
  (Sched /\ S!Drain /\ FlushStart)
    <=> (DrainGuard /\ DrainUpdates /\ FlowFrame /\ FlowReset)
<1>1. CASE FlowFrame
  <2>1. (cpc = "idle" /\ FlushStart /\ S!Drain) <=> (DrainGuard /\ DrainUpdates)
    BY <1>1, DrainEntryGuard DEF FlowFrame
  <2>2. DrainGuard /\ DrainUpdates => job = "none" /\ job' = "flow"
    BY DEF DrainGuard, DrainUpdates
  <2>3. DrainGuard /\ DrainUpdates => (Sched <=> FlowFrame /\ FlowReset)
    BY ONLY <2>1, <2>2, FlowShell
  <2>. QED BY <1>1, <2>1, <2>3, SchedFrame
<1>2. CASE ~FlowFrame BY <1>2, SchedFrame
<1>. QED BY <1>1, <1>2

====
