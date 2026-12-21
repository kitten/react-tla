---- MODULE RootScheduleContract ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea:
\* ReactFiberRootScheduler.js:304, 412, 483.
\* ExperimentalCutoff follows enableDefaultTransitionIndicator, which is
\* __EXPERIMENTAL__ (ReactFeatureFlags.js:121). TRUE grades the experimental
\* pin (ReactFiberRootScheduler.js:247-253 sets the claimed DefaultLane cutoff).
\* FALSE grades React 19.3.1 (no claimed cutoff). Both values use the same
\* schedule rules and are checked. Gesture cutoff excludes gesture updates and gesture
\* callback outcomes under FALSE. React 19.3.1 has no gesture entry and no
\* graded build supports gestures without the cutoff. Under gesture admission, the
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
\* The lanes that a commit re-queues on its root. React keeps an update that
\* it dropped as a no-op in the hook queue. A commit that skips that update
\* makes its lane pending with no update call (ReactFiberHooks.js:1380,
\* 3738). This contract does not model the queue. A commit takes the
\* re-queued lanes as an input, as it takes same for values.
Requeues == {"none", "sync", "ordinary", "both"}
Outcomes == {"same", "fresh", "ordinary-left", "both-left", "sync", "gesture", "idle"}
TurnKinds == {"tracked", "detached", "passive"}

GestureTransitions == ExperimentalCutoff
FlushOrdinaryOnClaim == ExperimentalCutoff

VARIABLES microtasks, mint, schedule, order, callback, seen, continued,
          continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip, steps

vars == <<microtasks, mint, schedule, order, callback, seen, continued, continuedRoot, eventClaimed, gestureWalk,
          slicing, passive, wip>>
\* Keep the prime inside the instance for callers that freeze all contract state.
Stay == UNCHANGED vars
\* slicing: a Scheduler window (one host macrotask) is open.
\* passive: a transition commit left passive effects to flush.
\* wip: the root whose transition render yielded and is still in progress.
\* A root's later bit marks a transition that arrived after that render
\* started. It has its own lane and the render in progress does not include it.
\* A root's unbegun bit marks a render in progress that yielded before its
\* first unit of work.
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
   ordinary |-> FALSE, detached |-> 0, later |-> FALSE, unbegun |-> FALSE]

\* Discarding the render in progress merges a later transition back into
\* the root's transition lanes: the next render takes them together.
Cleared(r) == [r EXCEPT !.later = FALSE, !.unbegun = FALSE]
Merged(s, w) == IF w = "none" THEN s ELSE [s EXCEPT ![w] = Cleared(@)]
Drop(st) == [st EXCEPT !.schedule = Merged(st.schedule, st.wip), !.wip = "none"]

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
  \* An update on a root whose gesture commit is suspended resets the
  \* work in progress, which discards a render in progress on any root
  \* (ReactFiberWorkLoop.js:976-986). A transition that arrives while this
  \* root's transition render is in progress gets a later lane.
  /\ LET discards == schedule[root].rendered /\ ~schedule[root].restarted
         kept == IF discards THEN Merged(schedule, wip) ELSE schedule
     IN /\ schedule' = [kept EXCEPT ![root].lane = NextLane(@, lane),
                                    ![root].ordinary = (@ \/ lane = "ordinary"),
                                    ![root].gesture = (@ \/ lane = "gesture"),
                                    ![root].scheduled = TRUE,
                                    ![root].flushed = FALSE,
                                    ![root].rendered = FALSE,
                                    ![root].restarted = FALSE,
                                    ![root].later = (@ \/ (lane = "concurrent" /\ wip = root /\ ~discards))]
        /\ wip' = IF discards THEN "none" ELSE wip
  /\ UNCHANGED <<order, mint, callback, seen, continuedRoot, gestureWalk, slicing, passive>>

HasSync(r) == r.lane \in {"sync", "both"}
ClaimedCutoff == FlushOrdinaryOnClaim /\ eventClaimed
Flushes(r) == HasSync(r) \/ (ClaimedCutoff /\ r.ordinary)

