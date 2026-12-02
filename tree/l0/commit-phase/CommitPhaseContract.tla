---- MODULE CommitPhaseContract ----
\* Public commit machine. A library supplies a completed tree.
\* The tree is a list of at most three node names. This module does not
\* mention a host fiber, a lane, or an effect list.
\* Before-mutation, then mutation, then layout. Layout finishes the commit.
\* A passive flush is scheduled when the commit starts and runs only after layout.
\* MaxCommits is the commit bound. The checked value is 2.
\* Pause at MaxCommits is the bound's stutter.
EXTENDS Integers

CONSTANT MaxCommits
ASSUME MaxCommits \in Nat /\ MaxCommits >= 1

Ids == {"n1", "n2", "n3", "none"}

VARIABLES phase, commits, layouts, owed, passive, count, n0, n1, n2, finished
vars == <<phase, commits, layouts, owed, passive, count, n0, n1, n2, finished>>

TreeOk(size, a, b, c) ==
  \/ /\ size = 0 /\ a = "none" /\ b = "none" /\ c = "none"
  \/ /\ size = 1 /\ a # "none" /\ b = "none" /\ c = "none"
  \/ /\ size = 2 /\ a # "none" /\ b # "none" /\ c = "none" /\ a # b
  \/ /\ size = 3 /\ a # "none" /\ b # "none" /\ c # "none" /\ a # b /\ a # c /\ b # c

Init ==
  /\ phase = "idle"
  /\ commits = 0
  /\ layouts = 0
  /\ owed = 0
  /\ passive = FALSE
  /\ count = 0
  /\ n0 = "none"
  /\ n1 = "none"
  /\ n2 = "none"
  /\ finished = TRUE

Begin(size, a, b, c, hasPassive) ==
  /\ phase = "idle"
  /\ commits = layouts
  /\ commits < MaxCommits
  /\ owed = 0
  /\ TreeOk(size, a, b, c)
  /\ phase' = "before-mutation"
  /\ commits' = commits + 1
  /\ finished' = FALSE
  /\ passive' = hasPassive
  /\ owed' = IF hasPassive THEN 1 ELSE 0
  /\ count' = size
  /\ n0' = a
  /\ n1' = b
  /\ n2' = c
  /\ UNCHANGED <<layouts>>

Mutate ==
  /\ phase = "before-mutation"
  /\ phase' = "mutation"
  /\ UNCHANGED <<commits, layouts, owed, passive, count, n0, n1, n2, finished>>

Layout ==
  /\ phase = "mutation"
  /\ phase' = "idle"
  /\ layouts' = commits
  /\ finished' = TRUE
  /\ UNCHANGED <<commits, owed, passive, count, n0, n1, n2>>

Flush ==
  /\ phase = "idle"
  /\ commits = layouts
  /\ owed = 1
  /\ owed' = 0
  /\ UNCHANGED <<phase, commits, layouts, passive, count, n0, n1, n2, finished>>

Pause ==
  /\ commits >= MaxCommits
  /\ phase = "idle"
  /\ owed = 0
  /\ UNCHANGED vars

Next ==
  \/ \E size \in 0..3, a, b, c \in Ids, hasPassive \in BOOLEAN :
       Begin(size, a, b, c, hasPassive)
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
