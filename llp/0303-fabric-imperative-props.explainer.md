# Fabric imperative prop ownership

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric
**Date:** 2026-12-12

## Intent and status

Describe a normalized scalar native prop on one retained Fabric family.
The family can outlive several React shadow nodes that refer to it.

## Behaviour

<a id="b1"></a>
### B1: Imperative writes enrol ownership

An imperative write immediately patches the tracked value and publishes
it on a successful native commit. An ordinary declarative update does
not enrol a previously untracked key.

TLA tree/l4/fabric/FabricProp.tla#Ownership

<a id="b2"></a>
### B2: React can update an already tracked key

On a React clone with a patch for a tracked key, the declarative value
updates that key in the native holder before the holder is merged over
the declarative patch. Explicit null remains a value in that merge.
A non-empty patch for another key still overlays the owned value, even
if an unpublished clone changed the holder. With no raw props to
process, the clone keeps the source node's props.

TLA tree/l4/fabric/FabricProp.tla#CandidateValues

<a id="b3"></a>
### B3: Candidate preparation and publication are separate

Preparing a clone can update the tracked value without committing a
view change. Discard leaves that holder update in place. Publishing
uses the prepared props. A later imperative write can update the holder
while a candidate is pending.

TLA tree/l4/fabric/FabricProp.tla#PublishOrDiscard

<a id="b4"></a>
### B4: A fixed caller supplies its own operations

At zero explorer budget a fixed caller may still set the prop,
prepare and discard a reset, then prepare and publish a patch that
omits the owned key. That publication carries the reset from the holder.

TLA tree/l4/fabric/FabricPropCaller.tla#CallerIndependent
TLA tree/l4/fabric/FabricPropCaller.tla#CallerObservations

## Boundary contract

The holder is keyed by retained family and native prop. The public
observation is the committed prop. The unpublished candidate and holder
explain later commits. Absence of a raw patch differs from an explicit
null patch.

## Sources

COMMENTED. See the [Fabric source index](../docs/support/react-native-source-index.md)
for UIManager.cpp and DynamicPropsUtilities.cpp.

## Invariants

INV-ATOMIC separates committed observations from clone preparation. TLA tree/l4/fabric/FabricProp.tla#PublishOrDiscard

## Model

FabricPropContract exposes the patch relations. FabricProp explores a
single normalized property with one pending candidate. It abstracts
successful imperative commits and omits native retry, detached targets,
prop parser defaults and the values of other keys. An unrelated raw
update is represented explicitly. The model uses the currently committed
value as the source prop and does not track clones of older source nodes.

## Rulings

[R-112](../docs/support/rulings.md#r-112) records the checked bound.

## Verification and completion

The profiles compare finite write budgets and value alphabets, including
explicit reset. Runtime comparison uses the retained native family.
