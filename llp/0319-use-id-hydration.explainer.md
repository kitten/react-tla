# useId across server output and hydration

**Type:** Explainer
**Status:** Active
**Systems:** React DOM client and Fizz Node at the pin

## Intent and status

The profile observes ID equality and distinctness for a matching tree,
hook order and root prefix. Keep those inputs fixed when relating a Fizz
render to a DOM hydration.

## Behaviour

### B1: Match IDs used by server output and hydration

`HydrationMatch` compares two sequences in the same `Observe` step.
Their constructors use the same family, prefix, opaque tree path and
hook occurrence. In the replay, DOM layout observes the hydrated hook
IDs and compares them with the server-emitted attributes. An independent
assertion checks that hydration retains the original host nodes.

TLA tree/l4/use-id/UseId.tla#HydrationMatch

### B2: Retain an ID during an ordinary update

A retained hook returns its memoized ID. `StableOnUpdate` compares
`hydrated` with `updated`, which `Observe` copies in the same step.
The fixture also performs a real update, checks the new surrounding text
and compares its layout-observed IDs with the hydration IDs.

TLA tree/l4/use-id/UseId.tla#StableOnUpdate

### B3: Keep the scoped IDs distinct

`ScopedTokens` checks distinctness within each server and client word,
the supplied prefix on every token, and disjointness of the two sets.
The explorer requires distinct input path/occurrence pairs. The fresh
client sequence uses its own family and observation-local serials.
The equality projection has no cross-observation or cross-root
uniqueness claim, and does not check the string encoder.

TLA tree/l4/use-id/UseId.tla#ScopedTokens

### B4: Allow a caller to provide paths and prefix

`CallerProgress` is enabled before the fixed observation at zero
exploration budget. `CallerUsesOwnPaths` then checks prefix `caller`
and a two-element, unequal ID sequence produced for the two hook
occurrences at one position.

TLA tree/l4/use-id/UseIdCaller.tla#CallerProgress
TLA tree/l4/use-id/UseIdCaller.tla#CallerUsesOwnPaths

## Sources

- COMMENTED B1–B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:3511@f732f2ad70f3` and `Source packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js:1159@f732f2ad70f3`.
- DERIVED B4 from the imported observation.

## Invariants

The invariants compare the token sequences within an observation.
Matching-tree hydration and visibility also use the contract in
[LLP 0080](0080-fizz-hydration.explainer.md).

## Model

In either profile, `Observe` can take the pairs `("left", 0)` and
`("left", 1)`, producing nonempty server, hydration, update and client
words. The primary also reaches two siblings with `("left", 0)` and
`("right", 0)`. Tuple equality gives the matching and prefix properties.
Injectivity over each distinct input word and the different family
tags give distinctness and separation.

The state specs admit stuttering without fairness. They check a
constructor and action contract for a caller supplying its own path word.
A library linking DOM IDs can use the matching-input premise. A
correspondence from arbitrary library trees to React's tree context and
a proof about React's complete encoding would be needed for a general
rewrite or uniqueness guarantee.

## Rulings

[R-140](0319-use-id-hydration.explainer.md#r-140) records 37 primary states (two
observations, prefixes `a` and `b`, three available pairs) and five
alternate states (one observation, prefix `another`, two available
pairs), with one or two pairs per observation. The caller has two
states. Different trees and large tree-path encodings are outside
the bound. [LLP 0433](0433-id-dispatch.explainer.md#b1) checks
custom roots, Flight and inspection.

## Verification and completion

```sh
pnpm check --only UseId --only UseId.alt --only UseIdCaller
NODE_ENV=development node kit/replay/core-api.mjs use-id main development mutation
```

The selectors include six model mutants for family, prefix and occurrence
changes, update instability and caller faults. With the
[project setup](0001-project-setup.guide.md), replay Fizz Node into DOM
in `main` and `release`, `development` and `production` (matching
`NODE_ENV`), using `mutation`. The two cases cover local occurrences and
siblings, each followed by an ordinary update and a separate client mount
with prefix `scope`. The replay checks five equality, prefix and
separation flags and rejects a deliberately mismatching hydration flag.

<!-- Ruling records -->

## R-140

correspondence, finite verification. USEID HYDRATION. Everystate exhausted 37 primary,
5 alternate and 2 zero-budget caller states. Explore up to two
distinct path/occurrence pairs per observation, drawn from three
pairs and two prefixes in the primary, or two pairs and one prefix
in the alternate. The caller independently provides one prefix and
one path with two hook occurrences. Six mutants were rejected.
Two profiles replay Fizz Node output into DOM hydration and a fresh
client root at the pin and React 19.3.1 in both modes. The initial
runtime projection held the update's mutable layout log by reference.
Later client layout callbacks then appeared in the update log.
The harness now snapshots the update before mounting the client root.
The checked equality families do not give a cutoff for IDs in
differing trees, the full path encoding, or other dispatchers.
