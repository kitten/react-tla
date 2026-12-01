---- MODULE TraceContext ----
EXTENDS Context, ContextObservation
VARIABLES cursor

TraceInit == Init /\ cursor = 0

Observe(step) ==
  CASE step.op = "arrange" ->
         /\ arrange(step.p1, step.p2, step.r0, step.r1, step.r2, step.c0, step.c1, step.c2)
         /\ cursor' = cursor + 1
    [] step.op = "offer" ->
         /\ offer(step.fiber, step.value)
         /\ cursor' = cursor + 1
    [] step.op = "commit" ->
         /\ commit
         /\ reading0' = step.read0
         /\ reading1' = step.read1
         /\ reading2' = step.read2
         /\ revised0' = step.rev0
         /\ revised1' = step.rev1
         /\ revised2' = step.rev2
         /\ cursor' = cursor + 1

TraceNext ==
  IF cursor = Goal THEN UNCHANGED <<vars, cursor>>
  ELSE Observe(Steps[cursor + 1])

\* @ref LLP 0018#b5 @source DERIVED
WellTyped ==
  \A i \in DOMAIN Steps :
    /\ Steps[i].op \in {"arrange", "offer", "commit"}
    /\ Steps[i].p1 \in 0..1
    /\ Steps[i].p2 \in 0..2
    /\ Steps[i].r0 \in {"provider", "consumer", "plain"}
    /\ Steps[i].r1 \in {"provider", "consumer", "plain"}
    /\ Steps[i].r2 \in {"provider", "consumer", "plain"}
    /\ Steps[i].c0 \in {"a", "b"}
    /\ Steps[i].c1 \in {"a", "b"}
    /\ Steps[i].c2 \in {"a", "b"}
    /\ Steps[i].fiber \in 0..2
    /\ Steps[i].value \in 0..2
    /\ Steps[i].read0 \in 0..2
    /\ Steps[i].read1 \in 0..2
    /\ Steps[i].read2 \in 0..2
    /\ Steps[i].rev0 \in BOOLEAN
    /\ Steps[i].rev1 \in BOOLEAN
    /\ Steps[i].rev2 \in BOOLEAN

\* @ref LLP 0018#b5 @source DERIVED
NeverAccepted == cursor < Goal
====