\* Highest-priority selection combines sync, continuous and default lanes.
\* A gesture requires that only the gesture lane is selected. Either the
\* initial walk or a follow-up may select it after ordinary work flushes.
OrdinaryAfter(r) == r.ordinary /\ ~Flushes(r)
RendersGesture(r, gesturePhase) ==
  r.scheduled /\ r.gesture /\ ~r.rendered /\ ~OrdinaryAfter(r) /\ gesturePhase # 0

\* A root that flushes in the drain loses its task: a sync walk cancels it
\* (ReactFiberRootScheduler.js:419-427) and a claimed ordinary commit
\* unlinks it. The follow-up walk schedules a new task for what remains.
Allocates(root, stays) ==
  LET r == schedule[root]
  IN r.scheduled /\ (r.gesture \/ r.ordinary \/ stays \/ r.lane \in {"both", "concurrent"}) /\
     (r.count = 0 \/ Flushes(r))

\* A claimed ordinary flush schedules a task before committing that work.
\* The commit forgets that task without canceling it. This can precede
\* both the gesture and the transition the detached task later renders.
DetachesOrdinaryTask(r) ==
  ClaimedCutoff /\ ~HasSync(r) /\ r.ordinary

\* stays: the flush re-queued ordinary work that this walk does not flush.
\* It blocks the gesture like any pending ordinary work.
Settle(root, id, gesturePhase, stays) ==
  LET r == schedule[root]
      lane == IF r.lane = "sync" THEN "none" ELSE IF r.lane = "both" THEN "concurrent" ELSE r.lane
      renderNow == RendersGesture(r, gesturePhase) /\ ~stays
      gesture == r.gesture
      ordinary == OrdinaryAfter(r) \/ stays
      keep == ~renderNow /\ (lane # "none" \/ gesture \/ ordinary)
  IN \* A commit's sync pass can render the gesture and leave the task.
     \* The walk cancels it because the commit is suspended.
     IF r.rendered /\ ~r.restarted /\ r.node # 0
     THEN [r EXCEPT !.node = 0, !.count = 0, !.scheduled = FALSE]
     ELSE IF ~r.scheduled THEN r
     ELSE [lane |-> lane, gesture |-> gesture, scheduled |-> keep, restarted |-> r.restarted,
           later |-> r.later, unbegun |-> r.unbegun,
           ordinary |-> ordinary, flushed |-> Flushes(r), rendered |-> (r.rendered \/ renderNow),
           detached |-> r.detached + (IF DetachesOrdinaryTask(r) THEN 1 ELSE 0),
           node |-> IF ~keep THEN 0 ELSE IF Allocates(root, stays) THEN id ELSE r.node,
           count |-> IF keep THEN 1 ELSE 0]

\* requeue says whether each flushing root's commit re-queues ordinary
\* work. A flush in a walk always includes the sync lane, so it re-queues
\* no sync lane. A claimed walk flushes the re-queued ordinary work again.
\* In an unclaimed walk that work stays pending.
RunMicrotaskWith(requeue) ==
  /\ microtasks # 0
  /\ callback = "none" /\ ~slicing
  /\ \A root \in Roots :
       /\ requeue[root] \in {"none", "ordinary"}
       /\ requeue[root] # "none" => (schedule[root].scheduled /\ Flushes(schedule[root]))
  /\ LET stays == [root \in Roots |-> requeue[root] = "ordinary" /\ ~ClaimedCutoff]
         fresh == {i \in DOMAIN order : Allocates(order[i], stays[order[i]])}
         syncFollowup == \E root \in Roots : Flushes(schedule[root])
         gesturePhase == IF ~ClaimedCutoff THEN 1 ELSE IF syncFollowup THEN 2 ELSE 0
         gestures == \E root \in Roots : RendersGesture(schedule[root], gesturePhase) /\ ~stays[root]
         \* A sync render first flushes passive effects and discards a
         \* render in progress on any root.
         renders == gestures \/
                    \E root \in Roots : schedule[root].scheduled /\ Flushes(schedule[root])
         settled ==
             [root \in Roots |->
               Settle(root, mint + Cardinality({i \in fresh :
                 \E j \in DOMAIN order : order[j] = root /\ i < j}), gesturePhase, stays[root])]
     IN /\ schedule' = IF renders THEN Merged(settled, wip) ELSE settled
        /\ mint' = mint + Cardinality(fresh)
        /\ gestureWalk' = IF gestures THEN gesturePhase ELSE 0
        /\ passive' = (passive /\ ~renders)
        /\ wip' = IF renders THEN "none" ELSE wip
  /\ microtasks' = 0
  /\ eventClaimed' = FALSE
  /\ continued' = FALSE
  /\ UNCHANGED <<order, callback, seen, continuedRoot, slicing>>

RunMicrotask == RunMicrotaskWith([root \in Roots |-> "none"])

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
               !.flushed = transition, !.rendered = TRUE, !.restarted = FALSE, !.detached = 0]

