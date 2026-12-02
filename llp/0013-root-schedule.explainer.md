# Root scheduling

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, root schedule
**Date:** 2026-12-02

## Intent and status

Model how an update schedules a root. One microtask walks the schedule.
Sync work flushes inside that microtask. A transition beside that sync
work keeps one task. A gesture update schedules a task and is not flushed
by its own microtask. The next microtask, caused by a discrete update on
the other root, renders the gesture and does not leave the task. A public
contract states that behaviour without fiber fields and without a second
task heap.

## Behaviour

<a id="b1"></a>
### B1: One microtask for the schedule

An update puts the root on the schedule list and ensures one microtask.
A later update, before that microtask runs, does not schedule another.
The microtask is the only place that walks the list.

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
does not flush, the discrete render of that gesture, and a sync update
together with a transition on one root. It restates the scheduler
assumptions in @ref LLP 0005#b5 and does not contain a heap, a clock, or
an expiration. The algorithm refines that contract. Discharge is one way.
The scheduler leaf has already checked its boundary. This leaf assumes
those guarantees. Under Q48, `Roots` is a constant set of root identities.
The standalone check takes its depth from `MaxSteps`. The imported
behavior has no step limit.

TLA tree/l0/root-schedule/RootScheduleRefinement.tla#RefinesScheduleContract

<a id="b6"></a>
### B6: Fixtures replay the schedule

The trace replays the schedule from a fresh root: a sync update leaves no
scheduler task; a concurrent root leaves one; two sync roots flush in one
microtask; a yielded callback continues only when the task node is the
same; a sync update and a transition on one root flush the sync update
and leave the transition's task; a gesture update leaves one task; a
later discrete update on the other root renders the gesture and leaves
no task. The host driver records those scenarios. React 19.3.1 has no
gesture entry, so the gesture checks are skipped on that build with that
reason. The pin runs them on a gesture host, in development and
production.

TLA tree/l0/root-schedule/TraceRootSchedule.tla#WellTyped
TLA tree/l0/root-schedule/TraceRootSchedule.tla#ScheduleTraceAccepted

<a id="b7"></a>
### B7: A discrete update on the other root renders the gesture

After the gesture's own microtask has installed the task, the next
microtask is the one a discrete update on the other root ensures. That
microtask renders the gesture lane and does not leave the task. The
gesture text is rendered, the host clone and `startGestureTransition`
run, the gesture callback node is cleared, and the other root shows the
discrete update. The mock scheduler stays pending because the replay
never flushes it. The model records the cleared task, not a second
scheduler task.

TLA tree/l0/root-schedule/RootSchedule.tla#GestureDiscreteClearsTask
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
- B7, COMMENTED. The same flush and task lines. The discrete render is the
  replay in `tree/l0/root-schedule/gesture-replay.mjs`.

## Boundary contract

| Field group | Owner | Reader | Writer or clearer | Window | Invariant |
|---|---|---|---|---|---|
| Schedule list | Root scheduling | The microtask | Update adds a root. The microtask removes a root whose work is finished | Update, and the microtask between callbacks | A root with remaining work stays on the list until the microtask sees no lane |
| Microtask | Root scheduling | The scheduler waits for it | Update ensures one. The microtask clears it | After an update, before the next callback | At most one microtask is pending |
| Sync flush | Root scheduling | The scheduler, as the sync flag it already assumes | The microtask flushes sync work. A co-pending transition keeps its task | Only while no callback is running | Flushed sync work is not a scheduler task |
| Gesture | Root scheduling | The microtask | The gesture microtask installs one task. The other root's discrete microtask renders it and clears the task | After the gesture update, then after the discrete update | The gesture's own microtask does not flush it |
| Task | Root scheduling names it. The scheduler owns the heap | The callback | The microtask and the end of a callback | One task per root | A continuation is returned only for the same task |

## Invariants

INV-STARVE is Plan 5 and is prose-only here. INV-ATOMIC is Plan 4 and is prose-only here.

## Model

At most two roots and six schedule steps. Lane classes are `sync`,
`gesture`, `concurrent`, and `both`. `both` is a sync update and a
transition on one root. The lanes leaf would supply the class. This
module does not call the lane selector.

