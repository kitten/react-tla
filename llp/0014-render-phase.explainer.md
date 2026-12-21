# Render phase

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, render walk

## Intent and status

Model one render walk over a chain of at most four nodes. The public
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
has one to four nodes.

TLA tree/l0/render-phase/RenderPhase.tla#wholeTreeOrNothing
TLA tree/l0/render-phase/RenderPhaseContractChecked.tla#WholeTreeOrNothingChecked

<a id="b2"></a>
### B2: Only a finished walk is recorded

The attempt number of a recorded tree is the attempt that finished. That
attempt's phase is finished, and every node in its chain is complete.
Starting another attempt does not by itself record a tree.

TLA tree/l0/render-phase/RenderPhase.tla#recordedWalkIsComplete
TLA tree/l0/render-phase/RenderPhaseContractChecked.tla#RecordedWalkIsCompleteChecked

<a id="b3"></a>
### B3: Yield leaves the same walk resumable

A deferred walk pauses only when the yield flag is set and a node is still
unbegun. The pause keeps the class, the nodes already begun, and the
attempt. Resume continues that same walk. It does not start another
attempt. This is not INV-RESUME: the same commit as an uninterrupted
render is render and commit.

TLA tree/l0/render-phase/RenderPhase.tla#pausedWalkIsResumable
TLA tree/l0/render-phase/RenderPhase.tla#resumeKeepsWalk
TLA tree/l0/render-phase/RenderPhaseContractChecked.tla#PausedWalkIsResumableChecked
TLA tree/l0/render-phase/RenderPhaseContractChecked.tla#ResumeKeepsWalk

<a id="b4"></a>
### B4: Unwind before complete records nothing

Unwind drops the nodes begun in the open attempt and does not finish the
tree. The attempt is not the recorded tree. A later start is a new
attempt. The discarded walk is not resumable.

TLA tree/l0/render-phase/RenderPhase.tla#unwoundRecordsNothing
TLA tree/l0/render-phase/RenderPhaseContractChecked.tla#UnwoundRecordsNothingChecked

<a id="b5"></a>
### B5: Restart discards the open walk

Restart replaces the open or paused attempt with a new class and a new
attempt. The nodes already begun are dropped. The discarded attempt is
not recorded. The new attempt can finish later, and only that finish is
recorded.

TLA tree/l0/render-phase/RenderPhase.tla#restartDropsTheWalk
TLA tree/l0/render-phase/RenderPhaseContractChecked.tla#RestartDropsTheWalk

<a id="b6"></a>
### B6: The render class and the yield flag are inputs

The class stays the class the caller passed until the attempt changes.
Sync does not pause, even when the yield flag is set. A deferred class
pauses only through B3. This leaf does not run lane selection and does
not order a task heap. Decided yield check: an expired deferred class still
honors the yield flag. Expiration that must not yield is a scheduler integration
hand-off with INV-STARVE.

TLA tree/l0/render-phase/RenderPhase.tla#syncDoesNotYield
TLA tree/l0/render-phase/RenderPhase.tla#classIsAnInput
TLA tree/l0/render-phase/RenderPhaseContractChecked.tla#SyncDoesNotYieldChecked
TLA tree/l0/render-phase/RenderPhaseContractChecked.tla#ClassIsAnInput

<a id="b7"></a>
### B7: The walk refines the public contract

The generated walk starts in the public initial state and each step maps
to a public step or a stutter on the same variables. This is bounded
forward refinement. For a rewrite, check the new walk against the same
projection and check input availability separately if callers must retain
the same choices.

TLA tree/l0/render-phase/RenderPhaseRefinement.tla#RefinesRenderContract

<a id="b8"></a>
### B8: Fixture traces are behaviours of the walk

