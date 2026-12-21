# Composition contracts

**Type:** Explainer
**Status:** Active
**Systems:** TLA+ tree and composition boundaries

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

For a rewrite, map both versions to the observations the caller can make
and name the observation projection ([B6](#b6-name-the-observation-projection-of-a-rewrite-claim)).
Record the allowed inputs and any fairness premises. Refinement of a shared
contract establishes that each version stays within its permitted behaviours.
Equivalence additionally requires agreement on the projected behaviours,
for example by proving inclusion in both directions.

For a required input, check that the configured driver can take the
corresponding step. For example, `ENABLED (Submit(m, d) /\ Next)`
requires a single successor satisfying both relations. Testing
`ENABLED Submit(m, d)` alone still succeeds if the driver stops offering
change `d`. A trace reaching two publications can also miss this loss
when other inputs remain available. The publication models exercise
this distinction by removing individual choices from their drivers.

### B3: included classes are the lane inclusion rule

`UpdateQueueContract` keeps abstract classes, `Calculate`, and `calculations`.
For the submitted entries with IDs below the publication boundary, include
an entry if its class meets the render selection or its ID is already
acknowledged. For example, a deferred request acknowledged in a previous
publication stays included in a later sync-only selection. Entries at or
above the boundary are outside the selection. Real lane sets stay in the
lanes leaf. The class check compares the acknowledged IDs after
`Publish(includedClasses, boundary, adjustments)` with the set computed from
the pre-publication queue by `ClassInclusion`. At the explorer's full
queue boundary, publication must also be enabled for every subset of
classes, including the empty selection after a prior acknowledgement.

TLA tree/l0/update-queue/QueueClassRefinement.tla#ClassInclusionMatches

### B4: the lanes leaf chooses one root class

In the class abstraction, a nonempty selection starts with sync if it is
pending, or with one pending deferred class otherwise. When all deferred
classes are pending and sync is absent, every deferred class is eligible as
the root, including a later class while an earlier one remains pending.
The lanes implementation projects transition-lane counter behaviour onto
these abstract choices. A caller supplies the entangled set as a subset
of deferred classes. The selected set is the union of the root and that
set, so sync priority applies to the root choice. Both profiles check every
configured request and every eligible root with each possible deferred
entanglement. The action and `Next` must share a step with the expected
selected batch and remaining pending set. This includes sync at full
capacity. For each possible joined set, the root must be exactly
the singleton sync class when sync is pending. Otherwise it must be
one pending deferred class. Every driver step must add a request
while preserving the previous selection or record a legal batch and
remove precisely its pending members. The class abstraction allows a
caller to join nonpending deferred classes. The stricter reservation
rules belong to the caller.

TLA tree/l0/lanes/LaneSelection.tla#LaterDeferredRemainsEligible
TLA tree/l0/lanes/LaneSelection.tla#SyncRendersBeforeDeferred
TLA tree/l0/lanes/LaneSelection.tla#ConfiguredClassesCanBeRequested
TLA tree/l0/lanes/LaneSelection.tla#PendingRootCanBeSelected

### B5: scheduler tasks and root sync flush meet at one boundary

At the modeled boundary, a pending sync flush blocks task start. Otherwise
the scheduler chooses a queued task of minimum expiration. Dispatch moves
exactly that record into the running slot and removes only that record
from the queue. Clock ticks, changes to the yield request and marking or
flushing sync work all preserve queued and running tasks. Every successor
must preserve unselected tasks, even if another successor is correct. When the host
requests a yield, the boundary permits the modeled `Yield` before
expiration. A callback can return a continuation even after expiration.
React then yields back to the host with the same task expiration, which
the boundary represents with `Continue`. Root scheduling marks sync
work and flushes it between scheduler callbacks, through a separate action
from starting a task. Check these choices through the composed next step.
Each free task ID accepts both priorities between callbacks. The clock
can advance up to the bound, the host can change its yield request, and
a running callback can finish or requeue its original task. Discharge the scheduler rules first, then use them as
assumptions for root scheduling.

TLA tree/l0/scheduler/ScheduleBoundary.tla#SyncBlocksStart
TLA tree/l0/scheduler/ScheduleBoundary.tla#ExpiredDoesNotYield
TLA tree/l0/scheduler/ScheduleBoundary.tla#EarliestRuns
TLA tree/l0/scheduler/ScheduleBoundary.tla#ContinuationKeepsExpiration

### B6: name the observation projection of a rewrite claim

Prose-only. Every rewrite comparison or equivalence claim must name its
observation projection explicitly, alongside the input alphabet, word bound,
and any fairness premise:

- **Every-frame (frame-by-frame) projection:** compares the full ordered
  sequence of published frames produced by a word, including every
  intermediate publication between inputs and before drain (as in
  [LLP 0010 B5](0010-update-queue.explainer.md#b5-exhaustively-replay-bounded-sequences)
  and [LLP 0484](0484-adapters-and-replay.guide.md#compare-two-queue-adapters)).
- **Drained-value projection:** compares only the settled value published
  after queued work has drained, erasing intermediate frames that differ in
  batching, yielding, or preemption order.

Agreement at the drained value does not imply frame-by-frame equivalence or
refinement across intermediate observations. The bounded sequential-queue
comparison in [LLP 0484](0484-adapters-and-replay.guide.md#adapt-a-sequential-queue)
records a concrete projection dependence: 11 PASS and 13 FAIL across 24
every-frame checks, but 22 PASS and 1 FAIL across 23 drained checks. An
unqualified claim that a rewrite matches React is incomplete unless it
states whether the evidence covers every frame or only the drained value,
and limits credit to the tested words and configurations.

## Sources

Decisions shared interfaces–shared specification state the composition checks.
Class selection records the queue and lanes boundary.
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
INV-ATOMIC's R-003 qualification is render and commit and is prose-only here. INV-STARVE is scheduler integration and is prose-only here.

## Model

Keep interface modules hand-written. Public contracts depend on observable
behaviour only and can be imported directly by library models. Algorithm
models, refinement checks, and trace validation import the contracts they
check. `ClassInclusion.tla` states B3 in class vocabulary.
`QueueClassRefinement.tla` instantiates `UpdateQueueContract` and checks the
class projection at publication. `LaneSelection.tla` states B4. The
concrete lanes leaf checks a separate temporal refinement of that contract
under @ref LLP 0011#b9. `ScheduleBoundary.tla` states B5.
`RootScheduleContract.tla` assumes the scheduler rules at the host boundary
and abstracts the scheduler queue and clock.

## Rulings

Record changes to composition assumptions and guarantees with any ruling
that motivates them.

## Verification and completion

A composed node needs each child refinement, assumption discharge, composed
refinement, and applicable backwards invariant check before completion.
For real-build evidence, use the lanes trace in @ref LLP 0011#verification-and-completion,
the scheduler mock replay in @ref LLP 0012#verification-and-completion,
and the root schedule fixtures in @ref LLP 0013#b6.

Run the four configured boundary searches and their named mutants with:

```sh
react-tla check --only QueueClassRefinement --only LaneSelection --only LaneSelection.alt --only ScheduleBoundary
```

- `QueueClassRefinement.cfg` sets `MaxCalls = 5` and `MaxId = 3`, so at most
  three requests are submitted, with IDs 1 through 3 and classes `sync`,
  `d1` and `d2`. A publication may choose any subset of these classes and
  uses the current queue length plus one as its boundary. Calculate and
  Publish take empty adjustment sequences. The check covers selected and
  previously acknowledged IDs at that boundary. Submitting a deferred
  request, publishing its class and then publishing only sync exercises
  the already-acknowledged case. The invariant checks each bounded
  submission class and each publication selection. It also requires
  the driver to offer a publication with each expected acknowledgement
  set. Result values, partial boundaries and nonempty adjustments need
  their own evidence.
- `LaneSelection.cfg` has sync and two deferred classes. The alternate
  adds a third deferred class. Both check `PendingRootCanBeSelected`.
  Request each deferred class to exercise `LaterDeferredRemainsEligible`
  and add sync to exercise the selection at full capacity.
  The checks concern enabled actions over reachable states. Progress
  requires separate fairness and scheduling arguments.
- `ScheduleBoundary.cfg` uses two task IDs, immediate and normal timeouts
  of 0 and 3 model ticks, a clock from 0 to 3, and a Boolean host-yield
  request. The checks cover the start guard, the yield guard, minimum
  expiration and the expiration of a just-continued task. The queue is
  already ready in this abstraction. With both priorities queued at tick
  zero, the immediate task runs first. A host-yield request at that point
  exercises the expired-task guard, and continuing the task exercises
  expiration retention. Equal-expiration tie order, delayed
  admission and the root-side flush window need separate evidence.

[R-127](0487-conformance-results.explainer.md#r-127) credits the exact passing profiles.
When importing a contract at new bounds, check the composed model at those
bounds and record the caller premises used by the safety properties.
