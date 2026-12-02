# Root scheduling

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, root schedule
**Date:** 2026-12-01

## Intent and status

Model how an update schedules a root. One microtask walks the schedule.
Sync work flushes inside that microtask. A gesture lane keeps one
scheduler task, as does other non-sync work. A public contract states
that behaviour without fiber fields and without a second task heap.

## Behaviour

<a id="b1"></a>
### B1: One microtask for the schedule

An update puts the root on the schedule list and ensures one microtask.
A later update, before that microtask runs, does not schedule another.
The microtask is the only place that walks the list.

TLA tree/l0/root-schedule/RootSchedule.tla#OnePendingMicrotask

<a id="b2"></a>
### B2: Sync work flushes inside the microtask

The microtask flushes sync lanes through the sync path. That work does
not become a scheduler task. One microtask flushes every sync root on
the list. The flush runs only while no scheduler callback is in
progress. A gesture lane is not on that path. After the microtask it
is still pending and one scheduler task is installed. That is the
pinned-build observation recorded as R-031. React 19.3.1 exports no
gesture entry, so this path is grey-box only.

TLA tree/l0/root-schedule/RootSchedule.tla#SyncFlushLeavesNoTask
TLA tree/l0/root-schedule/RootSchedule.tla#IdleScheduleHasNoSyncWork

<a id="b3"></a>
### B3: One task for other work

Work that is not a sync flush, including a gesture lane, schedules one
callback for that root, at the priority of the next lane class. The next
lane class is an input. This leaf does not choose lanes and does not keep
a transition counter. A root that already has a task at that same class
keeps the task.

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
flush, and at most one task per root. It restates the scheduler
assumptions in @ref LLP 0005#b5 and does not contain a heap, a clock, or
an expiration. The algorithm refines that contract. Discharge is one way.
The scheduler leaf has already checked its boundary. This leaf assumes
those guarantees.

TLA tree/l0/root-schedule/RootScheduleRefinement.tla#RefinesScheduleContract

<a id="b6"></a>
### B6: Fixtures replay the schedule

The trace replays four fixtures from a fresh schedule: a sync update
leaves no scheduler task; a concurrent root leaves one; two roots flush
in one microtask; a yielded callback continues only when the task node is
the same. The trace is well typed, and each fixture reaches its
observation. The host driver records the sync, concurrent, and
continuation scenarios. The trace's two-root case leaves the gesture
root one task, which is R-031 and not a second host operation.

TLA tree/l0/root-schedule/TraceRootSchedule.tla#WellTyped
TLA tree/l0/root-schedule/TraceRootSchedule.tla#ScheduleTraceAccepted

## Sources

- B1, B2, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:304@f732f2ad70f3`
  flushes sync work at the end of the scheduling microtask.
- B2, B3, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:412@f732f2ad70f3`
  does not schedule a scheduler task for sync work.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:204@f732f2ad70f3`
  comments that a gesture render flushes with sync work. R-031 records
  that a gesture update on this pin keeps its lane and a scheduler task.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:427@f732f2ad70f3`
  is the branch that schedules that task, and
  `Source packages/react-reconciler/src/ReactFiberLane.js:609@f732f2ad70f3`
  does not treat a gesture lane as sync.
- B4, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:483@f732f2ad70f3`
  is the scheduler callback for a root, and
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:570@f732f2ad70f3`
  returns a continuation only when the callback node is unchanged.
- B5, DERIVED. @ref LLP 0005#b5. The scheduler boundary is assumed.
- B6, DERIVED. The fixture trace is the schedule above.

## Boundary contract

| Field group | Owner | Reader | Writer or clearer | Window | Invariant |
|---|---|---|---|---|---|
| Schedule list | Root scheduling | The microtask | Update adds a root. The microtask removes a root whose work is finished | Update, and the microtask between callbacks | A root with remaining work stays on the list until the microtask sees no lane |
| Microtask | Root scheduling | The scheduler waits for it | Update ensures one. The microtask clears it | After an update, before the next callback | At most one microtask is pending |
| Sync flush | Root scheduling | The scheduler, as the sync flag it already assumes | The microtask flushes sync work. A gesture lane keeps its task | Only while no callback is running | Flushed sync work is not a scheduler task |
| Task | Root scheduling names it. The scheduler owns the heap | The callback | The microtask and the end of a callback | One task per root | A continuation is returned only for the same task |

## Invariants

INV-STARVE is Plan 5 and is prose-only here. INV-ATOMIC is Plan 4 and is prose-only here.

## Model

At most two roots and six schedule steps. Lane classes are `sync`,
`gesture`, and `concurrent`. The lanes leaf would supply the class. This
module does not call the lane selector.

`RootScheduleContract` is the module a library imports. `Update` puts a
root on the schedule and ensures the microtask. `RunMicrotask` flushes
sync roots and leaves one task on each gesture or concurrent root.
`BeginCallback` starts that task only when no microtask is pending.
`FinishCallback` continues only for outcome `same`. Outcome `fresh`
installs a new task and does not continue. Outcomes `sync` and `gesture`
clear the task and ensure a microtask. The four scheduler guarantees
named in @ref LLP 0005#b5 are assumptions. `Behavior(step)` is the
contract a library composes with.

The step bound is a checking limit. Past it, the model pauses. The
contract itself is not bounded. The refinement allows that pause as a
stutter of the contract variables.

## Rulings

R-031 records the gesture observation. @ref LLP 0003#rulings is the
process. Q32 is closed by that evidence.

## Verification and completion

Check `RootSchedule`, `RootScheduleRefinement`, and `TraceRootSchedule`
from `tree/l0/root-schedule`. Run `pnpm check:pairing` and
`pnpm check:llp-refs`. Each behaviour property has a mutant. The four
fixtures are host-visible through the scheduler mock's log and pending
bit, on the pinned build and on React 19.3.1, in development and
production, on both hosts. A gesture lane is not one of those fixtures.
React 19.3.1 exports no gesture entry, so that path stays the grey-box
probe in R-031. Generated words use schedule, flush, and continue,
through length 4. The first schedule in a word is sync and a later one
is concurrent. A flush or a continue before a scheduled update is not a
model step and is counted as invalid. Host views are checked by
`HostSchedule`: the pending bit after a microtask must be the model's
scheduled flag. Named fixtures also require a rendered root when the log
shows one. Generated words check the pending bit only. A second update
on the same root can render in that microtask after the lane was
replaced, so the render is not treated as a flushed class.
`mint`, `seen`, and `continued` remember the trace check. They are
not a second schedule. Q47 is open: the contract still says the
microtask flushes sync work only. m-11 is open: no word puts a sync update and a transition on one
root in one step. The contract holds one lane class per root and would
need a second Update, which is not added here. The gesture replay is
`gesture-replay.mjs`. Setting the eager-transition probe makes that
microtask hang, so the replay leaves it off. R-032 records that the
general rule is too wide.
