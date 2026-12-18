---- MODULE CommitPair ----
EXTENDS Naturals, Sequences
CONSTANTS Bound, Linked
VARIABLES phase, commits, layouts, owed, passive, tree, finished, published, refValue, window
cv == <<phase, commits, layouts, owed, passive, tree, finished>>
fv == <<published, refValue, window>>
vars == <<cv,fv>>
C == INSTANCE CommitPhaseContract WITH MaxTreeSize <- 1, NodeIds <- {"x"}
F == INSTANCE EffectsRefsContract
Init == C!Init /\ F!Init
Start == commits < Bound /\ (\E nodes \in {<<>>,<<"x">>}, p \in BOOLEAN : C!Begin(nodes,p))
Target == IF tree = <<>> THEN "clear" ELSE "x"
Next == \/ (Start \/ C!Flush) /\ UNCHANGED fv
        \/ IF Linked
           THEN (C!Mutate /\ F!Publish(Target)) \/ (C!Layout /\ F!Finish)
           ELSE ((C!Mutate \/ C!Layout) /\ UNCHANGED fv)
                \/ ((F!Publish(Target) \/ F!Finish) /\ UNCHANGED cv)
Aligned == /\ (phase = "mutation") = (window = "await-layout")
           /\ (phase = "idle" => refValue = Target)
Turns == (commits = Bound /\ phase = "idle" /\ owed = 0) \/ ENABLED Next
Done == commits = Bound /\ phase = "idle" /\ owed = 0
Spec == Init /\ [][Next]_vars
FairSpec == Spec /\ WF_vars(Next)
Drains == <>Done
====
