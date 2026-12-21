# useState Object.is bailout

**Type:** Explainer
**Status:** Active
**Systems:** React client useState

## Intent and status

Say what one mounted `useState` does when `setState` is called with a value
`Object.is` treats as equal or unequal. The cases are a render of that
component, a passive effect, a layout effect, and a discrete event, each
with a clear lane and with other pending work. The same leaf records the
mount initializer and the `basicStateReducer` dispatcher edges.

`useReducer` stays on its own row. LLP 0010 still owns ordered replay.

## Behaviour

<a id="b1"></a>
### B1: Bail out before render when the lane is clear

On a passive effect, a layout effect, and a discrete event, the three
sites share one non-render path. The traces still run all three. When
`fiber.lanes` and the alternate's lanes are clear, `dispatchSetStateInternal`
applies `basicStateReducer` to `lastRenderedState` and compares the result
with `Object.is`. An equal result takes
`enqueueConcurrentHookUpdateAndEagerlyBailout` and schedules no render.
No host frame is published.

`Object.is(NaN, NaN)` is true, so NaN to NaN bails out.
`Object.is(-0, 0)` is false, so a change of sign renders and publishes.
`Object.is(0, 0)` and `Object.is(-0, -0)` bail out. A function updater
that returns an `Object.is`-equal value bails out. An updater that returns
a different number renders and publishes.

The `renderPhase` action in `tree/l0/update-queue/UpdateQueue.tla` appends
a new `append` request on every call. That action is the state-changing
render-phase adjustment from LLP 0010 B1. It does not apply `Object.is`,
so it does not answer this bailout.

TLA tree/l0/hook-dispatch/UseStateBailout.tla#ClearLaneBailout

TLA tree/l0/hook-dispatch/UseStateBailout.tla#ValuePreserved

<a id="b2"></a>
### B2: Enter render when a lane or a queued update is already present

Two observations close the eager gate.

A committed change can leave a lane on the alternate. The next
`Object.is`-equal `setState` does not take the eager return. The component
renders once and publishes no frame, because the stored state is unchanged.
An unequal offer in that window renders and publishes.

A queued unequal update in the same turn sets `fiber.lanes` before the
probed call, so the probed call also skips the eager return. The render
folds the sentinel first and the probed offer second. The host frame is
published when that fold is not `Object.is` to the committed state.
Setting `9` and then `1` on a hook whose committed state is `1` renders
and publishes nothing. Setting `9` and then an identity updater stores `9`
and publishes. NaN, `0`, and `-0` follow the same fold.

Passive, layout, and discrete agree on this gate. The render-phase path
is B3.

TLA tree/l0/hook-dispatch/UseStateBailout.tla#PendingWork

<a id="b3"></a>
### B3: Restart a render-phase setState without the eager path

`isRenderPhaseUpdate` is checked before the lane test. A `setState` during
render of the same component enqueues a render-phase update and sets the
restart flag. The eager `Object.is` return does not run. The component
function runs once more in that render, including when the offered value
is `Object.is`-equal. The commit already in progress still publishes one
host frame. An equal offer does not add a second frame. An unequal offer
is included in that same frame. Two render-phase updates in that render,
a sentinel and then the probe, fold in the restart in submission order.

This is why `renderPhase` in the queue model cannot be read as an equal
`setState`. That action always appends a fresh id. It has no equal offer,
no restart count, and no eager bailout.

TLA tree/l0/hook-dispatch/UseStateBailout.tla#RenderPhase

<a id="b4"></a>
### B4: Run the initializer once and reduce with basicStateReducer

`mountState` stores a non-function initial value as the state. A function
initial value is called, and the result is stored. The update path is
`updateState`, which does not call that function again. Storing a function
takes the lazy form `useState(() => fn)`: that wrapper runs once and the
stored state is `fn`. Passing the function itself calls it and stores the
return value.

`basicStateReducer` returns a non-function action unchanged and calls a
function action with the current state. The dispatch identity from mount
is the same function after an update. Both builds store the first argument
and leave the second callback uncalled. The replay requires exactly one
second-argument warning in development and none in production.
The pin and React 19.3.1 agree in each mode.

An updater that calls a hook fails the following render in development
and production, on the pin and on React 19.3.1. Development also warns.
The last published state stays zero. The replay records the value in layout
and requires exactly one missing-queue error, minified as 311 in production.

