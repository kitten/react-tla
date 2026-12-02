---- MODULE EffectsRefinement ----
\* The vectors collect the concrete model's fixed slots and event codes.
EXTENDS Effects

CONSTANT MaxDep
C == INSTANCE EffectsContract WITH
  MaxSlots <- 3,
  MaxDep <- MaxDep,
  placed <- arranged,
  kinds <- <<kind0, kind1, kind2>>,
  deps <- <<dep0, dep1, dep2>>,
  previous <- <<prev0, prev1, prev2>>,
  installed <- <<installed0, installed1, installed2>>,
  layout <- <<l0, l1, l2, l3, l4, l5>>,
  passives <- <<p0, p1, p2, p3, p4, p5>>

\* @ref LLP 0016#b3 @source DERIVED
RefinesEffectsContract == C!Init /\ [][C!Next]_vars
====
