# Composition contracts

**Type:** Explainer
**Status:** Active
**Systems:** TLA+ tree and composition boundaries
**Date:** 2026-12-01

## Intent and status

Compose small state machines while preserving the assumptions that make
their local checks sound.

## Behaviour

### B1: state the shared-field interface

Prose-only. Describe one field group per interface module and corresponding
LLP table. List the owner, readers, writers and clearers with the windows
when they may act. State the invariant required outside those windows.

### B2: discharge assumptions before checking a composition

Prose-only. Each child refines its own contract. Discharge each child's
assumptions from the other's guarantees. Use a non-circular assume-guarantee
rule by default, proving one side first by induction. Use the Abadi–Lamport
composition theorem where the dependence is mutual. The composition refines
its own contract and satisfies the applicable backwards invariants. Above
the leaves, compose child contracts.

### B3: included classes are the lane inclusion rule

`UpdateQueueContract` keeps abstract classes, `Calculate`, and `calculations`.
It is not weakened. A submitted request is included exactly when its class
meets the render selection or an earlier publication acknowledged it. Real
lane sets stay in the lanes leaf. The queue's `Publish(includedClasses,
boundary, adjustments)` and `Submit(request, requestClass, prepared)` refine
that inclusion rule. Adjustments and calculations are queue state; they do
not change which submitted ids the class rule selects.

TLA tree/l0/update-queue/QueueClassRefinement.tla#ClassInclusionMatches

### B4: the lanes leaf chooses one root class

Sync work is the root selection whenever it is pending. Otherwise the root
selection is one pending deferred class, and that class may be a later one
while an earlier deferred class stays pending. The transition-lane counter
is what makes a later class eligible; it belongs to the lanes leaf. An
entangled set may be added to the selection. This module does not choose
that set. Numeric lane masks are not part of the update queue. The checked
next-state relation can add any configured class not already pending, even
when more than two deferred classes are configured. A root class remains
selectable when every configured class is pending, both through `Select`
and through the imported `Next` relation.

TLA tree/l0/lanes/LaneSelection.tla#LaterDeferredRemainsEligible
TLA tree/l0/lanes/LaneSelection.tla#SyncRendersBeforeDeferred
TLA tree/l0/lanes/LaneSelection.tla#ConfiguredClassesCanBeRequested
TLA tree/l0/lanes/LaneSelection.tla#PendingRootCanBeSelected

### B5: scheduler tasks and root sync flush meet at one boundary

The scheduler orders ready tasks by earliest expiration, does not start one
while sync work is pending, and does not yield an expired task to the host.
A continuation keeps the task's expiration. Root scheduling marks sync work
and flushes it only between scheduler callbacks. Sync work is not itself a
scheduler task. Discharge the scheduler rules first. Root scheduling then
assumes them. The dependence is not mutual.

TLA tree/l0/scheduler/ScheduleBoundary.tla#SyncBlocksStart
TLA tree/l0/scheduler/ScheduleBoundary.tla#ExpiredDoesNotYield
TLA tree/l0/scheduler/ScheduleBoundary.tla#EarliestRuns
TLA tree/l0/scheduler/ScheduleBoundary.tla#ContinuationKeepsExpiration

## Sources

[Decisions](../docs/decisions.md) Q7–Q10 and Q28, and
[composition checks](../plan.md#composition-checks-at-each-step).
`Source packages/react-reconciler/src/ReactFiberConcurrentUpdates.js:189@f732f2ad70f3`
is an example writer of shared fiber and ancestor lane fields.
`Source packages/react-reconciler/src/ReactFiberLane.js:177@f732f2ad70f3`,
`Source packages/react-reconciler/src/ReactFiberLane.js:243@f732f2ad70f3`,
`Source packages/react-reconciler/src/ReactFiberLane.js:199@f732f2ad70f3`,
`Source packages/react-reconciler/src/ReactFiberLane.js:720@f732f2ad70f3`, and
`Source packages/react-reconciler/src/ReactFiberLane.js:782@f732f2ad70f3`
are the lane selection and inclusion sources.
`Source packages/react-reconciler/src/ReactFiberHooks.js:1380@f732f2ad70f3`
is the queue's class test.
`Source packages/scheduler/src/forks/Scheduler.js:193@f732f2ad70f3`,
`Source packages/scheduler/src/forks/Scheduler.js:220@f732f2ad70f3`,
`Source packages/scheduler/src/forks/Scheduler.js:335@f732f2ad70f3`, and
`Source packages/scheduler/src/forks/Scheduler.js:459@f732f2ad70f3`
are the scheduler task, continuation, expiration, and yield sources.
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:304@f732f2ad70f3`,
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:412@f732f2ad70f3`, and
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:483@f732f2ad70f3`
are the microtask sync flush, the sync path that does not schedule a
scheduler task, and the scheduler callback.

## Boundary contract

| Field group | Owner | Reader | Writer or clearer | Window | Invariant |
|---|---|---|---|---|---|
| Per group | Node retaining the field | Nodes observing it | Actions permitted to change it | Trigger and phase of each action | Obligation outside the permitted windows |
| Included classes | Lanes leaf, as the render selection | Update queue, as `includedClasses` | Lanes selects; the queue only consumes the set | At the start of a render attempt | A request is included exactly by B3 |
| Scheduler task and sync flush | Scheduler owns the task queue; root scheduling owns the sync flag | Each assumes the other's actions in B5 | Schedule, start, yield, continue, finish; mark sync and flush sync | Sync flush only while no task is inside a callback | B5 |

## Invariants

List each resulting node's applicable backwards invariants in its LLP.
INV-ATOMIC's R-003 qualification is Plan 4 and is prose-only here. INV-STARVE is Plan 5 and is prose-only here.

## Model

Keep interface modules hand-written. Public contracts depend on observable
behaviour only and can be imported directly by library models. Algorithm
models, refinement checks, and trace validation import the contracts they
check. `ClassInclusion.tla` states B3 in class vocabulary.
`QueueClassRefinement.tla` shows the update queue meets it without changing
`UpdateQueueContract`. `LaneSelection.tla` states B4. `ScheduleBoundary.tla`
states B5; root scheduling imports that same module.

## Rulings

Record changes to composition assumptions and guarantees with any ruling
that motivates them.

## Verification and completion

A composed node needs each child refinement, assumption discharge, composed
refinement, and applicable backwards invariant check before completion.