RunGestureCallback(root) ==
  /\ GestureTransitions
  /\ microtasks = 0 /\ callback = "none" /\ ~slicing
  /\ (TrackedGestureTask(root) \/ DetachedGestureTask(root))
  \* A folded callback renders, so it discards a render in progress.
  /\ schedule' = [Merged(schedule, wip) EXCEPT ![root] = Cleared(AfterGestureFlush(root))]
  /\ continued' = FALSE /\ gestureWalk' = 0 /\ wip' = "none"
  /\ UNCHANGED <<microtasks, mint, order, callback, seen, continuedRoot, eventClaimed, slicing, passive>>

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
  /\ schedule' = [Merged(schedule, wip) EXCEPT ![root] = Cleared(AfterTrackedSlice(schedule[root], mint, untilPaint))]
  /\ mint' = IF SliceReplacesTask(schedule[root]) THEN mint + 1 ELSE mint
  /\ continued' = FALSE /\ wip' = "none"
  /\ UNCHANGED <<microtasks, order, callback, seen, continuedRoot, eventClaimed, gestureWalk, slicing, passive>>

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

\* No callback outcome ends a gesture: its lane stays pending until the
\* gesture completes, which is outside this contract. A callback that
\* finishes the root's other work renders the gesture and suspends its
\* commit (idle). A fresh task keeps the gesture state it found. An update
\* made by the callback (sync, gesture) clears rendered as Update does.
\* Any outcome but same ends a render in progress.
FinishCallback(root, outcome) ==
  /\ callback = root
  /\ (GestureTransitions \/ outcome # "gesture")
  /\ outcome = "same" => schedule[root].node = seen
  /\ callback' = "none"
  /\ UNCHANGED <<order, seen, gestureWalk, slicing, passive>>
  /\ IF outcome = "same" THEN
       /\ continued' = TRUE /\ continuedRoot' = root
       /\ UNCHANGED <<microtasks, mint, schedule, eventClaimed, wip>>
     ELSE
       /\ continued' = FALSE /\ UNCHANGED continuedRoot /\ wip' = "none"
       /\ CASE outcome \in {"ordinary-left", "both-left"} ->
                 \* A resumed transition can finish ahead of pending default
                 \* work. A later transition may also remain on the fresh
                 \* callback. The caller supplies the outcome (LLP 0013 B9).
                 /\ schedule[root].ordinary /\ schedule[root].lane = "concurrent"
                 /\ ~schedule[root].gesture /\ ~schedule[root].later
                 /\ mint' = mint + 1 /\ UNCHANGED <<microtasks, eventClaimed>>
                 /\ schedule' = [Merged(schedule, wip) EXCEPT
                        ![root].lane = IF outcome = "both-left" THEN "concurrent" ELSE "none",
                        ![root].node = mint, ![root].count = 1,
                        ![root].scheduled = TRUE, ![root].flushed = FALSE]
            [] outcome = "fresh" ->
                 /\ mint' = mint + 1 /\ UNCHANGED <<microtasks, eventClaimed>>
                 /\ schedule' = [Merged(schedule, wip) EXCEPT ![root].lane = "concurrent", ![root].ordinary = FALSE,
                        ![root].node = mint, ![root].count = 1,
                        ![root].scheduled = TRUE, ![root].flushed = FALSE]
            [] outcome \in {"sync", "gesture"} ->
                 /\ microtasks' = Ensure(microtasks) /\ UNCHANGED mint
                 /\ eventClaimed' = (outcome = "gesture")
                 /\ schedule' = [Merged(schedule, wip) EXCEPT ![root].lane = IF outcome = "sync" THEN "sync" ELSE "none",
                        ![root].ordinary = FALSE, ![root].gesture = (@ \/ outcome = "gesture"),
                        ![root].rendered = FALSE, ![root].restarted = FALSE,
                        ![root].node = 0, ![root].count = 0,
                        ![root].scheduled = TRUE, ![root].flushed = FALSE]
            [] OTHER ->
                 /\ outcome = "idle" /\ UNCHANGED <<mint, microtasks, eventClaimed>>
                 /\ schedule' = [Merged(schedule, wip) EXCEPT ![root].lane = "none", ![root].ordinary = FALSE,
                        ![root].node = 0, ![root].count = 0, ![root].scheduled = FALSE,
                        ![root].rendered = schedule[root].gesture, ![root].restarted = FALSE]

