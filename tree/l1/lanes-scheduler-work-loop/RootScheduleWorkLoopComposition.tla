---- MODULE RootScheduleWorkLoopComposition ----
\* @ref LLP 0013#b9
\* Composes RootScheduleContract (L0) upward with LaneSelection (L0),
\* SchedulerContract (L0), ConcurrentUpdatesContract (L1),
\* StarvationContract (L1), and ReconcilerContract (L2) on one root,
\* without modifying LaneSelection, ConcurrentUpdates, or the class-selection refinement class-selection modules.
\* Gesture suspended commits and multi-root inter-root ordering stay in
\* RootScheduleContract alone because the upper contracts are single-root
\* and have no gesture lane or suspended-commit state.
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS Root, RootTask, MaxOffers, ExperimentalCutoff
ASSUME MaxOffers \in Nat \ {0} /\ ExperimentalCutoff \in BOOLEAN

Sync == "sync"
Ordinary == "ordinary"
Transition == "transition"
Deferred == {Ordinary, Transition}
Classes == {Sync} \cup Deferred

VARIABLES microtasks, mint, schedule, order, callback, seen, continued,
          continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip
VARIABLES pending, selected
VARIABLES task, now, hostYield, checking, rememberedId, rememberedExpiration
VARIABLES submitted, receipts, acknowledged
VARIABLES requests, visible, attached, phase, callbacks, painted, retired
VARIABLES yielded, installedNode

UnusedSteps == 0
RS == INSTANCE RootScheduleContract WITH
  Roots <- {Root}, MaxSteps <- 0, ExperimentalCutoff <- ExperimentalCutoff, steps <- UnusedSteps
L == INSTANCE LaneSelection WITH DeferredClassCount <- Cardinality(Deferred)
S == INSTANCE SchedulerContract WITH Ids <- {RootTask}, MaxDelay <- 0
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
vars == <<rsv, lv, sv, uv, rcv, yielded, installedNode>>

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
  /\ yielded = FALSE
  /\ installedNode = 0

Update(lane, claimsTransition) ==
  /\ Len(submitted) < MaxOffers
  /\ phase = "settled"
  /\ lane \in {"sync", "ordinary", "concurrent"}
  /\ claimsTransition \in (IF ExperimentalCutoff THEN BOOLEAN ELSE {FALSE})
  /\ RS!Update(Root, lane, claimsTransition)
  /\ L!Request(LaneOf(lane))
  /\ U!Dispatch(LaneOf(lane))
  /\ RC!Request([context |-> Len(submitted) + 1, children |-> <<>>])
  /\ UNCHANGED <<sv, yielded, installedNode>>

Microtask ==
  /\ microtasks # 0 /\ callback = "none" /\ ~slicing /\ phase = "settled"
  /\ RS!RunMicrotask
  /\ LET r == schedule[Root]
         flushes == r.scheduled /\ RS!Flushes(r)
         flushed == (IF RS!HasSync(r) THEN {Sync} ELSE {}) \cup (IF r.ordinary THEN {Ordinary} ELSE {})
         rootChoice == IF Sync \in flushed THEN {Sync} ELSE flushed
         entangled == flushed \ rootChoice
         newReceipts == receipts \cup {i \in DOMAIN submitted : submitted[i].lane \in flushed}
     IN IF flushes THEN
          /\ L!Select(rootChoice, entangled)
          /\ U!Publication(Len(submitted) + 1, flushed)
          /\ RC!Publication(FrameFor(newReceipts), <<>>)
          /\ yielded' = FALSE
          /\ IF S!Live(RootTask) THEN S!Cancel(RootTask) /\ installedNode' = 0
             ELSE UNCHANGED <<sv, installedNode>>
        ELSE
          /\ UNCHANGED <<lv, sv, uv, rcv, yielded, installedNode>>

InstallTask ==
  /\ microtasks = 0 /\ callback = "none" /\ ~slicing /\ phase = "settled"
  /\ schedule[Root].node # 0
  /\ task[RootTask].place = "free"
  /\ S!Schedule(RootTask, "normal", 0)
  /\ installedNode' = schedule[Root].node
  /\ UNCHANGED <<rsv, lv, uv, rcv, yielded>>

BeginCallback ==
  /\ microtasks = 0 /\ callback = "none" /\ ~slicing /\ phase = "settled"
  /\ schedule[Root].node # 0
  /\ S!Live(RootTask) /\ installedNode = schedule[Root].node
  /\ RS!BeginCallback(Root)
  /\ S!Start
  /\ UNCHANGED <<lv, uv, rcv, yielded, installedNode>>

