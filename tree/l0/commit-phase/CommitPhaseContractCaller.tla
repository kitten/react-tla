---- MODULE CommitPhaseContractCaller ----
EXTENDS CommitPhaseContractChecked

\* @ref LLP 0015#b5 @source DERIVED
CallerTreeAccepted ==
  (phase = "idle" /\ owed = 0) =>
    /\ LET ids == <<"n1", "n2", "n3", "n4">>
       IN \A effects \in BOOLEAN :
            /\ ENABLED Begin(ids, effects)
            /\ ~ENABLED (Begin(ids, effects) /\
                ~(tree' = ids /\ phase' = "before-mutation" /\ ~finished' /\
                  commits' = commits + 1 /\ layouts' = layouts /\
                  passive' = effects /\ owed' = (IF effects THEN 1 ELSE 0)))
    /\ ~ENABLED Begin([i \in {1, 3} |-> IF i = 1 THEN "n1" ELSE "n3"], FALSE)
    /\ ~ENABLED Begin(<<"n1", "n2", "n3", "foreign">>, FALSE)
    /\ ~ENABLED Begin(<<"n1", "n2", "n3", "n1">>, FALSE)

\* @ref LLP 0015#b5 @source DERIVED
EnumeratedTreeWithinBound == Len(tree) <= MaxTreeSize
====
