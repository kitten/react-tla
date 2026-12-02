---- MODULE GeneratedSchedulerInput ----
EXTENDS SchedulerGenerated, GeneratedWords

InputInit == QueueInit /\ word \in Words
InputNext == QueueNext

(* @ref LLP 0012#b8 @source DERIVED *)
NoInvalidWordCompletes == ~Done
====
