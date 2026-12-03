# Root scheduling

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, root schedule
**Date:** 2026-12-02

## Intent and status

An update ensures a scheduling walk. A host microtask drain can run
several walks, including a follow-up after a sync commit. The event's
transition-lane claim controls which work the pinned experimental
build flushes on the first walk. The same contract models both channels
with the experimental cutoff set by Q49. The public contract models the schedule
without fiber fields or a second task heap.

## Behaviour

<a id="b1"></a>
### B1: One microtask for the schedule

An update puts the root on the schedule list and ensures one microtask.
A later update, before that microtask runs, does not schedule another.
Only the scheduling microtask walks the list. A sync commit or gesture
render can arrange a follow-up walk even without a new external update.

TLA tree/l0/root-schedule/RootSchedule.tla#OnePendingMicrotask

<a id="b2"></a>
### B2: Sync work flushes inside the microtask

The microtask flushes sync lanes. That sync work does not become a
scheduler task. One microtask flushes every sync root on the list. The
flush runs only while no scheduler callback is in progress. Highest-priority
selection combines sync, continuous and default lanes on the same root.
If an earlier drain installed an ordinary task, the sync flush clears that
root callback node even if the mock still has a host callback queued. A
root that also has a transition ordinarily keeps that transition's one
task after the sync flush. A gesture render suspends the commit and
clears the root's tracked task even if that transition lane is still
pending. A claimed ordinary flush can leave a runnable callback no
longer tracked by the root (B7). A gesture update's own microtask does not flush the gesture: the
event claimed a transition lane, so the microtask sets the sync transition
lanes to the default lane and the gesture branch is not reached. After
that microtask the gesture lane is still pending, one task is installed,
the gesture text is not rendered, and the host gesture callback is not
called. React 19.3.1 exports no gesture entry.

TLA tree/l0/root-schedule/RootSchedule.tla#SyncFlushLeavesNoTask
TLA tree/l0/root-schedule/RootSchedule.tla#IdleScheduleHasNoSyncWork

<a id="b3"></a>
### B3: One task for other work

Eligible work that is not a sync flush schedules one tracked callback
for that root. A concurrent root keeps that one tracked task, except
during a suspended commit. A gesture root keeps its task while the gesture
remains eligible and has not suspended its commit. The next lane class is an input. This
leaf does not choose lanes and does not keep a transition counter. A root
that already has a task at that same class keeps the task.

TLA tree/l0/root-schedule/RootSchedule.tla#OneConcurrentTask

<a id="b4"></a>
### B4: A continuation requires the same task

The scheduler callback returns a continuation only when the task node is
unchanged. If the node changes, the callback returns no continuation. The
scheduling path installs the new task instead. Expiration of a continuation
is assumed from the scheduler boundary, not re-proved here.

TLA tree/l0/root-schedule/RootSchedule.tla#ContinuationOnlyForSameNode

<a id="b5"></a>
### B5: The public contract is the schedule

`RootScheduleContract` is the importable schedule: a microtask, a sync
flush, one task per root, a gesture task that the gesture's own microtask
does not flush, the unclaimed walk that renders that gesture, and a sync update
together with a transition on one root. It restates the scheduler
assumptions in @ref LLP 0005#b5 and does not contain a heap, a clock, or
an expiration. The algorithm refines that contract. Discharge is one way.
The scheduler leaf has already checked its boundary. This leaf assumes
those guarantees. Under Q48, `Roots` is a constant set of root identities.
The standalone check takes its depth from `MaxSteps`. The imported
behavior has no step limit. The alternate config checks that the depth
guard remains open below its seven-step budget. A separate witness reaches
step seven through the actual action and cannot do so with the guard
hardcoded to six.

TLA tree/l0/root-schedule/RootScheduleRefinement.tla#RefinesScheduleContract
TLA tree/l0/root-schedule/RootScheduleContract.tla#ConfiguredStepBudget

<a id="b6"></a>
### B6: Fixtures replay the schedule

The trace replays the schedule from a fresh root: a sync update leaves no
scheduler task; a concurrent root leaves one; two sync roots flush in one
microtask; a yielded callback continues only when the task node is the
same; a sync update and a transition on one root flush the sync update
and leave the transition's task. Gesture fixtures separately observe the
render walk and each root's callback node. The pin runs these fixtures
in development and production. React 19.3.1 has no gesture entry.

