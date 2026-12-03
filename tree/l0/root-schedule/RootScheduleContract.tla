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
EXTENDS Integers, FiniteSets, Sequences, TLC

CONSTANTS Roots, MaxSteps, ExperimentalCutoff
ASSUME IsFiniteSet(Roots) /\ Roots # {} /\ MaxSteps \in Nat /\ ExperimentalCutoff \in BOOLEAN

\* ScheduleBoundary supplies the scheduler assumptions (LLP 0005 B5).
\* A task starts only after sync work, the earliest expiration runs first,
\* expired work does not yield, and continuations keep their expiration.
\* This contract has no queue, clock, or expiration. Scheduler turns are
\* enabled in any order inside a window. A host orders them by priority,
\* then age, as ScheduleBoundary assumes.
SingleLanes == {"sync", "gesture", "concurrent", "ordinary"}
Outcomes == {"same", "fresh", "sync", "gesture", "idle"}
TurnKinds == {"tracked", "detached", "passive"}

GestureTransitions == ExperimentalCutoff
FlushOrdinaryOnClaim == ExperimentalCutoff

VARIABLES microtasks, mint, schedule, order, callback, seen, continued,
          continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip, steps

vars == <<microtasks, mint, schedule, order, callback, seen, continued, continuedRoot, eventClaimed, gestureWalk,
          slicing, passive, wip>>
\* slicing: a Scheduler window (one host macrotask) is open.
\* passive: a transition commit left passive effects to flush.
\* wip: the root whose transition render yielded and is still in progress.
WindowVars == <<slicing, passive, wip>>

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

\* rendered means the active gesture rendered and its lane is blocked:
\* its commit is suspended, or restarted records that a later render
\* cancelled that commit. The lane remains pending until the gesture
\* completes (outside this host window). A commit or an update clears it.
EmptyRoot ==
  [lane |-> "none", node |-> 0, count |-> 0, scheduled |-> FALSE,
   flushed |-> FALSE, rendered |-> FALSE, restarted |-> FALSE, gesture |-> FALSE,
   ordinary |-> FALSE, detached |-> 0]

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
  /\ slicing = FALSE
  /\ passive = FALSE
  /\ wip = "none"

Update(root, lane, claimsTransition) ==
  /\ callback = "none" /\ ~slicing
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
                                 ![root].rendered = FALSE,
                                 ![root].restarted = FALSE]
  /\ UNCHANGED <<order, mint, callback, seen, continuedRoot, gestureWalk, slicing, passive, wip>>

HasSync(r) == r.lane \in {"sync", "both"}
ClaimedCutoff == FlushOrdinaryOnClaim /\ eventClaimed
Flushes(r) == HasSync(r) \/ (ClaimedCutoff /\ r.ordinary)

\* Highest-priority selection combines sync, continuous and default lanes.
\* A gesture requires that only the gesture lane is selected. Either the
\* initial walk or a follow-up may select it after ordinary work flushes.
OrdinaryAfter(r) == r.ordinary /\ ~Flushes(r)
RendersGesture(r, gesturePhase) ==
  r.scheduled /\ r.gesture /\ ~r.rendered /\ ~OrdinaryAfter(r) /\ gesturePhase # 0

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
  IN \* A commit's sync pass can render the gesture and leave the task.
     \* The walk cancels it because the commit is suspended.
     IF r.rendered /\ ~r.restarted /\ r.node # 0
     THEN [r EXCEPT !.node = 0, !.count = 0, !.scheduled = FALSE]
     ELSE IF ~r.scheduled THEN r
     ELSE [lane |-> lane, gesture |-> gesture, scheduled |-> keep, restarted |-> r.restarted,
           ordinary |-> ordinary, flushed |-> Flushes(r), rendered |-> (r.rendered \/ renderNow),
           detached |-> r.detached + (IF DetachesOrdinaryTask(r) THEN 1 ELSE 0),
           node |-> IF ~keep THEN 0 ELSE IF Allocates(root) THEN id ELSE r.node,
           count |-> IF keep THEN 1 ELSE 0]

