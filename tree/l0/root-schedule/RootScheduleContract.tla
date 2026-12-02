---- MODULE RootScheduleContract ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea:
\* ReactFiberRootScheduler.js:304, 412, 483.
EXTENDS Integers, FiniteSets, TLC

CONSTANTS Roots, MaxSteps
ASSUME IsFiniteSet(Roots) /\ Roots # {} /\ MaxSteps \in Nat

\* ScheduleBoundary supplies the scheduler assumptions (LLP 0005 B5).
\* A task starts only after sync work, the earliest expiration runs first,
\* expired work does not yield, and continuations keep their expiration.
\* This contract has no queue, clock, or expiration.
SingleLanes == {"sync", "gesture", "concurrent"}
Outcomes == {"same", "fresh", "sync", "gesture", "idle"}

VARIABLES microtasks, mint, schedule, order, callback, seen, continued,
          continuedRoot, steps

vars == <<microtasks, mint, schedule, order, callback, seen, continued, continuedRoot>>

\* Renaming roots also renames the entries of order, preserving each
\* root's sweep position and the order of numeric task allocation.
RootSymmetry == Permutations(Roots)

Ensure(pending) == IF pending = 0 THEN 1 ELSE pending

NextLane(current, lane) ==
  IF current = "none" \/ current = lane THEN lane
  ELSE IF (current \in {"sync", "concurrent", "both"}) /\ (lane \in {"sync", "concurrent"})
       THEN "both"
       ELSE lane

EmptyRoot ==
  [lane |-> "none", node |-> 0, count |-> 0, scheduled |-> FALSE,
   flushed |-> FALSE, rendered |-> FALSE]

Init ==
  /\ microtasks = 0
  /\ mint = 1
  /\ schedule = [root \in Roots |-> EmptyRoot]
  /\ order \in {o \in [1..Cardinality(Roots) -> Roots] : {o[i] : i \in DOMAIN o} = Roots}
  /\ callback = "none"
  /\ seen = 0
  /\ continued = FALSE
  /\ continuedRoot = order[1]

Update(root, lane) ==
  /\ callback = "none"
  /\ lane \in SingleLanes
  /\ microtasks' = Ensure(microtasks)
  /\ continued' = FALSE
  /\ schedule' = [schedule EXCEPT ![root].lane = NextLane(@, lane),
                                 ![root].scheduled = TRUE,
                                 ![root].flushed = FALSE,
                                 ![root].rendered = FALSE]
  /\ UNCHANGED <<order, mint, callback, seen, continuedRoot>>

\* All roots see the same pre-state when deciding whether to flush a gesture.
OtherPureSync(root) ==
  \E other \in Roots \ {root} : schedule[other].scheduled /\ schedule[other].lane = "sync"

Allocates(root) ==
  LET r == schedule[root]
  IN r.scheduled /\ r.count = 0 /\ r.lane \in {"both", "concurrent", "gesture"}

Settle(root, id) ==
  LET r == schedule[root]
  IN IF ~r.scheduled THEN r
     ELSE IF r.lane = "sync" THEN [EmptyRoot EXCEPT !.flushed = TRUE, !.rendered = r.rendered]
     ELSE IF r.lane = "gesture" /\ r.count > 0 /\ OtherPureSync(root) THEN
       [EmptyRoot EXCEPT !.lane = r.lane, !.flushed = TRUE, !.rendered = TRUE]
     ELSE IF r.lane \in {"both", "concurrent", "gesture"} THEN
       [r EXCEPT !.lane = IF @ = "both" THEN "concurrent" ELSE @,
                 !.node = IF Allocates(root) THEN id ELSE @,
                 !.count = IF Allocates(root) THEN 1 ELSE @,
                 !.flushed = r.lane = "both"]
     ELSE [r EXCEPT !.node = 0, !.count = 0, !.scheduled = FALSE]

RunMicrotask ==
  /\ microtasks # 0
  /\ callback = "none"
  /\ LET fresh == {i \in DOMAIN order : Allocates(order[i])}
     IN /\ schedule' =
             [root \in Roots |->
               Settle(root, mint + Cardinality({i \in fresh :
                 \E j \in DOMAIN order : order[j] = root /\ i < j}))]
        /\ mint' = mint + Cardinality(fresh)
  /\ microtasks' = 0
  /\ continued' = FALSE
  /\ UNCHANGED <<order, callback, seen, continuedRoot>>

BeginCallback(root) ==
  /\ microtasks = 0
  /\ callback = "none"
  /\ schedule[root].node # 0
  /\ callback' = root
  /\ seen' = schedule[root].node
  /\ continued' = FALSE
  /\ UNCHANGED <<order, microtasks, mint, schedule, continuedRoot>>

FinishCallback(root, outcome) ==
  /\ callback = root
  /\ outcome = "same" => schedule[root].node = seen
  /\ callback' = "none"
  /\ UNCHANGED <<order, seen>>
  /\ IF outcome = "same" THEN
       /\ continued' = TRUE /\ continuedRoot' = root
       /\ UNCHANGED <<microtasks, mint, schedule>>
     ELSE
       /\ continued' = FALSE /\ UNCHANGED continuedRoot
       /\ CASE outcome = "fresh" ->
                 /\ mint' = mint + 1 /\ UNCHANGED microtasks
                 /\ schedule' = [schedule EXCEPT ![root].lane = "concurrent",
                        ![root].node = mint, ![root].count = 1,
                        ![root].scheduled = TRUE, ![root].flushed = FALSE]
            [] outcome \in {"sync", "gesture"} ->
                 /\ microtasks' = Ensure(microtasks) /\ UNCHANGED mint
                 /\ schedule' = [schedule EXCEPT ![root].lane = outcome,
                        ![root].node = 0, ![root].count = 0,
                        ![root].scheduled = TRUE, ![root].flushed = FALSE]
            [] OTHER ->
                 /\ outcome = "idle" /\ UNCHANGED <<mint, microtasks>>
                 /\ schedule' = [schedule EXCEPT ![root].lane = "none",
                        ![root].node = 0, ![root].count = 0, ![root].scheduled = FALSE]

ContractNext ==
  \/ \E root \in Roots, lane \in SingleLanes : Update(root, lane)
  \/ RunMicrotask
  \/ \E root \in Roots : BeginCallback(root)
  \/ \E root \in Roots, outcome \in Outcomes : FinishCallback(root, outcome)

Behavior(step) == Init /\ [][step]_vars

\* MaxSteps limits the standalone check, not the imported behavior.
CheckInit == Init /\ steps = 0
CheckNext ==
  IF steps < MaxSteps THEN ContractNext /\ steps' = steps + 1
  ELSE UNCHANGED <<vars, steps>>

Spec == CheckInit /\ [][CheckNext]_<<vars, steps>>
\* @ref LLP 0013#b7 @source DERIVED
RenderedGestureLeavesNoTask ==
  \A root \in Roots :
    schedule[root].rendered =>
      schedule[root].node = 0 /\ schedule[root].count = 0 /\ ~schedule[root].scheduled
====
