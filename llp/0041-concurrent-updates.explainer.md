# Concurrent updates

**Type:** Explainer
**Status:** Active
**Systems:** L1 concurrent updates, hook queue and fiber lanes
**Date:** 2026-12-03

## Intent and status

Join lane selection, hook updates and render attempts without importing a
scheduler or commit/effects implementation. One mounted reducer hook, one
root, a chain of fibers and ordinary queued updates are in scope. Use update
IDs as an order-sensitive reducer so losing, duplicating or reordering an
update changes the result. Render-phase adjustments, optimized eager
bailouts, hidden work and suspension are not part of this composition. Their
existing leaf contracts are unchanged.

## Behaviour

### B1: pending belongs to both trees

A dispatch first stages its call. Transfer appends staged calls to the
shared pending list in insertion order. At hook read, the render drains
that list into a durable current-side history before computing its WIP
result. Discard cannot retract that transfer or erase the history. The
history is a logical ledger, not a claim that React retains every base node
forever. The concatenation of durable, pending and staged is the submitted
sequence.

TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#DurableDrain

### B2: lane reservation is not lane removal

Stage marks the root and hook fiber. Transfer propagates the lane to each
ancestor. After propagation, the committed ancestor coverage holds even
while the WIP hook clears its own lanes. The WIP coverage obligation admits
the clear-to-bubble window. Commit can remove a lane only after every
update on it has been acknowledged, including updates reached by an
entangled selection. A dispatch beyond the attempt's hook-read cut retains
its lane even if that lane was selected. See R-074 for the staging window.

TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#LaneCoverage
TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#LaneRemoval

### B3: select once per attempt and commit only a completed walk

Offer all outstanding classes to lane selection at the start. The
abstract selection consumes the offer, not the real root bit; offers are
replenished after abort or for later attempts. Use the chosen root class
for the walk and the full selected set for the queue's included classes
(Q28). Select any extra classes only as explicit live deferred
entanglement input, not by inferring them from missing lanes after a
commit. Resume keeps the selection and candidate. Restart abandons the
partial walk and starts again, reoffering the live classes; a sync attempt
can intervene. The queue publishes only a completed walk's cut.

TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#SafeHandoff

### B4: interruption preserves the result for fixed inputs

A publication matches an uninterrupted fold of the dispatch ledger through
the same hook read cut with the same included classes and earlier receipts.
The uninterrupted oracle reads the dispatch ledger rather than the
drained queue or WIP value. Moving the cut or choosing a different class is
a different input, not a failure of equivalence.

TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#ResumeEquivalent

### B5: no update lost or published twice

The queue retains a logical entry for every submission. Receipt sets grow
only on commit, by exactly the included updates before the cut. After each commit,
published state is the insertion-ordered fold of the acknowledged IDs.
Replay of an already acknowledged update after a skip is not a second
logical update. If no root lanes remain, every submitted update appears
exactly once, in insertion order. This is a safety claim about quiescence,
not a promise that the scheduler eventually reaches it.

TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#UpdatesExactlyOnce
TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#ReceiptsAdvance

### B6: library-facing publication

The library-facing module exposes ordered submission IDs, receipt sets and
published ordered IDs. A library can fold its reducer over that ID sequence.
It does not observe WIP, stage/transfer/drain, time slicing, or concrete
exploration limits. The composed behavior projects to its dispatch and
publication actions or stutters. Inputs to publication are the hook-read
cut and included classes, not any guarantee of scheduler progress.

TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#RefinesConcurrentUpdates

### B7: replay the attempted reads as well as the commits

Compare uninterrupted, resumed, preempted and entangled executions. Replay
observed hook reads and published host values through the composition.
Require an actual slice with no commit and an actual sync publication on
preemption. Grey-box replay separately verifies root and ancestor coverage
at the sampled boundaries, the retained current base queue after a slice,
and the selected root's pre-render entanglement row. Black-box replay
checks the same scripted dispatches, component reads and host output
without reading instrumented reconciler state.

TLA tree/l1/concurrent-updates/TraceUpdates.tla#NeverAccepted

## Sources

- [Composition rules](0005-composition-contracts.explainer.md), [queue](0010-update-queue.explainer.md), [lanes](0011-lanes.explainer.md), and [render walk](0014-render-phase.explainer.md).
- `Source packages/react-reconciler/src/ReactFiberConcurrentUpdates.js:90@f732f2ad70f3` stages calls before ancestor propagation. `Source packages/react-reconciler/src/ReactFiberConcurrentUpdates.js:189@f732f2ad70f3` propagates ancestor bits.
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1304@f732f2ad70f3` retains the drained queue on current. `Source packages/react-reconciler/src/ReactFiberHooks.js:1380@f732f2ad70f3` tests lane inclusion.
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2232@f732f2ad70f3` expands entangled render lanes. `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3318@f732f2ad70f3` completes the work bottom-up.

## Boundary contract

| Fields | Owner | Readers | Writers | Clearers and window |
|---|---|---|---|---|
| Fiber `lanes`, ancestor `childLanes` | Current and WIP each own their fiber fields | Render tests intersection with included classes before entering the chain | Dispatch sets the fiber and alternate bits; transfer propagates to ancestors; completion bubbles coverage bottom-up | Begin clears the WIP hook before reading it; bubble or discard closes that exception; publication installs remaining bits |
| `root.pendingLanes` | Root | Lane selection reads outstanding classes at attempt start | Dispatch adds the requested lane | Only commit removes classes with no unacknowledged update; selection alone only reserves |
| Hook `queue.pending` | Shared queue reachable from current and WIP | Render at the hook visit | Dispatch stages; transfer appends the staged list | Render drains into current's durable history before clearing pending; commit and discard do not drain |
| Durable hook history | Current side | WIP render and later attempts | Render at the drain | Not cleared on discard; abstract ledger retains delivered IDs despite physical base queue compaction |

The non-circular proof starts with the dispatch ledger. The stage,
transfer and drain actions preserve its order by induction without any
lane-selection or publication assumptions. Stage and propagation establish
coverage for pending work, so render may read the lane summary once staging
is flushed. Neither proof assumes a render outcome. The completed walk
and durable cut then supply the queue publication inputs. The queue's
receipt guarantee discharges the commit-side lane removal obligation.

## Invariants

- INV-RESUME — TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#ResumeEquivalent
- INV-UPDATES — TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#UpdatesExactlyOnce and TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#ReceiptsAdvance

## Model

`ConcurrentUpdates` instantiates the three L0 public contracts by symlink.
`FiberLanesBoundary` and `HookPendingBoundary` define the two sets of
handoff actions. `ConcurrentUpdatesContract` is the public projection.
The two TLC configs constrain only exploration. The trace wrapper uses
the same transition operators as the model checker.

## Rulings

[R-074](../docs/support/rulings.md#r-074) records the pre-transfer staging
window and why it is separate from the WIP clear-to-bubble window.

## Verification and completion

Use the configured L0 refinements, both L1 configs, the named mutants,
and the strict conformance gate. The conformance scope is pinned main
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and React 19.3.1, reconciler
0.34.0 and Scheduler 0.28.0, in development and production on both host
styles. Committed reports record the observed windows.