YieldCallback ==
  /\ callback = Root /\ task[RootTask].place = "running" /\ phase = "settled"
  /\ ~schedule[Root].ordinary /\ schedule[Root].lane = "concurrent"
  /\ ~yielded
  /\ RS!FinishCallback(Root, "same")
  /\ S!Continue
  /\ yielded' = TRUE
  /\ UNCHANGED <<lv, uv, rcv, installedNode>>

CommitCallback ==
  /\ callback = Root /\ task[RootTask].place = "running" /\ phase = "settled"
  /\ LET r == schedule[Root]
         cls == IF r.ordinary THEN Ordinary ELSE Transition
         hasMore == r.ordinary /\ r.lane = "concurrent"
         newReceipts == receipts \cup {i \in DOMAIN submitted : submitted[i].lane = cls}
     IN /\ RS!FinishCallback(Root, IF hasMore THEN "fresh" ELSE "idle")
        /\ S!Finish
        /\ L!Select({cls}, {})
        /\ U!Publication(Len(submitted) + 1, {cls})
        /\ RC!Publication(FrameFor(newReceipts), <<>>)
        /\ yielded' = FALSE
        /\ installedNode' = 0

FinishLayout ==
  /\ phase = "layout"
  /\ RC!Layout(<<>>, FALSE)
  /\ UNCHANGED <<rsv, lv, sv, uv, yielded, installedNode>>

Tick ==
  /\ S!Live(RootTask) /\ now < task[RootTask].expiration
  /\ S!Tick
  /\ UNCHANGED <<rsv, lv, uv, rcv, yielded, installedNode>>

Next ==
  \/ \E l \in {"sync", "ordinary", "concurrent"}, c \in BOOLEAN : Update(l, c)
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
       ENABLED (YieldCallback /\ Next /\ yielded' /\ task'[RootTask].place = "ready"))
  /\ (phase = "settled" /\ microtasks = 0 /\ callback = "none" /\ ~slicing /\ schedule[Root].node # 0 =>
       IF task[RootTask].place = "free" THEN ENABLED (InstallTask /\ Next /\ task'[RootTask].place = "ready" /\ installedNode' = schedule[Root].node) ELSE ENABLED (BeginCallback /\ Next /\ callback' = Root /\ task'[RootTask].place = "running"))
  /\ (Len(submitted) < MaxOffers /\ phase = "settled" /\ callback = "none" /\ ~slicing =>
       \A lane \in {"sync", "ordinary", "concurrent"},
          claim \in (IF ExperimentalCutoff THEN BOOLEAN ELSE {FALSE}) : ENABLED (Update(lane, claim) /\ Next /\ Len(submitted') = Len(submitted) + 1 /\ submitted'[Len(submitted')].lane = LaneOf(lane)))
  /\ (callback = Root =>
        ENABLED (Next /\ phase' = "layout" /\ visible'.id = visible.id + 1))
  /\ (microtasks # 0 /\ callback = "none" /\ ~slicing /\ phase = "settled" =>
        ENABLED (Next /\ microtasks' = 0 /\
          (RS!Flushes(schedule[Root]) => visible'.id = visible.id + 1)))
  /\ (phase = "layout" => ENABLED (Next /\ phase' = "settled"))

\* @ref LLP 0013#b9
TaskAlignedWithSchedule ==
  /\ (task[RootTask].place = "running") = (callback = Root)
  /\ (S!Live(RootTask) => schedule[Root].node # 0 /\ installedNode = schedule[Root].node)
  /\ pending = {submitted[i].lane : i \in DOMAIN submitted \ receipts}
  /\ (continued => schedule[Root].node = seen /\ S!Live(RootTask) /\
                   rememberedExpiration = task[RootTask].expiration)
  /\ (checking => S!Live(RootTask) /\ rememberedExpiration = task[RootTask].expiration)

\* @ref LLP 0013#b9
RefinesRootScheduleAndWorkLoop ==
  /\ RS!Init /\ L!Init /\ S!Init /\ U!Init /\ P!Init /\ RC!Init
  /\ [][ /\ (RS!ContractNext \/ RS!Stay)
         /\ (L!Next \/ UNCHANGED lv)
         /\ (S!Next \/ UNCHANGED sv)
         /\ ((\E l \in Classes : U!Dispatch(l))
             \/ (\E inc \in SUBSET Classes : U!Publication(Len(submitted) + 1, inc))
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
