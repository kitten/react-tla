---- MODULE SchedulerContractAt1 ----
\* The clock rule checked at one, so it is not tied to the literal 3.
EXTENDS SchedulerContractChecked

(* @ref LLP 0012#b1 @source DERIVED *)
ClockBound == WithinClockBound
====