YieldCallback(root, retainsTask) ==
  /\ microtasks = 0
  /\ callback = "none" /\ ~slicing
  /\ schedule[root].node # 0
  /\ seen' = schedule[root].node
  /\ continued' = retainsTask
  /\ IF retainsTask THEN continuedRoot' = root /\ UNCHANGED <<schedule, wip>>
     ELSE /\ UNCHANGED continuedRoot /\ wip' = "none"
          \* The slice finishes the root's other work. It then renders an
          \* active gesture, whose commit is suspended. The gesture lane
          \* stays pending.
          /\ schedule' = [Merged(schedule, wip) EXCEPT ![root].lane = "none", ![root].ordinary = FALSE,
                ![root].node = 0, ![root].count = 0, ![root].scheduled = FALSE,
                ![root].rendered = schedule[root].gesture, ![root].restarted = FALSE]
  /\ UNCHANGED <<order, microtasks, mint, callback, eventClaimed, gestureWalk, slicing, passive>>

\* ---- Scheduler windows ----
\* One Scheduler run (one host macrotask) runs queued callbacks back to back
\* without a microtask checkpoint between them. A turn is one callback.
\* ReactFiberRootScheduler.js:483 flushes pending passive effects, selects
\* lanes again, performs the work and reschedules only its own root.
\* ReactFiberWorkLoop.js:1273 then ensures a walk. Every commit ends with the
\* sync pass at ReactFiberRootScheduler.js:204-205, which renders an eligible
\* gesture on any scheduled root and leaves that root's task queued.

\* The gesture lane is the highest unblocked lane: ordinary lanes come
\* first, and a transition lane comes after it. No sync lane is pending
\* inside a window, because the drain before the window flushed it.
EligibleGesture(r) == r.gesture /\ ~r.rendered /\ ~r.ordinary

\* The sync pass after a commit or a passive flush. A sync render first
\* flushes passive effects. No render is in progress here: a commit
\* discarded it, and passive effects are pending only after a commit.
SyncPass(st) ==
  LET eligible == {root \in Roots : EligibleGesture(st.schedule[root])}
      n == Cardinality(eligible)
  IN [st EXCEPT
       !.schedule = [root \in Roots |->
         IF root \in eligible
         THEN [st.schedule[root] EXCEPT !.rendered = TRUE, !.restarted = FALSE, !.flushed = FALSE]
         ELSE st.schedule[root]],
       !.events = @ \o [i \in 1..n |-> "gesture"],
       !.rendered = @ \/ n # 0,
       !.passive = @ /\ n = 0]

