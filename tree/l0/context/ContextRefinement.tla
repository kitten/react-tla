---- MODULE ContextRefinement ----
\* The fiber walk implements ContextContract. Contract ids 1, 2, 3 are fibers 0, 1, 2.
EXTENDS Context, FiniteSets

CONSTANTS MaxFibers, Contexts, InitialContext, Values, DefaultValue
ASSUME MaxFibers = 3

ParentOf(p2, p3, id) ==
  IF id = 1 THEN 0
  ELSE IF id = 2 THEN IF p2 = 1 THEN 1 ELSE 0
  ELSE IF p3 = 1 THEN 1 ELSE IF p3 = 2 THEN 2 ELSE 0

Ancestors(p2, p3, id) ==
  LET parent == ParentOf(p2, p3, id)
      grand == IF parent = 0 THEN 0 ELSE ParentOf(p2, p3, parent)
  IN (IF parent = 0 THEN {} ELSE {parent}) \cup (IF grand = 0 THEN {} ELSE {grand})

KindF == [id \in 1..3 |-> IF id = 1 THEN role0 ELSE IF id = 2 THEN role1 ELSE role2]
CtxF == [id \in 1..3 |-> IF id = 1 THEN context0 ELSE IF id = 2 THEN context1 ELSE context2]
AboveF == [id \in 1..3 |-> Ancestors(parent1, parent2, id)]
ShownF == [id \in 1..3 |-> IF id = 1 THEN value0 ELSE IF id = 2 THEN value1 ELSE value2]
EarlierF == [id \in 1..3 |-> IF id = 1 THEN previous0 ELSE IF id = 2 THEN previous1 ELSE previous2]
ReadingF == [id \in 1..3 |-> IF id = 1 THEN reading0 ELSE IF id = 2 THEN reading1 ELSE reading2]
RevisedF == [id \in 1..3 |-> IF id = 1 THEN revised0 ELSE IF id = 2 THEN revised1 ELSE revised2]

C == INSTANCE ContextContract WITH
  MaxFibers <- MaxFibers, Contexts <- Contexts, InitialContext <- InitialContext,
  Values <- Values, DefaultValue <- DefaultValue,
  placed <- arranged, kind <- KindF, ctx <- CtxF, above <- AboveF,
  shown <- ShownF, earlier <- EarlierF, reading <- ReadingF, revised <- RevisedF

\* @ref LLP 0018#b1 @source DERIVED
RefinesContextContract == C!Init /\ [][C!Next]_C!vars
====
