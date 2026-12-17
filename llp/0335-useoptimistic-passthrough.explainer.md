# useOptimistic Object.is passthrough

**Type:** Explainer
**Status:** Active
**Systems:** React client useOptimistic
**Date:** 2026-12-17

## Intent and status

Say what one mounted `useOptimistic` shows when the passthrough is
`Object.is` to the base already shown, and when it is not. The pending
folds are no action, an action that returns the state, and an action
that replaces the state. NaN compares equal to itself. `-0` and `0`
do not.

The integer fold in `OptimisticRebase` stays on `{0, 1, 2}`. The
`experimental_useOptimistic` development warning is a different row.

## Behaviour

<a id="b1"></a>
### B1: An equal passthrough does not run the hook again

With no pending action, a passthrough `Object.is` to the shown base
does not run the hook and does not publish. NaN to NaN, `0` to `0`,
and `-0` to `-0` are that case. A passthrough that is not `Object.is`
to the base runs the hook and shows the new passthrough. `-0` to `0`,
and `0` to `-0`, are that case.

TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#Passthrough

TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#EqualPassthrough

<a id="b2"></a>
### B2: An identity action rebases onto the passthrough

A pending action whose reducer returns its state shows the passthrough
after the rebase. An `Object.is`-equal passthrough leaves the shown
token and does not run the hook again. An unequal passthrough, including
a change of sign, runs the hook and shows the new passthrough.

TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#IdentityRebase

<a id="b3"></a>
### B3: A replacement stays put across the passthrough

A pending action whose reducer returns the action shows that action.
An `Object.is`-equal passthrough does not run the hook again, so the
replacement stays shown. An unequal passthrough runs the hook and the
fold still shows the replacement, not the new passthrough.

TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#ReplacementRebase

## Sources

- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:2086@bd1b10d8245d`.
- COMMENTED B2 and B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:2092@bd1b10d8245d`.
- COMMENTED B1, `Source packages/shared/objectIs.js:14@bd1b10d8245d`.
- DERIVED B1 from LLP 0021 B3.

## Invariants

INV-OBJECTIS An `Object.is`-equal passthrough does not run the hook. With no pending action, or with an identity action, the shown value stays the base. A pending replacement stays the replacement. TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#EqualPassthrough

## Model

Profiles are hand-written. Values are identity tokens. `RanImpl` is
whether the passthrough step runs the hook. `ShownImpl` is the value
after that step. The oracle is the class set, not `ObjectIs`.

The primary crosses `none`, `keep`, and `replace` with the eight value
classes. The alternate keeps NaN, signed zero, and both replacement
edges.

One step from the initial state reaches each cell. Stutter remains
allowed. `CHECK_DEADLOCK` is false because the budget is one step.

## Rulings

R-171 records the checked bounds. The pin and React 19.3.1 agree on every
cell in development and production.

## Verification and completion

Run `pnpm check --only OptimisticPassthrough --only OptimisticPassthrough.alt`.

`OptimisticPassthrough.cfg`: 25 generated, 25 distinct states.
`OptimisticPassthrough.alt.cfg`: 7 generated, 7 distinct states.

`node tree/l0/hook-dispatch/equality-conformance.mjs optimistic main development`
and the same command for `main production`, `release development`, and
`release production` each check 24 passthrough cells.

<!-- Ruling records -->

## R-171

Plan useOptimistic passthrough, Q69. OBJECT.IS PASSTHROUGH. The primary
checks one step over 24 cells. The alternate checks 6 edge cells.
Everystate exhausted 25 and 7 distinct states. Six mutants were rejected:
the hook forced to run on every passthrough, the same force on the edge,
signed zero collapsed, NaN treated as unequal, an identity rebase ignoring
the passthrough, and a replacement following the passthrough. The 24 cells
agree on the pin and on React 19.3.1 in development and production. No
release divergence was observed.
