---- MODULE TraceScheduler ----
\* Scripted package behaviours. Check every prefix and the entire log at each fixture boundary.
EXTENDS Scheduler
VARIABLES cursor, ran, fixture

StepOf(op, id, priority, delay, flag) ==
  [op |-> op, id |-> id, priority |-> priority, delay |-> delay, flag |-> flag]
Sched(id, priority, delay) == StepOf("schedule", id, priority, delay, FALSE)
Act(op) == StepOf(op, "t1", "normal", 0, FALSE)
Flag(flag) == StepOf("yield-flag", "t1", "normal", 0, flag)

Fixtures == <<
  [name |-> "higher-priority-first",
   expected |-> <<"t2", "t1">>,
   steps |-> <<Sched("t1", "normal", 0), Sched("t2", "user-blocking", 0), Act("start"), Act("finish"), Act("start"), Act("finish")>>],
  [name |-> "delayed-waits",
   expected |-> <<"t1">>,
   steps |-> <<Sched("t1", "normal", 1), Act("idle"), Act("tick"), Act("start"), Act("finish")>>],
  [name |-> "expired-ignores-yield",
   expected |-> <<"t1", "t2">>,
   steps |-> <<Flag(TRUE), Sched("t1", "immediate", 0), Sched("t2", "normal", 0), Act("start"), Act("finish"), Act("idle"), Flag(FALSE), Act("start"), Act("finish")>>],
  [name |-> "continuation-keeps-expiration",
   expected |-> <<"t1", "t1", "t2">>,
   steps |-> <<Sched("t1", "low", 0), Act("start"), Act("continue"), Act("tick"), Act("tick"), Sched("t2", "normal", 0), Act("start"), Act("finish"), Act("start"), Act("finish")>>],
  [name |-> "cancel",
   expected |-> <<"t2">>,
   steps |-> <<Sched("t1", "normal", 0), Act("cancel"), Sched("t2", "normal", 0), Act("start"), Act("finish")>>],
  [name |-> "yield-then-higher-priority-continuation",
   expected |-> <<"t1", "t2", "t1">>,
   steps |-> <<Sched("t1", "normal", 0), Act("start"), Act("continue"), Sched("t2", "user-blocking", 0), Act("start"), Act("finish"), Act("start"), Act("finish")>>],
  [name |-> "earlier-expiration-beats-higher-priority",
   expected |-> <<"t1", "t2">>,
   steps |-> <<Sched("t1", "low", 0), Act("tick"), Act("tick"), Sched("t2", "normal", 0), Act("start"), Act("finish"), Act("start"), Act("finish")>>],
  [name |-> "same-priority-scheduling-order",
   expected |-> <<"t2", "t1">>,
   steps |-> <<Sched("t2", "normal", 0), Sched("t1", "normal", 0), Act("start"), Act("finish"), Act("start"), Act("finish")>>],
  [name |-> "schedule-during-callback",
   expected |-> <<"t1", "t2">>,
   steps |-> <<Sched("t1", "normal", 0), Act("start"), Sched("t2", "normal", 0), Act("finish"), Act("start"), Act("finish")>>]
>>

Current == Fixtures[fixture]
RunningId(a, b) == IF a.place = "running" THEN "t1" ELSE "t2"

Reset ==
  /\ now' = 0
  /\ hostYield' = FALSE
  /\ syncPending' = FALSE
  /\ checkingContinue' = FALSE
  /\ rememberedId' = "t1"
  /\ rememberedExpiration' = 0
  /\ t1' = blank
  /\ t2' = blank

Take(step) ==
  CASE step.op = "schedule" -> schedule(step.id, step.priority, step.delay) /\ ran' = ran
    [] step.op = "cancel" -> cancel(step.id) /\ ran' = ran
    [] step.op = "tick" -> tick /\ ran' = ran
    [] step.op = "yield-flag" -> setYield(step.flag) /\ ran' = ran
    [] step.op = "start" -> start /\ ran' = Append(ran, RunningId(t1', t2'))
    [] step.op = "continue" -> continueTask /\ ran' = ran
    [] step.op = "finish" -> finish /\ ran' = ran
    [] step.op = "idle" -> ~ENABLED start /\ UNCHANGED vars /\ ran' = ran

TraceInit == Init /\ cursor = 1 /\ ran = <<>> /\ fixture = 1

TraceNext ==
  \/ /\ cursor <= Len(Current.steps)
     /\ Take(Current.steps[cursor])
     /\ cursor' = cursor + 1
     /\ UNCHANGED fixture
  \/ /\ cursor = Len(Current.steps) + 1
     /\ ran = Current.expected
     /\ fixture < Len(Fixtures)
     /\ Reset
     /\ fixture' = fixture + 1
     /\ cursor' = 1
     /\ ran' = <<>>
  \/ /\ fixture = Len(Fixtures)
     /\ cursor = Len(Current.steps) + 1
     /\ UNCHANGED <<now, hostYield, syncPending, checkingContinue, rememberedId, rememberedExpiration, t1, t2, cursor, ran, fixture>>

(* @ref LLP 0012#b7 @source DERIVED *)
LogPrefix ==
  /\ Len(ran) <= Len(Current.expected)
  /\ \A i \in 1..Len(ran) : ran[i] = Current.expected[i]
  /\ cursor = Len(Current.steps) + 1 => ran = Current.expected

====
