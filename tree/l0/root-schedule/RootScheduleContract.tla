---- MODULE RootScheduleContract ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea:
\* ReactFiberRootScheduler.js:304, 412, 483.
\* ExperimentalCutoff follows enableDefaultTransitionIndicator, which is
\* __EXPERIMENTAL__ (ReactFeatureFlags.js:121). TRUE grades the experimental
\* pin (ReactFiberRootScheduler.js:247-253 sets the claimed DefaultLane cutoff).
\* FALSE grades React 19.3.1 (no claimed cutoff). Both values use the same
\* schedule rules and are checked. Q50 excludes gesture updates and gesture
\* callback outcomes under FALSE. React 19.3.1 has no gesture entry and no
\* graded build supports gestures without the cutoff. Under Q51, the
\* GestureTransitions and FlushOrdinaryOnClaim operators express the two
\* capabilities separately, both derived from this one constant. See LLP 0013 B7.
EXTENDS Integers, FiniteSets, TLC

CONSTANTS Roots, MaxSteps, ExperimentalCutoff
ASSUME IsFiniteSet(Roots) /\ Roots # {} /\ MaxSteps \in Nat /\ ExperimentalCutoff \in BOOLEAN

\* ScheduleBoundary supplies the scheduler assumptions (LLP 0005 B5).
\* A task starts only after sync work, the earliest expiration runs first,
\* expired work does not yield, and continuations keep their expiration.
\* This contract has no queue, clock, or expiration.
SingleLanes == {"sync", "gesture", "concurrent", "ordinary"}
Outcomes == {"same", "fresh", "sync", "gesture", "idle"}

GestureTransitions == ExperimentalCutoff
FlushOrdinaryOnClaim == ExperimentalCutoff

VARIABLES microtasks, mint, schedule, order, callback, seen, continued,
          continuedRoot, eventClaimed, gestureWalk, steps

vars == <<microtasks, mint, schedule, order, callback, seen, continued, continuedRoot, eventClaimed, gestureWalk>>

\* Renaming roots also renames the entries of order, preserving each
\* root's sweep position and the order of numeric task allocation.
RootSymmetry == Permutations(Roots)

Ensure(pending) == IF pending = 0 THEN 1 ELSE pending

NextLane(current, lane) ==
  IF lane \in {"gesture", "ordinary"} THEN current
  ELSE IF current = "none" \/ current = lane THEN lane
  ELSE IF (current \in {"sync", "concurrent", "both"}) /\ (lane \in {"sync", "concurrent"})
       THEN "both"
       ELSE lane

\* rendered means the active gesture has a suspended commit. Its lane
\* remains pending until the gesture completes (outside this host window).
EmptyRoot ==
  [lane |-> "none", node |-> 0, count |-> 0, scheduled |-> FALSE,
   flushed |-> FALSE, rendered |-> FALSE, gesture |-> FALSE, ordinary |-> FALSE, detached |-> 0]

Init ==
  /\ microtasks = 0
  /\ eventClaimed = FALSE
  /\ gestureWalk = 0
  /\ mint = 1
  /\ schedule = [root \in Roots |-> EmptyRoot]
  /\ order \in {o \in [1..Cardinality(Roots) -> Roots] : {o[i] : i \in DOMAIN o} = Roots}
  /\ callback = "none"
  /\ seen = 0
  /\ continued = FALSE
  /\ continuedRoot = order[1]

Update(root, lane, claimsTransition) ==
  /\ callback = "none"
  /\ lane \in SingleLanes
  /\ (GestureTransitions \/ lane # "gesture")
  /\ eventClaimed' = (eventClaimed \/ claimsTransition)
  /\ microtasks' = Ensure(microtasks)
  /\ continued' = FALSE
  /\ schedule' = [schedule EXCEPT ![root].lane = NextLane(@, lane),
                                 ![root].ordinary = (@ \/ lane = "ordinary"),
                                 ![root].gesture = (@ \/ lane = "gesture"),
                                 ![root].scheduled = TRUE,
                                 ![root].flushed = FALSE,
                                 ![root].rendered = FALSE]
  /\ UNCHANGED <<order, mint, callback, seen, continuedRoot, gestureWalk>>

HasSync(r) == r.lane \in {"sync", "both"}
ClaimedCutoff == FlushOrdinaryOnClaim /\ eventClaimed
Flushes(r) == HasSync(r) \/ (ClaimedCutoff /\ r.ordinary)

