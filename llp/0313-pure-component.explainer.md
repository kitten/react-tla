# PureComponent shallow comparison

**Type:** Explainer
**Status:** Active
**Systems:** React PureComponent on client roots
**Date:** 2026-12-12

## Intent and status

PureComponent's default decision checks both props and state.
LLP 0312 covers how an update, force request or context change
uses that decision.

## Behaviour

### B1: Compare own enumerable string keys and value identity

The projected objects must have the same own enumerable string keys.
Values compare by Object.is. The model represents values by identity
classes, which distinguish equal-looking object copies and signed
zeros. Repeated NaN is one class. A shared object token compares
equal. Key iteration order does not alter the result.

TLA tree/l1/class-lifecycle/ClassShallow.tla#SameOwnKeysAndIdentity

### B2: Keep the comparison usable by a caller

A caller compares a pair that shares a reference and a pair that
contains a copy under zero exploration budget.

TLA tree/l1/class-lifecycle/ClassShallowCaller.tla#CallerProgress
TLA tree/l1/class-lifecycle/ClassShallowCaller.tla#CallerIdentity

## Sources

- COMMENTED B1, Source shared/shallowEqual.js:13@f732f2ad70f3 and Source shared/objectIs.js:14@f732f2ad70f3.
- COMMENTED B1, Source ReactFiberClassComponent.js:245@f732f2ad70f3.
- DERIVED B2 from the comparison's caller interface.

## Invariants

This leaf checks the comparison predicate. LLP 0312 checks the
instance and host observations that follow its decision.

## Model

`ClassComparison` supplies the shared predicate and lookup decision.
`ClassShallow` tests representative key and identity cases.
The representation projects own enumerable keys before comparison.
Custom update decisions and force handling are covered by LLP 0312.

## Rulings

R-132 records the finite comparison profiles.

## Verification and completion

Run both configuration profiles, the zero-budget caller and the
isolated mutants. Replay the public render decisions on both builds.
