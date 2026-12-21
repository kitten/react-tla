# Render and commit cycle

**Type:** Explainer
**Status:** Active
**Systems:** L1 render phase, commit phase, effects

## Intent and status

Compose the ordinary, single-root publication cycle over a parent and
optional child, with one lifetime per component identity. Cover mount,
live updates, deletion, yield, resume and replacement of an attempt.
The public contract describes the observable cycle over ordered chain
snapshots. It does not assume the concrete two-component limit. This slice
does not model error recovery, hidden trees, suspended commits, reentrancy,
lane selection, update queue state or renderer-specific host operations.

For commit errors see [LLP 0477](0477-commit-errors.explainer.md).
The separate caller projects attempted effect calls onto the same
publication windows when a callback throws.

## Behaviour

### B1: finish before offering work

Render collects a proposal for the current attempt. Only completion makes
it readable as a finished batch. A new attempt invalidates an unclaimed
offer. A paused or unwound attempt does not publish and has no effect
callbacks. Work-loop inputs such as the render class are supplied by the
caller.

TLA tree/l1/render-commit/RenderCommit.tla#OfferIsComplete

<a id="b2"></a>
### B2: consume one batch through layout and passive

Commit claims the finished snapshot once. It owns that immutable batch
until layout and any owed passive work finish. The next commit cannot
claim while passive is owed. A present identity mounts once, updates
while live, or is removed. A removed identity cannot be reused in this
slice. An effects action can consume a mount/update/unmount only in its
leaf's corresponding open/settled stage. If there is no passive work,
layout closes the unused child passive lists silently.

TLA tree/l1/render-commit/RenderCommit.tla#ReadersOwnBatch
TLA tree/l1/render-commit/RenderCommit.tla#EffectsReady

### B3: publish one whole snapshot

The public screen changes once at the end of mutation and matches the
entire claimed snapshot. External reads between cycle steps and callback
reads during layout setup or passive see whole snapshots. This is not
isolation for code invoked inside the mutation window. In particular,
mutation-mode layout cleanup can read a mixed host tree (R-072).
Persistence swaps the child set and does not reproduce that particular
mixed snapshot.

Discard means no direct host publication or effect callbacks from the
discarded attempt. It does not mean that no later attempt can inherit
a render-phase adjustment through a subsequent setter, as in R-003.
This slice does not model eager state or impose a provenance restriction
on values supplied to a later attempt.

TLA tree/l1/render-commit/RenderCommit.tla#AtomicAtPublication

<a id="b4"></a>
### B4: effect order follows the commit window and traversal

Layout cleanups run in mutation, layout setups after mutation and before
a paint opportunity. Insertion is an optional root callback marker in
mutation, not another kind added to the Effects leaf. The model does not
specify the insertion hook lifecycle or require every host mutation to
precede insertion. Passive may run before or after a paint opportunity,
but finishes before the next commit. Within a phase, cleanup precedes
setup for a changed hook, and unmount cleanup precedes mount setup.
Live traversal is child-first. Cleanups in a deleted subtree are
parent-first (R-073). For this chain, a removed child cleans up before a
retained parent.

TLA tree/l1/render-commit/RenderCommit.tla#EffectsOrdered
TLA tree/l1/render-commit/RenderCommit.tla#EffectWindows

### B5: expose the cycle without fiber state

Libraries can compose `Begin`, `Mutation`, `Layout`, `Passive`, and
`Paint` with `Behavior(step)` and observe the whole published
snapshot, phase window, ordered effect events of the latest mutation and
its subsequent phases, and paint opportunities. Callers supply an ordered
snapshot sequence with a fresh increasing positive attempt ID at Begin.
Event node IDs are positions on a chain, with removals from its suffix.
The library's environment supplies legitimate effect events and whether
passive is owed. The actions check event kinds, traversal order for each
applicable kind, and phase windows. The caller supplies the event identities,
completeness and dirty-hook decisions. Imported actions have no exploration
budget. A progress claim about eventual commit or paint needs a separate
premise.

