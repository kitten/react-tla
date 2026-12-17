# useReducer Object.is dispatch

**Type:** Explainer
**Status:** Active
**Systems:** React client useReducer
**Date:** 2026-12-17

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
the component function. An `Object.is`-equal result publishes no host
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
action. The render publishes when that fold is not `Object.is` to the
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
### B4: Run the initializer once and keep the dispatch identity

`mountReducer` stores `initialArg` when no init function is passed. A
function `initialArg` is stored and is not called. An init function is
called with `initialArg`, and the result is stored. An update does not
call that function again. The dispatch identity from mount is the same
function after an update.

A second callback argument is not the action. Development warns;
production stores the first argument and does not warn. The pin and
React 19.3.1 agree in each mode.

A reducer that calls a hook fails the following render in development
and production, on the pin and on React 19.3.1.

Development Strict Mode calls the component body twice and the init
function once per body call. Production Strict Mode does not add a
call. That double body is LLP 0024 B1. This leaf does not remodel it.
Outside Strict Mode the initializer runs once per mount.

TLA tree/l0/hook-dispatch/UseReducerBailout.tla#MountEdges

## Sources

- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:3689@bd1b10d8245d`.
- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:3782@bd1b10d8245d`.
- COMMENTED B1, `Source packages/shared/objectIs.js:14@bd1b10d8245d`.
- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:1578@bd1b10d8245d`.
- COMMENTED B4, `Source packages/react-reconciler/src/ReactFiberHooks.js:1299@bd1b10d8245d`.
- DERIVED B4 Strict Mode body count from LLP 0024 B1.

## Invariants

INV-OBJECTIS An `Object.is`-equal reducer result leaves the state it was applied to. A queued sentinel is a different input, so an identity reducer stores the sentinel. TLA tree/l0/hook-dispatch/UseReducerBailout.tla#ValuePreserved

## Model

Profiles are hand-written. Values are identity tokens: `NaN` is one
token, and `pos0` and `neg0` are distinct. `EagerImpl` is false on every
cell. `EnteredImpl` is true for every dispatch. `PublishedImpl` is the
host-frame decision. `StoredImpl` folds a queued sentinel `"nine"` before
the offer. The oracle for each property is the class set, not `ObjectIs`.

The primary `Focus = "all"` has every non-render site crossed with
`none`, `queued`, and `lane`, and the render site crossed with `none`
and `queued`, plus the eight mount names. The alternate `Focus = "edge"`
keeps one cell for each decision.

One step from the initial state reaches each cell. Stutter remains
allowed. `CHECK_DEADLOCK` is false because the budget is one step.

## Rulings

R-169 records the checked bounds. The pin and React 19.3.1 agree on every
cell in development and production. Development warnings and the Strict
Mode initializer count differ from production on both builds; the stored
value does not.

## Verification and completion

Run `pnpm check --only UseReducerBailout --only UseReducerBailout.alt`.
The primary allows one probe over the full alphabet.
The alternate allows one probe over the eight edge cells.

`UseReducerBailout.cfg`: 119 generated, 119 distinct states.
`UseReducerBailout.alt.cfg`: 9 generated, 9 distinct states.

`node tree/l0/hook-dispatch/equality-conformance.mjs reducer main development`
and the same command for `main production`, `release development`, and
`release production` each check 110 dispatch cells. The mount edges agree
on the pin and on React 19.3.1 in both modes.

<!-- Ruling records -->

## R-169

Plan useReducer dispatch, Q69. OBJECT.IS DISPATCH. The primary checks one
step over 110 dispatch cells and 8 mount cells. The alternate checks 8
edge cells. Everystate exhausted 119 and 9 distinct states. Seven mutants
were rejected: an eager return added, the same eager return on the edge,
signed zero collapsed, NaN treated as unequal, the render-phase frame
dropped, a pending lane skipping publication, and the initializer skipped.
The 110 cells and the mount edges agree on the pin and on React 19.3.1
in development and production. No release divergence was observed.
Development warns on a second dispatch callback and calls a Strict Mode
initializer once per body call. Production does not. The stored value is
the same on both builds. A function `initialArg` is stored and is not
called. A reducer that calls a hook fails the following render on both
builds.
