# Concurrent updates

**Type:** Explainer
**Status:** Active
**Systems:** L1 concurrent updates, hook queue and fiber lanes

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
(class selection). Select any extra classes only as explicit live deferred
entanglement input, not by inferring them from missing lanes after a
commit. Resume keeps the selection and candidate. Restart abandons the
partial walk and starts again, reoffering the live classes; a sync attempt
can intervene. The queue publishes only a completed walk's cut.

TLA tree/l1/concurrent-updates/ConcurrentUpdates.tla#SafeHandoff

### B4: interruption preserves the result for fixed inputs

At every modeled commit, `ResumeEquivalent` checks the published
sequence against a fresh fold of the dispatch ledger through the same
hook-read cut with the same included classes and earlier receipts.
The oracle reads the dispatch ledger independently of the drained queue
and WIP value. For a rewrite, compare publications at matching cuts
with matching class selections and receipt sets. A change to any of those
inputs requires its own comparison of scheduling and intermediate
publications.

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

The library-facing module exposes a ledger of submission IDs and lane
classes, the cumulative receipt set, and the published IDs in dispatch
order. A library can fold a pure reducer over the published IDs using
the corresponding inputs. `Dispatch(lane)` assigns the next ID and
`Publication(cut, included)` acknowledges the included IDs strictly
before the cut. `RefinesConcurrentUpdates` maps `submitted`,
`acknowledged` and `screen` to this interface. Stage transfer, hook
drain and time slicing project to stuttering when those variables keep
their values. The library supplies its cut, classes and any progress
assumptions.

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

The uninterrupted and resumed fixtures use the same single deferred
dispatch. Both publish `[1]` after draining. The restart fixture
first reads `[1, 2]` in a slice with no publication, then publishes
`[3]` on sync preemption and `[1, 2, 3]` on drain. The projector supplies
steps such as offer and prepare from the fixture and its observations.
The trace checker requires this sequence to reach its endpoint through
the composed actions. A violation of `NeverAccepted` witnesses that reach.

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
Both model configs allow a walk of up to three nodes, with the hook at
node two, and constrain exploration to three attempts and two commits.
`ConcurrentUpdates.cfg` explores up to three submissions with two
deferred classes. The alternate explores up to two submissions with
one deferred class. The trace wrapper uses the same transition operators
with a fixed three-node walk, the primary class set and the scripted
steps as its exploration bound.

## Rulings

[R-074](0041-concurrent-updates.explainer.md#r-074) records the pre-transfer staging
window and why it is separate from the WIP clear-to-bubble window.

## Verification and completion

The accepted path starts at position 1 and visits each projected update
step in order, ending one position past the last step.

Use the configured L0 refinements, both L1 configs, the named mutants,
and the strict conformance gate. The conformance scope is main at
[the workspace pin](../react.sha) and React 19.3.1 with reconciler
0.34.0 and Scheduler 0.28.0, in development and production on mutation
and persistence hosts. The source citations and R-074 describe the
original `f732f2ad70f3` observations. The committed conformance reports
also record the windows on the refreshed `bd1b10d8245d` pin.

<!-- Ruling records -->

## R-074

INTENDED. Ancestor `childLanes` need
not include a dispatch that is still staged, even when no WIP clear has
happened. On pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`, after the
deferred dispatch in `concurrent-updates/resume-after-hook-drain`,
`root.pendingLanes` and the hook fiber include lane 256, but the parent
mask is 0 and both hook queue rings are empty. After one slice reads the
hook, the root and parent still include 256 and the old current hook's
base queue retains update 1. This holds in development and production,
mutation and persistence. The release runs exercise the same observable
yield, resume and commit without claiming internal field observations.
`Source packages/react-reconciler/src/ReactFiberConcurrentUpdates.js:90@f732f2ad70f3`
explicitly defers ancestor propagation. LLP 0041 B1 and B2 model staging
and propagation separately, without permitting a staged update to
vanish from the root. No conformance exception.