\* Highest-priority selection combines sync, continuous and default lanes.
\* A gesture requires that only the gesture lane is selected. Either the
\* initial walk or a follow-up may select it after ordinary work flushes.
OrdinaryAfter(r) == r.ordinary /\ ~Flushes(r)
RendersGesture(r, gesturePhase) ==
  r.scheduled /\ r.gesture /\ ~OrdinaryAfter(r) /\ gesturePhase # 0

Allocates(root) ==
  LET r == schedule[root]
  IN r.scheduled /\ (r.gesture \/ r.ordinary \/ r.lane \in {"both", "concurrent"}) /\
     (r.count = 0 \/ r.lane = "sync")

\* A claimed ordinary flush schedules a task before committing that work.
\* The commit forgets that task without canceling it. This can precede
\* both the gesture and the transition the detached task later renders.
DetachesOrdinaryTask(r) ==
  ClaimedCutoff /\ ~HasSync(r) /\ r.ordinary

Settle(root, id, gesturePhase) ==
  LET r == schedule[root]
      lane == IF r.lane = "sync" THEN "none" ELSE IF r.lane = "both" THEN "concurrent" ELSE r.lane
      renderNow == RendersGesture(r, gesturePhase)
      gesture == r.gesture
      ordinary == OrdinaryAfter(r)
      keep == ~renderNow /\ (lane # "none" \/ gesture \/ ordinary)
  IN IF ~r.scheduled THEN r
     ELSE [lane |-> lane, gesture |-> gesture, scheduled |-> keep,
           ordinary |-> ordinary, flushed |-> Flushes(r), rendered |-> (r.rendered \/ renderNow),
           detached |-> r.detached + (IF DetachesOrdinaryTask(r) THEN 1 ELSE 0),
           node |-> IF ~keep THEN 0 ELSE IF Allocates(root) THEN id ELSE r.node,
           count |-> IF keep THEN 1 ELSE 0]

RunMicrotask ==
  /\ microtasks # 0
  /\ callback = "none"
  /\ LET fresh == {i \in DOMAIN order : Allocates(order[i])}
         syncFollowup == \E root \in Roots : Flushes(schedule[root])
         gesturePhase == IF ~ClaimedCutoff THEN 1 ELSE IF syncFollowup THEN 2 ELSE 0
     IN /\ schedule' =
             [root \in Roots |->
               Settle(root, mint + Cardinality({i \in fresh :
                 \E j \in DOMAIN order : order[j] = root /\ i < j}), gesturePhase)]
        /\ mint' = mint + Cardinality(fresh)
        /\ gestureWalk' =
              IF \E root \in Roots : RendersGesture(schedule[root], gesturePhase)
              THEN gesturePhase
              ELSE 0
  /\ microtasks' = 0
  /\ eventClaimed' = FALSE
  /\ continued' = FALSE
  /\ UNCHANGED <<order, callback, seen, continuedRoot>>

TrackedGestureTask(root) ==
  LET r == schedule[root]
  IN r.node # 0 /\ r.gesture /\ ~r.ordinary /\ ~HasSync(r) /\ ~r.rendered

DetachedGestureTask(root) ==
  LET r == schedule[root]
  IN r.detached > 0 /\ r.rendered /\ r.gesture /\ r.lane = "concurrent"

\* If gesture work is eligible, the first detached callback can render
\* the gesture and cancel the tracked task. A second callback can then
\* restart the suspended commit and render the pending transition.
GestureFlushRendersTransition(root) ==
  DetachedGestureTask(root) \/
    (TrackedGestureTask(root) /\ schedule[root].detached >= 2 /\ schedule[root].lane = "concurrent")

AfterGestureFlush(root) ==
  LET r == schedule[root]
      transition == GestureFlushRendersTransition(root)
  IN [r EXCEPT !.lane = IF transition THEN "none" ELSE @,
               !.node = 0, !.count = 0, !.scheduled = FALSE,
               !.flushed = transition, !.rendered = TRUE, !.detached = 0]

RunGestureCallback(root) ==
  /\ GestureTransitions
  /\ microtasks = 0 /\ callback = "none"
  /\ (TrackedGestureTask(root) \/ DetachedGestureTask(root))
  /\ schedule' = [schedule EXCEPT ![root] = AfterGestureFlush(root)]
  /\ continued' = FALSE /\ gestureWalk' = 0
  /\ UNCHANGED <<microtasks, mint, order, callback, seen, continuedRoot, eventClaimed>>

PlainTrackedTask(r) ==
  r.node # 0 /\ ~r.gesture /\ (r.ordinary \/ r.lane = "concurrent")

SliceReplacesTask(r) == r.ordinary /\ r.lane = "concurrent"

\* An ordinary slice can run a higher-priority tracked callback without
\* touching older detached work. At a transition paint with residue, an
\* older detached callback can run while the commit detaches the tracked
\* node in its place. A pre-paint yield does not finish the transition.
AfterTrackedSlice(r, id, untilPaint) ==
  LET keep == r.lane = "concurrent" /\ (r.ordinary \/ ~untilPaint)
  IN [r EXCEPT !.ordinary = FALSE, !.lane = IF keep THEN "concurrent" ELSE "none",
               !.node = IF ~keep THEN 0 ELSE IF r.ordinary THEN id ELSE r.node,
               !.count = IF keep THEN 1 ELSE 0, !.scheduled = keep, !.flushed = FALSE]

RunTrackedSlice(root, untilPaint) ==
  /\ microtasks = 0 /\ callback = "none"
  /\ PlainTrackedTask(schedule[root])
  /\ schedule' = [schedule EXCEPT ![root] = AfterTrackedSlice(@, mint, untilPaint)]
  /\ mint' = IF SliceReplacesTask(schedule[root]) THEN mint + 1 ELSE mint
  /\ continued' = FALSE
  /\ UNCHANGED <<microtasks, order, callback, seen, continuedRoot, eventClaimed, gestureWalk>>

\* The host's full flush folds all ordinary and transition slices of
\* one non-gesture root, followed by any idle detached turns.
AfterPlainFlush(r) ==
  [r EXCEPT !.ordinary = FALSE, !.lane = "none", !.node = 0,
            !.count = 0, !.scheduled = FALSE, !.flushed = FALSE, !.detached = 0]

\* An already detached task may find no eligible lane at its scheduler turn.
IdleDetachedTask(root) ==
  LET r == schedule[root]
  IN r.detached > 0 /\ r.node = 0 /\ r.lane = "none" /\ ~r.ordinary /\ (~r.gesture \/ r.rendered)

ConsumeIdleDetachedTask(root) ==
  /\ microtasks = 0 /\ callback = "none"
  /\ IdleDetachedTask(root)
  /\ schedule' = [schedule EXCEPT ![root].detached = 0]
  /\ UNCHANGED <<microtasks, mint, order, callback, seen, continued, continuedRoot,
                 eventClaimed, gestureWalk>>

BeginCallback(root) ==
  /\ microtasks = 0
  /\ callback = "none"
  /\ schedule[root].node # 0
  /\ callback' = root
  /\ seen' = schedule[root].node
  /\ continued' = FALSE
  /\ UNCHANGED <<order, microtasks, mint, schedule, continuedRoot, eventClaimed, gestureWalk>>

FinishCallback(root, outcome) ==
  /\ callback = root
  /\ (GestureTransitions \/ outcome # "gesture")
  /\ outcome = "same" => schedule[root].node = seen
  /\ callback' = "none"
  /\ UNCHANGED <<order, seen, gestureWalk>>
  /\ IF outcome = "same" THEN
       /\ continued' = TRUE /\ continuedRoot' = root
       /\ UNCHANGED <<microtasks, mint, schedule, eventClaimed>>
     ELSE
       /\ continued' = FALSE /\ UNCHANGED continuedRoot
       /\ CASE outcome = "fresh" ->
                 /\ mint' = mint + 1 /\ UNCHANGED <<microtasks, eventClaimed>>
                 /\ schedule' = [schedule EXCEPT ![root].lane = "concurrent", ![root].ordinary = FALSE,
                        ![root].node = mint, ![root].count = 1,
                        ![root].scheduled = TRUE, ![root].flushed = FALSE,
                        ![root].gesture = FALSE, ![root].rendered = FALSE]
            [] outcome \in {"sync", "gesture"} ->
                 /\ microtasks' = Ensure(microtasks) /\ UNCHANGED mint
                 /\ eventClaimed' = (outcome = "gesture")
                 /\ schedule' = [schedule EXCEPT ![root].lane = IF outcome = "sync" THEN "sync" ELSE "none",
                        ![root].ordinary = FALSE, ![root].gesture = (outcome = "gesture"), ![root].rendered = FALSE,
                        ![root].node = 0, ![root].count = 0,
                        ![root].scheduled = TRUE, ![root].flushed = FALSE]
            [] OTHER ->
                 /\ outcome = "idle" /\ UNCHANGED <<mint, microtasks, eventClaimed>>
                 /\ schedule' = [schedule EXCEPT ![root].lane = "none", ![root].ordinary = FALSE,
                        ![root].node = 0, ![root].count = 0, ![root].scheduled = FALSE, ![root].gesture = FALSE]

