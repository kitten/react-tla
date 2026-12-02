---- MODULE SchedulerContractChecked ----
EXTENDS SchedulerContract

CONSTANT MaxNow
ASSUME MaxNow \in Nat /\ MaxNow >= 1

CheckedNext == OtherSteps \/ (now < MaxNow /\ Tick)
CheckedSpec == Behavior(CheckedNext)

(* @ref LLP 0012#b1 *)
WithinClockBound == now <= MaxNow
(* @ref LLP 0012#b1 @source DERIVED *)
StartsInTieOrder ==
  [][TieOrderedStarts]_vars

(* @ref LLP 0012#b3 @source DERIVED *)
ExpiredStartIsEnabled ==
  ExpiredMayStart
====
