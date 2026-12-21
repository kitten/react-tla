# Fabric event priorities and update requests

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric, React lanes

## Intent and status

Describe the request class of an ordinary update made synchronously in a
Fabric view callback. The lanes leaf (@ref LLP 0011) consumes the request.
This seam excludes render-phase updates, explicit transitions and later
effects or asynchronous callbacks.

## Behaviour

<a id="b1"></a>
### B1: Resolve ordinary request priority

When the queue shrinks and the serviced input has a value payload and
a present target, `PriorityUpdate` checks its ordinary request class.
An explicit current update priority takes precedence over native event
priority. In the fixed mapping, discrete, start and end give sync.
Continuous gives continuous and idle gives idle.
Unspecified gives continuous in an active gesture and default otherwise.
In the checked legacy profile, end gives sync and continuous gives
default. Start and unspecified give default in an active gesture and
sync otherwise. Legacy discrete delivery is outside that profile.

TLA tree/l4/fabric/FabricEvents.tla#PriorityUpdate

<a id="b2"></a>
### B2: Carry gesture state between events

End clears the gesture for both mappings, including with a missing
payload. Start sets it before payload validation in the fixed mapping.
With a present native payload, a normally returning native pipe leaves
a legacy start active even when the binding canceled the JS delivery.
A missing native payload skips that pipe and leaves a legacy start's
gesture bit unchanged. `GestureScope` checks the resulting bit.

TLA tree/l4/fabric/FabricEvents.tla#GestureScope

<a id="b3"></a>
### B3: Admit a resolved request to the lanes contract

The lane caller starts at position zero with no pending or selected lanes.
It enqueues a discrete event and an idle event, then
services both in FIFO order with zero explorer budget. Both inputs
have a value payload, a target and no explicit override. At each
service step the caller checks that the pending set gains the resolved
class. A conditional branch preserves the pending set for no request.
The caller's scripted word always makes a request on service.
At every reachable lane state `ServiceAvailable` also probes the same
admission action separately with no request. It must allow that case
and every possible outcome preserves the pending and selected sets.
This checks the admission branch without adding a dropped callback
to the four-step script. `ServiceAvailable` checks the enabledness of
the entire script before its final position.

The position must advance once per call and stop at four. At each
position the queue, serviced event and lane state must match the
discrete then idle sequence. Removing either target or repeating the
discrete event loses the required request even if admission is consistent
with the wrong update.

TLA tree/l4/fabric/FabricEventLaneCaller.tla#RequestAdmission
TLA tree/l4/fabric/FabricEventLaneCaller.tla#ServiceAvailable

## Boundary contract

The event system owns the current event priority during a synchronous
callback. A library may use the resolved request class as an input to
the lanes contract. The scope of that request ends at admission, before
root selection or render.

## Sources

See the [Fabric source index](../conformance/react-native-source-index.md)
for EventQueueProcessor.cpp, ReactFiberConfigFabric.js and the ordinary
update lane selection in ReactFiberWorkLoop.js.

## Invariants

No additional catalogue invariant.

## Model

`FabricEventContract` defines the priority and gesture functions.
`FabricEvents` supplies the bounded input alphabet. The lane caller
uses the real `LaneSelection!Request` action with `Sync = "sync"`
and deferred classes `continuous`, `default` and `idle`. The
projection tracks classes in a pending set and ends before lane
selection, batching or rendering. Stuttering is allowed and neither
specification requires eventual service.

## Rulings

[R-113](0304-fabric-update-priorities.explainer.md#r-113) records the checked bound.

## Verification and completion

Run `react-tla check --workers 1 --only FabricEvents --only FabricEvents.alt --only FabricEventLaneCaller`.
Both ordinary profiles accept at most two events. Each input varies
among missing, canceled and value payloads, target present or absent,
and no override or idle override. The fixed profile has all six
categories. The legacy alternate has start, end, continuous and
unspecified.

Service a valid targeted start with idle override to exercise
override precedence over sync in either profile. Service a start
and an unspecified input to observe the active branch, or service a
missing or canceled start followed by a valid unspecified input to
distinguish the gesture effects. Service a start followed by a
missing end to check clearing without an update. The finite controls
shadow the override, lose a start, activate on a missing legacy start
or drop or block lane admission.

The [Fantom reproduction in LLP 0302](0302-fabric-mounting.explainer.md#verification-and-completion)
observes a successful targeted start and unspecified input with no
override, in both policies and JavaScript modes. It records the actual
ordinary lanes as sync then continuous for the fixed policy and sync
then default for legacy. The fixture also checks the native priority
inside each callback and default after the work loop. The TLA replay
compares request classes and ordering. Explicit overrides, lost
targets, missing or canceled payloads and direct lane-caller admission
are model evidence.

A runtime control changed the native continuous case of
`resolveUpdatePriority` to return the default class in temporary
development and production bundles of React `bd1b10d8245d`.
The fixed-policy priority fixture failed in both modes when the second
event requested default. The legacy-policy pair and the other
fixtures passed.

<!-- Ruling records -->

## R-113

Fabric, finite verification. FINITE FABRIC EVENT DELIVERY AND PRIORITY. Credit
`PriorityUpdate`, `GestureScope`, `DispatchOrder`, `DispatchWindow` and `EventAvailability`
in [FabricEvents.cfg](../tree/l4/fabric/FabricEvents.cfg) and
its [alternate](../tree/l4/fabric/FabricEvents.alt.cfg).
Everystate 0.4.13 exhausted 10,633 states for the fixed mapping with all
six categories and 4,782 for the legacy mapping with start, end,
continuous and unspecified. Both check up to two accepted events, three
payload states, a target-presence choice and either no override or an
idle override. The [lane caller](../tree/l4/fabric/FabricEventLaneCaller.cfg)
exhausted five states. It admits a fixed pair of discrete and idle
requests at zero explorer event budget with three deferred classes.

The separate Fantom replay at the pin covers two queued targeted events and the actual
ordinary React request lanes in both policies. Controls reject
reversal, invalid gesture retention, dispatch after cancellation, a
binding priority escaping the callback, and missed or blocked lane
admission. No cutoff is recorded for arbitrary event sequences,
composition with unique-event replacement, reentrant or throwing
callbacks, or multiple listeners and plugins.
