# Transitions and Actions

**Type:** Explainer
**Status:** Active
**Systems:** React client transitions and Action hooks
**Date:** 2026-12-03

## Intent and status

Model the observable rules of ordinary client transitions in isolation.
The leaf covers dynamic marking, pending indicators, overlapping async
Actions, optimistic and deferred values, and sequential Action state.
It does not model form submission, hydration, host Transition status,
gestures, view transitions, or how Suspense chooses to publish.

## Behaviour

### B1: transition marking follows the active call

`startTransition` calls the Action immediately and returns nothing.
A setter inside the active call is marked as a Transition. The original
wrap does not mark setters in an async continuation. A new wrap does.
The model uses nested entry and exit to represent the active call.
TLA tree/l0/transitions/Transitions.tla#ScopedMarking.
TLA public/contracts/TransitionsContract.tla#PublicScope.

### B2: overlapping async Actions can share completion

`useTransition` starts with no pending indicator. In the observed overlap,
each started hook first shows pending. Once shown, these indicators cannot
clear while an Action in their shared completion group remains unfinished.
Finishing the last member permits, but does not itself publish, a clear.
The pin creates a shared completion thenable and lane, and decrements
one outstanding count on each fulfillment or rejection.
TLA tree/l0/transitions/Transitions.tla#GroupAccounting.
TLA tree/l0/transitions/Transitions.tla#NoPrematureClear.
TLA public/contracts/TransitionsContract.tla#PublicPending.

### B3: optimistic changes fold over the current base

During an Action a publication can display an ordered sequence of
optimistic changes applied to the current base. When the base changes
while those changes are still displayed, reapply them to the new base.
A publication after completion that includes no optimistic changes
shows the base. The relation uses a caller-supplied fold over the
displayed changes, not a specification of when publication occurs.
TLA tree/l0/transitions/Transitions.tla#OptimisticRebase.
TLA public/contracts/TransitionsContract.tla#PublicOptimistic.

### B4: urgent changes can publish with a stale deferred value

A visible initial publication that uses the supplied initial value
shows that value. Without an initial override it uses the input.
An urgent update to an established deferred value keeps the previous
value at its urgent publication. A completed background publication
uses the latest input of that attempt, not a promised intermediate
value. An update already in a Transition can publish the new input
directly. The model does not cover hidden mounts or initial-value
changes before leaving the initial phase.
TLA tree/l0/transitions/Transitions.tla#DeferredPublication.
TLA public/contracts/TransitionsContract.tla#PublicDeferred.

### B5: Action state runs in order and publishes separately

Within one `useActionState` instance, take the oldest waiting request
only when no Action is running. Pass the last successful result,
or the initial state for the first call. Successful settlement can
start the next Action before publishing a new value. For the modeled
batch dispatched in one Transition, a pending publication retains
the prior value and a completed publication shows the final result.
TLA tree/l0/transitions/Transitions.tla#SerialActions.
TLA tree/l0/transitions/Transitions.tla#ActionPublication.
TLA public/contracts/TransitionsContract.tla#PublicActionOrder.
TLA public/contracts/TransitionsContract.tla#PublicActionView.

### B6: failed Action state stops the batch

If the running Action rejects, do not invoke later requests in that
batch or publish a successful result for it. The replay observes the
error in a boundary without specifying boundary recovery.
TLA tree/l0/transitions/Transitions.tla#FailureStopsActions.
TLA public/contracts/TransitionsContract.tla#PublicActionFailure.

## Sources

