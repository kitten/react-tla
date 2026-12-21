---- MODULE RootScheduleWorkLoopComposition ----
\* @ref LLP 0013#b9
\* Composes RootScheduleContract (L0) upward with LaneSelection (L0),
\* SchedulerContract (L0), ConcurrentUpdatesContract (L1),
\* StarvationContract (L1), and ReconcilerContract (L2) on one root,
\* without modifying LaneSelection, ConcurrentUpdates, or the class-selection refinement class-selection modules.
\* Gesture suspended commits and multi-root inter-root ordering stay in
\* RootScheduleContract alone because the upper contracts are single-root
\* and have no gesture lane or suspended-commit state.
EXTENDS Integers, Sequences, FiniteSets, TLC
CONSTANTS Root, RootTask, MaxOffers, ExperimentalCutoff
ASSUME MaxOffers \in Nat \ {0} /\ ExperimentalCutoff \in BOOLEAN

Sync == "sync"
Ordinary == "ordinary"
Transition == "transition"
Continuous == "continuous"
OrdinaryLanes == {Ordinary, Continuous}
Deferred == OrdinaryLanes \cup {Transition}
Classes == {Sync} \cup Deferred

VARIABLES microtasks, mint, schedule, order, callback, seen, continued,
          continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip
VARIABLES pending, selected
VARIABLES task, now, hostYield, checking, rememberedId, rememberedExpiration
VARIABLES submitted, receipts, acknowledged
VARIABLES requests, visible, attached, phase, callbacks, painted, retired
VARIABLES yielded, yieldCut, installedNode, installedClass
VARIABLES deadline, expired

\* Distinguish transition submissions in LaneSelection. The queue still
\* uses one transition kind and the exclusive cut of the active render.
LaneKey(kind, id) == IF kind = Transition THEN ToString(id) ELSE kind
TransitionKeys == {LaneKey(Transition, i) : i \in 1..MaxOffers}
LaneClasses == OrdinaryLanes \cup TransitionKeys
HasTransition == pending \cap TransitionKeys # {}

UnusedSteps == 0
RS == INSTANCE RootScheduleContract WITH
  Roots <- {Root}, MaxSteps <- 0, ExperimentalCutoff <- ExperimentalCutoff, steps <- UnusedSteps
L == INSTANCE LaneSelection WITH Deferred <- LaneClasses, DeferredClassCount <- Cardinality(LaneClasses)
S == INSTANCE SchedulerContract WITH Ids <- {RootTask}, MaxDelay <- 0
\* The transition lane and its original task have equal timeout lengths.
\* Only the task clock restarts on replacement. The render cut lives here.
Age == INSTANCE StarvationBoundary WITH Classes <- TransitionKeys, Expiring <- TransitionKeys,
         Window <- S!Timeout("normal"), batch <- 0
U == INSTANCE ConcurrentUpdatesContract WITH screen <- acknowledged
Kinds == [i \in DOMAIN submitted |-> submitted[i].lane]
P == INSTANCE StarvationContract WITH offered <- Kinds, committed <- receipts
RC == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0

rsv == <<microtasks, mint, schedule, order, callback, seen, continued,
         continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip>>
lv == <<pending, selected>>
sv == <<task, now, hostYield, checking, rememberedId, rememberedExpiration>>
uv == <<submitted, receipts, acknowledged>>
rcv == <<requests, visible, attached, phase, callbacks, painted, retired>>
ages == <<deadline, expired>>
vars == <<rsv, lv, sv, uv, rcv, yielded, yieldCut, installedNode, installedClass, ages>>

LaneOf(l) == IF l = "concurrent" THEN Transition ELSE l

FrameFor(newReceipts) ==
  LET ctx == RC!LastRequest(newReceipts).context
  IN [id |-> visible.id + 1, applied |-> newReceipts, children |-> <<>>,
      context |-> ctx, contextReads |-> <<ctx, ctx>>, storeReads |-> <<0, 0>>]

Init ==
  /\ RS!Init
  /\ L!Init
  /\ S!Init
  /\ U!Init
  /\ RC!Init
  /\ yielded = FALSE /\ yieldCut = 0
  /\ installedNode = 0
  /\ installedClass = "none"
  /\ deadline = [k \in TransitionKeys |-> -1] /\ expired = {}

