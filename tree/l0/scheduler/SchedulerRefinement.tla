---- MODULE SchedulerRefinement ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: Scheduler.js:193, 459.
\* An expired ready task still has a start action when the host asks to yield.
EXTENDS Scheduler

Busy == t1.place = "running" \/ t2.place = "running"
ExpiredReady(item) == item.place = "ready" /\ item.callback /\ item.expiration <= now

(* @ref LLP 0012#b3 @source DERIVED *)
ExpiredStartsDespiteYield ==
  \/ ~hostYield
  \/ Busy
  \/ syncPending
  \/ ~(ExpiredReady(t1) \/ ExpiredReady(t2))
  \/ ENABLED start

====