TLA tree/l1/render-commit/RenderCommit.tla#RefinesPublicCycle

### B6: replay the observed cycle to its endpoint

Replay every reported snapshot and callback window against the composition.
Retain callbacks even when dependencies are unchanged (the expected result
is an empty batch). A yielded slice must leave the original tree and no
callbacks. A paint slice in these transition fixtures ends with layout
complete and passive still pending. The pinned build adds render and commit
entry probes, plus profiling phase markers in development. The release
uses host and hook observations only. Render callbacks identify component
work. Unlogged host work is inferred from the ensuing full publication.
Observe mutation-callback snapshots for the ruling, but do not grade them
as published snapshots.

The driver requires the invariant violation named `NeverAccepted`, which
occurs when the cursor advances past the word after every projected step
has matched. A successful checker exit or a
disabled step before the endpoint fails this replay.

TLA tree/l1/render-commit/TraceCycle.tla#NeverAccepted

## Sources

@ref LLP 0005#b2, @ref LLP 0014, @ref LLP 0015, @ref LLP 0016.
`Source packages/react-reconciler/src/ReactFiberCommitEffects.js:119@f732f2ad70f3`
describes layout cleanup before setup.
`Source packages/react-reconciler/src/ReactFiberCommitWork.js:2049@f732f2ad70f3`
places insertion and layout cleanup in mutation.
`Source packages/react-reconciler/src/ReactFiberCommitWork.js:1661@f732f2ad70f3`
runs deleted layout cleanup before recursing.
`Source packages/react-reconciler/src/ReactFiberCommitWork.js:5161@f732f2ad70f3`
states passive deletion traversal.
`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4139@f732f2ad70f3`
requests a paint opportunity after layout.

## Boundary contract

| Field | Owner | Reader | Writer | Clearer | Outside the window |
|---|---|---|---|---|---|
| Draft dependencies and chain values (`proposal`) | Render adapter | Render completion only | Start or restart captures the render input | Replaced on a new attempt | Commit and effects cannot read a draft |
| Completed offer (`ready`) | Render until claim | Commit's Begin | Finish, after the whole render walk | Start/restart invalidates, or Claim transfers | Nonempty only for the current finished attempt |
| Claimed offer (`active`) | Commit | Mutation and layout, including their per-component effect consumers; passive if owed | Claim copies the offer and empties `ready` | Release at layout if no passive, otherwise at passive flush | Immutable while owed or in commit; empty otherwise |
| Callback lists | Effects instances | Phase-specific commit projection | Mount/update/unmount compute layout results; Passive computes passive results | Next mutation starts a new public log, and Release ends access to the previous batch by other attempts | No render step invokes a callback; only the relevant phase emits a list |

`EffectListBoundary.tla` owns the offer/claim/release actions. Child
internal slot state is not shared.

## Invariants

- INV-ATOMIC — TLA tree/l1/render-commit/RenderCommit.tla#AtomicAtPublication
- INV-EFFECTS — TLA tree/l1/render-commit/RenderCommit.tla#EffectsOrdered and TLA tree/l1/render-commit/RenderCommit.tla#EffectWindows

## Model

`RenderCommit.tla` drives one RenderPhaseContract, one CommitPhaseContract
and two EffectsContract instances. No algorithm leaf is instantiated.
`RenderCommitContract.tla` hides attempts before claim and child slot
state. The refinement maps the commit phase plus passive debt to its
public window, and retains the already-published ticket after release.
A checked paint action records the latest revision that reached a paint
opportunity. It is not a browser render event.

Both profiles use one deferred class alongside sync and at most two
effect-bearing positions. The primary profile explores up to two render
units, two slots per component (layout and passive), dependency values
0 through 1 and three attempts. The alternate explores up to three
render units, one layout slot, dependency values 0 through 2 and two
attempts. Extra render units need no corresponding effect-bearing
position. Both profiles prune states beyond the attempt cap and disable
deadlock checking. The trace template supplies its projected actions
directly, with no attempt state constraint.

## Rulings

