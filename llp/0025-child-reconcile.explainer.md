# Keyed child reconciliation

**Type:** Explainer
**Status:** Active
**Systems:** React keyed child arrays
**Date:** 2026-12-04

## Intent and status

One retained parent updates an array of explicitly and uniquely keyed
siblings. Each child is an ordinary function component with one visible
host node. The rules describe a completed update, not which work React
chooses to complete. Unkeyed children, duplicate keys, empty slots,
fragments, special element types, hydration and cross-parent identity
are outside the model.

## Behaviour

### B1: Publish the requested sibling order

The completed visible list has exactly the requested descriptions in
order, including when a request mixes insertions, reorders and removals.
The contract does not require a particular edit script or the fewest moves.

TLA tree/l0/child-reconcile/ChildReconcileContract.tla#PublicOrder

TLA tree/l0/child-reconcile/ChildReconcile.tla#OrderRefines

### B2: Keep a lifetime only for a matching key and kind

Under the same parent, only a child with the same key and component kind
retains its previous state lifetime, regardless of position. Every new
child begins one fresh lifetime, including when its key stays but its
kind changes. A retained child does not begin a new lifetime.

TLA tree/l0/child-reconcile/ChildReconcileContract.tla#PublicContinuity

TLA tree/l0/child-reconcile/ChildReconcile.tla#ContinuityRefines

### B3: End exactly the lifetimes that no longer match

Each old child without a matching key and kind ends its lifetime once.
This includes replacement under the same key. Moving a retained child
does not end its lifetime. The contract does not order cleanup callbacks
relative to one another or expose intermediate host contents.

TLA tree/l0/child-reconcile/ChildReconcileContract.tla#PublicRemoval

TLA tree/l0/child-reconcile/ChildReconcile.tla#RemovalRefines

## Sources

- `Source packages/react-reconciler/src/ReactChildFiber.js:1160@f732f2ad70f3`
  covers the equal-key prefix, insertion suffix, key lookup and deletion
  of any previous children left unmatched.
- `Source packages/react-reconciler/src/ReactChildFiber.js:565@f732f2ad70f3`
  distinguishes reusing a type from creating a new child.
- `Source packages/react-reconciler/src/ReactChildFiber.js:496@f732f2ad70f3`
  marks fresh children and retained children behind the largest retained
  old index already seen. The first mount under a new parent does not
  mark individual children for separate placement.
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1977@f732f2ad70f3`
  processes deletions before traversing the surviving child effects.
- `Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:268@f732f2ad70f3`
  finds the next stable host sibling for insertion or a move.
- `Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:619@f732f2ad70f3`
  publishes a replacement child set on the persistence host.

## Invariants

All three rules are safety checks on completed updates. The leaf does not
claim scheduling progress or check the L2 INV set.

## Model

`ChildReconcile` explores one transaction per sampled initial sibling list.
The algorithm configuration uses three keys, two kinds and length at
most three. The separate contract alternate uses four keys, one kind
and length at most four. The algorithm abstracts prefix and map lookup
into one match per requested key and kind. It prunes unmatched children, then walks the new list from left
to right, moving or inserting marked children before the next stationary
sibling or at the end. Only the completed result is compared with the
public contract. This is the mutation edit algorithm for this shape, not
a claim that persistence applies that edit script.

A caller supplies a previous visible list, requested descriptions, the
completed visible list, and lists of lifetimes begun and ended. Each
description is a pair of key and component kind. Each visible entry pairs
a description with an opaque identity for one state lifetime, not a host
instance. The caller supplies the prior observation when composing requests.
Lifetime identities denote occurrences, not recyclable keys. `Allows`
checks the observation and `Offer` also records it. Neither consults
`Keys`, `Kinds` or `MaxChildren`. The primary explorer uses three keys
and two kinds, and the alternate exercises four siblings. Both enumerate
all before/request pairs for a single observation. Replay passes
empty alphabets and a zero explorer size while offering real lists.

## Rulings

No new ruling or gate allowance. Q38 assigns sibling order to this leaf.
Q48 keeps the finite explorer settings out of caller actions.

## Verification and completion

Five multi-update fixtures exercise insertion at each position, rotations
and reversals, deletion and reintroduction, type replacement, and a mixed
edit. They observe state lifetime tokens, setup and cleanup, and exactly
one publication per request. Both renderer modes and both host modes use
the same public replay. The pinned grey-box runs additionally compare old
positions and placement decisions to the model and distinguish the
untracked first mount from tracked updates. The release uses no internal
probes.

The order checks reject skipped moves and ignored request order. The
continuity checks reject remounting every match and reusing state by
position. The removal checks reject missing deletion notices and cleanup.
The pinned development and production skip-moves bundle plants leave a
stale mutation-host list that the public replay rejects.
