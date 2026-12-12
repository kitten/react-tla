# Class update queue and callbacks

**Type:** Explainer
**Status:** Active
**Systems:** React class components at the pinned reconciler build
**Date:** 2026-12-12

## Intent and status

Class updates reuse the publication contract from LLP 0010. The
payload operator and callback obligations are the class-specific
parts. The model covers a visible mounted instance with stable
props during the priority-rebase word. The class lifecycle branch
checks how a render supplies new props and consumes the force flag.

## Behaviour

### B1: Rebase the selected requests in insertion order

A render saves the state before its first skipped request. Later
processed requests stay in the replay suffix and run again when the
earlier request becomes eligible. A discarded attempt leaves the
published state and all outstanding requests available. The candidate
state equals the state produced by the existing queue contract's
ordered fold of acknowledged and newly eligible requests.

TLA tree/l0/class-queue/ClassQueue.tla#CandidateMatches

### B2: Carry force requests without a state write

An applied force request sets the force flag for that attempt and
leaves state intact. An already processed force request in a replay
suffix still sets the flag when it is read again. A skipped force
request has no effect on the current attempt.

TLA tree/l0/class-queue/ClassQueue.tla#ForceMatches

### B3: Retire callbacks at the commit that selects their requests

A selected request with a callback carries that obligation into
layout, in queue visitation order. A replay clone cannot add the
callback again. Discard leaves the obligation associated with its
original request. A layout flush accounts for the pending callbacks
once, even if the render decision is a bailout.

TLA tree/l0/class-queue/ClassQueue.tla#CallbackPlan
TLA tree/l0/class-queue/ClassQueue.tla#CallbackDelivery

### B4: Publish the merged or replaced state at commit

An object payload merges its own fields. A function payload consumes
the accumulating state and next props, with the same merge rule. A
nullish partial result preserves state. An internal replacement payload
supplies the whole next state. An internal replacement function receives
the same accumulating state and props as a merge function. The example alphabet checks an object
field, a functional append with stable props, replacement, a nullish
result and a force request. Publication retains the common queue
contract's ordered result. Prepare and discard leave it intact.

TLA tree/l0/class-queue/ClassQueue.tla#PublicationMatches
TLA tree/l0/class-queue/ClassQueue.tla#PayloadSemantics

### B5: Import the class actions with a caller-owned word

The fixed caller submits a deferred functional update and a
synchronous merge, discards an attempt, publishes the synchronous
selection, and replays both through completion. It checks intermediate
state and callback order with the explorer budget at zero.

TLA tree/l0/class-queue/ClassQueueCaller.tla#CallerProgress
TLA tree/l0/class-queue/ClassQueueCaller.tla#CallerObservesRebase

### B6: A submission during queue processing can join the current scan

The pinned unsafe updater fixture schedules one update from the first
updater on the lane being processed. The scan reads that pending entry
before publishing. This differs from scheduling from the component's
render method after its queue processing. Development warns about the
side effect. The model covers this one guarded same-instance submission
under its pinned schedule.

TLA tree/l0/class-queue/ClassQueue.tla#JoinedScan

## Sources

- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:45@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:588@f732f2ad70f3`.
- TESTED B1 and B5, `Test packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js "when rebasing, does not exclude updates that were already committed, regardless of priority (classes)"`.
- COMMENTED B2, `Source packages/react/src/ReactBaseClasses.js:85@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:455@f732f2ad70f3`.
- COMMENTED B3, `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:614@f732f2ad70f3`.
- TESTED B3, `Test packages/react-reconciler/src/__tests__/ReactClassSetStateCallback-test.js "regression: setState callback (2nd arg) should only fire once, even after a rebase"`.
- COMMENTED B4, `Source packages/react/src/ReactBaseClasses.js:56@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:386@f732f2ad70f3`.
- TESTED B6, `Test packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js "updates triggered from inside a class setState updater"`.
- The [pinned reading](../docs/support/plan-13-class-components.md) records the implementation and test paths.

## Invariants

- INV-UPDATES and INV-RESUME are checked at candidate construction with unchanged outstanding requests across discard. TLA tree/l0/class-queue/ClassQueue.tla#CandidateMatches
- INV-ATOMIC applies to the publication of the class state. TLA tree/l0/class-queue/ClassQueue.tla#PublicationMatches
- INV-EFFECTS applies to the partition of owed and delivered callbacks. TLA tree/l0/class-queue/ClassQueue.tla#CallbackDelivery

## Model

`ClassPayload` defines the payload operation. `ClassQueue` instantiates
`UpdateQueueContract` and scans its own saved state and replay suffix.
The class scanner separately computes the candidate state, deferred
suffix, force flag and callback batch. The contract and class scan must
agree at publication. The model separates layout from accepting later
submissions so earlier callbacks stay tied to the commit that owes them.

## Rulings

The finite profiles and limitations are recorded in R-130.

## Verification and completion

The primary has a three-request budget. The alternate has two requests
and a wider payload-kind alphabet with replacement and nullish cases.
The caller checks one explicit word at zero budget. The properties cover
external submissions and discard/reprepare. Updates scheduled from
render and lifecycle callbacks have their own composition and traces.
