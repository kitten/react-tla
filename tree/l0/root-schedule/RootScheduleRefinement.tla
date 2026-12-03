---- MODULE RootScheduleRefinement ----
\* The bounded two-slot algorithm implements the public schedule.
EXTENDS RootSchedule

CONSTANTS Slot1, Slot2
ASSUME Slot1 # Slot2

Slot(root) == IF root = "r1" THEN Slot1 ELSE Slot2

RootState(lane, node, count, scheduled, flushed, rendered, gesture, ordinary, detached) ==
  [lane |-> lane, node |-> node, count |-> count, scheduled |-> scheduled,
   flushed |-> flushed, rendered |-> rendered, restarted |-> FALSE, gesture |-> gesture, ordinary |-> ordinary, detached |-> detached,
   later |-> FALSE, unbegun |-> FALSE]

C == INSTANCE RootScheduleContract WITH
  Roots <- {Slot1, Slot2},
  MaxSteps <- Limit,
  ExperimentalCutoff <- TRUE,
  order <- <<Slot1, Slot2>>,
  schedule <- [root \in {Slot1, Slot2} |->
    IF root = Slot1
    THEN RootState(lane1, node1, count1, scheduled1, flushed1, gestureRendered1, gesture1, ordinaryPending1, detached1)
    ELSE RootState(lane2, node2, count2, scheduled2, flushed2, gestureRendered2, gesture2, ordinaryPending2, detached2)],
  callback <- IF callback = "none" THEN "none" ELSE Slot(callback),
  continuedRoot <- Slot(continuedRoot),
  \* The algorithm takes no Scheduler window turns.
  slicing <- FALSE,
  passive <- FALSE,
  wip <- "none"

\* @ref LLP 0013#b5 @source DERIVED
RefinesScheduleContract == C!Init /\ [][C!ContractNext]_C!vars
====
