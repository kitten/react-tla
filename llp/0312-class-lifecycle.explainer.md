# Class state and lifecycles

**Type:** Explainer
**Status:** Active
**Systems:** React class components, visible client roots
**Date:** 2026-12-12

## Intent and status

Compose class preparation, host publication and callbacks through the
same render/commit and reconciler contracts as LLPs 0040 and 0060.
The class queue handles mixed eligibility and replay in LLP 0311.
LLP 0023 supplies the existing boundary failure and recovery behavior.

## Behaviour

### B1: Apply queue state and derive before rendering

The queue applies the class payload with the incoming props. For an
attempt that applies derivation, the derived partial state merges with
that result. The checked derivation copies the incoming step into the
second state field. Mount and the modeled changed or forced updates
use this order.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#PreparedState

### B2: Keep the instance update and rendering decision distinct

Force and a changed observed context permit rendering even when a
custom update decision is false. A false decision can keep the host
output while next props and state become the basis of further work.
The pure decision compares the projected props and state. A
no-change shortcut may skip the custom decision when the update
leaves props, state and observed context unchanged.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#RenderDecision

### B3: Snapshot the old publication and run callbacks in layout

An updating class snapshot sees prior props and state and reads the
host before mutation. The following didUpdate receives that snapshot.
Mount issues didMount following mutation. Removal calls willUnmount
before removing the visible subtree. An owed class callback follows
the same-instance layout lifecycle. The checked bailout still
publishes the instance state and services its callback.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#EffectOrder

### B4: Publish the visible result through the shared commit contracts

Preparation and pre-mutation snapshot keep the visible host
unchanged. The mutation publishes the whole selected host projection
and next instance state. The fixed class lifetime uses one keyed
child in the reconciler's public frame.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#AtomicHost

### B5: Keep a request from render or layout for a later attempt

The pinned render-method fixture and the callback-created-work
fixture each create one further request. A later attempt consumes
it after the creating publication. The render-method case is a
development warning and describes pinned behavior for the guarded
fixture.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#FollowUp

### B6: Order the legacy class phases

A legacy mount runs willMount before render. A props update runs
willReceiveProps before willUpdate, and willUpdate precedes render.
New lifecycle support suppresses the corresponding legacy methods.
This profile covers the ordered observations, with no state writes
inside those legacy methods.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#LegacyCallbacks

### B7: Run a caller-owned mount, bailout and force sequence

The zero-budget caller mounts, commits a vetoed state change and
forces an update with the resulting state. It preserves the first
host value at the bailout, then observes the next snapshot and layout
order at the forced publication.

TLA tree/l1/class-lifecycle/ClassLifecycleCaller.tla#CallerProgress
TLA tree/l1/class-lifecycle/ClassLifecycleCaller.tla#CallerObserves

## Sources

- COMMENTED B1, B2 and B6, `Source packages/react-reconciler/src/ReactFiberClassComponent.js:129@f732f2ad70f3`, `Source packages/react-reconciler/src/ReactFiberClassComponent.js:1004@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberCommitWork.js:589@f732f2ad70f3`.
- TESTED B3, `Test packages/react-dom/src/__tests__/ReactCompositeComponent-test.js "should call the setState callback even if shouldComponentUpdate = false"`.
- DERIVED B4 from LLP 0040 and LLP 0060.
- TESTED B5, ``Test packages/react-dom/src/__tests__/ReactCompositeComponent-test.js "should warn about `setState` in render"`` and `Test packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js "does not call callbacks that are scheduled by another callback until a later commit"`.
- DERIVED B7 from the imported actions and fixed caller.
- The [pinned reading](../docs/support/plan-13-class-components.md) records the implementation and test paths.

## Invariants

- INV-ATOMIC checks the published host view and class frame. TLA tree/l1/class-lifecycle/ClassLifecycle.tla#AtomicHost
- INV-EFFECTS checks before-mutation, layout and callback order. TLA tree/l1/class-lifecycle/ClassLifecycle.tla#EffectOrder

## Model

`ClassLifecycle` imports the payload operation and the two existing
publication contracts. The class trace records distinct snapshot,
mutation and layout steps. The queue model covers the multi-lane
rebase independently. The lifecycle model takes a single selected
payload per attempt and covers one mounted instance and its removal.

## Rulings

R-131 records the checked profiles and boundaries.

## Verification and completion

Run the main and alternate configurations, imported caller and
isolated mutants. Replay public observations at the pin and the
published release for the supported client host modes.
