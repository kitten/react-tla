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

Renderers == {i \in Slots : tasks[i] = "running"}

\* A witness must move the indicated task or public field in the real driver.
TaskChoices(i) ==
  /\ tasks[i] = "runnable" /\ Renderers = {} /\ attempts[i] < MaxAttempts =>
       ENABLED (Attempt(i) /\ WorkNext /\ tasks'[i] = "running" /\ attempts'[i] = 1 + attempts[i])
  /\ tasks[i] = "running" => ENABLED (Suspend(i) /\ WorkNext /\ tasks'[i] = "sleeping")
  /\ tasks[i] = "sleeping" => ENABLED (Ping(i) /\ WorkNext /\ tasks'[i] = "runnable")
  /\ events < MaxEvents =>
       /\ tasks[i] = "running" =>
            \A j \in Slots \ response.used :
              ENABLED (Reserve(i,j) /\ WorkNext /\ j \in response'.used)
       /\ \A k \in {"error","value"}, v \in Values :
            (tasks[i] = "running" \/ (k = "error" /\ tasks[i] = "sleeping")) =>
              ENABLED (Finish(i,k,v) /\ WorkNext /\ response'.outcome[i] = k /\ response'.values[i] = v)
       /\ i \in response.used \ Sent(response) /\ response.outcome[i] # "pending" =>
            ENABLED (Publish(i) /\ WorkNext /\ i \in Sent(response'))

\* @ref LLP 0091#b2
Accounting ==
  /\ ~ENABLED (WorkNext /\ events' = events /\ tasks' = tasks /\ attempts' = attempts /\ response' = response)
  /\ \A i \in Slots :
       /\ TaskChoices(i)
       /\ (tasks[i] = "unused") = (i \notin response.used)
       /\ (tasks[i] = "done") = (response.outcome[i] \in {"value", "error"})
  /\ events < MaxEvents =>
       /\ response.phase = "open" => ENABLED (Abort /\ WorkNext /\ response'.phase = "aborted")
       /\ response.phase # "closed" /\ Sent(response) = response.used =>
            ENABLED (Close /\ WorkNext /\ response'.phase = "closed")
  /\ Pending(response) = {i \in Slots : tasks[i] \in {"running", "sleeping", "runnable"}}
  /\ {i \in Slots : response.outcome[i] = "cancelled"} = {i \in Slots : tasks[i] = "cancelled"}
  /\ Cardinality({i \in Slots : tasks[i] = "running"}) <= 1
  /\ \A i \in Slots : attempts[i] \in 0..MaxAttempts

\* Hidden steps move one task. A visible step cannot also run a retry.
TaskEdge ==
  IF events' = events
  THEN \E i \in Slots :
         /\ tasks' = [tasks EXCEPT ![i] = tasks'[i]]
         /\ CASE tasks[i] = "runnable" ->
                   /\ Renderers = {} /\ tasks'[i] = "running"
                   /\ attempts' = [attempts EXCEPT ![i] = 1 + attempts[i]]
              [] tasks[i] = "running" -> tasks'[i] = "sleeping" /\ UNCHANGED attempts
              [] tasks[i] = "sleeping" -> tasks'[i] = "runnable" /\ UNCHANGED attempts
              [] OTHER -> FALSE
  ELSE /\ UNCHANGED attempts
       /\ response.used # response'.used => Renderers # {}
       /\ \A i \in Slots :
            CASE i \in response'.used \ response.used -> tasks'[i] = "sleeping"
              [] response'.outcome[i] = response.outcome[i] -> tasks'[i] = tasks[i]
              [] response'.outcome[i] = "cancelled" -> tasks'[i] = "cancelled"
              [] OTHER -> /\ tasks'[i] = "done"
                          /\ tasks[i] = "running"
                             \/ (tasks[i] = "sleeping" /\ response'.outcome[i] = "error")

\* @ref LLP 0091#b4
PublicRefinement ==
  /\ Spec
  /\ \A i \in Slots :
       /\ attempts[i] = 0
       /\ tasks[i] = (IF i = 0 THEN "runnable" ELSE "unused")
  /\ [][TaskEdge]_<<response, events, tasks, attempts>>
====