Development Strict Mode calls the component body twice. The first
invocation calls the lazy initializer twice. The second reuses the
stored state without calling the initializer. Production Strict Mode
calls both once. The replay checks the order of body entry, initializer
calls and body return. LLP 0024 B1 models the double body invocation.
Outside Strict Mode the initializer runs once per mount.

TLA tree/l0/hook-dispatch/UseStateBailout.tla#MountEdges

## Sources

- COMMENTED B1, `Source packages/shared/objectIs.js:14@bd1b10d8245d`.
- COMMENTED B1 and B2, `Source packages/react-reconciler/src/ReactFiberHooks.js:1294@bd1b10d8245d`.
- COMMENTED B1 and B2, `Source packages/react-reconciler/src/ReactFiberHooks.js:3762@bd1b10d8245d`.
- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:3782@bd1b10d8245d`.
- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberConcurrentUpdates.js:168@bd1b10d8245d`.
- COMMENTED B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:3951@bd1b10d8245d`.
- COMMENTED B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:3959@bd1b10d8245d`.
- COMMENTED B4, `Source packages/react-reconciler/src/ReactFiberHooks.js:1981@bd1b10d8245d`.
- COMMENTED B4, `Source packages/react-reconciler/src/ReactFiberHooks.js:2009@bd1b10d8245d`.
- COMMENTED B4, `Source packages/react-reconciler/src/ReactFiberHooks.js:2023@bd1b10d8245d`.
- TESTED B1 and B2, `Test ReactHooks-test.internal.js "bails out in the render phase if all of the state is the same"`.
- TESTED B1, `Test ReactHooks-test.internal.js "bails out multiple times in a row without entering render phase"`.
- DERIVED B4 Strict Mode body count from LLP 0024 B1.

## Invariants

INV-OBJECTIS An `Object.is`-equal offer leaves the state it was applied to. A queued sentinel is a different input, so an identity updater stores the sentinel. TLA tree/l0/hook-dispatch/UseStateBailout.tla#ValuePreserved

## Model

Profiles are hand-written. They are not generated from `updateQueue.ts`.
Values are identity tokens: `NaN` is one token, and `pos0` and `neg0` are
distinct. `EagerImpl` is the clear-lane non-render comparison.
`EnteredImpl` and `PublishedImpl` are the render and host-frame decisions.
`StoredImpl` folds a queued sentinel `"nine"` before the offer.
The oracle for each property is the class set, not `ObjectIs`, so a mutant
of `ObjectIs` is visible.

The primary `Focus = "all"` has every non-render site crossed with `none`,
`queued`, and `lane`, and the render site crossed with `none` and `queued`,
plus the eight mount names. The alternate `Focus = "edge"` keeps one cell
for each decision, including signed zero, NaN, a lane, a queued updater,
layout, render-phase, and the lazy initializer.

One step from the initial state reaches each cell. Stutter remains allowed.
`CHECK_DEADLOCK` is false because the budget is one step.

## Rulings

R-168 records the checked bounds. The pin and React 19.3.1 agree on every
cell in development and production. Development warnings and the Strict
Mode initializer count differ from production on both builds; the stored
value does not.

## Verification and completion

Run `react-tla check --only UseStateBailout --only UseStateBailout.alt`.
The primary allows one probe over the full alphabet.
The alternate allows one probe over the eight edge cells.

`UseStateBailout.cfg`: 119 generated, 119 distinct states.
`UseStateBailout.alt.cfg`: 9 generated, 9 distinct states.

`node tree/l0/hook-dispatch/conformance.mjs main development` and the same
command for `main production`, `release development`, and `release production`
each check 110 dispatch cells. The release build has no eager counter.
A clear-lane equal cell is accepted there only when the component does not
render. The pin's instrumented bundle counts the eager return.

<!-- Ruling records -->

## R-168

Bounded useState bailout under Object.is equality. The primary checks one
step over 110 dispatch cells and 8 mount cells. The alternate checks 8
edge cells. Everystate exhausted 119 and 9 distinct states. Seven mutants
were rejected: flipped bailout, flipped bailout on the edge, signed zero
collapsed, NaN treated as unequal, render-phase forced onto the eager
path, pending lanes ignored, and the lazy initializer skipped.
The 110 cells and the mount edges agree on the pin and on React 19.3.1
in development and production. No release divergence was observed.
Development warns on a second `setState` callback and invokes the Strict
Mode initializer twice during the first body call. Production omits the
warning and calls the initializer once. Both builds store the same value.
