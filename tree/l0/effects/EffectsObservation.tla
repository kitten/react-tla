---- MODULE EffectsObservation ----
EXTENDS Sequences
Steps == <<[op |-> "arrange", k0 |-> "layout", k1 |-> "none", k2 |-> "none", d0 |-> 0, d1 |-> 0, d2 |-> 0, e0 |-> 0, e1 |-> 0, e2 |-> 0, e3 |-> 0, e4 |-> 0, e5 |-> 0], [op |-> "mount", k0 |-> "none", k1 |-> "none", k2 |-> "none", d0 |-> 1, d1 |-> 0, d2 |-> 0, e0 |-> 4, e1 |-> 0, e2 |-> 0, e3 |-> 0, e4 |-> 0, e5 |-> 0], [op |-> "passive", k0 |-> "none", k1 |-> "none", k2 |-> "none", d0 |-> 0, d1 |-> 0, d2 |-> 0, e0 |-> 0, e1 |-> 0, e2 |-> 0, e3 |-> 0, e4 |-> 0, e5 |-> 0]>>
Goal == Len(Steps)
====