[R-072](0040-render-commit-cycle.explainer.md#r-072) sets the publication boundary for
atomicity. [R-073](0040-render-commit-cycle.explainer.md#r-073) distinguishes deletion
from live traversal. [R-003](0010-update-queue.explainer.md#r-003) still qualifies
discard. No conformance exception is needed here.

## Verification and completion

Replay starts at position 1. Each projected cycle step advances the
position once, including the final observation before acceptance.

1. Run the existing RenderPhaseRefinement, CommitPhaseRefinement and
   EffectsRefinement configs without changing the leaves.
2. Discharge render's guarantee first. Initially the offer is empty. Only
   Finish can fill it, and Prepare and Claim clear it. Changing the commit
   window can only restrict those producer actions. Claim consumes the
   resulting complete snapshot. C!Begin serializes batches and ensures
   no older passive debt. That guarantee plus the effect lifecycle checks
   establishes client readiness at mutation. Neither producer invariant
   assumes an effect or publication result. The two effect readers can
   then use the stable active batch until Release.
3. Check `RefinesPublicCycle` in both configs. It admits stutters on the
   public tuple and checks the mapped actions taken by this composition.
   For rewrite equivalence, compare the projected publication, callback and
   paint observations on paired runs. Input availability or progress
   requires evidence beyond this direction of refinement.
4. Check both invariants in both configs, including no-passive layout in
   the alternate config. Named mutations cover the offer, reader window,
   settlement, partial publication, effect order, early paint and
   premature public log reset.
5. Imports resolve to the checked L0 public contract files.

<!-- Ruling records -->

## R-072

INTENDED. INV-ATOMIC originally ruled out
any partial host observation. In `render-commit/live-update`, a mounted
two-node chain goes from `[0,0]` to `[1,1]`. The child's old layout
cleanup reads `[0,1]` in mutation mode. In persistence it reads
`[0,0]`. At host reset and both layout setups the tree is `[1,1]`.
These observations agree in dev and prod on
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and React 19.3.1. A single
node cannot expose this mixed snapshot. `equal-dependencies` is the
control with no cleanup callbacks. The separate writes and cleanup
during mutation are intentional, not an externally published intermediate
commit. `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2049@f732f2ad70f3`.
LLP 0040 B3 and `AtomicAtPublication` check the publication boundary.
`publish only a prefix of the claimed tree` tests that boundary.

Documentation gap. Atomic publication does not isolate layout cleanup during mutation from intermediate host writes.

## R-073

INTENDED. INV-EFFECTS said child before
parent throughout a phase. In `render-commit/delete-subtree`, remove a
mounted parent and one child in the same commit. The layout cleanup order
is parent, child inside mutation and passive cleanup is also parent,
child. This is the same on the pin and React 19.3.1, each in both modes
and hosts. The two-node live-update control cleans child, parent. The
mixed deletion/update control cleans the deleted child before the
retained parent. Both layout
(`Source packages/react-reconciler/src/ReactFiberCommitWork.js:1661@f732f2ad70f3`)
and passive deletion
(`Source packages/react-reconciler/src/ReactFiberCommitWork.js:5161@f732f2ad70f3`)
are explicitly pre-order. LLP 0040 B4 and `EffectsOrdered` distinguish
the deleted subtree from the retained traversal.

Documentation gap. The child-first live effect order does not apply inside a deleted subtree.

## R-361

CALLER-CONTRACT-BREACH in the planted adapter. The unmodified React 19.3.1
mutation host passes all eight render-commit fixtures. Moving passive
mount ahead of unmount in the development reconciler's
`flushPassiveEffects` makes the live-update trace set up nodes 2 and 1
before cleaning nodes 2 and 1. B4 requires the two cleanups first.
Deletion is separately parent-first under R-073.

The replay still requires B6's `TraceCycle!NeverAccepted` endpoint.
After rejection, compare the passive callbacks between successive
publications, including callbacks after paint. When the observed sequence
differs, report both sequences and B4. The decision concerns the injected
fault only. A failure of projection without this evidence keeps the B6
pointer.
