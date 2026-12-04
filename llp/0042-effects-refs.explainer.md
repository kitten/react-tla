# Effects and refs at commit

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, commit phase, effects, host refs
**Date:** 2026-12-04

## Intent and status

Compose the public contracts from LLP 0015, 0016 and 0017. The checked
topology is one ordinary effect owner above one host child. A commit can
mount, retain, replace, or delete the child. The owner's lifetime ends at
deletion. The child uses an object ref or a callback ref that returns a
cleanup. Its ref identity and kind are stable while the host child is
retained. This is not a contract for same-instance ref retargeting,
imperative handles, Strict Mode replay, or hidden subtrees.

## Behaviour

<a id="b1"></a>
### B1: Commit publishes the target

The completed tree determines the next host identity. Commit reserves it
before mutation, publishes it in mutation, and completes layout before
settling the commit. An owed passive batch must drain before another
commit can start.

TLA tree/l1/effects-refs/EffectsRefs.tla#BoundaryReady

<a id="b2"></a>
### B2: Ref attachment and detachment are paired

Mutation clears the outgoing ref on replacement or deletion. Layout
attaches the incoming ref only to the published child. Keeping the same
child keeps its ref. A callback attachment owes one cleanup until detach.
A finished commit cannot leave a ref pointing at an instance it removed.

TLA tree/l1/effects-refs/EffectsRefs.tla#RefsAfterCommit
TLA tree/l1/effects-refs/EffectsRefs.tla#RefPairing

<a id="b3"></a>
### B3: Effects read the appropriate window

An ancestor layout setup can read the attached child ref. The checked
ordinary layout and passive setups return cleanup callbacks. Layout
cleanup belongs to mutation and need not observe the final ref value.
Passive callbacks run after layout and see the settled ref value. A
dependency-stable update has no effect callbacks. The effects leaf's
local layout list is recorded at mutation, not executed in its entirety
there. The composition exposes its cleanup and setup in separate windows.

TLA tree/l1/effects-refs/EffectsRefs.tla#EffectReader

<a id="b4"></a>
### B4: Public observation hides the commit machinery

The public protocol exposes a mutation publication with an empty ref
for changed identity, then layout completion with the new ref (or a
clear ref for deletion). Before-mutation, passive work and other
unobservable steps stutter. Library models can use this identity and
window protocol without importing a render machine or effect slots.
The protocol makes no progress guarantee for an unfinished commit.

TLA tree/l1/effects-refs/EffectsRefs.tla#RefinesPublic

<a id="b5"></a>
### B5: React observations must reach the replay endpoint

Replay checks host identity and real ref identity at publication,
ancestor layout setup and the drained endpoint. Callback attach/detach
events and layout/passive callback lists must match the composed
actions. A same-input render with no host publication consumes a
stuttering observation only if the old identity, kind and dependency
match. Grey-box probes additionally locate render and commit around
host publication.

TLA tree/l1/effects-refs/TraceEffectsRefs.tla#NeverAccepted

## Sources

- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:680@f732f2ad70f3` (layout attach).
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2213@f732f2ad70f3` (mutation detach).
- `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:902@f732f2ad70f3` (object ref clear).
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2049@f732f2ad70f3` (layout cleanup).
- `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:264@f732f2ad70f3` (stored cleanup).
- DERIVED replays against React main `f732f2ad70f3334c7631b4cf7da413b0471521ea`
  and React 19.3.1 / react-reconciler 0.34.0 / scheduler 0.28.0, development
  and production, mutation and persistence.

## Boundary contract

| Field | Owner | Reader | Writer | Clearer |
|---|---|---|---|---|
| Pending target and ref kind (`tree`, `requested`) | Commit | Mutation and layout dispatch | Commit Begin and boundary Request | Next Begin overwrites the target, with empty tree and mode none on deletion |
| Published identity (`live`) | Commit | Ref attachment and effect observations | Boundary Publish in mutation | Boundary Publish on deletion |
| Attachment and cleanup debt (`currentInstance`, `held`, `mode`, `refDebt`) | Refs | Commit dispatcher and layout/passive readers | Refs Attach in layout | Refs Detach in mutation |

`RefAttachmentBoundary.tla` defines the target projection and the writable
handoff. The child ref state is not written by commit. The existing
effect-list boundary handles render offers and claims in LLP 0040. This
node starts from a completed target and has no render offer or claim.

## Invariants

- INV-REFS — TLA tree/l1/effects-refs/EffectsRefs.tla#RefsAfterCommit and TLA tree/l1/effects-refs/EffectsRefs.tla#RefPairing

## Model

`EffectsRefs.tla` instantiates only the Effects, Refs and CommitPhase
public contracts as children. `EffectsRefsContract.tla` is the public
projection. Commit Begin takes caller-selected dependencies and does
not consult the exploration bounds. The alternate uses a different
identity set, dependency range, and commit budget, with a zero
CommitPhase explorer tree bound. The replay also uses zero dependency
and commit bounds while supplying nonzero dependencies and several
commits directly.

## Rulings

None added.

## Verification and completion

1. Run the existing EffectsRefinement, RefsRefinement and
   CommitPhaseRefinement configs without changing the children.
2. Discharge the handoff in phase order. Begin fixes the target; mutation
   publishes exactly that target, independently of the ref or effect
   poststate. The old ref is cleared on an identity change. Thus layout
   is offered either a clear ref and the live target to attach, or the
   unchanged attachment. The ref guarantee is then available to layout
   and passive readers. Independently, mutation takes the effect owner
   from open or settled to layout; layout either settles the empty
   passive list or leaves a commit debt, and Flush settles the owed
   batch before another Begin. Neither producer depends on the result
   of a downstream reader. Check BoundaryReady, RefPairing,
   RefsAfterCommit and EffectReader in both configurations.
3. Initial leaf states project to an empty publication and clear ref in
   the settled window. RefinesPublic checks each subsequent projected
   action against Publish, Finish or a stutter.
4. Check both INV-REFS properties in both configurations. Named mutants
   cover a wrong publication, stale ref, missing attach, unclosed empty
   passive batch, and premature public window.
5. The three child imports are symlinks to the checked public contracts.
