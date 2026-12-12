# Fabric event priorities and update requests

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric, React lanes
**Date:** 2026-12-12

## Intent and status

Describe the request class of an ordinary update made synchronously in a
Fabric view callback. The lanes leaf (@ref LLP 0011) consumes the request.
This seam excludes render-phase updates, explicit transitions and later
effects or asynchronous callbacks.

## Behaviour

<a id="b1"></a>
### B1: Resolve ordinary request priority

An explicit current update priority takes precedence. Otherwise use the
current native event priority. In the fixed mapping, discrete, start and
end give sync. Continuous gives continuous and idle gives idle.
Unspecified gives continuous in an active gesture and default otherwise.
In the checked legacy profile, end gives sync and continuous gives
default. Start and unspecified give default in an active gesture and
sync otherwise. Legacy discrete delivery is outside that profile.

TLA tree/l4/fabric/FabricEvents.tla#PriorityUpdate

<a id="b2"></a>
### B2: Carry gesture state between events

End clears the gesture for both mappings. Start sets it before payload
validation in the fixed mapping and after the native pipe in the legacy
mapping. A missing native payload therefore leaves a legacy start inactive
unless it was already active. A payload that the binding later cancels can
still change the gesture state.

TLA tree/l4/fabric/FabricEvents.tla#GestureScope

<a id="b3"></a>
### B3: Admit a resolved request to the lanes contract

A serviced callback contributes the resolved class to the root's
pending class set. The absence of a view callback contributes no
class. After enqueue, service can request the class without the explorer budget.

TLA tree/l4/fabric/FabricEventLaneCaller.tla#RequestAdmission
TLA tree/l4/fabric/FabricEventLaneCaller.tla#ServiceAvailable

## Boundary contract

The event system owns the current event priority during a synchronous
callback. A library may use the resolved request class as an input to
the lanes contract. The scope of that request ends at admission, before
root selection or render.

## Sources

COMMENTED. See the [Fabric source index](../docs/support/react-native-source-index.md)
for EventQueueProcessor.cpp, ReactFiberConfigFabric.js and the ordinary
update lane selection in ReactFiberWorkLoop.js.

## Invariants

No additional catalogue invariant.

## Model

FabricEventContract provides the mapping and FabricEvents exercises a
bounded input queue. FabricEventLaneCaller feeds the request to the lanes
leaf with a fixed word at zero explorer budget. Only successful targeted view callbacks request an
update in this profile.

## Rulings

[R-113](../docs/support/rulings.md#r-113) records the checked bound.

## Verification and completion

Check both feature-flag policies and use an explicit-priority mutant to
test the override precedence.
