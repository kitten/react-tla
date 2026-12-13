# Fabric persistence publication

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric
**Date:** 2026-12-12

## Intent and status

Apply the persistence vocabulary of @ref LLP 0070 to React's root-child
publication boundary for Fabric. The first
checked profile observes a single surface and its direct children.
Fabric's native revision and mount environment is LLP 0302.

## Behaviour

<a id="b1"></a>
### B1: A candidate has distinct logical children

A child set lists the root's direct children in order. A fresh host
identity occupies at most one position in the set. Clones can retain
identity across revisions. A candidate may be discarded before publication.

TLA tree/l4/fabric/FabricSurface.tla#DraftWellFormed

<a id="b2"></a>
### B2: Publish the entire candidate

The surface publishes all children of the selected candidate together,
including an empty set. A discarded candidate changes no published
snapshot. Native mounting may happen later.

TLA tree/l4/fabric/FabricSurface.tla#WholePublication

## Boundary contract

React submits one immutable ordered child set per successful root
publication. The native environment consumes that set as a revision.
The modeled identity is a logical host identity, independent of the
number of cloned shadow-node objects.

## Sources

COMMENTED. See the [Fabric source index](../docs/support/react-native-source-index.md)
for ReactFiberConfigFabric.js, UIManagerBinding.cpp and UIManager.cpp.

## Invariants

INV-HOST applies to distinct direct-child identities. TLA tree/l4/fabric/FabricSurface.tla#DraftWellFormed
INV-ATOMIC applies at publication. TLA tree/l4/fabric/FabricSurface.tla#WholePublication

## Model

FabricSurfaceContract defines the unbounded snapshot and replacement
relations. FabricSurface exercises these relations with finite candidates
and publication counts configured by the caller.

## Rulings

[R-111](../docs/support/rulings.md#r-111) records the checked bound.

## Verification and completion

The primary and alternate profiles and duplicate-child and partial-publication
controls exercise the publisher. Nested topology and host allocation are
outside this direct-child profile.

The [pinned Fantom replay](../docs/support/fabric-replay.md) checks the
publication boundary on the React Native tester.
