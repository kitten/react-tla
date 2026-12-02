# Render phase

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, render walk
**Date:** 2026-12-01

## Intent and status

Model one render walk over a chain of at most three nodes. The public
contract talks about begin, complete, yield, unwind, and restart. It does
not name fiber fields. The render class and the yield flag are inputs.
This leaf does not choose lanes and does not keep a task heap.

## Behaviour

<a id="b1"></a>
### B1: A completed tree is the whole walk

The walk begins nodes from the root toward the leaf. Completing the leaf
returns through every parent in the same step, so the recorded tree is
every node in the chain or it is not recorded. A parent is not left
complete while a node inside the chain is still open. The checked walk
has one, two, or three nodes.

TLA tree/l0/render-phase/RenderPhase.tla#wholeTreeOrNothing
TLA tree/l0/render-phase/RenderPhaseContract.tla#WholeTreeOrNothing

<a id="b2"></a>
### B2: Only a finished walk is recorded

The attempt number of a recorded tree is the attempt that finished. That
attempt's phase is finished, and every node in its chain is complete.
Starting another attempt does not by itself record a tree.

TLA tree/l0/render-phase/RenderPhase.tla#recordedWalkIsComplete
TLA tree/l0/render-phase/RenderPhaseContract.tla#RecordedWalkIsComplete

<a id="b3"></a>
### B3: Yield leaves the same walk resumable

A deferred walk pauses only when the yield flag is set and a node is still
unbegun. The pause keeps the class, the nodes already begun, and the
attempt. Resume continues that same walk. It does not start another
attempt. This is not INV-RESUME: the same commit as an uninterrupted
render is Plan 4.

TLA tree/l0/render-phase/RenderPhase.tla#pausedWalkIsResumable
TLA tree/l0/render-phase/RenderPhase.tla#resumeKeepsWalk
TLA tree/l0/render-phase/RenderPhaseContract.tla#PausedWalkIsResumable
TLA tree/l0/render-phase/RenderPhaseContract.tla#ResumeKeepsWalk

<a id="b4"></a>
### B4: Unwind before complete records nothing

Unwind drops the nodes begun in the open attempt and does not finish the
tree. The attempt is not the recorded tree. A later start is a new
attempt. The discarded walk is not resumable.

TLA tree/l0/render-phase/RenderPhase.tla#unwoundRecordsNothing
TLA tree/l0/render-phase/RenderPhaseContract.tla#UnwoundRecordsNothing

<a id="b5"></a>
### B5: Restart discards the open walk

Restart replaces the open or paused attempt with a new class and a new
attempt. The nodes already begun are dropped. The discarded attempt is
not recorded. The new attempt can finish later, and only that finish is
recorded.

TLA tree/l0/render-phase/RenderPhase.tla#restartDropsTheWalk
TLA tree/l0/render-phase/RenderPhaseContract.tla#RestartDropsTheWalk

<a id="b6"></a>
### B6: The render class and the yield flag are inputs

The class stays the class the caller passed until the attempt changes.
Sync does not pause, even when the yield flag is set. A deferred class
pauses only through B3. This leaf does not run lane selection and does
not order a task heap. Decided Q37: an expired deferred class still
honors the yield flag. Expiration that must not yield is a Plan 5
hand-off with INV-STARVE.

TLA tree/l0/render-phase/RenderPhase.tla#syncDoesNotYield
TLA tree/l0/render-phase/RenderPhase.tla#classIsAnInput
TLA tree/l0/render-phase/RenderPhaseContract.tla#SyncDoesNotYield
TLA tree/l0/render-phase/RenderPhaseContract.tla#ClassIsAnInput

<a id="b7"></a>
### B7: The walk refines the public contract

Every step of the bounded walk is a step of `RenderPhaseContract`, or a
stutter. A library imports the contract. It does not import the algorithm.

TLA tree/l0/render-phase/RenderPhaseRefinement.tla#RefinesRenderContract

<a id="b8"></a>
### B8: Fixture traces are behaviours of the walk

The scripts are well typed. Each expectation matches the walk, so the
acceptance flag stays set. The scripts are a finished chain, a yield that
resumes the same walk, a yield that restarts on another class, an unwind
before complete, and a sync chain that finishes while the yield flag is
set. The gate also replays the host fixtures and checks those views with `HostRender`.
The host checker consumes observed component entries, scheduler work and
host publication. The supplied priority and scheduler budget constrain the
projection. Fixture command names do not select walk actions. Each logged
node selects one begin, and `HostRender` checks its position against the
model's cursor. Whole-tree publication selects complete, and completion
requires all three begins in that attempt.

A slice logs one node without publication and leaves scheduler work.
A flush that publishes after a pause resumes the old cursor, so after
`3` it must log exactly `2,1`. A sync publication after a pause uses
`restart` instead and must log a fresh `3,2,1`. The sync window is
observed before draining deferred work. Its root element supersedes the
transition's element, so the later drain can consume a scheduler task
without beginning another chain. An empty drain with no publication and
no pending work adds no walk action.

The throw fixture logs two failed walks before publishing the boundary
fallback. The retry is collapsed into one model unwind, which does not
record a chain. No observation following the first unwind is checked.
A word with that suffix, a third attempt, or a third requested pause is
reported outside the named host bound. Its admitted prefix must pass
before it can be classified outside. It is not counted as an accepted
trace. The fallback recovery protocol is not part of this chain model.

