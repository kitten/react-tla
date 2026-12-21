---- MODULE SchedulerContractChecked ----
EXTENDS SchedulerContract

CONSTANT MaxNow
ASSUME MaxNow \in Nat /\ MaxNow >= 1

CheckedNext == OtherSteps \/ (now < MaxNow /\ Tick)
CheckedSpec == Init /\ [][CheckedNext]_vars

(* @ref LLP 0012#b1 @source DERIVED *)
WithinClockBound == now <= MaxNow
(* @ref LLP 0012#b1 @source DERIVED *)
StartsInTieOrder ==
  [][TieOrderedStarts]_vars

(* @ref LLP 0012#b3 @source DERIVED *)
ExpiredStartIsEnabled ==
  ExpiredMayStart

(* @ref LLP 0012#b2 @source DERIVED *)
ScheduledDelayWithinBound ==
  [][\A id \in Ids :
       (task[id].place = "free" /\ task'[id].place # "free") =>
         task'[id].start - now \in 0..MaxDelay]_vars

(* @ref LLP 0012#b1 @source DERIVED *)
CallerInputDomain ==
  \* Both input-domain profiles use model-value ids, disjoint from
  \* strings and Booleans. Keep the invalid arguments comparable in TLC.
  /\ ~ENABLED SetHostYield(rememberedId)
  /\ ~ENABLED Schedule("unknown", "normal", 0)
  /\ ~ENABLED Cancel("unknown")
  /\ ENABLED SetHostYield(~hostYield)
  /\ \A id \in Ids :
       /\ ~ENABLED Schedule(id, "unknown", 0)
       /\ (task[id].place = "free" =>
            \A p \in Priorities : ENABLED Schedule(id, p, 0))

(* @ref LLP 0012#b2 @source DERIVED *)
CallerDelayDomain ==
  \A id \in Ids :
    /\ ~ENABLED Schedule(id, "normal", -1)
    /\ (task[id].place = "free" => ENABLED Schedule(id, "normal", MaxDelay + 1))

(* @ref LLP 0012#b2 @source DERIVED *)
DelayedTasksWait ==
  \A id \in Ids :
    task[id].callback =>
      (task[id].place = "delayed") = (now < task[id].start)

(* @ref LLP 0012#b4 @source DERIVED *)
ContinuationPreservesExpiration ==
  [][\A id \in Ids :
       (task[id].place = "running" /\ task'[id].place = "ready") =>
         task'[id].expiration = task[id].expiration]_vars

(* @ref LLP 0012#b3 @source DERIVED *)
ExpiredRunningCannotYield ==
  (\E id \in Ids : task[id].place = "running" /\ task[id].expiration <= now) =>
    ~ENABLED YieldToHost
====
