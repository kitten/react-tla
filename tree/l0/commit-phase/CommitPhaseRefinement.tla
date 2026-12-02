---- MODULE CommitPhaseRefinement ----
\* The bounded machine implements the public contract.
\* Pause at MaxCommits commits leaves the contract variables unchanged.
EXTENDS CommitPhase

CONSTANTS MaxCommits, MaxTreeSize, Node1, Node2, Node3
ASSUME MaxCommits \in Nat /\ MaxCommits >= 1

\* Drop the concrete padding and map fixture labels to abstract identities.
NodeId(label) ==
  CASE label = "n1" -> Node1
    [] label = "n2" -> Node2
    [] label = "n3" -> Node3
    [] OTHER -> label

C == INSTANCE CommitPhaseContract WITH
  MaxTreeSize <- MaxTreeSize,
  NodeIds <- {Node1, Node2, Node3},
  tree <- [i \in 1..count |-> NodeId(<<n0, n1, n2>>[i])]

RefinementNext ==
  \/ /\ commits < MaxCommits
     /\ \E size \in 0..3, a, b, c \in {"n1", "n2", "n3", "none"}, hasPassive \in BOOLEAN :
           begin(size, a, b, c, hasPassive)
  \/ mutate
  \/ layout
  \/ flush
  \/ /\ commits = MaxCommits
     /\ phase = "idle"
     /\ owed = 0
     /\ UNCHANGED vars

RefinementSpec == Init /\ [][RefinementNext]_vars

\* @ref LLP 0015#b6 @source DERIVED
RefinesCommitContract == C!Init /\ [][C!Next]_C!vars
====
