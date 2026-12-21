# Commit phase

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, commit phase

## Intent and status

Model one commit as an ordered machine a library can assume. The public
contract talks about phases, a completed tree, and a passive flush. It does
not mention a host fiber. This leaf does not own the work loop or the
effect-list algebra. It does not claim that a discarded render has no host
effects. That claim belongs with render and commit together.

For commit errors see [LLP 0477](0477-commit-errors.explainer.md).
A commit with a throwing callback still takes these service turns.

## Behaviour

<a id="b1"></a>
### B1: Finish only after layout

A commit moves from idle into before-mutation, then into mutation, then
layout returns it to idle. Those are the only phase changes. Layout is the
step that finishes the commit. Finished is true only when the machine is
idle and every commit that started has taken layout. A commit observed in
before-mutation or in mutation is not finished.

TLA tree/l0/commit-phase/CommitPhaseContractChecked.tla#PhaseOrderChecked
TLA tree/l0/commit-phase/CommitPhaseContractChecked.tla#FinishedOnlyAfterLayoutChecked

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
contract accepts ordered lists of distinct node IDs from `NodeIds`.
With explicit bounds, `MaxTreeSize` bounds only the lengths enumerated in the checked
relation. A separate caller check uses four IDs with a size bound of
three. It checks that a direct call accepts all four distinct IDs,
rejects foreign or repeated IDs and a gap in the list indices, and leaves
the checked enumeration within the size bound. Distinct valid IDs
at indices 1 and 3 alone cannot serve as an ordered sequence.
The concrete fixture machine stores a count and three slots, padding
unused slots with `none`. Refinement drops the padding and maps the
fixture labels to model values in order.

TLA tree/l0/commit-phase/CommitPhase.tla#SameTree
The direct call must keep the four IDs in order for both choices of
passive effects. Every accepted result opens the before-mutation phase,
records the commit and preserves the supplied passive obligation.
A call that returns an empty tree at size four is enabled but does not
accept the supplied tree.

TLA tree/l0/commit-phase/CommitPhaseContractCaller.tla#CallerTreeAccepted
TLA tree/l0/commit-phase/CommitPhaseContractCaller.tla#EnumeratedTreeWithinBound

<a id="b6"></a>
### B6: Publish the phase machine

`CommitPhaseContract` is the machine a library imports. `Begin`, `Mutate`,
`Layout`, and `Flush` are its steps. Supply an ordered sequence of distinct
node IDs (possibly empty) and a Boolean passive flag to `Begin`.
Use `Behavior(step)` with the caller's relation over these actions. It
permits stuttering, so eventual layout or passive service needs a separate
progress premise. The refinement checks initial and step agreement under
the projection in B5, with two commits and three node IDs, and permits
steps that stutter on that projection. `Begin` has no
commit-count limit. The checking wrapper permits a new begin below
`MaxCommits` and not at the cap. In settled idle states
`CommitBoundRespected` checks that `BeginAny` is enabled and that
`CheckedBegin` is enabled exactly below the cap. At the cap the wrapper
still allows layout and any owed flush to finish, then stutters.

TLA tree/l0/commit-phase/CommitPhaseRefinement.tla#RefinesCommitContract
TLA tree/l0/commit-phase/CommitPhaseContractChecked.tla#CommitBoundRespected

<a id="b7"></a>
### B7: Accept the commit fixtures

Four fixtures each start from a fresh machine. One commit finishes at
layout. A passive flush is scheduled and has not run at mutation. Two
commits run the first flush before the second mutation. A commit that stops
in mutation is not finished. The trace check validates the operation names,
and each fixture reaches its observation in order. Stalling before the last observation,
or omitting any observation, does not complete the replay. The replay uses
weak fairness of its scripted successor and requires both the final cursor
and the exact observation sequence. The acceptance flag checks the values
at those observations.

TLA tree/l0/commit-phase/TraceCommitPhase.tla#WellTyped
TLA tree/l0/commit-phase/TraceCommitPhase.tla#CommitTraceAccepted
TLA tree/l0/commit-phase/TraceCommitPhase.tla#CommitTraceCompleted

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
  otherwise runs them in one call. This leaf may observe the gap between
  mutation and layout. View-transition animation stays outside its scope.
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

INV-ATOMIC is render and commit and is prose-only here.
INV-STARVE is scheduler integration and is prose-only here.
INV-EFFECTS is prose-only here. Cleanup before setup, layout before paint, and children before parents stay with the effect list.