- `Docs startTransition#starttransition` and `Docs useTransition#starttransition`.
- `Docs useOptimistic#useoptimistic`, `Docs useDeferredValue#usedeferredvalue` and `Docs useActionState#useactionstate`.
- `Source packages/react/src/ReactStartTransition.js:45@f732f2ad70f3`, `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:799@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberHooks.js:3151@f732f2ad70f3` for invocation, classification and pending/finished updates.
- `Source packages/react-reconciler/src/ReactFiberAsyncAction.js:71@f732f2ad70f3`, `Source packages/react-reconciler/src/ReactFiberHooks.js:1438@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberHooks.js:3459@f732f2ad70f3` for the shared scope, suspension and indicator.
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1962@f732f2ad70f3`, `Source packages/react-reconciler/src/ReactFiberHooks.js:3028@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberHooks.js:2094@f732f2ad70f3` for optimistic, deferred and Action state.
- `Test ReactAsyncActions-test.js "isPending remains true until async action finishes"`, `Test ReactAsyncActions-test.js "multiple async action updates in the same scope are entangled together"` and `Test ReactAsyncActions-test.js "useOptimistic rebases pending updates on top of passthrough value"`.

## Invariants

B1–B6 are local safety rules. No backwards invariant is discharged here.

## Model

`Transitions.tla` explores five independent tracks. It separates completing
an Action from showing pending state or publishing a result. It explores
overlap and both completion orders, optimistic base replacement,
superseding deferred input, and successful and failed serial Actions.
The optimistic completion action represents a publication that consumes
the displayed changes, not settlement alone. The tracks use values `{0, 1, 2}` and request
identities `{1, 2}`. Scope depth and optimistic sequence length each stop
at two. The group can hold both requests. The serial track submits each
identity at most once per run.

`TransitionsContract.tla` is hand-written. Callers own observations and
when they are made. The [Q107](0003-sources-and-rulings.explainer.md#q107)
consumer interface admitted `Pending` and `Deferred`.
[Q108](0003-sources-and-rulings.explainer.md#q108) also admits
`Scope`, `Optimistic`, `ActionStart`, `ActionView` and `ActionFailure`
with caller state. Internal models can use `Allows` with projected events. For `Pending`, supply the participating
indicators that have been admitted to the publication being checked,
and the unfinished members of that same group. For `Deferred`, distinguish
an initial override, an urgent update to an established value, and a
completed publication using the current input. For `ActionView`, supply
the outstanding status of the modeled batch and its previous and final
result. This leaf promises no publication, deadline or universal grouping of
all transitions. [LLP 0445](0445-transition-schedule.explainer.md) checks
visible Suspense frames together with the indicator and separately
checks progress for a finite schedule under fair turns.

A consumer supplies its own ordered fold to `Optimistic`. The
`optimistic` event applies integer addition. For `Deferred`, use
`"initial"` for an initial override and `"urgent"` for an established
urgent update. Use `"background"` for the current input, including a
mount without an override. The public relation rejects any other tag. The caller
owns this classification, the Action queue history, and the group
membership supplied at each observation.

`Values`, `Requests`, and the three sampling limits configure only the
standalone explorer. The primary configuration samples callback counts
from zero through two, optimistic sequences of length zero or one, and
exactly two-entry waiting queues. The alternate samples optimistic
sequences of length zero through two, with values `{0, 2, 4, 6}` and
requests `{2, 4, 6}`. Both sample optimistic results from their configured
value alphabet, so folds leaving that alphabet receive no standalone
coverage. Neither the relations nor `Offer` impose these bounds on the caller.

## Rulings

[R-360](#r-360) records the library interface. The checked projections agree across the pin and release.
No claim is made about default transition indicators or gesture flags.

## Verification and completion

Six fixtures replay through the hand-written public contract. They cover
global marking before and after `await`, two overlapping hook Actions,
optimistic rebasing and reversion, initial/stale/latest deferred values,
sequential Action state, and rejection with a queued successor. The
driver also checks that the mounted `useTransition` start function
keeps its identity across publications.

Grey-box checks observe scope counts and shared lane identity at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. The release replay uses
React 19.3.1, react-reconciler 0.34.0 and scheduler 0.28.0, without probes.
Both sources run development and production on mutation and persistence
hosts. Named model mutants target all configured properties. The planted
`transitions-settle-before-group-drains` reconciler closes the scope one
settlement too early. The grey-box witness rejects the lost shared lane
even when the unfinished Action independently keeps the view pending.

<!-- Ruling records -->

## R-360

INTENDED under Q107. The previous library audit admitted only `Pending`.
The public `Deferred` premise admits the three classifications sampled
by B4. The former catch-all branch would silently treat an unknown tag
as background. The consumer tests reject that input and a publication
that shows the new value on an urgent change. A debounce timer, response
ordering and a publication deadline remain caller responsibilities.
