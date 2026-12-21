---- MODULE SchedulerContract ----
\* Public task queue. A library supplies tasks; this module does not mention a host tree.
\* Equal expirations break by scheduling order. A callback may schedule another task.
EXTENDS Integers, FiniteSets, TLC

CONSTANTS MaxDelay, Ids
ASSUME /\ MaxDelay \in Nat
       /\ IsFiniteSet(Ids) /\ Ids # {}

\* The standalone model has no distinguished id, and queue order depends
\* on scheduling order rather than id. Clients that name ids do not use this.
IdSymmetry == Permutations(Ids)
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

Earliest(id) == Live(id) /\ ~\E other \in Ids : Earlier(other, id)

Init ==
  /\ task = [id \in Ids |-> Blank]
  /\ now = 0
  /\ hostYield = FALSE
  /\ checking = FALSE
  /\ rememberedId \in Ids
  /\ rememberedExpiration = 0

Schedule(id, priority, delay) ==
  /\ id \in Ids
  /\ priority \in Priorities
  /\ task[id].place = "free"
  /\ delay \in Nat
  /\ LET startTime == now + delay
         taken == {other \in Ids : task[other].callback /\ task[other].place # "free"}
         Rank(other) == 1 + Cardinality({older \in taken : task[older].order < task[other].order})
         made == [priority |-> priority, start |-> startTime,
                  expiration |-> startTime + Timeout(priority),
                  place |-> IF delay = 0 THEN "ready" ELSE "delayed",
                  callback |-> TRUE, order |-> Cardinality(taken) + 1]
     IN task' = [other \in Ids |->
          IF other = id THEN made
          ELSE IF other \in taken THEN [task[other] EXCEPT !.order = Rank(other)]
          ELSE task[other]]
  /\ checking' = FALSE
  /\ UNCHANGED <<now, hostYield, rememberedId, rememberedExpiration>>

Cancel(id) ==
  /\ id \in Ids
  /\ task[id].callback
  /\ task[id].place \in {"ready", "delayed"}
  /\ task' = [task EXCEPT ![id] = Blank]
  /\ checking' = FALSE
  /\ UNCHANGED <<now, hostYield, rememberedId, rememberedExpiration>>

Tick ==
  /\ \A other \in Ids : task[other].place # "running"
  /\ now' = now + 1
  /\ task' = [id \in Ids |->
       IF task[id].place = "delayed" /\ task[id].start <= now + 1
       THEN IF task[id].callback THEN [task[id] EXCEPT !.place = "ready"] ELSE Blank
       ELSE task[id]]
  /\ checking' = FALSE
  /\ UNCHANGED <<hostYield, rememberedId, rememberedExpiration>>

SetHostYield(flag) ==
  /\ flag \in BOOLEAN
  /\ hostYield # flag
  /\ hostYield' = flag
  /\ checking' = FALSE
  /\ UNCHANGED <<task, now, rememberedId, rememberedExpiration>>

Start ==
  /\ \A other \in Ids : task[other].place # "running"
  /\ \E id \in Ids :
       /\ Earliest(id)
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

\* MaxDelay bounds this enumeration, not calls to Schedule.
OtherSteps ==
  \/ \E id \in Ids, priority \in Priorities, delay \in 0..MaxDelay : Schedule(id, priority, delay)
  \/ \E id \in Ids : Cancel(id)
  \/ \E flag \in BOOLEAN : SetHostYield(flag)
  \/ Start
  \/ YieldToHost
  \/ Continue
  \/ Finish

Next == OtherSteps \/ Tick

Behavior(step) == Init /\ [][step]_vars

Spec == Init /\ [][Next]_vars
TieOrderedStarts ==
  \A id \in Ids :
    (task[id].place = "ready" /\ task'[id].place = "running") =>
      \A other \in Ids :
        (Live(other) /\ task[other].expiration = task[id].expiration) =>
          task[id].order <= task[other].order

ExpiredMayStart ==
  (hostYield /\ (\A id \in Ids : task[id].place # "running") /\
    (\E id \in Ids : Live(id) /\ task[id].expiration <= now)) =>
      ENABLED Start
====
