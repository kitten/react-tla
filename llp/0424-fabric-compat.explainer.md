# Fabric public instances and native commands

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric JS renderer

## Intent and status

Extend [R-150](0000-boundaries.explainer.md#r-150) coverage at the JS
interface between the Fabric renderer and the native UI manager.
The [R-288](#r-288) fixture supplies a recording native interface.

## Fabric capabilities

Select the host before looking up `render` or `flushSync`. A DOM
result cannot describe a Fabric surface. The JS checks use the pinned
Fabric renderer with a recording UI manager in both modes, driven by
the pin or React 19.3.1. Native observations require the
[pinned Fantom tester](0302-fabric-mounting.explainer.md#fabric-replay).
An installed model check replays neither a device nor Fantom.

| Question | Evidence and boundary |
| --- | --- |
| Which public instance survives a clone? | [JS refs and tags](#b1) in [FabricCompat.cfg](../tree/l4/fabric-compat/FabricCompat.cfg) |
| Where do dispatchCommand and sendAccessibilityEvent go? | [Recorded JS targets and invalid handles](#b2), without OS effects |
| Does stopSurface reset the root? | [JS teardown and restart](#b3), separately from [native publication](0301-fabric-persistence.explainer.md#b2) and [mount](0302-fabric-mounting.explainer.md#b3) |
| Can setNativeProps survive a React patch? | [Imperative ownership](0303-fabric-imperative-props.explainer.md#b1) and [tracked keys](0303-fabric-imperative-props.explainer.md#b2) inferred through mounted testID |
| Which events reach a callback? | [Queue order](0305-fabric-event-delivery.explainer.md#b1), [unique replacement](0305-fabric-event-delivery.explainer.md#b3) and [batch detachment](0305-fabric-event-delivery.explainer.md#b4) |
| Which priority applies? | [Policy and gesture context](0304-fabric-update-priorities.explainer.md#b2) before [lane admission](0304-fabric-update-priorities.explainer.md#b3) |

Only the [direct-child relation](0301-fabric-persistence.explainer.md#model)
is admitted here. These observations give no general guarantee about
React Native components, hooks, device layout, command execution or
eventual delivery.

## Behaviour

<a id="b1"></a>
### B1: Keep public identity across a shadow node clone

The child and parent receive even native tags 2 and 4. The renderer
resolves the public root and maps the child handle to its public
instance. Changing child state from 1 to 2 replaces the shadow node
while preserving both refs. Two public instances suffice. At each commit
of a nonempty tree the observer checks the surface tag 11, the single
parent and child, and both mappings from each handle to the current
shadow node and the public instance. The original tree retains value 1.

TLA tree/l4/fabric-compat/FabricCompat.tla#PublicInstances

<a id="b2"></a>
### B2: Route commands through native handles

`dispatchCommand` sends select with arguments 1 and 2 to the child.
`sendAccessibilityEvent` sends focus to the parent. The UI manager checks
the exact mounted shadow nodes before recording their tags. Invalid
handles reach neither method on the UI manager. Development logs one diagnostic
apiece and permits the parent to child containment query, which is
false in reverse. Production stays silent and the query throws.

TLA tree/l4/fabric-compat/FabricCompat.tla#CommandTargets

<a id="b3"></a>
### B3: Stop and restart the same surface

After a synchronous `stopSurface` the latest child set is empty,
both refs are null and the root tag resolves to null. A second mount
at tag 11 creates a fresh root with initial value 1 and new tags 6
and 8. The deprecated unmount alias must likewise publish an empty child set,
detach both refs and remove the root.

TLA tree/l4/fabric-compat/FabricCompat.tla#SurfaceRestart

## Sources

- OBSERVED B1, `Source packages/react-native-renderer/src/ReactFiberConfigFabric.js:91@bd1b10d8245d`,
  `Source packages/react-native-renderer/src/ReactFiberConfigFabric.js:304@bd1b10d8245d`
  and `Source packages/react-native-renderer/src/ReactFiberConfigFabric.js:486@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-native-renderer/src/ReactNativePublicCompat.js:145@bd1b10d8245d`,
  `Source packages/react-native-renderer/src/ReactNativePublicCompat.js:164@bd1b10d8245d`
  and `Source packages/react-native-renderer/src/ReactNativePublicCompat.js:192@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-native-renderer/src/ReactFabric.js:116@bd1b10d8245d`
  and `Source packages/react-native-renderer/src/ReactFabric.js:192@bd1b10d8245d`.

## Invariants

Compare tag allocation, public object identity, ordered command targets
and teardown. The adapter also checks direct numeric and null lookup,
legacy root rejection and the unmount alias.

## Model

FabricCompat follows a single concurrent surface through mount, command
delivery, a hook update, removal and a second mount. The host records
the shadow objects passed to completeRoot and all native commands.

## Rulings

The driver records R-287 and R-288.

## Verification and completion

Run `react-tla check --only FabricCompat` and
`pnpm exec vitest run tree/l4/fabric-compat/compat.test.mjs`.
Three mutants replace a ref, redirect focus and reuse tags. Each fails
its named property. Each process accepts one trace and rejects three changes. Separate
source controls redirect the public root tag, change the cloned node tag,
substitute a matching command tag without its node and delete the root
registration without unmounting its children.

## R-287

Checked bound. FabricCompat exhausts 12 states in the two modes.
The input includes one parent and one child on one surface, one changed
attribute, two valid and two invalid commands and a single restart.

## R-288

Observation boundary. The private renderer has no installed 19.3.1
entry. The fixture bundles `react-native-renderer/fabric` at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` with the native OSS flags,
a recording JS native interface and either the pin or unmodified React
19.3.1 and Scheduler 0.28.0. Both give the same results in each mode.
The development and production command diagnostics follow the explicit
mode branches. The release observation covers React driving the pinned
renderer. Device effects, OS accessibility output and native mounting
are outside this profile.
