---- MODULE SchedulerGenerated ----
EXTENDS Integers, Sequences

VARIABLES task, now, hostYield, checking, rememberedId, rememberedExpiration
VARIABLES word, cursor, scheduled, budget, segment, logs

\* The word only schedules user-blocking work, so one Tick represents 250 ms.
SlotOrder == <<"t2", "t1", "t3", "t4">>
Ids == {"t1", "t2", "t3", "t4"}
MaxDelay == 0
C == INSTANCE SchedulerContract
queueVars == <<task, now, hostYield, checking, rememberedId, rememberedExpiration>>

QueueInit ==
  /\ C!Init
  /\ rememberedId = SlotOrder[1]
  /\ cursor = 0
  /\ scheduled = 0
  /\ budget = -2
  /\ segment = <<>>
  /\ logs = <<>>

\* Budget -2 reads a symbol, -1 drains freely, 0 requests a host yield.
\* A one-callback budget requests a yield after the first callback, but
\* expired work continues to start through C!Start even at budget zero.
Begin(n) ==
  /\ budget' = n
  /\ IF hostYield = (n = 0)
     THEN UNCHANGED queueVars
     ELSE C!SetHostYield(n = 0)
  /\ UNCHANGED <<cursor, scheduled, segment, logs>>

Record ==
  /\ cursor' = cursor + 1
  /\ logs' = Append(logs, segment)
  /\ segment' = <<>>
  /\ budget' = -2

CancelLast ==
  IF scheduled = 0 THEN FALSE
  ELSE LET id == SlotOrder[scheduled] IN
    IF task[id].place = "free" THEN UNCHANGED queueVars ELSE C!Cancel(id)

Read(symbol) ==
  CASE symbol = "schedule" ->
       /\ scheduled < Len(SlotOrder)
       /\ C!Schedule(SlotOrder[scheduled + 1], "user-blocking", 0)
       /\ scheduled' = scheduled + 1
       /\ Record
    [] symbol = "cancel" ->
       /\ CancelLast
       /\ UNCHANGED scheduled
       /\ Record
    [] symbol = "advance" -> C!Tick /\ UNCHANGED scheduled /\ Record
    [] symbol = "yield" -> Begin(1)
    [] symbol = "yield-now" -> Begin(0)
    [] OTHER -> FALSE

Running == \E id \in Ids : task[id].place = "running"

Drain ==
  /\ UNCHANGED scheduled
  /\ IF Running
     THEN /\ C!Finish
          /\ UNCHANGED <<cursor, budget, segment, logs>>
     ELSE IF budget = 0 /\ ~hostYield
          THEN /\ C!SetHostYield(TRUE)
               /\ UNCHANGED <<cursor, budget, segment, logs>>
          ELSE IF ENABLED C!Start
               THEN /\ C!Start
                    /\ segment' = Append(segment, CHOOSE id \in Ids : task'[id].place = "running")
                    /\ budget' = IF budget = 1 THEN 0 ELSE budget
                    /\ UNCHANGED <<cursor, logs>>
               ELSE /\ UNCHANGED queueVars
                    /\ Record

QueueNext ==
  /\ UNCHANGED word
  /\ IF budget # -2 THEN Drain
     ELSE IF cursor < Len(word) THEN Read(word[cursor + 1])
     ELSE IF cursor = Len(word) THEN Begin(-1)
     ELSE UNCHANGED <<queueVars, cursor, scheduled, budget, segment, logs>>

Done == cursor = Len(word) + 1
====
