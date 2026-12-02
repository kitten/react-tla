---- MODULE SchedulerContractRefinement ----
\* The package queue implements the public contract. A nulled callback is free.
EXTENDS Scheduler

CONSTANT MaxNow

Image(item) == IF item.callback THEN item ELSE blank

C == INSTANCE SchedulerContract WITH
  MaxNow <- MaxNow,
  task <- [id \in {"t1", "t2"} |-> IF id = "t1" THEN Image(t1) ELSE Image(t2)],
  checking <- checkingContinue

\* @ref LLP 0012#b1 @source DERIVED
Refines == C!Init /\ [][C!Next]_C!vars
====
