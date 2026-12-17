---- MODULE LazyLoader ----
EXTENDS Naturals
VARIABLES reject, lazyBrand, step, calls, shown, caught, status
vars == <<reject, lazyBrand, step, calls, shown, caught, status>>
Init ==
  /\ reject \in BOOLEAN /\ lazyBrand = TRUE /\ step = 0
  /\ calls = 0 /\ caught = 0 /\ shown = "none" /\ status = "fresh"
Render ==
  /\ step < 4 /\ step' = step + 1
  /\ calls' = IF status = "fresh" THEN calls + 1 ELSE calls
  /\ status' = CASE status = "fresh" -> "pending"
                 [] step = 2 -> IF reject THEN "rejected" ELSE "resolved"
                 [] OTHER -> status
  /\ shown' = status'
  /\ caught' = IF shown' = "rejected" THEN caught + 1 ELSE caught
  /\ UNCHANGED <<reject,lazyBrand>>
Spec == Init /\ [][Render]_vars
\* @ref LLP 0404#b7
LoadOnce == lazyBrand /\ calls = (IF step = 0 THEN 0 ELSE 1)
\* @ref LLP 0404#b7
Settled ==
  /\ shown = (CASE step = 0 -> "none" [] step < 3 -> "pending"
                [] reject -> "rejected" [] OTHER -> "resolved")
  /\ caught = (IF step > 2 /\ reject THEN step - 2 ELSE 0)
====
