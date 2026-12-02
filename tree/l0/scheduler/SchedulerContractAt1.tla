---- MODULE SchedulerContractAt1 ----
\* The clock rule checked at one, so it is not tied to the literal 3.
EXTENDS SchedulerContract

Spec == Init /\ [][Next]_vars

(* @ref LLP 0012#b1 *)
ClockBound == now <= MaxNow
====
