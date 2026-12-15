# Fabric persistence publication

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric
**Date:** 2026-12-12

## Intent and status

Apply the persistence vocabulary of @ref LLP 0070 to the direct children of
one Fabric surface. LLP 0302 follows those snapshots through native offers,
pulls and completed mounts.

## Behaviour

<a id="b1"></a>
### B1: A candidate has distinct logical children

A child set lists the root's direct children in order. For every active
draft, each identity belongs to the configured tag set and occurs at most
once. The same logical identity may appear again in a later revision,
including at another position. Preparing a draft already requires this
shape.

TLA tree/l4/fabric/FabricSurface.tla#DraftWellFormed

<a id="b2"></a>
### B2: Publish the entire candidate

`WholePublication` compares the complete revision and submission
histories. `Publish` appends the selected draft to both in one step,
including an empty child set. `Discard` clears the draft and leaves
both histories unchanged. The model assigns the submission entry from
the draft and checks the revision history against it.

TLA tree/l4/fabric/FabricSurface.tla#WholePublication

## Boundary contract

At the source boundary, React hands an ordered child set to
`completeRoot` and React Native uses it as the replacement children in a
shadow-tree commit. The model projects a successful ordinary commit as
one publication. Its tags stand for logical child identities across
revisions. Native object allocation, cloning and sealing are source
details outside the projection.

## Sources

See the persistence, `completeRoot` and `completeSurface` entries in the
[Fabric source index](../conformance/react-native-source-index.md).
The historical Fantom fixture and trace adapter are preserved at
`6cf20f7a6fe35b0196c2732baf9827aca3a1f4f7` with React
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and React Native
`f10676275fa7b6e0c56632e6b0fe6742b1887c09`.

## Invariants

INV-HOST applies to distinct direct-child identities. TLA tree/l4/fabric/FabricSurface.tla#DraftWellFormed
INV-ATOMIC applies at publication. TLA tree/l4/fabric/FabricSurface.tla#WholePublication

## Model

`FabricSurfaceContract` defines parameterized predicates for snapshot
shape and history extension. The ordinary `FabricSurface` profiles
enumerate valid drafts and cap successful publications. Discard consumes
no revision slot, so prepare/discard may repeat. The specification allows
stuttering and supplies no fairness for publication or mounting.

## Rulings

[R-111](0302-fabric-mounting.explainer.md#r-111) records the checked bound.

## Verification and completion

Run `pnpm check --workers 1 --only FabricSurface --only FabricSurface.alt`.
The primary profile has tags `a` and `b` and three revisions. It can
prepare and publish `<<a,b>>`, `<<b,a>>` and the empty set. The alternate
has tag `x` and two revisions and can discard a prepared `<<x>>`, then
prepare and publish either `<<x>>` or the empty set. The duplicate-child
control removes the draft filter in the two-tag profile. The partial
publication control puts an empty set in the revision history for a
nonempty submission.

The [Fantom reproduction in LLP 0302](0302-fabric-mounting.explainer.md#verification-and-completion)
counts calls to `completeRoot` for the expected surface and reads completed
outputs for the reorder and empty-root sequence. Replay supplies the
expected draft words as inputs. The probe records surface IDs and
rendered `testID` values, so clone identity and intermediate shadow
snapshots are outside its observations.
