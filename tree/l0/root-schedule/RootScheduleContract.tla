---- MODULE RootScheduleContract ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea:
\* ReactFiberRootScheduler.js:304, 412, 483.
\* Public schedule: one microtask, a sync flush, one task per root.
\* A gesture lane keeps one task (R-031). It is not a sync flush.
\* ScheduleBoundary's heap is assumed, not reproduced.
EXTENDS Integers

\* Assumed from ScheduleBoundary (LLP 0005 B5), and not checked here:
\* a scheduler task does not start while sync work is pending;
\* an expired task is not yielded to the host;
\* the running task has the earliest expiration;
\* a continuation keeps that expiration.
\* This module has no queue, clock, or expiration. It only names tasks.
\* Sync flush runs while no callback is in progress. A callback does not
\* start while a microtask still owes that flush.

Roots == {"r1", "r2"}
Lanes == {"sync", "gesture", "concurrent", "none"}
Outcomes == {"same", "fresh", "sync", "gesture", "idle"}
FlushLanes == {"sync"}
TaskLanes == {"concurrent", "gesture"}

VARIABLES microtasks, mint, lane1, lane2, node1, node2, count1, count2,
          scheduled1, scheduled2, flushed1, flushed2, callback, seen,
          continued, continuedRoot

vars == <<microtasks, mint, lane1, lane2, node1, node2, count1, count2,
         scheduled1, scheduled2, flushed1, flushed2, callback, seen,
         continued, continuedRoot>>

Ensure(pending) == IF pending = 0 THEN 1 ELSE pending

Init ==
  /\ microtasks = 0
  /\ mint = 1
  /\ lane1 = "none" /\ lane2 = "none"
  /\ node1 = 0 /\ node2 = 0
  /\ count1 = 0 /\ count2 = 0
  /\ scheduled1 = FALSE /\ scheduled2 = FALSE
  /\ flushed1 = FALSE /\ flushed2 = FALSE
  /\ callback = "none"
  /\ seen = 0
  /\ continued = FALSE
  /\ continuedRoot = "r1"

Update(root, lane) ==
  /\ callback = "none"
  /\ lane \in Lanes \ {"none"}
  /\ microtasks' = Ensure(microtasks)
  /\ continued' = FALSE
  /\ IF root = "r1"
       THEN /\ lane1' = lane /\ scheduled1' = TRUE /\ flushed1' = FALSE
            /\ UNCHANGED <<lane2, scheduled2, flushed2>>
       ELSE /\ lane2' = lane /\ scheduled2' = TRUE /\ flushed2' = FALSE
            /\ UNCHANGED <<lane1, scheduled1, flushed1>>
  /\ UNCHANGED <<mint, node1, node2, count1, count2, callback, seen, continuedRoot>>

Process(scheduled, lane, node, count, flushed, id) ==
  IF ~scheduled THEN
    [lane |-> lane, node |-> node, count |-> count, scheduled |-> scheduled,
     flushed |-> flushed, mint |-> id]
  ELSE IF lane \in FlushLanes THEN
    [lane |-> "none", node |-> 0, count |-> 0, scheduled |-> FALSE,
     flushed |-> TRUE, mint |-> id]
  ELSE IF lane \in TaskLanes /\ count = 0 THEN
    [lane |-> lane, node |-> id, count |-> 1, scheduled |-> TRUE,
     flushed |-> FALSE, mint |-> id + 1]
  ELSE IF lane \in TaskLanes THEN
    [lane |-> lane, node |-> node, count |-> count, scheduled |-> TRUE,
     flushed |-> FALSE, mint |-> id]
  ELSE
    [lane |-> lane, node |-> 0, count |-> 0, scheduled |-> FALSE,
     flushed |-> flushed, mint |-> id]