YieldCallback(root, retainsTask) ==
  /\ microtasks = 0
  /\ callback = "none"
  /\ schedule[root].node # 0
  /\ seen' = schedule[root].node
  /\ continued' = retainsTask
  /\ IF retainsTask THEN continuedRoot' = root /\ UNCHANGED schedule
     ELSE /\ UNCHANGED continuedRoot
          /\ schedule' = [schedule EXCEPT ![root].lane = "none", ![root].ordinary = FALSE,
                ![root].node = 0, ![root].count = 0, ![root].scheduled = FALSE, ![root].gesture = FALSE]
  /\ UNCHANGED <<order, microtasks, mint, callback, eventClaimed, gestureWalk>>

ContractNext ==
  \/ \E root \in Roots, lane \in SingleLanes, claimsTransition \in BOOLEAN : Update(root, lane, claimsTransition)
  \/ RunMicrotask
  \/ \E root \in Roots : RunGestureCallback(root) \/ ConsumeIdleDetachedTask(root)
  \/ \E root \in Roots, untilPaint \in BOOLEAN : RunTrackedSlice(root, untilPaint)
  \/ \E root \in Roots : BeginCallback(root)
  \/ \E root \in Roots, retainsTask \in BOOLEAN : YieldCallback(root, retainsTask)
  \/ \E root \in Roots, outcome \in Outcomes : FinishCallback(root, outcome)

