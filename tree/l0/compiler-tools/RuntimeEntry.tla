---- MODULE RuntimeEntry ----
EXTENDS Naturals, Sequences
VARIABLES dev, server, step, exports, root, bundle, failure
vars == <<dev, server, step, exports, root, bundle, failure>>
Init ==
  /\ dev \in BOOLEAN /\ server \in BOOLEAN /\ step = 0
  /\ exports = <<>> /\ root = FALSE /\ bundle = "" /\ failure = ""
Load ==
  /\ step = 0 /\ step' = 1 /\ exports' = <<"c">> /\ root' = ~server
  /\ bundle' = IF dev THEN "development" ELSE "production"
  /\ UNCHANGED <<dev, server, failure>>
Outside ==
  /\ step = 1 /\ step' = 2
  /\ failure' = IF server THEN "H" ELSE "useMemoCache"
  /\ UNCHANGED <<dev, server, exports, root, bundle>>
Spec == Init /\ [][Load \/ Outside]_vars
\* @ref LLP 0440#b3
PackageCondition ==
  /\ (step > 0 => exports = <<"c">> /\ root # server /\ bundle = IF dev THEN "development" ELSE "production")
  /\ (step = 2 => failure = IF root THEN "useMemoCache" ELSE "H")
====
