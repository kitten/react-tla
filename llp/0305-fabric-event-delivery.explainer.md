# Fabric targeted event delivery

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric, event dispatch
**Date:** 2026-12-12

## Intent and status

Describe the boundary from the native queue to a registered React view
callback and from that callback to the priority mapping in @ref LLP 0304.
The profile is one surface and one ordinary listener per event.

## Behaviour

<a id="b1"></a>
### B1: Deliver ordinary events in queue order

Service processes non-coalesced accepted events in FIFO order. The
bound counts total accepted events, including ones that are canceled.

TLA tree/l4/fabric/FabricEvents.tla#DispatchOrder

<a id="b2"></a>
### B2: Scope the synchronous callback to a live target

A canceled payload, a missing payload or a missing view target produces
no update from the view callback. Native priority applies inside the
synchronous callback. The binding restores default on normal return.

TLA tree/l4/fabric/FabricEvents.tla#DispatchWindow

## Boundary contract

Each dispatched view event can make one ordinary update request in this
projection. An absent view target may still reach the renderer's raw
event emitter with a null handle.

## Sources

COMMENTED. See the [Fabric source index](../docs/support/react-native-source-index.md)
for EventQueueProcessor.cpp, UIManagerBinding.cpp and ReactFabricEventEmitter.js.

## Invariants

No additional catalogue invariant.

## Model

FabricEvents projects a single normally returning callback as part of the
service action. It omits coalescing, throwing and reentrant callbacks,
multiple plugins and the responder system.

## Rulings

[R-113](../docs/support/rulings.md#r-113) records the checked bound.

## Verification and completion

Check FIFO and cancellation with guard-preserving controls.
