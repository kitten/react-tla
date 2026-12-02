---- MODULE CommitPhaseRefinement ----
\* The bounded machine implements the public contract.
\* Pause at MaxCommits commits leaves the contract variables unchanged.
EXTENDS CommitPhase
CONSTANT MaxCommits
C == INSTANCE CommitPhaseContract WITH MaxCommits <- MaxCommits

\* @ref LLP 0015#b6 @source DERIVED
RefinesCommitContract == C!Init /\ [][C!Next]_C!vars
====
