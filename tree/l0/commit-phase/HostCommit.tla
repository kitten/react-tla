---- MODULE HostCommit ----
\* A nonempty script of host commits, optionally observed up to an explicit cut.
EXTENDS CommitPhase, CommitObservation
VARIABLE cursor

HostVars == <<phase, commits, layouts, owed, passive, count, n0, n1, n2, finished, ran, flushes, snapCount, snap0, snap1, snap2, cursor>>
HostInit == Init /\ cursor = 0
Goal == Len(Steps)

Previous == IF cursor = 0 THEN "start" ELSE Steps[cursor]
Follows(step) ==
  CASE step = "prepare" -> Previous \in {"start", "passive"}
    [] step = "snapshot" -> Previous = "prepare"
    [] step = "mutation" -> Previous = "snapshot"
    [] step = "reset" -> Previous = "mutation"
    [] step = "layout" -> Previous = "reset"
    [] step = "passive" -> Previous = "layout"

Apply(step) ==
  CASE step = "prepare" ->
         /\ commits < MaxCommits
         /\ begin(1, "n1", "none", "none", TRUE)
    [] step = "snapshot" ->
         /\ phase = "before-mutation"
         /\ UNCHANGED vars
    [] step = "mutation" -> mutate
    [] step = "reset" ->
         /\ phase = "mutation"
         /\ UNCHANGED vars
    [] step = "layout" -> layout
    [] step = "passive" -> flush

HostNext ==
  IF cursor = Goal THEN UNCHANGED HostVars
  ELSE /\ Follows(Steps[cursor + 1])
       /\ Apply(Steps[cursor + 1])
       /\ cursor' = cursor + 1

WellTyped == \A i \in DOMAIN Steps : Steps[i] \in {"prepare", "snapshot", "mutation", "reset", "layout", "passive"}
NeverAccepted == ~(Goal > 0 /\ cursor = Goal /\ Previous = EndAt)
====
