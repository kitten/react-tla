# Root scheduling

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, root schedule
**Date:** 2026-12-02

## Intent and status

An update ensures a scheduling walk. A host microtask drain can run
several walks, including a follow-up after a sync commit. The event's
transition-lane claim controls which work the pinned experimental
build flushes on the first walk. The public contract models the schedule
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
flush runs only while no scheduler callback is in progress. A root that
also has a transition keeps that transition's one task after the sync
flush. A gesture update's own microtask does not flush the gesture: the
event claimed a transition lane, so the microtask sets the sync transition
lanes to the default lane and the gesture branch is not reached. After
that microtask the gesture lane is still pending, one task is installed,
the gesture text is not rendered, and the host gesture callback is not
called. React 19.3.1 exports no gesture entry.

TLA tree/l0/root-schedule/RootSchedule.tla#SyncFlushLeavesNoTask
TLA tree/l0/root-schedule/RootSchedule.tla#IdleScheduleHasNoSyncWork

<a id="b3"></a>
### B3: One task for other work

Work that is not a sync flush schedules one callback for that root. A
concurrent root keeps that one task. A gesture root keeps that one task
while it stays on the schedule. The next lane class is an input. This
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
### B7: A scheduling walk without an event transition claim renders the gesture

The claim is an input to the schedule, not inferred from the pending
lane class or from which root is updated. The first walk consumes it.
With the eager-transition probe off, a claimed walk on the pin
bypasses the gesture branch and flushes unblocked work at or above
DefaultLane priority, including default and continuous updates. This
does not force a transition lane to render. A sync commit, including
one caused by that cutoff, queues another walk. After the claim resets,
that walk can flush the gesture. Without a claim, default and continuous
work in these fixtures stay with the task scheduler. A gesture render
arranges cleanup that clears its callback node without
flushing the mock scheduler. A callback for remaining ordinary work
on either root is not the gesture task.

TLA tree/l0/root-schedule/RootSchedule.tla#RenderedGestureClearsTask
TLA tree/l0/root-schedule/RootScheduleContract.tla#RenderedGestureLeavesNoTask

## Sources

- B1, B2, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:304@f732f2ad70f3`
  flushes sync work at the end of the scheduling microtask.
- B2, B3, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:412@f732f2ad70f3`
  does not schedule a scheduler task for sync work.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:204@f732f2ad70f3`
  is the gesture branch of that flush. On this pin the gesture update's
  own microtask does not reach it, because the event claimed a transition
  lane and the flush stops at the default lane. A later microtask whose
  event did not claim a transition lane does reach it.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:427@f732f2ad70f3`
  schedules the task when the lanes are not sync, and
  `Source packages/react-reconciler/src/ReactFiberLane.js:609@f732f2ad70f3`
  does not treat a gesture lane as sync.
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
  The same flush and task lines above describe gesture cleanup. The walk
  reads and resets `currentEventTransitionLane` in
  `processRootScheduleInMicrotask`. The original two-drain observation is
  in `tree/l0/root-schedule/gesture-replay.mjs`. The expanded stepped
  observations are in `tree/l0/root-schedule/drive.mjs`.
- B7, DERIVED for the public contract invariant
  `RenderedGestureLeavesNoTask`. It checks the resulting task state,
  not the source comment about the claimed-walk cutoff.

## Boundary contract

| Field group | Owner | Reader | Writer or clearer | Window | Invariant |
|---|---|---|---|---|---|
| Schedule list | Root scheduling | The microtask | Update adds a root. The microtask removes a root whose work is finished | Update, and the microtask between callbacks | A root with remaining work stays on the list until the microtask sees no lane |
| Microtask | Root scheduling | The scheduler waits for it | Update ensures one. The microtask clears it | After an update, before the next callback | At most one microtask is pending |
| Sync flush | Root scheduling | The scheduler, as the sync flag it already assumes | The microtask flushes sync work. A co-pending transition keeps its task | Only while no callback is running | Flushed sync work is not a scheduler task |
| Gesture and event claim | Root scheduling reads the claim from its input | Scheduling walk | An update can set the claim. The first walk clears it. An unclaimed walk renders the gesture and cleanup clears its callback | From the event through the host drain | The claimed walk cannot choose the gesture branch |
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
updates to no claim. The pin consumes the ordinary bit in a claimed
drain and preserves it otherwise. The model does not choose actual lanes or model eager
transitions, indicator UI, or priority changes among multiple task-backed
lanes on the same root.

