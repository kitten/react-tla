---- MODULE RetryEntryStep ----
EXTENDS FlowEntryStep

RetryReset ==
  /\ ncap' = TRUE /\ skip' = {} /\ wres' = <<>>
  /\ flowBy' = "job" /\ held' = held

\* The chosen EndRetry disjunct already satisfies the inner disjunction.
\* Only the outer scheduler frame and reset remain.
THEOREM RetryShell ==
  ASSUME cpc = "idle", FlushStart, job' = job, S!EndRetry
  PROVE Sched <=> (FlowFrame /\ RetryReset)
BY DEF Sched, FlowFrame, RetryReset, FlushStart

THEOREM RetrySuccessor ==
  (Sched /\ S!EndRetry)
    <=> (RetryGuard /\ RetryUpdates /\ FlowFrame /\ RetryReset)
<1>1. CASE FlowFrame
  <2>1. (cpc = "idle" /\ FlushStart /\ S!EndRetry) <=> (RetryGuard /\ RetryUpdates)
    BY <1>1, RetryEntryGuard DEF FlowFrame
  <2>2. RetryUpdates => job' = job BY DEF RetryUpdates
  <2>3. RetryGuard /\ RetryUpdates => (Sched <=> FlowFrame /\ RetryReset)
    BY ONLY <2>1, <2>2, RetryShell
  <2>4. S!EndRetry => FlushStart
    BY DEF S!EndRetry, S!InRetry, FlushStart
  <2>. QED BY <1>1, <2>1, <2>3, <2>4, SchedFrame
<1>2. CASE ~FlowFrame BY <1>2, SchedFrame
<1>. QED BY <1>1, <1>2

====
