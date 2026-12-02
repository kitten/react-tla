# Commit phase

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, commit phase
**Date:** 2026-12-01

## Intent and status

Model one commit as an ordered machine a library can assume. The public
contract talks about phases, a completed tree, and a passive flush. It does
not mention a host fiber. This leaf does not own the work loop or the
effect-list algebra. It does not claim that a discarded render has no host
effects. That claim belongs with render and commit together.

## Behaviour

<a id="b1"></a>
### B1: Finish only after layout

A commit moves from idle into before-mutation, then into mutation, then
layout returns it to idle. Those are the only phase changes. Layout is the
step that finishes the commit. Finished is true only when the machine is
idle and every commit that started has taken layout. A commit observed in
before-mutation or in mutation is not finished.

TLA tree/l0/commit-phase/CommitPhaseContract.tla#PhaseOrder
TLA tree/l0/commit-phase/CommitPhaseContract.tla#FinishedOnlyAfterLayout

<a id="b2"></a>
### B2: Schedule passive work and keep it out of mutation

When the completed tree carries passive work, the commit schedules that
flush as it enters before-mutation. The flush does not run during mutation.
The ran bit stays false through mutation, and the owed flush is still
outstanding while the commit is in before-mutation or mutation.

TLA tree/l0/commit-phase/CommitPhase.tla#PassiveNotDuringMutation

<a id="b3"></a>
### B3: Hold the next commit until layout

A second commit starts only from idle, after the previous commit's layout.
The machine holds at most one commit that has started and not yet laid out.

TLA tree/l0/commit-phase/CommitPhase.tla#NextCommitAfterLayout

<a id="b4"></a>
### B4: Flush passive work before the next mutation

The owed flush runs only after layout, as its own step. The next commit
does not enter before-mutation while that flush is still owed, so the next
mutation follows the earlier flush.

TLA tree/l0/commit-phase/CommitPhase.tla#PassiveFlushBeforeNextMutation

<a id="b5"></a>
### B5: Keep the input list through the commit

The phases of one commit keep the ordered list they were given. The
contract accepts up to `MaxTreeSize` distinct node IDs from `NodeIds`.
The concrete fixture machine stores a count and three slots, padding
unused slots with `none`. Refinement drops the padding and maps the
fixture labels to model values in order.

TLA tree/l0/commit-phase/CommitPhase.tla#SameTree

<a id="b6"></a>
### B6: Publish the phase machine

`CommitPhaseContract` is the machine a library imports. `Begin`, `Mutate`,
`Layout`, and `Flush` are its steps. `Behavior(step)` is the assumption.
The algorithm refines that contract at the primary bounds. At
`MaxCommits` the model pauses, leaving the contract variables unchanged.

TLA tree/l0/commit-phase/CommitPhaseRefinement.tla#RefinesCommitContract

<a id="b7"></a>
### B7: Accept the commit fixtures

Four fixtures each start from a fresh machine. One commit finishes at
layout. A passive flush is scheduled and has not run at mutation. Two
commits run the first flush before the second mutation. A commit that stops
in mutation is not finished. The trace is well typed, and each fixture
reaches its observation.

TLA tree/l0/commit-phase/TraceCommitPhase.tla#WellTyped
TLA tree/l0/commit-phase/TraceCommitPhase.tla#CommitTraceAccepted

## Sources