TLA tree/l0/root-schedule/TraceRootSchedule.tla#WellTyped
TLA tree/l0/root-schedule/TraceRootSchedule.tla#ScheduleTraceAccepted

<a id="b7"></a>
### B7: A scheduling walk flushes a gesture only when it selects the gesture lane

The claim is an input to the schedule, not inferred from the pending
lane class or from which root is updated. The first walk consumes it.
Under Q49, `ExperimentalCutoff` is a boolean contract constant reflecting
`enableDefaultTransitionIndicator`, which is `__EXPERIMENTAL__` in
`ReactFeatureFlags.js:121@f732f2ad70f3`. With the eager-transition probe
off, the pinned experimental build uses TRUE because
`ReactFiberRootScheduler.js:247-253@f732f2ad70f3` sets the claimed
cutoff to DefaultLane. React 19.3.1 uses FALSE because it does not use
that cutoff. Both values are checked and the replay uses this same
contract for both sources.

Under Q50 the FALSE domain excludes both gesture updates and callback
outcomes that introduce a gesture update. React 19.3.1 has no gesture
entry, and no graded build supports gestures without the cutoff. The
pin, with TRUE, admits both actions. The contract checks the domain
and reachability for both constant values. A release gesture replay
is a declared capability skip, not evidence for a gesture rule under
FALSE. Q51 names the two capabilities separately. `GestureTransitions`
guards gesture inputs and callbacks. `FlushOrdinaryOnClaim` controls
the claimed ordinary flush. Both are derived operators equal to the one
channel constant, not independently configurable inputs.

A walk with the cutoff bypasses the gesture branch and flushes unblocked
work at or above DefaultLane priority, including default and continuous
updates. This does not force a transition lane to render. A sync commit,
including one caused by that cutoff, queues another walk. A walk that
uses the gesture branch can flush only a root whose selected lane is
exactly the gesture lane. An ordinary lane still pending on that root
blocks the gesture. A sync commit on a different root does not make
the blocked gesture eligible. A gesture render waits to commit until
the gesture completes. Cleanup clears the root callback node even when
another lane on that root is pending, without flushing the mock
scheduler. A later update on the same root restarts the suspended
commit and can render that still-active gesture again. Rendering is
not completion and does not consume its lane.

There are two scheduler-flush paths while the gesture stays active.
Its own tracked task can render the gesture, suspend its commit, and
clear the task while the gesture lane stays pending. A claimed ordinary
flush on the gesture root, with no sync lane, first schedules an
ordinary callback. Its commit clears the root's reference without
canceling that callback. Detachment does not require a gesture or
transition on that root during the ordinary flush. The callback can
remain runnable across earlier microtask drains, then render a
transition that is pending when the gesture suspends. It schedules
a task to render the gesture again in the same scheduler flush.
If its scheduler turn finds no eligible lane, it exits without
rendering. A discrete flush creates no detached callback.

Only a turn of a detached callback consumes that callback. A partial
scheduler slice can run a different, higher-priority task and leave
the detached callback queued. A paint can instead run the detached
callback, commit the transition, and detach the previously tracked
node in its place. Separate ordinary commits can detach two callbacks.
After a later transition makes a gesture eligible again, the first
detached callback can render the gesture and the second can render
the transition and restart the gesture. One detached callback cannot
provide both turns.

TLA tree/l0/root-schedule/RootSchedule.tla#RenderedGestureClearsTask
TLA tree/l0/root-schedule/RootScheduleContract.tla#RenderedGestureLeavesNoTask
TLA tree/l0/root-schedule/RootScheduleContract.tla#ClaimedWalkRespectsCutoff
TLA tree/l0/root-schedule/RootScheduleContract.tla#GestureDomainMatchesChannel
TLA tree/l0/root-schedule/RootScheduleContract.tla#GestureCallbackRequiresTask

## Sources