\* The class of the lanes that a walk selects for a root. A walk keeps
\* the root's task only if this class is unchanged
\* (ReactFiberRootScheduler.js:427). A suspended commit and sync lanes
\* leave no task (ReactFiberRootScheduler.js:399, 412). A host uses it.
LaneClass(r) ==
  IF r.rendered /\ ~r.restarted THEN "none"
  ELSE IF HasSync(r) THEN "sync"
  ELSE IF r.ordinary THEN "ordinary"
  ELSE IF r.gesture /\ ~r.rendered THEN "gesture"
  ELSE IF r.lane \in {"concurrent", "both"} THEN "transition"
  ELSE "none"

FlushPassive(st) ==
  IF st.passive THEN SyncPass([st EXCEPT !.passive = FALSE]) ELSE st

\* Commit the selected lanes, then run the sync pass. A transition commit
\* also clears a blocked gesture lane and queues a passive-effects callback
\* (queued). The sync pass may flush those effects before it runs.
\* A resumed render commits only the lanes it started with. A transition
\* that arrived later stays pending (ReactFiberLane.js:331-349).
\* A re-queued sync lane renders again in the sync pass, with any ordinary
\* work, and that render flushes passive effects. Re-queued ordinary work
\* alone stays pending.
CommitWork(st, root, ordinary, effects, requeue) ==
  LET r == st.schedule[root]
      again == requeue \in {"sync", "both"}
      done == [r EXCEPT !.ordinary = IF again THEN FALSE ELSE IF requeue = "ordinary" THEN TRUE
                                     ELSE IF ordinary THEN FALSE ELSE @,
                        !.lane = IF ordinary \/ r.later THEN @ ELSE "none",
                        !.later = FALSE, !.unbegun = FALSE,
                        !.rendered = FALSE, !.restarted = FALSE, !.flushed = FALSE]
  IN SyncPass([Drop(st) EXCEPT !.schedule[root] = done, !.committed = TRUE, !.queued = @ \/ (~ordinary /\ effects),
                               !.passive = (@ \/ (~ordinary /\ effects)) /\ ~again,
                               !.events = IF again THEN Append(@, root) ELSE @,
                               !.againAt = IF again THEN Len(st.events) + 1 ELSE @])

