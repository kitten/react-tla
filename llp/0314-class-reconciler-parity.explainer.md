# Class queue publication in the reconciler

**Type:** Explainer
**Status:** Active
**Systems:** React class components in one visible client root
**Date:** 2026-12-12

## Intent and status

Combine the class queue of LLP 0311 with the common render/commit
contract of LLP 0040 and public root frame of LLP 0060. LLP 0312
describes mount, update and removal of the instance. This composition
checks queue-driven publications for a fixed mounted class lifetime.

## Behaviour

### B1: Acknowledge the same requests at both boundaries

A root offer records the corresponding queue submission. The root
frame acknowledges exactly the requests acknowledged by the class
publication. The class state is the common queue contract's ordered
result for those requests.

TLA tree/l2/class-reconciler/ClassReconciler.tla#AcknowledgedFrame

### B2: Seal only a prepared class snapshot

A discarded candidate does not seal a host ticket. The next prepared
candidate can use the preserved queue requests. The sealed frame's
value follows that candidate and the queue contract's selected fold.

TLA tree/l2/class-reconciler/ClassReconciler.tla#RepreparedFrame

### B3: Publish the class state and host frame together

The render/commit and reconciler frames advance together. The
published host cell contains the class state at the same publication.

TLA tree/l2/class-reconciler/ClassReconciler.tla#WholeFrame

### B4: Publish class callbacks in the common layout window

The callback queue enters layout on publication. Both composed
contracts observe the same ordered layout batch. The class callback
history retains the one-callback-per-acknowledged-request obligation.

TLA tree/l2/class-reconciler/ClassReconciler.tla#ClassLayout

### B5: Replay a caller interruption with zero exploration budget

An explicit caller submits two requests at different priorities,
discards work, publishes the urgent selection and then completes
deferred work. It checks the two frames and the callback order.

TLA tree/l2/class-reconciler/ClassReconcilerCaller.tla#CallerProgress
TLA tree/l2/class-reconciler/ClassReconcilerCaller.tla#CallerFrames

## Sources

- DERIVED B1–B5 from LLP 0010, LLP 0040, LLP 0060 and LLP 0311.

## Invariants

- INV-UPDATES checks queue and root acknowledgments against a common fold. TLA tree/l2/class-reconciler/ClassReconciler.tla#AcknowledgedFrame
- INV-RESUME checks the selected re-preparation and sealed snapshot. TLA tree/l2/class-reconciler/ClassReconciler.tla#RepreparedFrame
- INV-ATOMIC checks the joined frame. TLA tree/l2/class-reconciler/ClassReconciler.tla#WholeFrame
- INV-EFFECTS checks the joined layout phase. TLA tree/l2/class-reconciler/ClassReconciler.tla#ClassLayout

## Model

`ClassReconciler` extends the class queue and instantiates the
existing render/commit and reconciler contracts. The root model sees
one class lifetime, a request acknowledgment set and a serial layout
signal. It projects a class callback to one layout event.

## Rulings

R-133 records the finite composition profiles.

## Verification and completion

Check both exploration budgets and the zero-budget caller. Replay
queue interruption and later publication observations using the
composed actions as well as the queue leaf.