RunMicrotask ==
  /\ microtasks # 0
  /\ callback = "none" /\ ~slicing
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
  \* A sync render first flushes passive effects and discards a
  \* render in progress on any root.
  /\ LET renders == gestureWalk' # 0 \/
                     \E root \in Roots : schedule[root].scheduled /\ Flushes(schedule[root])
     IN /\ passive' = (passive /\ ~renders)
        /\ wip' = IF renders THEN "none" ELSE wip
  /\ UNCHANGED <<order, callback, seen, continuedRoot, slicing>>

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
  /\ microtasks = 0 /\ callback = "none" /\ ~slicing
  /\ (TrackedGestureTask(root) \/ DetachedGestureTask(root))
  /\ schedule' = [schedule EXCEPT ![root] = AfterGestureFlush(root)]
  /\ continued' = FALSE /\ gestureWalk' = 0
  /\ UNCHANGED <<microtasks, mint, order, callback, seen, continuedRoot, eventClaimed, slicing, passive, wip>>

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
  /\ microtasks = 0 /\ callback = "none" /\ ~slicing
  /\ PlainTrackedTask(schedule[root])
  /\ schedule' = [schedule EXCEPT ![root] = AfterTrackedSlice(@, mint, untilPaint)]
  /\ mint' = IF SliceReplacesTask(schedule[root]) THEN mint + 1 ELSE mint
  /\ continued' = FALSE
  /\ UNCHANGED <<microtasks, order, callback, seen, continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip>>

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
  /\ microtasks = 0 /\ callback = "none" /\ ~slicing
  /\ IdleDetachedTask(root)
  /\ schedule' = [schedule EXCEPT ![root].detached = 0]
  /\ UNCHANGED <<microtasks, mint, order, callback, seen, continued, continuedRoot,
                 eventClaimed, gestureWalk, slicing, passive, wip>>

BeginCallback(root) ==
  /\ microtasks = 0
  /\ callback = "none" /\ ~slicing
  /\ schedule[root].node # 0
  /\ callback' = root
  /\ seen' = schedule[root].node
  /\ continued' = FALSE
  /\ UNCHANGED <<order, microtasks, mint, schedule, continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip>>

FinishCallback(root, outcome) ==
  /\ callback = root
  /\ (GestureTransitions \/ outcome # "gesture")
  /\ outcome = "same" => schedule[root].node = seen
  /\ callback' = "none"
  /\ UNCHANGED <<order, seen, gestureWalk, slicing, passive, wip>>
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
  /\ callback = "none" /\ ~slicing
  /\ schedule[root].node # 0
  /\ seen' = schedule[root].node
  /\ continued' = retainsTask
  /\ IF retainsTask THEN continuedRoot' = root /\ UNCHANGED schedule
     ELSE /\ UNCHANGED continuedRoot
          /\ schedule' = [schedule EXCEPT ![root].lane = "none", ![root].ordinary = FALSE,
                ![root].node = 0, ![root].count = 0, ![root].scheduled = FALSE, ![root].gesture = FALSE]
  /\ UNCHANGED <<order, microtasks, mint, callback, eventClaimed, gestureWalk, slicing, passive, wip>>

\* ---- Scheduler windows ----
\* One Scheduler run (one host macrotask) runs queued callbacks back to back
\* without a microtask checkpoint between them. A turn is one callback.
\* ReactFiberRootScheduler.js:483 flushes pending passive effects, selects
\* lanes again, performs the work and reschedules only its own root.
\* ReactFiberWorkLoop.js:1273 then ensures a walk. Every commit ends with the
\* sync pass at ReactFiberRootScheduler.js:204-205, which renders an eligible
\* gesture on any scheduled root and leaves that root's task queued.

\* The gesture lane is the highest unblocked lane: sync and ordinary lanes
\* come first, and a transition lane comes after it.
EligibleGesture(r) == r.gesture /\ ~r.rendered /\ ~r.ordinary /\ ~HasSync(r)