RunMicrotask ==
  /\ microtasks # 0
  /\ callback = "none"
  /\ LET first == Process(scheduled1, lane1, node1, count1, flushed1, mint)
         second == Process(scheduled2, lane2, node2, count2, flushed2, first.mint)
     IN /\ lane1' = first.lane /\ node1' = first.node /\ count1' = first.count
        /\ scheduled1' = first.scheduled /\ flushed1' = first.flushed
        /\ lane2' = second.lane /\ node2' = second.node /\ count2' = second.count
        /\ scheduled2' = second.scheduled /\ flushed2' = second.flushed
        /\ mint' = second.mint
  /\ microtasks' = 0
  /\ continued' = FALSE
  /\ UNCHANGED <<callback, seen, continuedRoot>>

BeginCallback(root) ==
  /\ microtasks = 0
  /\ callback = "none"
  /\ IF root = "r1" THEN node1 # 0 ELSE node2 # 0
  /\ callback' = root
  /\ seen' = IF root = "r1" THEN node1 ELSE node2
  /\ continued' = FALSE
  /\ UNCHANGED <<microtasks, mint, lane1, lane2, node1, node2, count1, count2,
                scheduled1, scheduled2, flushed1, flushed2, continuedRoot>>

FinishCallback(root, outcome) ==
  /\ callback = root
  /\ outcome = "same" => (IF root = "r1" THEN node1 = seen ELSE node2 = seen)
  /\ callback' = "none"
  /\ IF outcome = "same" THEN
       /\ continued' = TRUE /\ continuedRoot' = root
       /\ UNCHANGED <<microtasks, mint, lane1, lane2, node1, node2, count1, count2,
                     scheduled1, scheduled2, flushed1, flushed2, seen>>
     ELSE IF outcome = "fresh" THEN
       /\ continued' = FALSE /\ mint' = mint + 1
       /\ IF root = "r1"
            THEN /\ lane1' = "concurrent" /\ node1' = mint /\ count1' = 1
                 /\ scheduled1' = TRUE /\ flushed1' = FALSE
                 /\ UNCHANGED <<lane2, node2, count2, scheduled2, flushed2>>
            ELSE /\ lane2' = "concurrent" /\ node2' = mint /\ count2' = 1
                 /\ scheduled2' = TRUE /\ flushed2' = FALSE
                 /\ UNCHANGED <<lane1, node1, count1, scheduled1, flushed1>>
       /\ UNCHANGED <<microtasks, seen, continuedRoot>>
     ELSE IF outcome = "sync" \/ outcome = "gesture" THEN
       /\ continued' = FALSE /\ microtasks' = Ensure(microtasks)
       /\ IF root = "r1"
            THEN /\ lane1' = outcome /\ node1' = 0 /\ count1' = 0
                 /\ scheduled1' = TRUE /\ flushed1' = FALSE
                 /\ UNCHANGED <<lane2, node2, count2, scheduled2, flushed2>>
            ELSE /\ lane2' = outcome /\ node2' = 0 /\ count2' = 0
                 /\ scheduled2' = TRUE /\ flushed2' = FALSE
                 /\ UNCHANGED <<lane1, node1, count1, scheduled1, flushed1>>
       /\ UNCHANGED <<mint, seen, continuedRoot>>
     ELSE
       /\ outcome = "idle" /\ continued' = FALSE
       /\ IF root = "r1"
            THEN /\ lane1' = "none" /\ node1' = 0 /\ count1' = 0 /\ scheduled1' = FALSE
                 /\ UNCHANGED <<lane2, node2, count2, scheduled2>>
            ELSE /\ lane2' = "none" /\ node2' = 0 /\ count2' = 0 /\ scheduled2' = FALSE
                 /\ UNCHANGED <<lane1, node1, count1, scheduled1>>
       /\ UNCHANGED <<microtasks, mint, flushed1, flushed2, seen, continuedRoot>>

ContractNext ==
  \/ \E root \in Roots, lane \in Lanes \ {"none"} : Update(root, lane)
  \/ RunMicrotask
  \/ \E root \in Roots : BeginCallback(root)
  \/ \E root \in Roots, outcome \in Outcomes : FinishCallback(root, outcome)

Behavior(step) == Init /\ [][step]_vars
====