The fixture checker validates the step fields and keeps an acceptance flag
that becomes false when a reached expectation disagrees. The profile also
checks deadlock, so disabling a required step before the final cursor fails
even if the flag is still true. At the goal the trace can stutter.
The scripts are a finished chain, a yield that
resumes the same walk, a yield that restarts on another class, an unwind
before complete, and a sync chain that finishes while the yield flag is
set. The gate also replays the host fixtures and checks those views with `HostRender`.
The acceptance trace advances from zero through every projected step.
The host checker consumes observed component entries, scheduler work and
host publication. The supplied priority and scheduler budget constrain the
projection. Before checking the walk, match the entire sequence of host
inputs to the requested commands. Begin and restart each require sync
then flush, yield requires a slice, complete and drain require a flush,
and unwind requires a throw. This check includes suffixes beyond the
checked walk. Fixture command names do not select walk actions. Each logged
component selects one begin, and `HostRender` checks its position against
the model's cursor. The observed chain has three components followed by
an unlogged host leaf. Whole-tree publication selects the host leaf's
begin and then complete, which requires all four begins in that attempt.

A slice that logs a component does not publish and leaves scheduler work.
The projection passes the observed budget, log length and pending bit to
`HostRender`, which checks this rule on deferred completion.
The third slice logs `1`, still without publication. An ensuing flush
visits the outstanding host leaf and publishes with an empty component
log. A slice can also publish with no component log once only the host
leaf remains. There is no cumulative pause cap. A flush that publishes
after a pause resumes the old cursor, so after `3` it must log exactly
`2,1`. A sync publication after a pause uses
`restart` instead and must log a fresh `3,2,1`. The sync window is
observed before draining deferred work. Its root element supersedes the
transition's element, so the later drain can consume a scheduler task
without beginning another chain. An empty drain with no publication and
no pending work adds no walk action.

The throw fixture logs two failed walks before publishing the boundary
fallback. The retry is collapsed into one model unwind, which does not
record a chain. No observation following the first unwind is checked.
A word with that suffix is reported as an unwind suffix rather than
a bound exclusion. A third attempt is reported outside `MaxAttempts = 2`.
In both cases the admitted prefix must pass, and the full word is not
counted as accepted. The fallback recovery protocol is not part of this
chain model.

TLA tree/l0/render-phase/TraceRenderPhase.tla#WellTyped
TLA tree/l0/render-phase/TraceRenderPhase.tla#WalkAccepted

<a id="b9"></a>
### B9: The attempt cap limits checking, not callers

The checked wrapper admits start and restart up to the configured
`MaxAttempts`. The underlying actions have no attempt cap. The bound
check compares enabledness of the enumerated attempt actions and of an
attempt increment through the actual checked successor relation, both
against the public attempt actions below the cap. These are existential
enabledness checks over the enumerated sizes and classes.

TLA tree/l0/render-phase/RenderPhaseContractChecked.tla#AttemptBoundIsExact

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
  also disables time slicing for expired work. Decided yield check: this leaf
  still honors the yield flag. Expiration that must not yield is a scheduler integration
  hand-off with INV-STARVE.
  `Source packages/react-reconciler/src/ReactFiberLane.js:177@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberLane.js:199@f732f2ad70f3`,
  and
  `Source packages/react-reconciler/src/ReactFiberLane.js:720@f732f2ad70f3`
  are the assumed lane selection, not a second implementation.
- B7, DERIVED. The contract is the public walk.
- B8, DERIVED for acceptance of the model fixture scripts. The host
  replay is OBSERVED. Its
  witness is `yield, yield, yield, complete`. The three slices log
  `3`, `2` and `1` respectively and leave pending work. The last flush
  publishes without logging a component.
- B9, DERIVED. The attempt cap keeps the state space finite without
  adding a rule to the public walk.

## Invariants

INV-RESUME is render and commit and is prose-only here. B3 keeps the walk. It does
not compare commits.
INV-ATOMIC's R-003 qualification is render and commit and is prose-only here.
INV-STARVE is scheduler integration and is prose-only here. Yield check leaves expiration out
of this leaf.

## Model

`RenderPhaseContract` is the assumption a library imports. Supply a positive integer
`MaxSize` and a finite set of deferred classes excluding `sync` and `none`.
Direct calls to `Start` and `Restart` must supply a class in `Classes` and a
size in `Sizes`. The public enumeration supplies those arguments itself.
Supply a Boolean to `SetYield`. The flag cannot change while paused.

