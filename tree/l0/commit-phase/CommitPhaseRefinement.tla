---- MODULE CommitPhaseRefinement ----
\* The bounded machine implements the public contract.
\* Pause at two commits leaves the contract variables unchanged.
EXTENDS CommitPhase
C == INSTANCE CommitPhaseContract

\* @ref LLP 0015#b6 @source DERIVED
RefinesCommitContract == C!Init /\ [][C!Next]_C!vars
====
