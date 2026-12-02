---- MODULE CommitPhaseContractChecked ----
EXTENDS CommitPhaseContract

CONSTANT MaxCommits
ASSUME MaxCommits \in Nat /\ MaxCommits >= 1

CheckedBegin == commits < MaxCommits /\ BeginAny

CheckedNext ==
  \/ CheckedBegin
  \/ Mutate
  \/ Layout
  \/ Flush
  \/ /\ commits = MaxCommits
     /\ phase = "idle"
     /\ owed = 0
     /\ UNCHANGED vars

CheckedSpec == Init /\ [][CheckedNext]_vars

\* @ref LLP 0015#b1 @source COMMENTED
PhaseOrderChecked == [][PhaseOrdered]_vars

\* @ref LLP 0015#b1 @source COMMENTED
FinishedOnlyAfterLayoutChecked == FinishedOnlyAfterLayout

\* @ref LLP 0015#b6 @source DERIVED
CommitBoundRespected ==
  /\ commits <= MaxCommits
  /\ (phase = "idle" /\ owed = 0 =>
        /\ ENABLED BeginAny
        /\ ((ENABLED CheckedBegin) <=> commits < MaxCommits))
====
