---- MODULE SchedulerLibrary ----
\* A client schedules two tasks and cancels one. The contract picks the earlier expiration.
EXTENDS SchedulerContract
VARIABLE stage

LibInit == Init /\ stage = 0

LibNext ==
  \/ /\ stage = 0
     /\ Schedule("t2", "user-blocking", 0)
     /\ stage' = 1
  \/ /\ stage = 1
     /\ Schedule("t1", "normal", 0)
     /\ stage' = 2
  \/ /\ stage = 2
     /\ Start
     /\ stage' = 3
  \/ /\ stage = 3
     /\ Finish
     /\ stage' = 4
  \/ /\ stage = 4
     /\ Cancel("t1")
     /\ stage' = 5
  \/ /\ stage = 5
     /\ UNCHANGED <<task, now, hostYield, checking, rememberedId, rememberedExpiration, stage>>

(* @ref LLP 0012#b1 @source DERIVED *)
AssumesEarliestExpiration == stage # 3 \/ task["t2"].place = "running"

(* @ref LLP 0012#b5 @source DERIVED *)
AssumesCancel == stage < 5 \/ ~task["t1"].callback

====
