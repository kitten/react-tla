# Context Object.is value

**Type:** Explainer
**Status:** Active
**Systems:** React client context
**Date:** 2026-12-17

## Intent and status

Say what one consumer does when its provider renders again with a value
`Object.is` to the value already provided, and when the value is not.
NaN compares equal to itself. `-0` and `0` do not.

LLP 0018 B2 already says equality is `Object.is` for the values `0`,
`1`, and `2`. This leaf adds NaN and signed zero. It does not add a
fiber. [Q34](0003-sources-and-rulings.explainer.md#q34) still bounds the
context tree at three fibers. [Q35](0003-sources-and-rulings.explainer.md#q35)
still sends the consumer-skip to render and does not decide NaN or
signed zero. The context object shape and the legacy Consumer stay open.

## Behaviour

<a id="b1"></a>
### B1: An Object.is value does not run the consumer

A provider render whose value is `Object.is` to the committed value
does not run the consumer and does not publish a host frame. NaN to
NaN is that case. `0` to `0` and `-0` to `-0` are that case. The value
the consumer would read stays that value.

TLA tree/l0/context/ContextObjectIs.tla#UnchangedConsumer

<a id="b2"></a>
### B2: A different Object.is value runs the consumer

A provider render whose value is not `Object.is` to the committed value
runs the consumer, the consumer reads the new value, and a host frame
is published. `-0` to `0`, and `0` to `-0`, are that case. NaN to a
number is that case.

TLA tree/l0/context/ContextObjectIs.tla#ChangedConsumer

TLA tree/l0/context/ContextObjectIs.tla#ValueRead

## Sources

- COMMENTED B1 and B2, `Source packages/react-reconciler/src/ReactFiberNewContext.js:434@bd1b10d8245d`.
- COMMENTED B1 and B2, `Source packages/react-reconciler/src/ReactFiberNewContext.js:519@bd1b10d8245d`.
- COMMENTED B1, `Source packages/shared/objectIs.js:14@bd1b10d8245d`.
- DERIVED B1 from LLP 0018 B2.

## Invariants

INV-OBJECTIS The value read after the offer is the offered value. An equal offer is the same token as the base, so the consumer is not run. An unequal offer, including a change of sign, is the token the consumer reads. TLA tree/l0/context/ContextObjectIs.tla#ValueRead

## Model

Profiles are hand-written. One provider and one consumer. Values are
identity tokens. `RanImpl` is whether the consumer runs. `ReadingImpl`
is the value read. The oracle is the class set, not `ObjectIs`.

The primary probes the eight value classes. The alternate keeps NaN,
both signs, and `0` to `0`.

One step from the initial state reaches each cell. Stutter remains
allowed. `CHECK_DEADLOCK` is false because the budget is one step.

## Rulings

R-172 records the checked bounds. The pin and React 19.3.1 agree on every
cell in development and production.

## Verification and completion

Run `pnpm check --only ContextObjectIs --only ContextObjectIs.alt`.

`ContextObjectIs.cfg`: 9 generated, 9 distinct states.
`ContextObjectIs.alt.cfg`: 5 generated, 5 distinct states.

`node tree/l0/hook-dispatch/equality-conformance.mjs context main development`
and the same command for `main production`, `release development`, and
`release production` each check 8 provider offers.

<!-- Ruling records -->

## R-172

Plan context equality, Q69. OBJECT.IS VALUE. The primary checks one step
over 8 offers. The alternate checks 4 edge offers. Everystate exhausted 9
and 5 distinct states. Five mutants were rejected: an equal value still
running the consumer, the same run on the edge, signed zero collapsed,
NaN treated as unequal, and a changed value keeping the base. The 8 offers
agree on the pin and on React 19.3.1 in development and production. No
release divergence was observed. Q34 and Q35 are unchanged.