\* kind is the callback that runs. cut stops a fresh transition render at
\* its first yield, as a one-yield Scheduler run does. preempt selects
\* higher-priority work ahead of a transition render in progress:
\* continuous work or, without ordinary work, a later transition whose
\* lane outranks the active lanes after wraparound. Default work
\* does not preempt it (ReactFiberLane.js:344-347). same says that the
\* transition render only repeats the committed state, because a later
\* higher-priority update already committed it. That render bails out at
\* the component, so it has no yield point after its log, and its commit
\* has no passive effects. The contract does not track values.
\* requeue gives the lanes that this callback's commit re-queues. againAt
\* is the place in events of the render of a re-queued sync lane.
TurnResult(root, kind, cut, preempt, same, requeue) ==
  LET restart == preempt /\ kind # "passive" /\ wip = root /\
                 schedule[root].later /\ ~schedule[root].ordinary
      initial == [schedule |-> schedule, mint |-> mint, passive |-> passive, wip |-> wip,
              events |-> <<>>, rendered |-> FALSE, committed |-> FALSE, yielded |-> FALSE, queued |-> FALSE,
              againAt |-> 0]
      st1 == FlushPassive(IF restart THEN Drop(initial) ELSE initial)
      r == st1.schedule[root]
      transition == r.lane \in {"concurrent", "both"}
      \* Only a higher-priority lane interrupts the render in progress.
      \* Default work is the exception that does not.
      resume == st1.wip = root /\ transition /\
                IF r.ordinary THEN ~preempt ELSE ~(r.gesture /\ ~r.rendered)
      \* A concurrent render checks for a yield before its first unit. After
      \* a log in a cut run it starts, cancels a suspended gesture commit,
      \* and yields with no new log or progress. That render is in progress
      \* (unbegun). When it resumes it renders like a fresh render, but
      \* with the lanes it started with. A log comes only from the passive
      \* flush above, after which no render is in progress.
      stalled == cut /\ st1.events # <<>>
      \* Ordinary work that is still pending has not committed its value.
      repeats == same /\ ~r.ordinary
      worked ==
        IF kind = "passive" THEN st1
        ELSE IF resume /\ r.unbegun /\ cut /\ ~repeats
             THEN [st1 EXCEPT !.events = Append(@, root), !.rendered = TRUE, !.yielded = TRUE,
                              !.schedule[root].unbegun = FALSE]
        ELSE IF resume /\ r.unbegun
             THEN CommitWork([st1 EXCEPT !.events = Append(@, root), !.rendered = TRUE], root, FALSE, ~repeats, requeue)
        ELSE IF resume THEN CommitWork([st1 EXCEPT !.rendered = TRUE], root, FALSE, TRUE, requeue)
        ELSE IF r.ordinary
             THEN CommitWork([st1 EXCEPT !.events = Append(@, root), !.rendered = TRUE], root, TRUE, TRUE, requeue)
        ELSE IF r.gesture /\ ~r.rendered
             THEN [Drop(st1) EXCEPT !.events = Append(@, "gesture"), !.rendered = TRUE,
                                    !.schedule[root].rendered = TRUE, !.schedule[root].restarted = FALSE]
        ELSE IF transition /\ stalled
             THEN [st1 EXCEPT !.rendered = TRUE, !.yielded = TRUE, !.wip = root,
                              !.schedule[root].restarted = r.rendered, !.schedule[root].unbegun = TRUE]
        ELSE IF transition /\ cut /\ ~same
             \* A fresh render cancels a suspended gesture commit.
             THEN [Drop(st1) EXCEPT !.events = Append(@, root), !.rendered = TRUE, !.yielded = TRUE,
                                    !.wip = root, !.schedule[root].restarted = r.rendered]
        ELSE IF transition
             THEN CommitWork([st1 EXCEPT !.events = Append(@, root), !.rendered = TRUE], root, FALSE, ~same, requeue)
        ELSE st1
      idle == kind # "passive" /\ ~resume /\ ~r.ordinary /\ ~(r.gesture /\ ~r.rendered) /\ ~transition
      w == worked.schedule[root]
      remains == w.ordinary \/ w.lane # "none" \/ (w.gesture /\ ~w.rendered)
      cancel == ~remains \/ (w.rendered /\ ~w.restarted)
      \* A task left by a sync pass has the gesture's lane class. A render
      \* that cancels the suspended commit selects the transition lanes,
      \* so the walk at the end of the callback replaces that task.
      regraded == r.rendered /\ ~r.restarted /\ w.restarted
      fresh == ~cancel /\ (worked.committed \/ w.node = 0 \/ regraded)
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

RunTurn(root, kind, cut, preempt, same, requeue) ==
  /\ slicing /\ callback = "none"
  /\ TurnEnabled(root, kind)
  /\ LET res == TurnResult(root, kind, cut, preempt, same, requeue)
     IN /\ (requeue = "none" \/ res.committed)
        /\ schedule' = res.schedule
        /\ mint' = res.mint
        /\ passive' = res.passive
        /\ wip' = res.wip
        /\ microtasks' = IF res.rendered THEN Ensure(microtasks) ELSE microtasks
  /\ continued' = FALSE /\ gestureWalk' = 0
  /\ UNCHANGED <<order, callback, seen, continuedRoot, eventClaimed, slicing>>

