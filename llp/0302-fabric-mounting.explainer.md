# Fabric revision offers and mounting

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric
**Date:** 2026-12-12

## Intent and status

Model the environment that consumes the Fabric publication of LLP 0301.
The profile uses one surface, the ordinary revision branch, no override
delegate, and ordered transaction application by the host.

## Behaviour

<a id="b1"></a>
### B1: Keep the newest eligible offer

A committed revision can be offered after another commit has already
offered its revision. An older offer cannot replace a newer pending
offer or recreate a revision below the pulled base.

TLA tree/l4/fabric/FabricSurface.tla#OfferedRevision

<a id="b2"></a>
### B2: Pull and apply in transaction order

A pull consumes the newest pending offer and advances the diff base.
The host takes pulled transactions in order. The mount can skip revisions
that were coalesced before a pull, but its applied revision numbers increase.

TLA tree/l4/fabric/FabricSurface.tla#OrderedMount

<a id="b3"></a>
### B3: A completed mount has its target snapshot

Observe at completed transaction boundaries. The direct children
match the target revision. Other work need not have been mounted yet.

TLA tree/l4/fabric/FabricSurface.tla#MountedSnapshot
TLA tree/l4/fabric/FabricSurfaceCaller.tla#CallerSnapshot
TLA tree/l4/fabric/FabricSurfaceCaller.tla#CallerIndependent

## Boundary contract

The publisher supplies complete immutable revisions. The coordinator
owns the pending revision and diff base. The host consumes pulled
transactions in order. Observation is at transaction completion.

## Sources

COMMENTED. See the [Fabric source index](../docs/support/react-native-source-index.md)
for ShadowTree.cpp, MountingCoordinator.cpp and the platform pull sites.

## Invariants

INV-HOST and INV-ATOMIC apply at completed transaction boundaries. TLA tree/l4/fabric/FabricSurface.tla#MountedSnapshot

## Model

FabricSurface composes the publication and mounting relations in
FabricSurfaceContract. A host mount is one projected transaction
completion. It does not model individual platform mutations. The
zero-budget caller supplies a fixed publication and mount word independently
of the explorer.

## Rulings

[R-111](../docs/support/rulings.md#r-111) records the checked bound.

## Verification and completion

The profiles exercise intervening, stale and coalesced revision offers.
The infinite stream of commits, concurrent layout, platform internals
and the separately enabled React revision branch are beyond these checks.