`RunMicrotask` represents a **drain**, not a single host callback. It
records whether a gesture rendered on the initial walk or on the
unclaimed follow-up after a sync commit. It folds gesture cleanup into
the final state. The observable task bit in this rule is the root's
callback node, not the mock scheduler's global pending bit. React can
still report GestureLane in its pending lanes after cleanup. The model
only tracks gesture work still eligible to render.

`BeginCallback` and `FinishCallback` retain the split callback model.
`YieldCallback` returns to the host after one slice and leaves no
active callback. It either retains the same task or completes the
remaining work. The bounded generated fixture uses this action for
`continue` when a task is installed. Either callback path requires
the scheduling drain to finish before starting work.

The primary contract config checks two root model values and six steps.
The alternate checks three roots and seven steps. The contract keeps
per-root state keyed by root and chooses a sweep order at initialization.
Renaming roots in both the state and that order preserves sweep
positions and numeric task allocation, so the standalone checks can
use root symmetry. The two-slot refinement fixes the sweep order to
match the algorithm and does not use symmetry.

The four scheduler guarantees named in @ref LLP 0005#b5 are assumptions.
`Behavior(step)` is the contract a library composes with.

## Rulings

R-034 records the experimental cutoff correction for claimed ordinary work.
R-031 records the original gesture observations. R-032 rejected the
sync-only rule and R-033 supersedes the explanation based on a pure
sync update on the other root. The forward rule is B7.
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
no eager-transition probe, no view-transition host hook and no
scheduler flush after mounting:

| Fixture | Gesture render walk of final drain | Callback nodes after final drain |
|---|---|---|
| A, gesture r1 and discrete r2 in one event | 2, after the discrete commit on walk 1 | Neither. Walk 3 clears r1 |
| B, after gesture drain, discrete and transition on r2 | 2, after the discrete commit on walk 1 | Only r2, transition |
| C, after gesture drain, default or continuous on r2 | 1, without a discrete commit | Only r2, lane 32 or 8 |
| D, after gesture drain, discrete on r1 | 1, including the separate ordinary state hook | Neither |
| Control, after gesture drain, transition alone on r2 | None | Both |
| Claimed default, gesture r1 and default r2 in one event | 2, after r2 default commits on walk 1 | Neither. Walk 3 clears r1 |

The non-gesture witnesses run on the pin and React 19.3.1 in development
and production on both hosts. In each, r1 gets a default or continuous
update and a transition in one event. The pin logs
`r1:parent|r1:default` or `r1:parent|r1:blocking` in the drain and leaves
only transition lane 256. Release logs nothing in that drain and leaves
lane mask 288 or 264, respectively. Both builds retain the r1 callback and
report mock pending. This is a release observation, not acceptance by the
experimental model. The gesture counterpart is skipped on release because
the gesture entry is absent. Its final mock pending bit on the pin is 1
even though both root callback nodes are cleared.

The kit's ordinary claimed cases come from `claimedOrdinaryFixtures` in
`drive.mjs`. Grade them with `checkClaimedOrdinaryTrace(fixture, trace, source)`
so release checks the separate signature rather than skipping or inheriting
pin expectations. The gesture follow-up uses the existing gesture fixture
and capability route. To plant a missing-cutoff regression in both
experimental bundles, change the fallback `32` in
`syncTransitionLanes = shouldAttemptEagerTransition() ? currentEventTransitionLane : 32`
to `0`, requiring exactly one match in each mode. Pair the pin controls
with the planted run using these same fixtures. No source-wide flag
replacement is needed.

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
