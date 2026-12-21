---- MODULE SchedulerProgress ----
EXTENDS Naturals, Sequences
CONSTANT Delayed
VARIABLES clock, open, sync, pressure, settled, delivered, waiting, running, resumed, completed
work == <<waiting, running, resumed, completed>>
vars == <<clock, open, sync, pressure, settled, delivered, work>>
E == INSTANCE SchedulerEnvironment
Task(i) == [id |-> i, order |-> i,
            start |-> IF i = 4 /\ Delayed THEN 1 ELSE 0,
            expiration |-> IF i = 1 THEN 0 ELSE IF i = 4 THEN 1 ELSE 2]
Canceled == {1}
Tasks == {Task(i) : i \in waiting \cup Canceled}
Init ==
  /\ clock = 0 /\ open = TRUE /\ sync = FALSE /\ pressure \in BOOLEAN
  /\ settled = FALSE /\ delivered = FALSE
  /\ waiting = {2,3,4} /\ running = 0 /\ resumed = FALSE /\ completed = {}

\* A finite stream of higher-priority sync work may intervene. It cannot
\* interrupt a running callback. Clock and wake steps stay enabled.
Arrival ==
  /\ open /\ ~sync /\ running = 0 /\ sync' = TRUE
  /\ UNCHANGED <<clock, open, pressure, settled, delivered, work>>
Close == open /\ open' = FALSE
         /\ UNCHANGED <<clock, sync, pressure, settled, delivered, work>>
Tick == clock < 2 /\ clock' = clock + 1
        /\ UNCHANGED <<open, sync, pressure, settled, delivered, work>>
Settle == ~settled /\ settled' = TRUE
          /\ UNCHANGED <<clock, open, sync, pressure, delivered, work>>
Deliver == settled /\ ~delivered /\ delivered' = TRUE
           /\ UNCHANGED <<clock, open, sync, pressure, settled, work>>
\* Independent order for this finite queue. Task 4 expires first, then
\* tasks 2 and 3 in insertion order. The canceled callback is never live.
First ==
  IF 4 \in waiting /\ (~Delayed \/ clock >= 1) THEN 4
  ELSE IF 2 \in waiting THEN 2 ELSE IF 3 \in waiting THEN 3 ELSE 0
Scheduler ==
  /\ delivered /\ running = 0 /\ ~sync /\ First # 0
  /\ (~pressure \/ clock >= (IF First = 4 THEN 1 ELSE 2))
  /\ running' = First /\ waiting' = waiting \ {First}
  /\ UNCHANGED <<clock, open, sync, pressure, settled, delivered, resumed, completed>>
Host ==
  /\ sync \/ running # 0
  /\ sync' = FALSE /\ running' = 0
  /\ LET again == running = 2 /\ ~resumed
     IN /\ resumed' = (resumed \/ again)
        /\ waiting' = IF again THEN waiting \cup {running} ELSE waiting
        /\ completed' = IF sync \/ again THEN completed ELSE completed \cup {running}
  /\ UNCHANGED <<clock, open, pressure, settled, delivered>>
Next == Arrival \/ Close \/ Tick \/ Settle \/ Deliver \/ Scheduler \/ Host
Spec ==
  /\ Init /\ [][Next]_vars
  /\ E!FairService(vars, Scheduler, Host)
  /\ WF_vars(Tick) /\ WF_vars(Deliver)
  /\ <>settled /\ <>~open

\* The list was populated in reverse root order. Sync on the first root
\* replaces its pending task, leaving the other root's callback older.
Callback(i, root) == [id |-> i, order |-> i, root |-> root, start |-> 0, expiration |-> 2]
TwoRoots ==
  LET order == <<2,1>>
      old == {Callback(1,2),Callback(2,1)}
      fresh == old \cup {Callback(3,2)}
  IN \A r \in {1,2} :
       /\ E!RootTurn(order, {1,2}, old, {}, 0, TRUE, r) = (r = 2)
       /\ E!RootTurn(order, {1}, old, {}, 0, FALSE, r) = (r = 1)
       /\ E!RootTurn(order, {}, old, {}, 0, FALSE, r) = (r = 2)
       /\ E!RootTurn(order, {}, fresh, {1}, 0, FALSE, r) = (r = 1)
       /\ ~E!RootTurn(order, {}, fresh, {1}, 0, TRUE, r)

\* @ref LLP 0456#b3
TaskOrder ==
  /\ TwoRoots
  /\ (delivered /\ running = 0 =>
        \A id \in 1..4 :
          E!TaskStart(Tasks, clock, sync, pressure, Canceled, id) =
            (id = First /\ ENABLED Scheduler))
  /\ (running # 0 =>
        /\ E!Continuation(Task(running), Task(running), Canceled)
        /\ ~E!Continuation(Task(running), [Task(running) EXCEPT !.expiration = @+1], Canceled))
  /\ ~E!Continuation(Task(1), Task(1), Canceled)

\* @ref LLP 0456#b4
FairCompletion ==
  \A id \in {2,3,4} :
    LET owed == id \in waiting \/ id = running
    IN E!Progress(owed, delivered, id \in completed)
\* @ref LLP 0456#b4
SchedulerProgressEnabled ==
  /\ (open => ENABLED (Close /\ Next /\ ~open'))
  /\ (open /\ ~sync /\ running = 0 => ENABLED (Arrival /\ Next /\ sync'))
  /\ (~settled => ENABLED (Settle /\ Next /\ settled'))
  /\ (clock < 2 => ENABLED (Tick /\ Next /\ clock' = clock + 1))
  /\ (settled /\ ~delivered => ENABLED (Deliver /\ Next /\ delivered'))
  /\ (sync \/ running # 0 => ENABLED (Host /\ Next /\ ~sync' /\ running' = 0))
  /\ (delivered /\ running = 0 =>
       \A id \in waiting :
         E!TaskStart(Tasks, clock, sync, pressure, Canceled, id) =>
           ENABLED (Scheduler /\ Next /\ running' = id))

====
