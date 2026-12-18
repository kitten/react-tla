# Context Object.is value

**Type:** Explainer
**Status:** Active
**Systems:** React client context
**Date:** 2026-12-17

## Intent and status

Say what one consumer does when its provider renders again with a value
`Object.is` to the value already provided, and when the value is not.
NaN compares equal to itself. `-0` and `0` do not.

LLP 0018 B2 defines revision by the value read. This leaf adds NaN
and signed zero to the checked values within the three-fiber limit of
[Q34](0003-sources-and-rulings.explainer.md#q34). Under
[Q35](0003-sources-and-rulings.explainer.md#q35), skipping a consumer
function belongs to render. Context object shape and the legacy Consumer
stay open.

## Behaviour

<a id="b1"></a>
### B1: An equal provider value preserves the reading

When the nearest provider repeats an `Object.is`-equal value, the
consumer's reading stays the same. NaN to NaN, `0` to `0` and `-0`
to `-0` leave the reading unrevised. A consumer that renders for
another reason still reads that value.

TLA tree/l0/context/ContextObjectIs.tla#UnchangedConsumer

<a id="b2"></a>
### B2: A changed provider value revises the reading

When the provider publishes a different value, the covered consumer
reads that new value. Changing from `-0` to `0` or from `0` to `-0`
revises the reading, as does changing from NaN to a number.

TLA tree/l0/context/ContextObjectIs.tla#ChangedConsumer

TLA tree/l0/context/ContextObjectIs.tla#ValueRead

## Sources

- COMMENTED B1 and B2, `Source packages/react-reconciler/src/ReactFiberNewContext.js:434@bd1b10d8245d`.
- COMMENTED B1 and B2, `Source packages/react-reconciler/src/ReactFiberNewContext.js:519@bd1b10d8245d`.
- COMMENTED B1, `Source packages/shared/objectIs.js:14@bd1b10d8245d`.
- DERIVED B1 from LLP 0018 B2.

## Invariants

INV-OBJECTIS After publication the reading equals the offered value, preserving the sign of zero. TLA tree/l0/context/ContextObjectIs.tla#ValueRead

## Model

One provider covers one consumer. `revised` records whether the reading
changed. The trace updates the provider directly and reuses the same
child element. It reads the host before and after every offer. In this
isolated fixture the consumer runs only on a change. The trace checks
that observation separately to detect spurious propagation of equal
values. The model makes no promise about invocation or host frame counts.

The primary probes the eight value classes. The alternate keeps NaN,
both signs, and `0` to `0`.

One step from the initial state reaches each cell. Stutter remains
allowed. `CHECK_DEADLOCK` is false because the budget is one step.

## Rulings

R-172 records the bounds. R-176 corrects the propagation fixture. The pin and React 19.3.1 agree on every
cell in development and production.

## Verification and completion

Run `pnpm check --only ContextObjectIs --only ContextObjectIs.alt`.

`ContextObjectIs.cfg`: 9 generated, 9 distinct states.
`ContextObjectIs.alt.cfg`: 5 generated, 5 distinct states.

`node tree/l0/hook-dispatch/equality-conformance.mjs context main development`
and the same command for `main production`, `release development`, and
`release production` each check 8 provider offers.

Run `pnpm exec vitest run tree/l0/hook-dispatch/equality-conformance.test.mjs -t 'equality trace context|context trace rejects'`
for both hosts and the pinned fault controls.

<!-- Ruling records -->

## R-172

Q69 checked bound. The original profiles reached 9 and 5 distinct
states. R-176 supersedes the consumer invocation claim.

## R-176

MODEL-CORRECTION. The parent reducer could absorb equal offers. A fresh child
could also read a changed value through ordinary reconciliation with
context propagation disabled. Both faults masked the provider comparison.
The stable child now exposes a missed change when both context comparisons
in the pin report equality. An independently rendered fresh child can run
on repeated NaN, consistent with Q35.

The corrected profiles reach 9 and 5 distinct states. Six mutants fail
their named properties, including a stale signed zero in `ValueRead`.
All eight offers agree on the pin and React 19.3.1 in both modes on
mutation and persistence hosts.