ContractNext ==
  \/ \E root \in Roots, lane \in SingleLanes, claimsTransition \in BOOLEAN : Update(root, lane, claimsTransition)
  \/ \E requeue \in [Roots -> {"none", "ordinary"}] : RunMicrotaskWith(requeue)
  \/ \E root \in Roots : RunGestureCallback(root) \/ ConsumeIdleDetachedTask(root)
  \/ \E root \in Roots, untilPaint \in BOOLEAN : RunTrackedSlice(root, untilPaint)
  \/ \E root \in Roots : BeginCallback(root)
  \/ \E root \in Roots, retainsTask \in BOOLEAN : YieldCallback(root, retainsTask)
  \/ \E root \in Roots, outcome \in Outcomes : FinishCallback(root, outcome)
  \/ OpenWindow \/ CloseWindow
  \/ \E root \in Roots, kind \in TurnKinds, cut, preempt, same \in BOOLEAN, requeue \in Requeues :
       RunTurn(root, kind, cut, preempt, same, requeue)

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
\* A root that flushes in a drain does not keep its task.
\* @ref LLP 0013#b3 @source COMMENTED
FlushReplacesTask ==
  \A root \in Roots :
    (microtasks # 0 /\ callback = "none" /\ ~slicing /\ schedule[root].scheduled /\
     schedule[root].node # 0 /\ Flushes(schedule[root])) =>
      ENABLED (RunMicrotask /\ schedule'[root].node # schedule[root].node)
\* Only the root whose render is in progress has a later transition, and
\* that render has transition lanes.
\* @ref LLP 0013#b8 @source DERIVED
RenderInProgressOwnsLaterTransition ==
  /\ (wip # "none" => schedule[wip].lane \in {"concurrent", "both"})
  /\ \A root \in Roots : (schedule[root].later \/ schedule[root].unbegun) => wip = root
\* A resumed render commits its own lanes. A later transition stays pending.
\* @ref LLP 0013#b8 @source COMMENTED
ResumedCommitKeepsLaterTransition ==
  \A root \in Roots :
    (slicing /\ callback = "none" /\ ~passive /\ wip = root /\ schedule[root].later /\
     schedule[root].node # 0 /\ ~schedule[root].ordinary /\
     ~(schedule[root].gesture /\ ~schedule[root].rendered)) =>
      ENABLED (RunTurn(root, "tracked", FALSE, FALSE, FALSE, "none") /\ schedule'[root].lane = "concurrent" /\
               ~schedule'[root].later /\ wip' = "none")
\* A window opens only after the drain, so no sync lane is pending in it.
\* Passive effects are pending only after a commit, which leaves no render
\* in progress. SyncPass and EligibleGesture rely on both facts.
\* @ref LLP 0013#b8 @source DERIVED
WindowStateIsSettled ==
  /\ (slicing => \A root \in Roots : ~HasSync(schedule[root]))
  /\ (passive => wip = "none")
\* A callback that renders or commits discards a render in progress on another root.
\* @ref LLP 0013#b8 @source COMMENTED
TurnRenderDiscardsOtherRender ==
  \A root \in Roots :
    (slicing /\ callback = "none" /\ wip # "none" /\ wip # root /\ schedule[root].node # 0) =>
      LET res == TurnResult(root, "tracked", FALSE, FALSE, FALSE, "none")
      IN (res.events # <<>> \/ res.committed) => res.wip = "none"
\* Ordinary work that a commit re-queues is pending after the callback, and
\* the root has a task for it.
\* @ref LLP 0013#b8 @source COMMENTED
RequeuedOrdinaryWorkKeepsTask ==
  \A root \in Roots :
    (slicing /\ callback = "none" /\ schedule[root].node # 0) =>
      LET res == TurnResult(root, "tracked", FALSE, FALSE, FALSE, "ordinary")
      IN res.committed => (res.schedule[root].ordinary /\ res.schedule[root].node # 0)
\* An update on a root with a suspended gesture commit leaves no render in progress.
\* @ref LLP 0013#b8 @source COMMENTED
SuspendedCommitUpdateDiscardsRender ==
  \A root \in Roots :
    (callback = "none" /\ ~slicing /\ schedule[root].rendered /\ ~schedule[root].restarted) =>
      ENABLED (Update(root, "ordinary", FALSE) /\ wip' = "none")
====
