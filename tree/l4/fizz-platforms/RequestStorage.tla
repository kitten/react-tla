---- MODULE RequestStorage ----
EXTENDS Naturals, Sequences
VARIABLES pin, platform, reverse, step, contexts, completed
vars == <<pin,platform,reverse,step,contexts,completed>>
Init ==
  /\ pin \in BOOLEAN /\ platform \in {"flight","node","browser","edge","storedEdge","bun"}
  /\ reverse \in BOOLEAN /\ step = 0 /\ contexts = <<>> /\ completed = <<>>

Next ==
  /\ step < 3
  /\ LET resume == IF (step = 1) = reverse THEN "B" ELSE "A"
         captures == pin /\ platform \in {"flight","node","storedEdge"}
         store == IF captures THEN resume ELSE "driver"
     IN /\ contexts' = IF step = 0 THEN <<"A","B">> ELSE Append(contexts,store)
        /\ completed' = IF step = 0 THEN <<>> ELSE Append(completed,resume)
  /\ step' = step + 1 /\ UNCHANGED <<pin,platform,reverse>>

Spec == Init /\ [][Next]_vars

\* @ref LLP 0422#b1
WakeContext ==
  step = 3 =>
    /\ completed = (IF reverse THEN <<"B","A">> ELSE <<"A","B">>)
    /\ contexts = <<"A","B">> \o
         (IF ~pin \/ platform \in {"browser","edge","bun"} THEN <<"driver","driver">> ELSE completed)
====
