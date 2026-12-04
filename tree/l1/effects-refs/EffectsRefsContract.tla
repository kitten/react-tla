---- MODULE EffectsRefsContract ----
VARIABLES published, refValue, window
vars == <<published, refValue, window>>
Init == published = "clear" /\ refValue = "clear" /\ window = "settled"

\* A publication may be a deletion, a new instance, or stable identity.
Publish(id) ==
  /\ window = "settled"
  /\ published' = id
  /\ refValue' = IF id = published THEN refValue ELSE "clear"
  /\ window' = "await-layout"

Finish ==
  /\ window = "await-layout"
  /\ window' = "settled"
  /\ refValue' = published
  /\ UNCHANGED published

Behavior(step) == Init /\ [][step]_vars
====
