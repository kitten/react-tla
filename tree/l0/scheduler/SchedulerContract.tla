---- MODULE SchedulerContract ----
\* Public task queue. A library supplies tasks; this module does not mention a host tree.
\* Equal expirations break by scheduling order. A callback may schedule the other id.
EXTENDS Integers

CONSTANT MaxNow
ASSUME MaxNow \in Nat /\ MaxNow >= 1
Ids == {"t1", "t2"}
Priorities == {"immediate", "user-blocking", "normal", "low", "idle"}

Timeout(priority) ==
  IF priority = "immediate" THEN 0
  ELSE IF priority = "user-blocking" THEN 1
  ELSE IF priority = "normal" THEN 3
  ELSE IF priority = "low" THEN 4
  ELSE 9

Blank == [priority |-> "normal", start |-> 0, expiration |-> 0, place |-> "free", callback |-> FALSE, order |-> 0]

VARIABLES task, now, hostYield, checking, rememberedId, rememberedExpiration
vars == <<task, now, hostYield, checking, rememberedId, rememberedExpiration>>

Live(id) == task[id].place = "ready" /\ task[id].callback

Earlier(a, b) ==
  \/ /\ Live(a) /\ ~Live(b)
  \/ /\ Live(a) /\ Live(b)
     /\ \/ task[a].expiration < task[b].expiration
        \/ /\ task[a].expiration = task[b].expiration
           /\ task[a].order < task[b].order

Earliest == IF Earlier("t1", "t2") THEN "t1" ELSE "t2"

Init ==
  /\ task = [id \in Ids |-> Blank]
  /\ now = 0
  /\ hostYield = FALSE
  /\ checking = FALSE
  /\ rememberedId = "t1"
  /\ rememberedExpiration = 0

Schedule(id, priority, delay) ==
  /\ task[id].place = "free"
  /\ delay \in {0, 1}
  /\ LET startTime == now + delay
         peer == IF id = "t1" THEN "t2" ELSE "t1"
         taken == task[peer].callback /\ task[peer].place # "free"
         made(ord) == [priority |-> priority, start |-> startTime,
                       expiration |-> startTime + Timeout(priority),
                       place |-> IF delay = 0 THEN "ready" ELSE "delayed",
                       callback |-> TRUE, order |-> ord]
     IN IF taken
        THEN task' = [task EXCEPT ![id] = made(2), ![peer].order = 1]
        ELSE task' = [task EXCEPT ![id] = made(1)]
  /\ checking' = FALSE
  /\ UNCHANGED <<now, hostYield, rememberedId, rememberedExpiration>>

Cancel(id) ==
  /\ task[id].callback
  /\ task[id].place \in {"ready", "delayed"}
  /\ task' = [task EXCEPT ![id] = Blank]
  /\ checking' = FALSE
  /\ UNCHANGED <<now, hostYield, rememberedId, rememberedExpiration>>

Tick ==
  /\ now < MaxNow
  /\ \A other \in Ids : task[other].place # "running"
  /\ now' = now + 1
  /\ task' = [id \in Ids |->
       IF task[id].place = "delayed" /\ task[id].start <= now + 1
       THEN IF task[id].callback THEN [task[id] EXCEPT !.place = "ready"] ELSE Blank
       ELSE task[id]]
  /\ checking' = FALSE
  /\ UNCHANGED <<hostYield, rememberedId, rememberedExpiration>>

SetHostYield(flag) ==
  /\ hostYield # flag
  /\ hostYield' = flag
  /\ checking' = FALSE
  /\ UNCHANGED <<task, now, rememberedId, rememberedExpiration>>

Start ==
  /\ \A other \in Ids : task[other].place # "running"
  /\ \E other \in Ids : Live(other)
  /\ LET id == Earliest
     IN /\ Live(id)
        /\ ~(hostYield /\ now < task[id].expiration)
        /\ task' = [task EXCEPT ![id].place = "running"]
  /\ checking' = FALSE
  /\ UNCHANGED <<now, hostYield, rememberedId, rememberedExpiration>>

YieldToHost ==
  /\ hostYield
  /\ \E id \in Ids : task[id].place = "running" /\ now < task[id].expiration
  /\ LET id == CHOOSE id \in Ids : task[id].place = "running"
     IN /\ now < task[id].expiration
        /\ task' = [task EXCEPT ![id].place = "ready"]
  /\ checking' = FALSE
  /\ UNCHANGED <<now, hostYield, rememberedId, rememberedExpiration>>

Continue ==
  /\ \E id \in Ids : task[id].place = "running"
  /\ LET id == CHOOSE id \in Ids : task[id].place = "running"
     IN /\ task' = [task EXCEPT ![id].place = "ready"]
        /\ rememberedId' = id
        /\ rememberedExpiration' = task[id].expiration
  /\ checking' = TRUE
  /\ UNCHANGED <<now, hostYield>>

Finish ==
  /\ \E id \in Ids : task[id].place = "running"
  /\ LET id == CHOOSE id \in Ids : task[id].place = "running"
     IN task' = [task EXCEPT ![id] = Blank]
  /\ checking' = FALSE
  /\ UNCHANGED <<now, hostYield, rememberedId, rememberedExpiration>>

Next ==
  \/ \E id \in Ids, priority \in Priorities, delay \in {0, 1} : Schedule(id, priority, delay)
  \/ \E id \in Ids : Cancel(id)
  \/ Tick
  \/ \E flag \in BOOLEAN : SetHostYield(flag)
  \/ Start
  \/ YieldToHost
  \/ Continue
  \/ Finish

Behavior(step) == Init /\ [][step]_vars
====
