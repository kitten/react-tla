# useReducer Object.is dispatch

**Type:** Explainer
**Status:** Active
**Systems:** React client useReducer

## Intent and status

Say what one mounted `useReducer` does when `dispatch` is called with a
value the reducer returns as `Object.is` equal or unequal. The cases are
a render of that component, a passive effect, a layout effect, and a
discrete event, each with a clear lane and with other pending work. The
same leaf records the mount initializer and the dispatcher edges.

`useState` stays on LLP 0332. LLP 0010 still owns ordered replay.
[R-166](0010-update-queue.explainer.md#r-166) still records only the
interrupted-render difference. `UpdateQueue` still retires no-ops by
kind identity and does not apply `Object.is`.

## Behaviour

<a id="b1"></a>
### B1: Render on a clear lane without an eager return

`dispatchReducerAction` does not compute an eager state and does not
take `enqueueConcurrentHookUpdateAndEagerlyBailout`. On a passive
effect, a layout effect, and a discrete event, a clear lane still runs
the component function once. An `Object.is`-equal result publishes no host
frame. `Object.is(NaN, NaN)` is true, so NaN to NaN renders and
publishes nothing. `Object.is(-0, 0)` is false, so a change of sign
renders and publishes. `Object.is(0, 0)` and `Object.is(-0, -0)` render
and publish nothing. A reducer that returns its state argument is the
equal case. A reducer that returns a different number publishes.

TLA tree/l0/hook-dispatch/UseReducerBailout.tla#ClearLaneRender

TLA tree/l0/hook-dispatch/UseReducerBailout.tla#ValuePreserved

<a id="b2"></a>
### B2: Fold a queued update and a lane that is already present

A queued unequal update in the same turn is applied before the probed
action. The component runs once and publishes when that fold is not `Object.is` to the
committed state. Dispatching `9` and then `1` on a hook whose committed
state is `1` renders and publishes nothing. Dispatching `9` and then an
identity reducer stores `9` and publishes. A lane already on the fiber
does not suppress that publication. NaN, `0`, and `-0` follow the same
fold. Passive, layout, and discrete agree.

TLA tree/l0/hook-dispatch/UseReducerBailout.tla#PendingWork

<a id="b3"></a>
### B3: Restart a render-phase dispatch

A `dispatch` during render of the same component enqueues a
render-phase update and runs the component function once more, including
when the reducer result is `Object.is`-equal. The commit already in
progress publishes one host frame. An equal offer does not add a second
frame. An unequal offer is included in that same frame. A sentinel and
then the probe fold in submission order.

TLA tree/l0/hook-dispatch/UseReducerBailout.tla#RenderPhase

<a id="b4"></a>
### B4: Initialize from the supplied argument and retain dispatch identity

Without an initializer, `useReducer` stores `initialArg`. A function passed
in that position is stored without calling it. With an initializer, React
passes `initialArg` to it and stores its result. Updating the state keeps
the original dispatch function and does not reinitialize the hook.

On an ordinary mount, the initializer runs once. In development Strict
Mode, the first body invocation calls the initializer twice with the same
argument. The second body invocation reuses the hook state. Production
Strict Mode calls the body and initializer once each. LLP 0024 B1 covers
the repeated body.

Dispatch uses the first argument as the action and never calls a second
callback argument. Development warns once about the callback. Production
does not warn. In the invalid nested-hook fixture, calling `useState`
from the reducer fails the update with a missing queue on both builds.
The replay checks that only the initial zero reaches layout and exactly
one missing-queue error arrives. Development also warns about nesting.

TLA tree/l0/hook-dispatch/UseReducerBailout.tla#MountEdges

<a id="b5"></a>
### B5: Compare ordinary mounts and dispatch batches at publication

Instance `UseReducerContract` with the caller's pure `Initialize(arg)`
and `Reduce(value, action)`. On an ordinary mount supply the argument,
whether the initializer is present, its observed input list, and the
stored value. When lazy, require one call with the supplied argument
and store the result. Otherwise store the argument directly.

For one measured dispatch batch, pass `Dispatch` the site, committed
value before the batch, nonempty ordered actions, observed stored value,
body entries and host frame count. The stored value must be the ordered
fold. Compare it with the pre-batch value using `Object.is` tokens.
An event, layout or passive batch has one measured body entry and
publishes one frame only on a change. A render-phase dispatch has
two entries and one frame including the restart. Count only this batch
as in B1–B3. The caller supplies the actual actions and the mapping from
JavaScript values to tokens. Interruption, scheduling, Strict Mode and
other simultaneous updates remain outside this relation.

TLA tree/l0/hook-dispatch/UseReducerBailout.tla#ContractEquivalence

## Sources

- DERIVED B5 from B1–B4 over the same observations.

- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:3689@bd1b10d8245d`.
- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:3782@bd1b10d8245d`.
- COMMENTED B1, `Source packages/shared/objectIs.js:14@bd1b10d8245d`.
- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:1615@bd1b10d8245d`.
- COMMENTED B4, `Source packages/react-reconciler/src/ReactFiberHooks.js:1299@bd1b10d8245d`.
- COMMENTED B4, `Source packages/react-reconciler/src/ReactFiberHooks.js:569@bd1b10d8245d`.
- DERIVED B4 Strict Mode body count from LLP 0024 B1.

## Invariants

INV-OBJECTIS An `Object.is`-equal reducer result leaves the state it was applied to. A queued sentinel is a different input, so an identity reducer stores the sentinel. TLA tree/l0/hook-dispatch/UseReducerBailout.tla#ValuePreserved

## Model

Profiles are hand-written. Values are identity tokens: `NaN` is one
token, and `pos0` and `neg0` are distinct. `EagerImpl` is false on every
cell. `RendersImpl` counts body entries and `FramesImpl` counts host
publications. `StoredImpl` folds a queued sentinel `"nine"` before
the offer. The oracle uses an independent classification of the inputs.

The primary `Focus = "all"` has every non-render site crossed with
`none`, `queued`, and `lane`, and the render site crossed with `none`
and `queued`, plus eleven mount and dispatcher cases. The alternate has
eight cases. Separate development and production dispatches record the
number of callback calls and second-argument warnings.
`InitCalls` records initializer inputs and, for Strict Mode,
body entry. The call order is specific to the checked builds.

The trace detects reduction during dispatch, counts body entries and
host publications, and reads the committed state from the host. Matched
controls subtract the update that triggered each effect. The `lane` case
starts with a change from `4` to the base. The `queued` case dispatches
`9` immediately before the probe. Only that second case requires an
unprocessed action. The release trace observes no private lane fields.

One step from the initial state reaches each cell. Stutter remains
allowed. `CHECK_DEADLOCK` is false because the budget is one step.

## Rulings

[R-359](#r-359) records the public relation. R-169 records the original bounds. R-173 corrects the initializer check
and the development Strict Mode order. R-177 checks exact counts and the
second argument in each mode.

## Verification and completion

Run `react-tla check --only UseReducerBailout --only UseReducerBailout.alt`.
The primary allows one probe over the full alphabet.
The alternate allows one probe over the eight edge cells.

`UseReducerBailout.cfg`: 122 generated, 122 distinct states.
`UseReducerBailout.alt.cfg`: 9 generated, 9 distinct states.

`node tree/l0/hook-dispatch/equality-conformance.mjs reducer main development`
and the same command for `main production`, `release development`, and
`release production` each check 110 dispatch cells. The mount edges agree
on the pin and on React 19.3.1 in both modes.

Run `pnpm exec vitest run tree/l0/hook-dispatch/equality-conformance.test.mjs -t 'equality trace reducer|reducer trace rejects'`
for both hosts and the pinned fault controls.

<!-- Ruling records -->

## R-169

Checked bound. The original profiles covered 110 dispatch cases
and eight mount cases, reaching 119 and 9 distinct states. R-173
supersedes the mount evidence and the inferred Strict Mode ordering.

## R-173

MODEL-CORRECTION. Counting calls admitted an initializer receiving `undefined`
and could not distinguish two calls in the first body from one in each.
The corrected trace checks `init(4)` returning `8`, the unchanged input log
after dispatching `10`, and the sequence `body, init(4), init(4), body`
in development Strict Mode. Production yields `body, init(4)`. A pin
control that drops the input now fails.

The two additional Strict Mode cases bring the primary to 121 distinct
states. The alternate reaches 9. All ten mutants fail their named
properties, including the misplaced Strict Mode call, lost input and
queued identity faults. The pin and React 19.3.1 agree in both modes
on mutation and persistence hosts.

## R-177

MODEL-CORRECTION. Boolean observations admitted a missing restart or two
publications. The second-argument case checked only the stored value.
The React traces already counted these events. The model now requires
two body entries and one publication for B3. B4 checks that neither mode
invokes the callback, development emits one warning and production emits
none.

The primary reaches 122 distinct states and the alternate reaches 9.
All 15 mutants fail their named properties, including a missing restart,
an extra frame, a callback invocation and both warning errors. The pin
and React 19.3.1 agree on both hosts in both modes.

## R-359

INTENDED in the contract catalogue. An audited consumer can compare a rewrite with
`Mount` and `Dispatch` without importing the explorer's variables or
using the queue's kind identity as `Object.is`. The primary 122 states
include all 110 dispatch cases and four ordinary mount cases under B5
(`plain`, `storeFn`, `init`, `callInit`). The other seven special cases
remain under B4. The nine-state alternate includes lazy initialization,
queued identity and a render-phase restart. New mutants drop the queued
sentinel and bypass the initializer. The existing dispatch and mount
replay above checks the same observations on the pin and React 19.3.1.
