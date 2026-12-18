# useOptimistic Object.is passthrough

**Type:** Explainer
**Status:** Active
**Systems:** React client useOptimistic
**Date:** 2026-12-17

## Intent and status

Check the value shown when a mounted `useOptimistic` receives a new
passthrough. Compare consecutive values with `Object.is`. Repeated NaN
and either repeated sign of zero are equal. Changing the sign of zero
changes the value. A pending replacement can hide a change in the base.

The integer fold in `OptimisticRebase` stays on `{0, 1, 2}`. The
`experimental_useOptimistic` development warning is a different row.

## Behaviour

<a id="b1"></a>
### B1: Show the current passthrough when no action is pending

On each render without a pending action, the hook returns the current
passthrough. Repeating NaN leaves the shown value unchanged. Moving from
`-0` to `0` or back changes it. A parent can cause the component to
render again even when the passthrough is equal.

TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#Passthrough

TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#EqualPassthrough

<a id="b2"></a>
### B2: An identity action rebases onto the passthrough

An identity action returns the state it receives. While the action is
pending, applying it to the latest passthrough shows that passthrough,
including the new sign of zero. Repeating NaN keeps NaN. Completion
leaves the same value visible.

TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#IdentityRebase

<a id="b3"></a>
### B3: A replacement stays put across the passthrough

An action that replaces its input with `9` keeps `9` visible while
pending, including when the base changes sign. When the action finishes
and the optimistic update is removed, the latest passthrough becomes
visible. This also holds when the base stayed NaN.

TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#ReplacementRebase

<a id="b4"></a>
### B4: Publish the optimistic result and its removal with fixed props

Keep the mounted passthrough fixed and dispatch an action that returns
the offered value. When the result is `Object.is`-equal to the base,
neither applying the action nor completing it publishes a host frame.
This includes repeated NaN and either repeated sign of zero. A change
from `-0` to `0` publishes `0` while pending and restores `-0` in one
frame at completion. The reverse change publishes the opposite sequence.

TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#StableBaseFold

## Sources

- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:2086@bd1b10d8245d`.
- COMMENTED B2 and B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:2092@bd1b10d8245d`.
- COMMENTED B1, `Source packages/shared/objectIs.js:14@bd1b10d8245d`.
- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:1391@bd1b10d8245d`.
- COMMENTED B2–B4, `Source packages/react-reconciler/src/ReactFiberHooks.js:1615@bd1b10d8245d`.
- DERIVED B1–B3 from LLP 0021 B3.

## Invariants

INV-OBJECTIS Repeating the base under the same pending fold preserves the shown value. Completion shows that base. TLA tree/l0/hook-dispatch/OptimisticPassthrough.tla#EqualPassthrough

## Model

Each probe records the shown value before and after an offer, whether
those values differ under `Object.is`, and the value after completion.
`Fold` applies the pending action to each base. A change in the shown
value is independent of the number of renders or host frames.

For B1–B3 the fixture replaces the root element's props directly. It holds an
async Action open and drains only urgent microtasks before and after the
offer. The reducer must receive the old base first and the offered base
on replay, even for an equal offer. The trace reads the host at both
points and again after releasing the Action and draining all work.

For B4 the fixture never updates the root after mount. It records host
frames separately before and after releasing the Action. The primary
crosses `none`, `keep`, `replace`, and `stable` with the eight value
classes. The alternate includes repeated NaN and both changes of sign
with fixed props alongside the six original passthrough cases.

One step from the initial state reaches each cell. Stutter remains
allowed. `CHECK_DEADLOCK` is false because the budget is one step.

## Rulings

R-171 records the original bounds. R-175 corrects the rebase observation.
R-178 isolates the folded-state comparison from prop updates.

## Verification and completion

Run `pnpm check --only OptimisticPassthrough --only OptimisticPassthrough.alt`.

`OptimisticPassthrough.cfg`: 33 generated, 33 distinct states.
`OptimisticPassthrough.alt.cfg`: 10 generated, 10 distinct states.

`node tree/l0/hook-dispatch/equality-conformance.mjs optimistic main development`
and the same command for `main production`, `release development`, and
`release production` each check 24 passthrough cells and eight actions
with fixed props.

Run `pnpm exec vitest run tree/l0/hook-dispatch/equality-conformance.test.mjs -t 'equality trace optimistic|optimistic trace rejects'`
for both hosts and the pinned fault controls.

<!-- Ruling records -->

## R-171

Q69 checked bound. The original primary and alternate reached 25 and 7
distinct states. R-175 withdraws the inferred hook skip on equality.

## R-175

MODEL-CORRECTION. An equal update to the parent reducer could prevent the
child from receiving the offer. Directly offering repeated NaN reached
the hook on both builds. Also, flushing background work before the offer
could retire an identity action, leaving no action to rebase. Checking the
reducer inputs exposed that case. The revised schedule keeps the action
pending and rejects a pin control that reuses the previous base.

The corrected profiles reach 25 and 7 distinct states. Eight mutants
fail their named properties, including loss of a replacement on equality
and restoration of an obsolete base at completion. All 24 offers agree
on both React builds in both modes and on both hosts.

## R-178

MODEL-CORRECTION. Replacing the folded-state comparison with `===` on the pin
passed all 24 prop updates. New props could cause publication independently
of the fold, and reverting from `9` distinguished neither comparator.
With fixed props the fault publishes twice for repeated NaN and suppresses
the sign changes. A second control retains NaN equality and collapses
only signed zero. B4 rejects both controls.

The primary reaches 33 distinct states and the alternate reaches 10.
All 11 mutants fail their named properties, including loss of the
completion frame alone. All 32 cases agree on the pin and React 19.3.1
in development and production on mutation and persistence hosts.
