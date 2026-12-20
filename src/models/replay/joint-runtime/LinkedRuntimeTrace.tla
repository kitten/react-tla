---- MODULE LinkedRuntimeTrace ----
EXTENDS QueueComposition
CONSTANTS Observations, Inspect

\* The pin supplies task turns. Both builds supply the host receipts.
TraceInit == PilotInit /\ policy = "empty" /\ ~early /\ ~form
TraceNext == JointHost /\ UNCHANGED app
WitnessAbsent ==
  ~(Finished /\ CommitClear /\ canceled = {1} /\ visible.applied = 1..Urgent
    /\ (Inspect => turns = Observations[1]) /\ Words = Observations[2])
====