- B1, B2, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:304@f732f2ad70f3`
  flushes sync work at the end of the scheduling microtask.
- B2, B3, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:412@f732f2ad70f3`
  does not schedule a scheduler task for sync work.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:204@f732f2ad70f3`
  is the gesture branch of that flush. On this pin the gesture update's
  own microtask does not reach it, because the event claimed a transition
  lane and the flush stops at the default lane. A later microtask can
  reach the gesture branch if the root selects that lane alone.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:427@f732f2ad70f3`
  schedules the task when the lanes are not sync, and
  `Source packages/react-reconciler/src/ReactFiberLane.js:609@f732f2ad70f3`
  does not treat a gesture lane as sync.
- B2, DERIVED. `Source packages/react-reconciler/src/ReactFiberLane.js:177@f732f2ad70f3`
  selects the sync, continuous and default lanes together, as defined by
  `SyncUpdateLanes`. Ordinary work left after a sync flush was a model error.
- B4, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:483@f732f2ad70f3`
  is the scheduler callback for a root, and
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:570@f732f2ad70f3`
  returns a continuation only when the callback node is unchanged.
- B5, DERIVED. @ref LLP 0005#b5. The scheduler boundary is assumed.
- B6, DERIVED. The fixture trace is the schedule above.
- B7, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:247@f732f2ad70f3`
  sets the DefaultLane cutoff when `enableDefaultTransitionIndicator` is on
  and the event claimed a transition lane. The flag is `__EXPERIMENTAL__`
  in `Source packages/shared/ReactFeatureFlags.js:121@f732f2ad70f3`.
  The local build script sets `RELEASE_CHANNEL=experimental` for both Node
  bundles. The cutoff selects equal-or-higher-priority unblocked lanes
  in `getNextLanesToFlushSync` in `ReactFiberLane.js`.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:197@f732f2ad70f3`
  selects the next lanes for the gesture branch, and
  `Source packages/react-reconciler/src/ReactFiberLane.js:712@f732f2ad70f3`
  requires exactly GestureLane. The same flush and task lines above
  describe gesture cleanup. The walk
  reads and resets `currentEventTransitionLane` in
  `processRootScheduleInMicrotask`. The original two-drain observation is
  in `tree/l0/root-schedule/gesture-replay.mjs`. The expanded stepped
  observations are in `tree/l0/root-schedule/drive.mjs`.