\* The sync pass after a commit or a passive flush. A sync render first
\* flushes passive effects and discards any render in progress.
SyncPass(st) ==
  LET eligible == {root \in Roots : EligibleGesture(st.schedule[root])}
      ordered == [i \in DOMAIN order |-> IF order[i] \in eligible THEN 1 ELSE 0]
      n == Cardinality(eligible)
  IN [st EXCEPT
       !.schedule = [root \in Roots |->
         IF root \in eligible
         THEN [st.schedule[root] EXCEPT !.rendered = TRUE, !.restarted = FALSE, !.flushed = FALSE]
         ELSE st.schedule[root]],
       !.events = @ \o [i \in 1..n |-> "gesture"],
       !.rendered = @ \/ n # 0,
       !.passive = @ /\ n = 0,
       !.wip = IF n # 0 THEN "none" ELSE @]

\* The highest pending lane class. A walk keeps a root's task only if this
\* class is unchanged (ReactFiberRootScheduler.js:427). A host uses it.
LaneClass(r) ==
  IF r.ordinary THEN "ordinary"
  ELSE IF r.gesture /\ ~r.rendered THEN "gesture"
  ELSE IF r.lane \in {"concurrent", "both"} THEN "transition"
  ELSE "none"

FlushPassive(st) ==
  IF st.passive THEN SyncPass([st EXCEPT !.passive = FALSE]) ELSE st

\* Commit the selected lanes, then run the sync pass. A transition commit
\* also clears a blocked gesture lane and queues a passive-effects callback
\* (queued). The sync pass may flush those effects before it runs.
CommitWork(st, root, ordinary, effects) ==
  LET r == st.schedule[root]
      done == [r EXCEPT !.ordinary = IF ordinary THEN FALSE ELSE @,
                        !.lane = IF ordinary THEN @ ELSE "none",
                        !.rendered = FALSE, !.restarted = FALSE, !.flushed = FALSE]
  IN SyncPass([st EXCEPT !.schedule[root] = done, !.committed = TRUE, !.queued = @ \/ (~ordinary /\ effects),
                         !.passive = @ \/ (~ordinary /\ effects), !.wip = "none"])

\* kind is the callback that runs. cut stops a fresh transition render at
\* its first yield, as a one-yield Scheduler run does. preempt selects
\* continuous work ahead of a transition render in progress. Default work
\* does not preempt it (ReactFiberLane.js:344-347). same says that the
\* transition render only repeats the committed state, because a later
\* higher-priority update already committed it. That render bails out at
\* the component, so it has no yield point after its log, and its commit
\* has no passive effects. The contract does not track values.
TurnResult(root, kind, cut, preempt, same) ==
  LET st0 == [schedule |-> schedule, mint |-> mint, passive |-> passive, wip |-> wip,
              events |-> <<>>, rendered |-> FALSE, committed |-> FALSE, yielded |-> FALSE, queued |-> FALSE]
      st1 == FlushPassive(st0)
      r == st1.schedule[root]
      transition == r.lane \in {"concurrent", "both"}
      \* Only a higher-priority lane interrupts the render in progress.
      \* Default work is the exception that does not.
      resume == st1.wip = root /\ transition /\
                IF r.ordinary THEN ~preempt ELSE ~(r.gesture /\ ~r.rendered)
      \* A concurrent render checks for a yield before its first unit. After
      \* a log in a cut run it starts, cancels a suspended gesture commit,
      \* and yields with no new log or progress.
      stalled == cut /\ st1.events # <<>>
      worked ==
        IF kind = "passive" THEN st1
        ELSE IF resume /\ stalled
             THEN [st1 EXCEPT !.rendered = TRUE, !.yielded = TRUE]
        ELSE IF resume THEN CommitWork(st1, root, FALSE, TRUE)
        ELSE IF r.ordinary
             THEN CommitWork([st1 EXCEPT !.events = Append(@, root), !.rendered = TRUE], root, TRUE, TRUE)
        ELSE IF r.gesture /\ ~r.rendered
             THEN [st1 EXCEPT !.events = Append(@, "gesture"), !.rendered = TRUE, !.wip = "none",
                              !.schedule[root].rendered = TRUE, !.schedule[root].restarted = FALSE]
        ELSE IF transition /\ stalled
             THEN [st1 EXCEPT !.rendered = TRUE, !.yielded = TRUE, !.wip = "none",
                              !.schedule[root].restarted = r.rendered]
        ELSE IF transition /\ cut /\ ~same
             \* A fresh render cancels a suspended gesture commit.
             THEN [st1 EXCEPT !.events = Append(@, root), !.rendered = TRUE, !.yielded = TRUE,
                              !.wip = root, !.schedule[root].restarted = r.rendered]
        ELSE IF transition
             THEN CommitWork([st1 EXCEPT !.events = Append(@, root), !.rendered = TRUE], root, FALSE, ~same)
        ELSE st1
      idle == kind # "passive" /\ ~resume /\ ~r.ordinary /\ ~(r.gesture /\ ~r.rendered) /\ ~transition
      w == worked.schedule[root]
      remains == w.ordinary \/ w.lane # "none" \/ (w.gesture /\ ~w.rendered)
      cancel == ~remains \/ (w.rendered /\ ~w.restarted)
      fresh == ~cancel /\ (worked.committed \/ w.node = 0)
      node == IF cancel THEN 0 ELSE IF fresh THEN worked.mint ELSE w.node
      continues == ~worked.committed /\ ~cancel /\ ~fresh /\ r.node # 0
      rescheduled ==
        [w EXCEPT !.node = node, !.count = IF node = 0 THEN 0 ELSE 1, !.scheduled = (node # 0),
                  \* A commit unlinks the tracked task of its root without
                  \* cancelling it (ReactFiberWorkLoop.js:3775).
                  !.detached = @ - (IF kind = "detached" /\ ~continues THEN 1 ELSE 0)
                                 + (IF worked.committed /\ r.node # 0 /\ kind # "tracked" THEN 1 ELSE 0)]
      final ==
        IF kind = "passive" \/ idle
        THEN [worked EXCEPT !.schedule[root].detached = IF kind = "detached" THEN @ - 1 ELSE @]
        ELSE [worked EXCEPT !.schedule[root] = rescheduled, !.mint = IF fresh THEN @ + 1 ELSE @]
  IN [final EXCEPT !.yielded = worked.yielded, !.committed = worked.committed]
     @@ [continues |-> kind # "passive" /\ ~idle /\ continues, idle |-> idle]

OpenWindow ==
  /\ microtasks = 0 /\ callback = "none" /\ ~slicing
  /\ slicing' = TRUE
  /\ UNCHANGED <<microtasks, mint, schedule, order, callback, seen, continued, continuedRoot,
                 eventClaimed, gestureWalk, passive, wip>>

CloseWindow ==
  /\ slicing
  /\ slicing' = FALSE /\ continued' = FALSE
  /\ UNCHANGED <<microtasks, mint, schedule, order, callback, seen, continuedRoot,
                 eventClaimed, gestureWalk, passive, wip>>

TurnEnabled(root, kind) ==
  CASE kind = "tracked" -> schedule[root].node # 0
    [] kind = "detached" -> schedule[root].detached > 0
    [] OTHER -> TRUE

RunTurn(root, kind, cut, preempt, same) ==
  /\ slicing /\ callback = "none"
  /\ TurnEnabled(root, kind)
  /\ LET res == TurnResult(root, kind, cut, preempt, same)
     IN /\ schedule' = res.schedule
        /\ mint' = res.mint
        /\ passive' = res.passive
        /\ wip' = res.wip
        /\ microtasks' = IF res.rendered THEN Ensure(microtasks) ELSE microtasks
  /\ continued' = FALSE /\ gestureWalk' = 0
  /\ UNCHANGED <<order, callback, seen, continuedRoot, eventClaimed, slicing>>

ContractNext ==
  \/ \E root \in Roots, lane \in SingleLanes, claimsTransition \in BOOLEAN : Update(root, lane, claimsTransition)
  \/ RunMicrotask
  \/ \E root \in Roots : RunGestureCallback(root) \/ ConsumeIdleDetachedTask(root)
  \/ \E root \in Roots, untilPaint \in BOOLEAN : RunTrackedSlice(root, untilPaint)
  \/ \E root \in Roots : BeginCallback(root)
  \/ \E root \in Roots, retainsTask \in BOOLEAN : YieldCallback(root, retainsTask)
  \/ \E root \in Roots, outcome \in Outcomes : FinishCallback(root, outcome)
  \/ OpenWindow \/ CloseWindow
  \/ \E root \in Roots, kind \in TurnKinds, cut, preempt, same \in BOOLEAN : RunTurn(root, kind, cut, preempt, same)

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
       /\ ((ENABLED Update(root, "gesture", TRUE)) <=> (ExperimentalCutoff /\ callback = "none" /\ ~slicing))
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
      (GestureTransitions /\ microtasks = 0 /\ callback = "none" /\ ~slicing /\
       (TrackedGestureTask(root) \/ DetachedGestureTask(root)))
\* A sync pass inside a Scheduler window can leave the task of a rendered
\* gesture queued until the next walk. A render that cancelled the
\* suspended commit keeps its task.
\* @ref LLP 0013#b7 @source DERIVED
RenderedGestureLeavesNoTask ==
  \A root \in Roots :
    schedule[root].rendered =>
      /\ schedule[root].gesture
      /\ (schedule[root].node = 0 \/ schedule[root].restarted \/ slicing \/ microtasks # 0)
      /\ (schedule[root].node = 0) = (schedule[root].count = 0)
      /\ (~schedule[root].restarted => (schedule[root].node = 0 \/ ~schedule[root].scheduled \/ slicing \/ microtasks # 0))
====