Update(lane, claimsTransition) ==
  /\ Len(submitted) < MaxOffers
  /\ phase = "settled"
  /\ lane \in {"sync", "ordinary", "concurrent", "continuous"}
  /\ claimsTransition \in (IF ExperimentalCutoff THEN BOOLEAN ELSE {FALSE})
  /\ RS!Update(Root, IF lane = Continuous THEN Ordinary ELSE lane, claimsTransition)
  /\ L!Request(LaneKey(LaneOf(lane), Len(submitted) + 1))
  /\ U!Dispatch(LaneOf(lane))
  /\ RC!Request([context |-> Len(submitted) + 1, children |-> <<>>])
  /\ UNCHANGED <<sv, yielded, yieldCut, installedNode, installedClass, ages>>

\* ReactFiberLane.js:339-350 keeps an active transition ahead of
\* DefaultLane but allows InputContinuousLane to interrupt it.
CallbackClass ==
  IF Continuous \in pending THEN Continuous
  ELSE IF yielded \/ Ordinary \notin pending THEN Transition
  ELSE Ordinary

Microtask ==
  /\ microtasks # 0 /\ callback = "none" /\ ~slicing /\ phase = "settled"
  /\ RS!RunMicrotask
  /\ LET r == schedule[Root]
         flushes == r.scheduled /\ RS!Flushes(r)
         flushed == (IF RS!HasSync(r) THEN {Sync} ELSE {}) \cup (pending \cap OrdinaryLanes)
         rootChoice == IF Sync \in flushed THEN {Sync} ELSE IF Continuous \in flushed THEN {Continuous} ELSE {Ordinary}
         entangled == flushed \ rootChoice
         newReceipts == receipts \cup {i \in DOMAIN submitted : submitted[i].lane \in flushed}
     IN IF flushes THEN
          /\ L!Select(rootChoice, entangled)
          /\ U!Publication(Len(submitted) + 1, flushed)
          /\ RC!Publication(FrameFor(newReceipts), <<>>)
          /\ yielded' = FALSE /\ yieldCut' = 0
          /\ IF S!Live(RootTask) THEN S!Cancel(RootTask) /\ installedNode' = 0
             ELSE UNCHANGED <<sv, installedNode>>
          /\ installedClass' = "none"
        ELSE
          /\ UNCHANGED <<lv, uv, rcv>>
          /\ IF S!Live(RootTask) /\ installedClass # CallbackClass
             THEN /\ S!Cancel(RootTask) /\ installedNode' = 0
                  /\ installedClass' = "none" /\ yielded' = FALSE /\ yieldCut' = 0
             ELSE UNCHANGED <<sv, yielded, yieldCut, installedNode, installedClass>>
  /\ Age!Scan(pending' \cap TransitionKeys, now)

InstallTask ==
  /\ microtasks = 0 /\ callback = "none" /\ ~slicing /\ phase = "settled"
  /\ schedule[Root].node # 0
  /\ task[RootTask].place = "free"
  /\ S!Schedule(RootTask, IF CallbackClass = Continuous THEN "user-blocking" ELSE "normal", 0)
  /\ installedClass' = CallbackClass
  /\ installedNode' = schedule[Root].node
  /\ UNCHANGED <<rsv, lv, uv, rcv, yielded, yieldCut, ages>>

BeginCallback ==
  /\ microtasks = 0 /\ callback = "none" /\ ~slicing /\ phase = "settled"
  /\ schedule[Root].node # 0
  /\ S!Live(RootTask) /\ installedNode = schedule[Root].node
  /\ RS!BeginCallback(Root)
  /\ S!Start
  /\ UNCHANGED <<lv, uv, rcv, yielded, yieldCut, installedNode, installedClass, ages>>

YieldCallback ==
  /\ callback = Root /\ task[RootTask].place = "running" /\ phase = "settled"
  /\ ~schedule[Root].ordinary /\ schedule[Root].lane = "concurrent"
  /\ ~yielded
  /\ now < task[RootTask].expiration
  /\ expired = {}
  /\ RS!FinishCallback(Root, "same")
  /\ S!Continue
  /\ Age!Scan(pending \cap TransitionKeys, now)
  /\ yielded' = TRUE /\ yieldCut' = Len(submitted) + 1
  /\ UNCHANGED <<lv, uv, rcv, installedNode, installedClass>>

CommitCallback ==
  /\ callback = Root /\ task[RootTask].place = "running" /\ phase = "settled"
  /\ LET cls == CallbackClass
         included == IF cls = Transition THEN {Transition} ELSE pending \cap OrdinaryLanes
         cut == IF yielded THEN yieldCut ELSE Len(submitted) + 1
         batch == {i \in (1..(cut - 1)) \ receipts : submitted[i].lane \in included}
         newReceipts == receipts \cup batch
         keys == {LaneKey(submitted[i].lane, i) : i \in batch}
         choice == IF cls = Transition THEN CHOOSE k \in keys : TRUE ELSE cls
         remaining == pending \ keys
         outcome == IF remaining = {} THEN "idle"
                    ELSE IF remaining \cap OrdinaryLanes = {} THEN "fresh"
                    ELSE IF remaining \cap TransitionKeys = {} THEN "ordinary-left"
                    ELSE "both-left"
     IN /\ RS!FinishCallback(Root, outcome)
        /\ S!Finish
        /\ L!Select({choice}, keys \ {choice})
        /\ Age!Scan(remaining \cap TransitionKeys, now)
        /\ U!Publication(cut, included)
        /\ RC!Publication(FrameFor(newReceipts), <<>>)
        /\ yielded' = FALSE /\ yieldCut' = 0
        /\ installedNode' = 0
        /\ installedClass' = "none"

FinishLayout ==
  /\ phase = "layout"
  /\ RC!Layout(<<>>, FALSE)
  /\ UNCHANGED <<rsv, lv, sv, uv, yielded, yieldCut, installedNode, installedClass, ages>>

Tick ==
  /\ S!Live(RootTask)
  /\ (now < task[RootTask].expiration \/ \E k \in TransitionKeys : now < deadline[k])
  /\ S!Tick
  /\ UNCHANGED <<rsv, lv, uv, rcv, yielded, yieldCut, installedNode, installedClass, ages>>

Next ==
  \/ \E l \in {"sync", "ordinary", "concurrent", "continuous"}, c \in BOOLEAN : Update(l, c)
  \/ Microtask \/ InstallTask \/ BeginCallback \/ YieldCallback \/ CommitCallback
  \/ FinishLayout \/ Tick

Spec == Init /\ [][Next]_vars

\* @ref LLP 0013#b9
SyncPreemptsBeforeCallback ==
  /\ (Sync \in pending \/ microtasks # 0) =>
       /\ ~ENABLED BeginCallback
       /\ task[RootTask].place # "running"
  /\ (yielded /\ Sync \notin pending /\ microtasks = 0) => schedule[Root].node # 0

\* @ref LLP 0013#b9
SyncPreemptsInFlightYield ==
  [][(microtasks # 0 /\ microtasks' = 0 /\ RS!Flushes(schedule[Root])) => ~yielded']_vars

\* @ref LLP 0013#b9
PublicationEnabled ==
  /\ (callback = Root /\ ~schedule[Root].ordinary /\ schedule[Root].lane = "concurrent" /\ ~yielded =>
       ((now < task[RootTask].expiration /\ expired = {}) <=>
         ENABLED (YieldCallback /\ Next /\ yielded' /\ task'[RootTask].place = "ready")))
  /\ (phase = "settled" /\ microtasks = 0 /\ callback = "none" /\ ~slicing /\ schedule[Root].node # 0 =>
       IF task[RootTask].place = "free" THEN ENABLED (InstallTask /\ Next /\ task'[RootTask].place = "ready" /\ installedNode' = schedule[Root].node) ELSE ENABLED (BeginCallback /\ Next /\ callback' = Root /\ task'[RootTask].place = "running"))
  /\ (Len(submitted) < MaxOffers /\ phase = "settled" /\ callback = "none" /\ ~slicing =>
       \A lane \in {"sync", "ordinary", "concurrent", "continuous"},
          claim \in (IF ExperimentalCutoff THEN BOOLEAN ELSE {FALSE}) : ENABLED (Update(lane, claim) /\ Next /\ Len(submitted') = Len(submitted) + 1 /\ submitted'[Len(submitted')].lane = LaneOf(lane)))
  /\ (callback = Root =>
        ENABLED (Next /\ phase' = "layout" /\ visible'.id = visible.id + 1))
  /\ (microtasks # 0 /\ callback = "none" /\ ~slicing /\ phase = "settled" =>
        ENABLED (Next /\ microtasks' = 0 /\
          (RS!Flushes(schedule[Root]) => visible'.id = visible.id + 1)))
  /\ (phase = "layout" => ENABLED (Next /\ phase' = "settled"))

\* @ref LLP 0013#b9
TaskAlignedWithSchedule ==
  /\ expired \subseteq pending \cap TransitionKeys
  /\ (microtasks = 0 => \A k \in TransitionKeys : (deadline[k] # -1) = (k \in pending))
  /\ yielded = (yieldCut # 0)
  /\ (task[RootTask].place = "running") = (callback = Root)
  /\ (S!Live(RootTask) => schedule[Root].node # 0 /\ installedNode = schedule[Root].node)
  /\ (microtasks = 0 /\ (S!Live(RootTask) \/ callback = Root) =>
       /\ installedClass = CallbackClass
       /\ task[RootTask].priority = (IF Continuous \in pending THEN "user-blocking" ELSE "normal"))
  /\ schedule[Root].ordinary = (pending \cap OrdinaryLanes # {})
  /\ (schedule[Root].lane \in {"concurrent", "both"}) = HasTransition
  /\ visible.applied = receipts
  /\ pending = {LaneKey(submitted[i].lane, i) : i \in DOMAIN submitted \ receipts}
  /\ (continued => schedule[Root].node = seen /\ S!Live(RootTask) /\
                   rememberedExpiration = task[RootTask].expiration)
  /\ (checking => S!Live(RootTask) /\ rememberedExpiration = task[RootTask].expiration)

\* @ref LLP 0013#b9
CallbackPriority ==
  [][ /\ (~yielded /\ yielded' => yieldCut' = Len(submitted) + 1)
      /\ ((microtasks # 0 /\ microtasks' = 0) \/ (callback = Root /\ callback' = "none") =>
           \A k \in pending' \cap TransitionKeys :
             /\ deadline'[k] = (IF deadline[k] = -1 THEN now + S!Timeout("normal") ELSE deadline[k])
             /\ (k \in expired') = (now >= deadline'[k]))
      /\ (yielded /\ callback = Root => ~yielded')
      /\ (yielded /\ yielded' => yieldCut' = yieldCut)
      /\ (Len(submitted') > Len(submitted) => yieldCut' = yieldCut)
      /\ (microtasks # 0 /\ microtasks' = 0 /\ ~RS!Flushes(schedule[Root]) /\
          S!Live(RootTask) /\ installedClass = CallbackClass => task' = task)
      /\ (microtasks # 0 /\ microtasks' = 0 /\ ~RS!Flushes(schedule[Root]) /\ yielded =>
           IF Continuous \in pending
           THEN ~yielded' /\ task'[RootTask].place = "free"
           ELSE yieldCut' = yieldCut /\ task' = task)
      /\ (callback = Root /\ phase' = "layout" =>
           LET takeTransition == Continuous \notin pending /\ (yielded \/ Ordinary \notin pending)
           IN /\ receipts' = receipts \cup
                    {i \in DOMAIN submitted :
                       (submitted[i].lane = Transition) = takeTransition /\ (~yielded \/ i < yieldCut)}
              /\ (receipts' # DOMAIN submitted =>
                     /\ schedule'[Root].node # 0
                     /\ schedule'[Root].node # schedule[Root].node))
      ]_vars

\* @ref LLP 0013#b9
RefinesRootScheduleAndWorkLoop ==
  /\ RS!Init /\ L!Init /\ S!Init /\ U!Init /\ P!Init /\ RC!Init
  /\ [][ /\ (RS!ContractNext \/ RS!Stay)
         /\ (L!Next \/ UNCHANGED lv)
         /\ (S!Next \/ UNCHANGED sv)
         /\ ((\E l \in Classes : U!Dispatch(l))
             \/ (\E inc \in SUBSET Classes, cut \in 1..(Len(submitted) + 1) : U!Publication(cut, inc))
             \/ UNCHANGED uv)
         /\ ((\E l \in Classes : P!Offer(l))
             \/ P!Publish(receipts' \ receipts)
             \/ UNCHANGED <<Kinds, receipts>>)
         /\ ((requests' # requests /\ RC!Request(requests'[Len(requests')]))
             \/ (visible' # visible /\ RC!Publication(visible', <<>>))
             \/ (phase = "layout" /\ RC!Layout(<<>>, FALSE))
             \/ UNCHANGED rcv)
       ]_vars
====
