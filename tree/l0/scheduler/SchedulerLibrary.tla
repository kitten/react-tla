---- MODULE SchedulerLibrary ----
\* A client schedules two tasks and cancels one. The contract picks the earlier expiration.
EXTENDS Naturals

CONSTANTS MaxNow, MaxDelay, FirstId, SecondId
ASSUME FirstId # SecondId

VARIABLES task, now, hostYield, checking, rememberedId, rememberedExpiration, stage

C == INSTANCE SchedulerContract WITH
  MaxNow <- MaxNow, MaxDelay <- MaxDelay, Ids <- {FirstId, SecondId}

LibInit == C!Init /\ rememberedId = FirstId /\ stage = 0

LibNext ==
  \/ /\ stage = 0
     /\ C!Schedule(SecondId, "user-blocking", 0)
     /\ stage' = 1
  \/ /\ stage = 1
     /\ C!Schedule(FirstId, "normal", 0)
     /\ stage' = 2
  \/ /\ stage = 2
     /\ C!Start
     /\ stage' = 3
  \/ /\ stage = 3
     /\ C!Finish
     /\ stage' = 4
  \/ /\ stage = 4
     /\ C!Cancel(FirstId)
     /\ stage' = 5
  \/ /\ stage = 5
     /\ UNCHANGED <<task, now, hostYield, checking, rememberedId, rememberedExpiration, stage>>

(* @ref LLP 0012#b1 @source DERIVED *)
AssumesEarliestExpiration == stage # 3 \/ task[SecondId].place = "running"

(* @ref LLP 0012#b5 @source DERIVED *)
AssumesCancel == stage < 5 \/ ~task[FirstId].callback

====