`Update` puts a root on the schedule and ensures the microtask. A second
update on the same root keeps a sync lane and a transition together.
Mixing a gesture with another class is not a replay path; that update
replaces the lane. `RunMicrotask` flushes sync lanes, leaves one task
for a transition or for a gesture that has not been rendered, and, when
a gesture task is already installed and the other root is discrete,
renders the gesture and clears the task. `BeginCallback` starts a task
only when no microtask is pending. `FinishCallback` continues only for
outcome `same`.

Decided Q47: the old sentence that every microtask flushes sync work only,
and that a gesture lane keeps one task as a general rule, is withdrawn.
The rule is the two gesture steps above. Decided m-11: one root can hold
a sync update and a transition. The microtask flushes the sync update and
leaves the transition's task.

The primary contract config checks two root model values and six steps.
The alternate checks three roots and seven steps. The contract keeps
per-root state keyed by root and chooses a sweep order at initialization.
Renaming roots in both the state and that order preserves sweep
positions and numeric task allocation, so the standalone checks can
use root symmetry. The two-slot refinement fixes the sweep order to
match the algorithm and does not use symmetry. A gesture task clears
when a different scheduled root has a pure sync lane in the microtask's
pre-state.

The four scheduler guarantees named in @ref LLP 0005#b5 are assumptions.
`Behavior(step)` is the contract a library composes with.

## Rulings

R-031 records the gesture observation, including the discrete render on
the second root. R-032 named the over-wide rule. Q47 withdraws that rule.
The forward rule is B7. @ref LLP 0003#rulings is the process. Q32 is
closed by the first gesture observation.

## Verification and completion

Check `RootSchedule`, `RootScheduleContract` with both configs,
`RootScheduleRefinement`, and `TraceRootSchedule` from
`tree/l0/root-schedule`. Run `pnpm check:pairing` and
`pnpm check:llp-refs`. Each behaviour property has a mutant. The sync,
concurrent, two-root, continuation, and sync-plus-transition fixtures are
host-visible through the scheduler mock's log and pending bit, on the
pinned build and on React 19.3.1, in development and production, on both
hosts. The gesture fixtures run on the gesture host through `drive.mjs`,
on the pinned build, in development and production. Release 19.3.1 has
no gesture entry: those checks are skipped with that reason, not passed.
Setting the eager-transition probe makes the gesture microtask hang, so
the replay and the driver leave it off. The host does not define
`startViewTransition`.

Generated words use `schedule`, `transition`, `flush`, and `continue`,
through length 4. `transition` is a new symbol so one word can schedule
sync and a transition on one root. `schedule` stays the sync update.
The length bound stays 4. On main, development, mutation, the grammar
has 341 words, runs 77, and rejects 264. Each of the 77 was checked
through `HostSchedule`.

The gate checks all 264 exclusions with `GeneratedScheduleInput`.
It starts from the post-mount scheduling state and fails if the model
runs any excluded nonempty word to completion. The grammar rejects five
classes:

- The empty word.
- A flush or a continue before any `schedule` or `transition`. `runMicrotask` is disabled when no microtask is pending. `beginCallback` is disabled when no task node exists, and only a microtask installs one.
- A continue while the latest update has not been flushed. `beginCallback` requires the microtask to have finished.
- A flush after that update was already flushed. `runMicrotask` is disabled when the microtask count is 0.
- A `schedule`, `transition`, flush, or continue after a continue that began a callback. `update`, `runMicrotask`, and `beginCallback` require callback none. A continue begins a callback only when a task is already installed. A continue after a sync-only flush does not begin one, and the grammar allows that word.

The replay's second drain runs two host microtasks. The gesture render
runs in the first, and the gesture animation callbacks schedule a
follow-up that clears the callback node. The replay does not snapshot
the state between them, so the schedule model records one microtask and
the end state: the gesture is rendered and the task is not left. The
model does not add a separate step for that follow-up. It also does not
model `getCurrentGestureOffset`, the optimistic revert lane, warm lanes,
or `cancelPendingCommit`. Those are visible in the replay and are not a
second schedule task. The mounted host text stays `mounted`; the gesture
text is the render into the clone. A gesture mixed with sync on the same
root is not in the replay.
