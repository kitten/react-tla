---- MODULE TraceEffects ----
EXTENDS Effects, EffectsObservation
VARIABLES cursor

TraceInit == Init /\ cursor = 0

Observe(step) ==
  CASE step.op = "arrange" ->
         /\ arrange(step.k0, step.k1, step.k2)
         /\ cursor' = cursor + 1
    [] step.op = "mount" ->
         /\ mount(step.d0, step.d1, step.d2)
         /\ l0' = step.e0 /\ l1' = step.e1 /\ l2' = step.e2
         /\ l3' = step.e3 /\ l4' = step.e4 /\ l5' = step.e5
         /\ cursor' = cursor + 1
    [] step.op = "update" ->
         /\ update(step.d0, step.d1, step.d2)
         /\ l0' = step.e0 /\ l1' = step.e1 /\ l2' = step.e2
         /\ l3' = step.e3 /\ l4' = step.e4 /\ l5' = step.e5
         /\ cursor' = cursor + 1
    [] step.op = "unmount" ->
         /\ unmount
         /\ l0' = step.e0 /\ l1' = step.e1 /\ l2' = step.e2
         /\ l3' = step.e3 /\ l4' = step.e4 /\ l5' = step.e5
         /\ cursor' = cursor + 1
    [] step.op = "passive" ->
         /\ passive
         /\ p0' = step.e0 /\ p1' = step.e1 /\ p2' = step.e2
         /\ p3' = step.e3 /\ p4' = step.e4 /\ p5' = step.e5
         /\ cursor' = cursor + 1

TraceNext ==
  IF cursor = Goal THEN UNCHANGED <<vars, cursor>>
  ELSE Observe(Steps[cursor + 1])

\* @ref LLP 0016#b6 @source DERIVED
WellTyped ==
  \A i \in DOMAIN Steps :
    /\ Steps[i].op \in {"arrange", "mount", "update", "unmount", "passive"}
    /\ Steps[i].k0 \in {"none", "layout", "passive"}
    /\ Steps[i].k1 \in {"none", "layout", "passive"}
    /\ Steps[i].k2 \in {"none", "layout", "passive"}
    /\ Steps[i].d0 \in 0..2
    /\ Steps[i].d1 \in 0..2
    /\ Steps[i].d2 \in 0..2
    /\ Steps[i].e0 \in 0..6
    /\ Steps[i].e1 \in 0..6
    /\ Steps[i].e2 \in 0..6
    /\ Steps[i].e3 \in 0..6
    /\ Steps[i].e4 \in 0..6
    /\ Steps[i].e5 \in 0..6

\* @ref LLP 0016#b6 @source DERIVED
NeverAccepted == cursor < Goal
====