TLA tree/l0/render-phase/TraceRenderPhase.tla#WellTyped
TLA tree/l0/render-phase/TraceRenderPhase.tla#WalkAccepted

## Sources

- B1, B2, DERIVED. `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3031@f732f2ad70f3`
  performs one unit of work,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3318@f732f2ad70f3`
  returns through each parent, and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3378@f732f2ad70f3`
  records the tree when that return reaches the root.
- B3, COMMENTED and TESTED. `Source packages/scheduler/src/forks/Scheduler.js:459@f732f2ad70f3`
  is the host yield the flag stands for.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3023@f732f2ad70f3`
  stops the concurrent loop when the scheduler asks to yield. A resumed
  walk is the same attempt.
  `Test ReactHooksWithNoopRenderer-test.js "resumes after an interruption"`
  is the render that continues after a yield.
- B4, B5, DERIVED. `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3383@f732f2ad70f3`
  unwinds without entering complete, and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3456@f732f2ad70f3`
  reaches the root without a completed tree. A new class throws out the
  open walk. `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2573@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2729@f732f2ad70f3`
  distinguish reusing the stack from preparing a fresh one.
- B6, COMMENTED (the inputs) and DERIVED (the class is not recomputed).
  `Source packages/scheduler/src/forks/Scheduler.js:193@f732f2ad70f3`
  starts an expired task and skips an unexpired one while the host yields.
  `Source packages/scheduler/src/forks/Scheduler.js:220@f732f2ad70f3`
  keeps the task on a continuation.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:412@f732f2ad70f3`
  does not schedule a scheduler task for sync work, so this walk does not
  consult the yield flag for sync.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1117@f732f2ad70f3`
  also disables time slicing for expired work. Decided Q37: this leaf
  still honors the yield flag. Expiration that must not yield is a Plan 5
  hand-off with INV-STARVE.
  `Source packages/react-reconciler/src/ReactFiberLane.js:177@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberLane.js:199@f732f2ad70f3`,
  and
  `Source packages/react-reconciler/src/ReactFiberLane.js:720@f732f2ad70f3`
  are the assumed lane selection, not a second implementation.
- B7, DERIVED. The contract is the public walk.
- B8, DERIVED. The fixture scripts are the acceptance check.

## Invariants

INV-RESUME is Plan 4 and is prose-only here. B3 keeps the walk. It does
not compare commits.
INV-ATOMIC's R-003 qualification is Plan 4 and is prose-only here.
INV-STARVE is Plan 5 and is prose-only here. Q37 leaves expiration out
of this leaf.

## Model

`RenderPhaseContract` is the assumption a library imports. Its bounds
are `MaxSize`, `MaxAttempts`, and `DeferredClasses`. Chain length and
attempt number have positive integer caps. The primary cfg checks length
up to three, up to two attempts, and two deferred model values. The
alternate cfg checks length up to four, up to three attempts, and three
deferred model values. Only the deferred identities are permuted. The
walk and its checked properties treat them alike, testing only
membership and equality. Sync and the idle sentinel stay fixed.
`Begin` moves one node toward the leaf. `Complete` records every node in
that chain. `Yield` pauses a deferred walk when the flag is set. `Resume`
continues it. `Unwind` and `Restart` drop the open nodes and do not record
that attempt.

`renderPhase.ts` is the same walk, compiled to `RenderPhase.tla`. Two
attempts. A third attempt is only a bound. The tree is a chain, so a
yield cannot sit between one sibling's complete and the next. Decided
Q38: the walk stays a chain. Sibling order belongs with child
reconciliation.

The caller supplies sync or one of the configured deferred classes. Lane selection
is assumed from @ref LLP 0005#b4: sync first, then one deferred class, and
a later deferred class may be chosen. The yield flag is supplied by the
caller. The scheduler assumptions in @ref LLP 0005#b5 are a host yield
skipping an unexpired task, an expired task still starting, and a
continuation keeping its expiration. This module does not re-check them.

`RenderPhaseRefinement.tla` instances the contract on the walk's
variables, using the generated walk's bounds and string classes
`d1` and `d2`. `TraceRenderPhase.tla` replays the fixture scripts.
`RenderObservation.tla` is those scripts.

## Rulings

R-041 records the restarted-continuation model error.

## Verification and completion

Run TLC on `RenderPhase.cfg`, `RenderPhaseContract.cfg`,
`RenderPhaseRefinement.cfg`, and `TraceRenderPhase.cfg`. Run
`RenderPhaseContract.tla` with `RenderPhaseContract.alt.cfg` as well.
Run `node tree/l0/render-phase/checks.mjs`. Run `pnpm check:pairing` and
`pnpm check:llp-refs`. Every checked property has a mutant in
`renderPhase.mutants.mjs`. The host checker runs on the pinned build and on
React 19.3.1, in development and production, with mutation and
persistence hosts. Generated words use begin, complete, yield, unwind,
and restart through length 4. The planted continuation-restart build
re-enters node `3` after a pause. The `yield, complete` witness rejects
its extra begin in both pinned bundles, while accepting the pin's
`3` then `2,1`.