- B1, COMMENTED. `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3798@f732f2ad70f3`
  splits the commit into passes.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3821@f732f2ad70f3`
  is before-mutation,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3980@f732f2ad70f3`
  is mutation, and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4069@f732f2ad70f3`
  is layout.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3849@f732f2ad70f3`
  can hand those passes to a view transition as separate callbacks, and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3866@f732f2ad70f3`
  otherwise runs them in one call. Decided Q39: this leaf may observe
  that gap, and the animation stays out.
  `Source packages/shared/ReactFeatureFlags.js:103@f732f2ad70f3`
  leaves view transitions enabled.
- B2, COMMENTED. `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3721@f732f2ad70f3`
  schedules passive work at the start of the commit, and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3756@f732f2ad70f3`
  queues that callback.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4158@f732f2ad70f3`
  marks the passive phase after the earlier passes.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4637@f732f2ad70f3`
  runs the flush only in that phase, and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4695@f732f2ad70f3`
  refuses it while a commit or a render is in progress.
- B3, B4, COMMENTED. `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3480@f732f2ad70f3`
  flushes pending effects before the next commit, and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1094@f732f2ad70f3`
  does not re-enter a commit in progress.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4274@f732f2ad70f3`
  flushes a sync lane's passive effects at the end of that commit, after layout.
- B5, DERIVED. One commit keeps the input list. The effect-list walk is a
  different leaf.
- B6, DERIVED. The public contract is the phase machine.
- B7, DERIVED. The fixture trace is the acceptance check.

## Boundary contract

The table follows @ref LLP 0005#b1.

| Field group | Owner | Reader | Writer or clearer | Window | Invariant |
|---|---|---|---|---|---|
| Completed tree | The commit input. Render supplies the list | Before-mutation, mutation, and layout | This leaf does not rebuild the list | One commit | The phases of that commit see the same list |
| Passive flush | Commit schedules it. A later flush runs it | The next commit, which waits for it | Begin records it. Flush clears it after layout | After layout, before the next before-mutation | Mutation does not run it |
| Finished | Commit | A library observing the commit | Layout sets it. Stopping earlier leaves it false | After layout | Finished only when the machine is idle and layout has caught up |

## Invariants

INV-ATOMIC is Plan 4 and is prose-only here.
INV-STARVE is Plan 5 and is prose-only here.
INV-EFFECTS is prose-only here. Cleanup before setup, layout before paint, and children before parents stay with the effect list.

- TLA tree/l0/commit-phase/CommitPhaseContract.tla#PhaseOrder
- TLA tree/l0/commit-phase/CommitPhaseContract.tla#FinishedOnlyAfterLayout
- TLA tree/l0/commit-phase/CommitPhase.tla#PassiveNotDuringMutation
- TLA tree/l0/commit-phase/CommitPhase.tla#NextCommitAfterLayout
- TLA tree/l0/commit-phase/CommitPhase.tla#PassiveFlushBeforeNextMutation
- TLA tree/l0/commit-phase/CommitPhase.tla#SameTree
- TLA tree/l0/commit-phase/CommitPhaseRefinement.tla#RefinesCommitContract
- TLA tree/l0/commit-phase/TraceCommitPhase.tla#WellTyped
- TLA tree/l0/commit-phase/TraceCommitPhase.tla#CommitTraceAccepted

## Model

The public contract takes `MaxCommits`, `MaxTreeSize`, and `NodeIds` as
CONSTANTS. The primary config checks two commits, a maximum tree size of
three, and the model values `n1`, `n2`, and `n3`. The alternate checks
the same properties with a maximum size of four and adds `n4`. Both
contract configs permute only node IDs. Renaming preserves list order,
which IDs are equal, and every phase transition and checked property.
The refinement and fixture checks do not use symmetry.

`begin` stores the list and owes one flush if the tree carries passive
work. `mutate` enters mutation and does not run that flush. `layout` returns to idle and finishes the
commit. `flush` clears the owed flush only from that idle state. `pause`
is the stutter at `MaxCommits` finished commits.

A commit may be observed after mutation and before layout. That state is
not finished, and the next commit does not start. Decided Q39: a
view-transition animation stays out of this leaf. An open passive flush
is this leaf's scheduling hand-off from Q45: the effects list closes
before the next update, and this machine is where that flush is owed.

The step bound is a checking limit. The contract's `Pause` is that same
`MaxCommits` bound. The checked value is `MaxCommits = 2`. Past that many
commits the model does not start another.

## Rulings

No commit ruling is recorded. @ref LLP 0003#rulings is the process.
Q39 is decided: this leaf may observe the gap between mutation and layout.

## Verification and completion

Replay `fixtures.json` through `drive.mjs`. Check `CommitPhase`,
`CommitPhaseContract`, `CommitPhaseRefinement`, and `TraceCommitPhase`
with TLC. `node tree/l0/commit-phase/checks.mjs` runs the fixture replay
and the primary configs. Also check `CommitPhaseContract.alt.cfg` and
run `pnpm check:pairing` and `pnpm check:llp-refs`. The host trace is
checked by `HostCommit`:
`prepareForCommit`, `getSnapshotBeforeUpdate`, the host mutation,
`resetAfterCommit`, the layout effect, then the passive effect. The
model rejects a second prepare while the passive flush is still owed
(B4, Q45). `pause` leaves that passive task queued
(`unstable_hasPendingWork` is still true, and the phase list has stopped
at layout). The next discrete update flushes the owed passive before
the next prepare. A step that does not commit, such as a transition
microtask before the scheduler runs, has an empty phase list. That is
not a commit trace, so the model is not asked to accept it. The
planted-build check uses this same trace module: a commit that reaches
passive with no layout phase is rejected. A sync
commit runs layout and then passive before the microtask returns.
A sync commit runs both before the microtask returns. A transition's
microtask runs neither; the scheduler flush then runs layout, then
passive. That holds on the pinned build and on React 19.3.1, in both
modes and on both hosts. Generated words use begin, layout, flush, and
the next commit, through length 4.
