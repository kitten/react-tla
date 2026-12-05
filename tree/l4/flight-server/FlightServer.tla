---- MODULE FlightServer ----
EXTENDS FlightServerContract
CONSTANT MaxAttempts
ASSUME MaxAttempts \in Nat
VARIABLES tasks, attempts

WorkInit == /\ Init
            /\ tasks = [i \in Slots |-> IF i = 0 THEN "runnable" ELSE "unused"]
            /\ attempts = [i \in Slots |-> 0]

Tick == events < MaxEvents /\ events' = events + 1
Silent == UNCHANGED <<response, events>>
Reserve(i, j) ==
  /\ tasks[i] = "running"
  /\ j \notin response.used /\ Tick
  /\ response' = [response EXCEPT !.used = @ \cup {j}]
  /\ tasks' = [tasks EXCEPT ![j] = "sleeping"]
  /\ UNCHANGED attempts
Attempt(i) ==
  /\ tasks[i] = "runnable" /\ attempts[i] < MaxAttempts
  /\ \A j \in Slots : tasks[j] # "running"
  /\ tasks' = [tasks EXCEPT ![i] = "running"]
  /\ attempts' = [attempts EXCEPT ![i] = @ + 1]
  /\ Silent
Suspend(i) ==
  /\ tasks[i] = "running"
  /\ tasks' = [tasks EXCEPT ![i] = "sleeping"]
  /\ UNCHANGED attempts /\ Silent
Ping(i) ==
  /\ tasks[i] = "sleeping"
  /\ tasks' = [tasks EXCEPT ![i] = "runnable"]
  /\ UNCHANGED attempts /\ Silent
Finish(i, k, v) ==
  /\ tasks[i] = "running" \/ (tasks[i] = "sleeping" /\ k = "error")
  /\ Tick
  /\ response' = [response EXCEPT !.outcome[i] = k, !.values[i] = v]
  /\ tasks' = [tasks EXCEPT ![i] = "done"]
  /\ UNCHANGED attempts
Abort ==
  /\ response.phase = "open" /\ Tick
  /\ response' = [response EXCEPT !.phase = "aborted",
                   !.outcome = [i \in Slots |-> IF tasks[i] \in {"running", "sleeping", "runnable"}
                                                THEN "cancelled" ELSE @[i]]]
  /\ tasks' = [i \in Slots |-> IF i \in Pending(response) THEN "cancelled" ELSE tasks[i]]
  /\ UNCHANGED attempts
Publish(i) ==
  /\ tasks[i] \in {"done", "cancelled"} /\ i \notin Sent(response)
  /\ response.phase # "closed" /\ Tick
  /\ response' = [response EXCEPT !.output =
                     Append(@, Event(response.outcome[i], i, response.values[i]))]
  /\ UNCHANGED <<tasks, attempts>>
Close ==
  /\ response.phase # "closed" /\ response.used = Sent(response) /\ Tick
  /\ response' = [response EXCEPT !.phase = "closed"]
  /\ UNCHANGED <<tasks, attempts>>
Drain == Close \/ \E i \in Slots : Publish(i)
WorkNext ==
  \/ Abort \/ Drain
  \/ \E i \in Slots :
       \/ Attempt(i) \/ Suspend(i) \/ Ping(i)
       \/ \E j \in Slots : Reserve(i, j)
       \/ \E k \in {"value", "error"}, v \in Values : Finish(i, k, v)
WorkSpec == WorkInit /\ [][WorkNext]_<<response, events, tasks, attempts>>

\* @ref LLP 0091#b2
Accounting ==
  /\ Pending(response) = {i \in Slots : tasks[i] \in {"running", "sleeping", "runnable"}}
  /\ {i \in Slots : response.outcome[i] = "cancelled"} = {i \in Slots : tasks[i] = "cancelled"}
  /\ Cardinality({i \in Slots : tasks[i] = "running"}) <= 1
  /\ \A i \in Slots : attempts[i] \in 0..MaxAttempts

\* @ref LLP 0091#b4
PublicRefinement == Spec
====