- TLA tree/l0/commit-phase/CommitPhaseContractChecked.tla#PhaseOrderChecked
- TLA tree/l0/commit-phase/CommitPhaseContractChecked.tla#FinishedOnlyAfterLayoutChecked
- TLA tree/l0/commit-phase/CommitPhase.tla#PassiveNotDuringMutation
- TLA tree/l0/commit-phase/CommitPhase.tla#NextCommitAfterLayout
- TLA tree/l0/commit-phase/CommitPhase.tla#PassiveFlushBeforeNextMutation
- TLA tree/l0/commit-phase/CommitPhase.tla#SameTree
- TLA tree/l0/commit-phase/CommitPhaseRefinement.tla#RefinesCommitContract
- TLA tree/l0/commit-phase/CommitPhaseContractChecked.tla#CommitBoundRespected
- TLA tree/l0/commit-phase/TraceCommitPhase.tla#WellTyped
- TLA tree/l0/commit-phase/TraceCommitPhase.tla#CommitTraceAccepted
- TLA tree/l0/commit-phase/TraceCommitPhase.tla#CommitTraceCompleted

## Model

The public contract takes a finite `NodeIds` and a `MaxTreeSize` from zero
through its cardinality.
`CommitPhaseContractChecked` adds `MaxCommits`. Its primary config checks
two commits, a maximum tree size of
three, and the model values `n1`, `n2`, and `n3`. The alternate checks
the same properties with three commits, a maximum size of four, and
one extra node ID, `n4`. Both contract configs permute only node IDs. Renaming preserves list order,
which IDs are equal, and every phase transition and checked property.
The refinement and fixture checks do not use symmetry.

`begin` stores the list and owes one flush if the tree carries passive
work. `mutate` enters mutation and does not run that flush. `layout` returns to idle and finishes the
commit. `flush` clears the owed flush only from that idle state. `pause`
is the stutter at `MaxCommits` finished commits.

A commit may be observed after mutation and before layout. That state is
not finished, and the next commit does not start. View-transition animation
stays outside this leaf’s scope. An open passive flush
is this leaf's scheduling hand-off from passive-list closure: the effects list closes
before the next update, and this machine is where that flush is owed.

The standalone algorithm check constrains the commit counter to two.
The concrete refinement and host replay bound their begin steps separately.
The fixture replay needs no cap because its finite input controls the
number of steps.

## Rulings

R-051 records the prefix-acceptance model error.
This leaf may observe the gap between mutation and layout before the commit finishes.

## Verification and completion

Replay `fixtures.json` through `drive.mjs`. Check `CommitPhase`,
`CommitPhaseContractChecked`, `CommitPhaseRefinement`, and `TraceCommitPhase`
with TLC. `node node_modules/@0no-co/react-tla/tree/l0/commit-phase/checks.mjs` runs the fixture replay,
both contract bounds, and negative host traces. It checks that replacing
the wrapper guard with `commits < 2` passes the primary config but violates
`CommitBoundRespected` in the alternate config.

The acceptance cursor advances from zero through each supplied phase.
The host trace is checked by `HostCommit`:
`prepareForCommit`, `getSnapshotBeforeUpdate`, the host mutation,
`resetAfterCommit`, the layout effect, then the passive effect. The
model rejects a second prepare while the passive flush is still owed
(B4, passive-list closure). `pause` leaves that passive task queued
(`unstable_hasPendingWork` is still true, and the phase list has stopped
at layout). The kit requires the observed `pending: 1` on that step.
A single ready marker separates mount phases from the script. Every
step view must follow it. Another marker cannot discard a prefix.
The next discrete update flushes the owed passive before
the next prepare.

The raw checker rejects the empty trace and defaults
to a complete commit through passive. A script can explicitly request
an earlier observation, including the mutation-to-layout gap (commit observation).
The fixture checker matches phases at each script step, so a well-ordered
prefix, even one containing a whole commit, cannot stand in for the
remaining observations. The planted-build check rejects passive without
layout.

A sync commit runs layout and then passive before the microtask
returns. A transition's
microtask runs neither; the scheduler flush then runs layout, then
passive. That holds on the pinned build and on React 19.3.1, in both
modes and on both hosts.

Generated words use begin, layout, flush, and
the next commit, through length 4. After a concurrent begin, `layout`
starts a fresh scheduler yield window and stops after the layout effect.
`flush` then observes the owed passive effect. The word `begin, layout`
rejects an eager passive flush in the same scheduler callback, even
though the overall phase order still has layout before passive. A word that runs without a commit is
counted separately as stutter only if the script calls for no commit and
all step observations match. Words with more than two observed commits
that match the script are outside the named `MaxCommits` bound.

<!-- Ruling records -->

## R-051

MODEL-CORRECTION.
Affected rules and checks are LLP 0015 B7, `HostCommit.NeverAccepted`.

Empty input and the single observation `prepare` both passed the host
trace checker before it required a completion boundary. A planted
missing passive mount consequently passed fixtures with a passive flush.
The phase sequence must reach the endpoint required by the stimulus
and observed host window. A deliberately observed layout endpoint
remains valid without claiming passive completion. See LLP 0015.