`RenderPhaseContractChecked` alone
takes `MaxAttempts`. The primary cfg checks length up to four, up to
two attempts, and two deferred model values. The alternate cfg checks
length up to four, up to three attempts, and three deferred model values.
Only the deferred identities are permuted. The walk and its checked
properties treat them alike, testing only
membership and equality. Sync and the idle sentinel stay fixed.
`Begin` moves one node toward the leaf. A node is a unit of work, not
necessarily a component. The host leaf is a node even though it produces
no component log. `Complete` records every node in
that chain. `Yield` pauses a deferred walk when the flag is set. `Resume`
continues it. `Unwind` and `Restart` drop the open nodes and do not record
that attempt.

`renderPhase.ts` is the same walk, compiled to `RenderPhase.tla`. Two
attempts. A third attempt is only a bound. The tree is a chain, so a
yield cannot sit between one sibling's complete and the next. Decided
Linear render walk: the walk stays a chain. Sibling order belongs with child
reconciliation.

The caller supplies sync or one of the configured deferred classes. Lane selection
is assumed from @ref LLP 0005#b4: sync first, then one deferred class, and
a later deferred class may be chosen. The yield flag is supplied by the
caller. The scheduler assumptions in @ref LLP 0005#b5 are a host yield
skipping an unexpired task, an expired task still starting, and a
continuation keeping its expiration. This module does not re-check them.

`RenderPhaseRefinement.tla` instances the contract on the walk's
variables, using the generated walk's size bound and string classes
`d1` and `d2`. `TraceRenderPhase.tla` replays the fixture scripts.
`RenderObservation.tla` is those scripts.

## Rulings

R-042 records the host-leaf pause after the last component.
R-041 records the restarted-continuation model error.

## Verification and completion

Run TLC on `RenderPhase.cfg`, `RenderPhaseContractChecked.cfg`,
`RenderPhaseRefinement.cfg`, and `TraceRenderPhase.cfg`. Run
`RenderPhaseContractChecked.alt.cfg` as well. The alternate attempt-bound
mutant hard-codes the primary cap, so it fails when the third attempt is
incorrectly disabled.
Run `node node_modules/@0no-co/react-tla/tree/l0/render-phase/checks.mjs`. Every checked property has a mutant in
`renderPhase.mutants.mjs`. The host checker runs on the pinned build and on
React 19.3.1, in development and production, with mutation and
persistence hosts. Generated words use begin, complete, yield, unwind,
and restart through length 4. The planted continuation-restart build
re-enters node `3` after a pause. The `yield, complete` witness rejects
its extra begin in both pinned bundles, while accepting the pin's
`3` then `2,1`. The host-leaf yield mutant bypasses the scheduler's yield
check for a host component. The `yield, yield, yield, complete` witness
rejects its publication on the third slice, where the pin must still
leave the host leaf unbegun.

<!-- Ruling records -->

## R-041

MODEL-CORRECTION.
Affected rules and checks are LLP 0014 B8, `HostRender.NeverAccepted`.

For `yield / complete` on the pin, development and production, component
logs are `3` then `2,1`. The always-restart continuation mutant logs
`3` then `3,2,1` before it publishes. The former host script admitted
that restarted walk as a resume because it did not check the later log.
The model now consumes the observed component log and distinguishes a
continued walk from an observed restart. See LLP 0014.

## R-042

MODEL-CORRECTION.
Affected rules and checks are LLP 0014 B3 and B8, and `HostRender.NeverAccepted`.

On pinned React and React 19.3.1, development and production, three
consecutive yields log `3`, then `2`, then `1`. Work remains pending
and nothing publishes after the third slice. A fourth flush publishes
without another component log. The previous model required a component
still to begin and the trace checker hid the rejection behind an
unconfigured two-pause filter. A host unit is still unfinished after
the last logged component. The concurrent loop checks the yield request between
units at `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3023@f732f2ad70f3`.
The corrected trace admits that pause. A
planted build that ignores the yield request for host work publishes
too early. Its final component log and publication reach `HostRender`,
which rejects publication in an observed yielding slice.
