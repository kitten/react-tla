---- MODULE SchedulerContractRefinement ----
\* The package queue implements the public contract. A nulled callback is free.
EXTENDS Scheduler

CONSTANTS MaxNow, MaxDelay, Slot1, Slot2
ASSUME Slot1 # Slot2

Image(item) == IF item.callback THEN item ELSE blank

C == INSTANCE SchedulerContract WITH
  MaxNow <- MaxNow,
  MaxDelay <- MaxDelay,
  Ids <- {Slot1, Slot2},
  task <- [id \in {Slot1, Slot2} |-> IF id = Slot1 THEN Image(t1) ELSE Image(t2)],
  rememberedId <- IF rememberedId = "t1" THEN Slot1 ELSE Slot2,
  checking <- checkingContinue

\* @ref LLP 0012#b1 @source DERIVED
Refines == C!Init /\ [][C!Next]_C!vars
====