- B7, DERIVED for the public contract invariant
  `RenderedGestureLeavesNoTask`. It checks the root's resulting task
  state, not the source comment about the claimed-walk cutoff.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3635@f732f2ad70f3`
  defers the gesture commit and
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:399@f732f2ad70f3`
  blocks task scheduling during that suspended commit. An update on the
  same root restarts the suspended commit per
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:981@f732f2ad70f3`.
  `Source packages/react-reconciler/src/ReactFiberGestureScheduler.js:195@f732f2ad70f3`
  removes the lane only when no pending gesture remains.
- B7, DERIVED for the transition from a tracked to a detached callback.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3775@f732f2ad70f3`
  clears the root reference in a commit with no passive effects without
  canceling the callback. The scheduler task entry at
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:483@f732f2ad70f3`
  recomputes lanes before rendering and does not require the callback
  it entered through to remain the root's tracked callback.

## Boundary contract

| Field group | Owner | Reader | Writer or clearer | Window | Invariant |
|---|---|---|---|---|---|
| Schedule list | Root scheduling | The microtask | Update adds a root. The microtask removes a root whose work is finished or whose gesture commit is suspended | Update, and the microtask between callbacks | A root with remaining eligible work stays on the list |
| Microtask | Root scheduling | The scheduler waits for it | Update ensures one. The microtask clears it | After an update, before the next callback | At most one microtask is pending |
| Sync flush | Root scheduling | The scheduler, as the sync flag it already assumes | The microtask flushes sync work. A co-pending transition keeps its task unless a gesture commit suspends | Only while no callback is running | Flushed sync work is not a scheduler task |
| Gesture and event claim | Root scheduling reads the claim from its input | Scheduling walk | An update can set the claim. The first walk clears it. An unclaimed walk renders an eligible gesture and cleanup clears its callback | From the event through the host drain | The experimental claimed cutoff bypasses the gesture branch |
| Task | Root scheduling names it. The scheduler owns the heap | The callback | The microtask and the end of a callback | One task per root | A continuation is returned only for the same task |

## Invariants

INV-STARVE is Plan 5 and is prose-only here. INV-ATOMIC is Plan 4 and is prose-only here.

## Model

The implementation has two roots and a six-action bound. It tracks
sync and transition work as `sync`, `concurrent` or `both`. The additional
`ordinary` input represents default or continuous work independently of
sync, transition and gesture on the same root. `Update(root, lane, claimsTransition)`
supplies the claim explicitly. The host adapter maps transition and
gesture updates to a claim, and discrete, default and continuous
updates to no claim. A drain consumes the ordinary bit on a sync root
or when the experimental cutoff is active. An unflushed ordinary bit
prevents gesture selection on that root. The model abstracts default
and continuous into a single bit. It does not choose actual lane
numbers or model eager transitions or indicator UI.

`RunMicrotask` represents a **drain**, not a single host callback. It
records whether a gesture rendered on the initial walk or on the
unclaimed follow-up after a sync commit. It folds gesture cleanup into
the final state. The observable task bit in this rule is the root's
callback node, not the mock scheduler's global pending bit. A gesture
drain can observe either pending bit. It can enqueue then cancel a task
in one drain without dequeuing the mock's host callback, or it can
flush only discrete work with no callback queued at all. The host
check keeps the task and pending observations separate.

In the contract, `gesture` tracks the active lane and `rendered` marks
an active gesture whose commit is suspended. A root in that state is
not on the root schedule and has no tracked callback, even with a
co-pending transition. The `detached` count records callback
multiplicity when the claimed cutoff flushes ordinary work without
a sync lane. It does not depend on what other lane is currently
pending and survives later updates and microtask drains. It models
the detached turns relevant to these lane windows, not a second
task heap with separate clocks or task identities.

The scheduler mock has separate one-yield, until-paint and full-flush
observations. `RunTrackedSlice` follows a non-gesture root with a
tracked node. Rendering a transition at one yield is not a commit
and can leave that same node pending. A higher-priority ordinary
slice can replace the node for the remaining transition. When a
detached task paints the transition, the tracked node can become
detached instead, preserving the count. These partial actions do
not empty the detached callbacks. Neither do the generic tracked
finish or yield actions.

`RunGestureCallback` models a full scheduler flush and cleanup for
one gesture root. It distinguishes which render sequences the task
or tasks allow and leaves the gesture active without a tracked task.
The host full-flush check folds the effects for both exercised roots,
including the tracked transition on r2 after the r1 restart. A full
flush visits and consumes the idle detached turns together when they
find no eligible lane. `ConsumeIdleDetachedTask` folds that idle case
without changing lane state. A partial slice is not this full drain.
An update on that root clears `rendered` and schedules the root
without clearing `gesture`. A later drain can then render it again.
The host fixtures keep the gesture active. Completion or cancellation
of a gesture is outside their window.

`BeginCallback` and `FinishCallback` retain the split callback model.
`YieldCallback` returns to the host after one slice and leaves no
active callback. It either retains the same task or completes the
remaining work. The bounded generated fixture uses this action for
`continue` when a task is installed. Either callback path requires
the scheduling drain to finish before starting work.

The primary contract config checks two root model values and six steps
with the cutoff TRUE. The alternate checks three roots and seven steps
with the cutoff FALSE. The contract keeps
per-root state keyed by root and chooses a sweep order at initialization.
Renaming roots in both the state and that order preserves sweep
positions and numeric task allocation, so the standalone checks can
use root symmetry. The two-slot refinement fixes the sweep order to
match the algorithm and does not use symmetry.

The four scheduler guarantees named in @ref LLP 0005#b5 are assumptions.
Use `Init /\ [][ContractNext]_vars` to compose the contract with a
library. The refinement writes out that formula with the instance's
operators and state tuple so Java TLC checks it directly.

## Rulings

R-031 records the original gesture observations. R-032 rejected the
sync-only rule and R-033 superseded the explanation based on a pure sync
update on the other root. R-034 records the experimental cutoff correction
for claimed ordinary work. R-035 records B2's combined sync selection.
R-036 records same-root ordinary work blocking gesture selection in B7.
R-037 records the suspended gesture commit suppressing the task for
co-pending lanes. R-038 records the same-root update that restarts the
suspended gesture render. R-039 records the escaped callback that
can render a transition despite a null root task. R-040 records the
former model's omission of the scheduler-flush paths. B7 states
the forward gesture rules.
@ref LLP 0003#rulings is the process. Q32 is closed by the first gesture
observation.

## Verification and completion

Check `RootSchedule`, `RootScheduleContract` with both configs,
`RootScheduleRefinement`, and `TraceRootSchedule` from
`tree/l0/root-schedule`. Run `pnpm check:pairing` and
`pnpm check:llp-refs`. Run the leaf's host regressions with
`pnpm exec vitest run tree/l0/root-schedule/root-schedule.test.mjs`.
Each behaviour property has a mutant. The sync,
concurrent, two-root, continuation, and sync-plus-transition fixtures are
host-visible through the scheduler mock's log and pending bit, on the
pinned build and on React 19.3.1, in development and production, on both
hosts. The gesture fixtures run on the gesture host through `drive.mjs`,
on the pinned build, in development and production. Release 19.3.1 has
no gesture entry: those checks are skipped with that reason, not passed.
Setting the eager-transition probe makes the gesture microtask hang, so
the replay and the driver leave it off. The host does not define
`startViewTransition`.

The stepped gesture evidence uses the pinned experimental build with
no eager-transition probe and no view-transition host hook. The
scheduler-flush witnesses probe the scheduler after a modeled drain:

| Fixture | Gesture render walk of final drain | Callback nodes after final drain |
|---|---|---|
| A, gesture r1 and discrete r2 in one event | 2, after the discrete commit on walk 1 | Neither. Walk 3 clears r1 |
| B, after gesture drain, discrete and transition on r2 | 2, after the discrete commit on walk 1 | Only r2, transition |
| C, after gesture drain, default or continuous on r2 | 1, without a discrete commit | Only r2, lane 32 or 8 |
| D, after gesture drain, discrete on r1 | 1, including the separate ordinary state hook | Neither |
| Control, after gesture drain, transition alone on r2 | None | Both |
| Claimed default, gesture r1 and default r2 in one event | 2, after r2 default commits on walk 1 | Neither. Walk 3 clears r1 |
| After gesture drain, default or continuous on r1, with or without discrete on r2 | None | Only r1. Lane masks 96 or 72 |
| Gesture and default or continuous on r1 in one event | 2, after the ordinary commit on walk 1 | Neither. The gesture observes the ordinary value |
| Gesture, discrete and transition on r1 in any of the six orders in one event | 2, after the discrete commit on walk 1 | Neither. Lane mask 320 remains. A scheduler flush and microtask drain leave it unchanged |
| Gesture, default or continuous, and transition on r1 in any of the six orders in one event | 2, after the ordinary commit on walk 1 | Neither after the first drain, at mask 320. The detached callback later renders the transition and gesture, leaving mask 64 |
| Gesture on r1, drain, then flush the scheduler | None in the initial drain | Only r1 at the first drain, mask 64. Running its task renders the gesture and leaves mask 64 with neither callback. A later r1 discrete update renders the gesture again |
| Default or continuous plus transition on r1, drain, then gesture plus discrete on r1 | 2 in the second drain | Neither after the second drain, at mask 320. The detached callback from the first drain renders the transition and gesture during the scheduler flush, leaving mask 64 |
| Gesture plus default or continuous on r1, drain, then discrete plus transition on r1 | 2 in each drain | Neither after the second drain, at mask 576. The detached callback predates that transition but can render it and the gesture, leaving mask 64 |
| Gesture plus default on r1, drain, scheduler flush, then discrete plus transition on r1 | 2 in each drain | The intervening scheduler flush is empty at mask 64 and uses up the detached task. The final scheduler flush is also empty and leaves mask 576 |
| Gesture on r1 and discrete on r2, drain, then discrete on r1 | 1, after the discrete commit on r1 | Neither. The host gesture callback ran in both drains |
| Discrete on r1, drain, then gesture on r1 | None | Only r1 at the second drain. The mock pending bit is 0 at the first drain and 1 at the second |

The detached-callback flush logs both the ordinary view of r1 and the
gesture view. They have the transition's value if its update came after
the ordinary update and the ordinary value otherwise. HostSchedule checks
the observed render and gesture events, the full projected lane categories,
the root task bits, and the mock pending bit. A distinct scheduler
log and gesture-start marker verify that neither witness delays the
gesture until the following host microtask drain. A control that
moves the tracked callback's gesture to that later drain fails.
A forged empty flush after either two-drain witness passes projection
but fails the model.

The RR7 neighborhood sweep covers 29 words across both pinned modes
and hosts. It varies same-root and cross-root origin, a discrete
control, one yield versus paint versus full flush, and one versus
two prior claimed ordinary commits. The 116 replays include these
contrasts:

| Scheduler observation | What the following flush distinguishes |
|---|---|
| One continuous slice after a claimed default flush | Earlier detached work survives when the slice replaces the tracked r1 node for a pending transition, or finishes r1 while r2 still has a tracked task. The later r1 gesture drains at 320 or 576, then its detached flush reaches 64. In the cross-root case the same flush also runs the r2 transition |
| One transition yield versus the next paint | The yield can render without committing, leaving lane 256 and the same root task. The paint clears the tracked node but can leave a different detached callback. Either can leave a callback for the later transition2/gesture flush. A full intervening flush leaves no such callback |
| One versus two detached callbacks before the transition drain | One scheduler flush logs a single gesture and leaves mask 576. Two detached turns yield `r1:gesture:default|r1:mounted:transition|r1:gesture:transition`, two gesture starts and mask 64 |
| A root with only a tracked default, continuous or transition update | Default and continuous finish in the scheduler slice. Transition can remain pending after one yield and finishes at paint or full flush. These scheduler renders do not require a gesture |

The tracked/paint witnesses preserve exact phase logs, lane masks,
task presence and replacement, and mock pending status. The
two-callback witness also grades event order and the observed number
of gesture starts, so a forged one-gesture ending fails after valid
projection. A checked contract mutant that admits a gesture
callback based on the pending gesture lane alone fails
`GestureCallbackRequiresTask`. The flush guards also have isolated
negative controls, each removing one guard and showing it would
otherwise accept the corresponding bad observation, including an empty flush with a runnable root task.

The non-gesture witnesses run on the pin and React 19.3.1 in development
and production on both hosts. Default or continuous plus discrete on
r1 flushes the combined lanes, leaving mask 0 and no root callback. With
a drain between the updates, the mock still reports pending on the
final drain, but the prior r1 callback has been cancelled. HostSchedule
checks the observed root callback nodes separately from mock pending.

When r1 gets default or continuous and a transition in one event, the
pin logs `r1:parent|r1:default` or `r1:parent|r1:blocking` in the drain and
leaves only transition lane 256. Release logs nothing in that drain and
leaves lane mask 288 or 264. With the transition on r2 instead, its mask
is 256 on both sources. The pin clears r1; release keeps r1's task and
ordinary lane (32 or 8). The same difference holds for default work on
r1 installed in a drain before the transition on r2.

`checkScheduleTrace(fixture, trace, source)` grades all these cases through
HostSchedule and the same RootScheduleContract, with the Q49 value for
that source. Replaying either channel with the other value fails. The
gesture counterpart is skipped on release only because the gesture entry
is absent.

Generated words retain the alphabet `schedule`, `transition`,
`flush`, `continue` and the length-four bound. The four words starting
`transition / flush / continue` and ending in any alphabet symbol
complete on the pin. The first `continue` yields with a task, but
does not leave a callback on the stack. The host can then schedule an
update, drain an empty microtask queue without running that task, or
run the next slice. On both pinned builds the first slice logs
`r1:parent`, the second logs `r1:r1`, and the intervening empty drain
logs nothing. The task remains pending throughout these observations.
The checker compares both ordinary render bits on each drain and checks the exact
first and resumed slice signatures and pending bits in the generated
prefix. Two other generated cases are distinct. Repeating an already
committed sync value can bail out without queuing a drain, and a transition
writing the same value that the sync render just committed can complete
its slice with no new logged value or pending task.

The generator tracks a yielded slice without leaving a callback active.
An idle `flush` after a yielded slice is admitted. Of 341 words, 81 run
and 260 are disabled by the bounded TLA input protocol. These protocol
exclusions do not describe all calls a React host can make.
