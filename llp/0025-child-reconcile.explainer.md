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

For unkeyed slots, holes, wrappers, parent identity and the duplicate
key policy, see [LLP 0442](0442-child-lifetime.explainer.md).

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

`ChildReconcile` explores one transaction per sampled initial sibling list
and request. It abstracts prefix and map lookup into one match per requested
key and kind. It prunes unmatched children, then walks the request from
left to right, moving or inserting marked children before the next
stationary sibling or at the end. The three refinement checks apply the
public predicates to the published host list and its lifetime notices.
This model describes the mutation path. Persistence is checked against
the same completed observation relation.

A caller supplies a previous visible list, requested descriptions, the
completed visible list, and lists of lifetimes begun and ended. Each
description pairs a key and component kind. Each visible entry pairs a
description with an opaque identity for one state lifetime. When composing
requests, carry the last visible list forward and allocate fresh lifetime
names across the history, including after removal and reinsertion.
`Allows` checks one observation, and `Offer` also records it. The L2
reconciler supplies the before and after frames and applies `Allows`
at publication.

The contract profiles generate observations for every sampled before/request
pair. Both the algorithm and primary contract sample keys `{"a", "b", "c"}`,
kinds `{"A", "B"}` and maximum length three. The alternate contract uses
keys `{"a", "b", "c", "d"}`, kind `{"A"}` and maximum length four (R-127).
Replay offers each observed list at zero explorer size and with empty
key and kind alphabets.

## Rulings

No new ruling or gate allowance. [Q38](0003-sources-and-rulings.explainer.md#q38) assigns sibling order to this leaf.
Q48 keeps the finite explorer settings out of caller actions.

## Verification and completion

Five multi-update fixtures exercise insertion at each position, rotations
and reversals, deletion and reintroduction, type replacement, and a mixed
edit. They observe state lifetime tokens, setup and cleanup, and exactly
one publication per request. Replay checks that every leaf observation
belongs to a request and that retired lifetime tokens stay retired
throughout the fixture. Both renderer modes and both host modes use
the same public replay. The pinned grey-box runs additionally compare old
positions and placement decisions to the model and distinguish the
untracked first mount from tracked updates. The release uses no internal
probes.

The order checks reject skipped moves and ignored request order. The
continuity checks reject remounting every match and reusing state by
position. The removal checks reject missing deletion notices and cleanup.
The pinned development and production skip-moves bundle plants leave a
stale mutation-host list that the public replay rejects.
