---- MODULE CommitPhaseContract ----
\* Public commit machine. A library supplies a completed tree.
\* The tree is an ordered list of distinct node IDs. No host fibers, lanes, or effect lists.
\* Before-mutation, then mutation, then layout. Layout finishes the commit.
\* A passive flush is scheduled when the commit starts and runs only after layout.
\* Pause at MaxCommits is the bound's stutter.
EXTENDS Integers, Sequences, FiniteSets, TLC

CONSTANTS MaxCommits, MaxTreeSize, NodeIds
ASSUME MaxCommits \in Nat /\ MaxCommits >= 1
ASSUME IsFiniteSet(NodeIds) /\ MaxTreeSize \in 0..Cardinality(NodeIds)

NodeSymmetry == Permutations(NodeIds)

VARIABLES phase, commits, layouts, owed, passive, tree, finished
vars == <<phase, commits, layouts, owed, passive, tree, finished>>

TreeOk(nodes) ==
  /\ Len(nodes) <= MaxTreeSize
  /\ \A i \in DOMAIN nodes : nodes[i] \in NodeIds
  /\ \A i, j \in DOMAIN nodes : i # j => nodes[i] # nodes[j]

Init ==
  /\ phase = "idle"
  /\ commits = 0
  /\ layouts = 0
  /\ owed = 0
  /\ passive = FALSE
  /\ tree = <<>>
  /\ finished = TRUE

Begin(nodes, hasPassive) ==
  /\ phase = "idle"
  /\ commits = layouts
  /\ commits < MaxCommits
  /\ owed = 0
  /\ TreeOk(nodes)
  /\ phase' = "before-mutation"
  /\ commits' = commits + 1
  /\ finished' = FALSE
  /\ passive' = hasPassive
  /\ owed' = IF hasPassive THEN 1 ELSE 0
  /\ tree' = nodes
  /\ UNCHANGED <<layouts>>

Mutate ==
  /\ phase = "before-mutation"
  /\ phase' = "mutation"
  /\ UNCHANGED <<commits, layouts, owed, passive, tree, finished>>

Layout ==
  /\ phase = "mutation"
  /\ phase' = "idle"
  /\ layouts' = commits
  /\ finished' = TRUE
  /\ UNCHANGED <<commits, owed, passive, tree>>

Flush ==
  /\ phase = "idle"
  /\ commits = layouts
  /\ owed = 1
  /\ owed' = 0
  /\ UNCHANGED <<phase, commits, layouts, passive, tree, finished>>

Pause ==
  /\ commits >= MaxCommits
  /\ phase = "idle"
  /\ owed = 0
  /\ UNCHANGED vars

Next ==
  \/ \E size \in 0..MaxTreeSize :
       \E nodes \in [1..size -> NodeIds], hasPassive \in BOOLEAN :
         Begin(nodes, hasPassive)
  \/ Mutate
  \/ Layout
  \/ Flush
  \/ Pause

Spec == Init /\ [][Next]_vars

\* @ref LLP 0015#b1 @source COMMENTED
PhaseOrder ==
  [][
    \/ phase' = phase
    \/ /\ phase = "idle"
       /\ phase' = "before-mutation"
    \/ /\ phase = "before-mutation"
       /\ phase' = "mutation"
    \/ /\ phase = "mutation"
       /\ phase' = "idle"
  ]_vars

\* @ref LLP 0015#b1 @source COMMENTED
FinishedOnlyAfterLayout ==
  finished <=> (phase = "idle" /\ commits = layouts)

Behavior(step) == Init /\ [][step]_vars
====
