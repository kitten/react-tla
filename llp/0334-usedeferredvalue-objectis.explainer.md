# useDeferredValue Object.is publication

**Type:** Explainer
**Status:** Active
**Systems:** React client useDeferredValue
**Date:** 2026-12-17

## Intent and status

Say what one mounted `useDeferredValue` publishes when the input is
`Object.is` to the value already shown, and when it is not. The cases
are the urgent publication and the background publication already
described in LLP 0021 B4. NaN compares equal to itself. `-0` and `0`
do not.

The integer track in `Transitions.tla` stays on `{0, 1, 2}`. This leaf
does not replace that track.

## Behaviour

<a id="b1"></a>
### B1: An urgent Object.is input does not schedule a background publication

When the hook renders with an input `Object.is` to the deferred value
already shown, it returns that value and does not schedule a later
publication. NaN to NaN is that case. `0` to `0` and `-0` to `-0` are
that case. An urgent input that is not `Object.is` to the shown value
keeps the previous value for that publication and a following
background publication shows the input. `-0` to `0`, and `0` to `-0`,
are that case.

TLA tree/l0/hook-dispatch/DeferredObjectIs.tla#UrgentPublication

TLA tree/l0/hook-dispatch/DeferredObjectIs.tla#EqualSkipsFollow

<a id="b2"></a>
### B2: A background publication shows the input

A render that is already the deferred work shows the input directly.
An equal input stays that value and does not add another publication.
An unequal input, including `-0` versus `0`, shows the new value in
that one publication and does not first keep the previous value.

TLA tree/l0/hook-dispatch/DeferredObjectIs.tla#BackgroundPublication

## Sources

- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:3168@bd1b10d8245d`.
- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:3188@bd1b10d8245d`.
- COMMENTED B2, `Source packages/react-reconciler/src/ReactFiberHooks.js:3206@bd1b10d8245d`.
- COMMENTED B1, `Source packages/shared/objectIs.js:14@bd1b10d8245d`.
- DERIVED B1 and B2 from LLP 0021 B4.

## Invariants

INV-OBJECTIS An `Object.is`-equal input does not schedule a distinct background value. The shown value stays the input. TLA tree/l0/hook-dispatch/DeferredObjectIs.tla#EqualSkipsFollow

## Model

Profiles are hand-written. Values are identity tokens. `ShownImpl` is
the value of the publication under test. `FollowImpl` is whether a
background publication is still owed. The oracle is the class set, not
`ObjectIs`.

The primary crosses urgent and background with the eight value classes.
The alternate keeps NaN and signed zero for each publication.

One step from the initial state reaches each cell. Stutter remains
allowed. `CHECK_DEADLOCK` is false because the budget is one step.

## Rulings

R-170 records the checked bounds. The pin and React 19.3.1 agree on every
cell in development and production.

## Verification and completion

Run `pnpm check --only DeferredObjectIs --only DeferredObjectIs.alt`.

`DeferredObjectIs.cfg`: 17 generated, 17 distinct states.
`DeferredObjectIs.alt.cfg`: 5 generated, 5 distinct states.

`node tree/l0/hook-dispatch/equality-conformance.mjs deferred main development`
and the same command for `main production`, `release development`, and
`release production` each check 16 publication cells.

<!-- Ruling records -->

## R-170

Plan useDeferredValue publication, Q69. OBJECT.IS INPUT. The primary
checks one step over 16 urgent and background cells. The alternate checks
4 edge cells. Everystate exhausted 17 and 5 distinct states. Five mutants
were rejected: the urgent follow-up flipped, the same flip on the edge,
signed zero collapsed, NaN treated as unequal, and a background
publication kept on the previous value. The 16 cells agree on the pin
and on React 19.3.1 in development and production. No release divergence
was observed.