Behavior(step) == Init /\ [][step]_vars

\* MaxSteps limits the standalone check, not the imported behavior.
CheckInit == Init /\ steps = 0
CanAdvance(depth) == depth < MaxSteps
CheckNext ==
  IF CanAdvance(steps) THEN ContractNext /\ steps' = steps + 1
  ELSE UNCHANGED <<vars, steps>>

Spec == CheckInit /\ [][CheckNext]_<<vars, steps>>

\* @ref LLP 0013#b5 @source DERIVED
ConfiguredStepBudget ==
  /\ steps <= MaxSteps
  /\ (CanAdvance(steps) <=> steps < MaxSteps)
  /\ ((ENABLED (CheckNext /\ steps' = steps + 1)) <=> steps < MaxSteps)
\* @ref LLP 0013#b7 @source DERIVED
GestureDomainMatchesChannel ==
  /\ (ExperimentalCutoff \/ gestureWalk = 0)
  /\ \A root \in Roots :
       /\ ((ENABLED Update(root, "gesture", TRUE)) <=> (ExperimentalCutoff /\ callback = "none"))
       /\ ((ENABLED FinishCallback(root, "gesture")) <=> (ExperimentalCutoff /\ callback = root))
       /\ (ExperimentalCutoff \/ (~schedule[root].gesture /\ ~schedule[root].rendered))
\* @ref LLP 0013#b7 @source DERIVED
ClaimedWalkRespectsCutoff ==
  (eventClaimed /\ microtasks # 0 /\ callback = "none") =>
    \A root \in Roots :
      (schedule[root].scheduled /\ schedule[root].ordinary /\ ~HasSync(schedule[root])) =>
        ENABLED (RunMicrotask /\ schedule'[root].flushed = ExperimentalCutoff)
\* @ref LLP 0013#b7 @source DERIVED
GestureCallbackRequiresTask ==
  \A root \in Roots :
    (ENABLED RunGestureCallback(root)) <=>
      (GestureTransitions /\ microtasks = 0 /\ callback = "none" /\
       (TrackedGestureTask(root) \/ DetachedGestureTask(root)))
\* @ref LLP 0013#b7 @source DERIVED
RenderedGestureLeavesNoTask ==
  \A root \in Roots :
    schedule[root].rendered =>
      /\ schedule[root].gesture
      /\ schedule[root].node = 0
      /\ schedule[root].count = 0
      /\ ~schedule[root].scheduled
====
