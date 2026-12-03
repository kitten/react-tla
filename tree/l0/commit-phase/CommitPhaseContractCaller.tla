---- MODULE CommitPhaseContractCaller ----
EXTENDS CommitPhaseContractChecked

\* @ref LLP 0015#b5 @source DERIVED
CallerTreeAccepted ==
  (phase = "idle" /\ owed = 0) =>
    /\ ENABLED Begin(<<"n1", "n2", "n3", "n4">>, FALSE)
    /\ ~ENABLED Begin(<<"n1", "n2", "n3", "foreign">>, FALSE)
    /\ ~ENABLED Begin(<<"n1", "n2", "n3", "n1">>, FALSE)

\* @ref LLP 0015#b5 @source DERIVED
EnumeratedTreeWithinBound == Len(tree) <= MaxTreeSize
====
