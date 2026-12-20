# Memoization across attempts and changing inputs

**Type:** Explainer
**Status:** Active
**Systems:** React useMemo, useCallback, memo, StrictMode and refresh

## Intent and status

Extend [LLP 0317](0317-memoization.explainer.md) with cache lifetime,
factory invocation and comparator logs. The pair below consists of
the memoized object and callback, each compared by identity.

## Behaviour

<a id="b1"></a>
### B1: Compare only the common prefix on unequal lengths

In the checked builds changing [1] to [1,2] or back retains both
identities. Changing [1] to [2,3] replaces them. Development reports
a size change for each hook in all three cases. Changing omitted
dependencies to [] replaces both and reports the newly supplied
argument for each hook in development. Dropping [] replaces both
silently. Production gives the same reuse decisions without these
diagnostics. Keep dependency presence and length fixed in applications.

TLA tree/l3/memo-attempts/MemoAttempts.tla#DependencyChanges

<a id="b2"></a>
### B2: Retain the first StrictMode factory result

Mounting at dependency 1, repeating 1 and changing to 2 gives two
component calls per step in development StrictMode. The factory runs
twice on mount and twice on change. The first returned object in
each pair of calls survives. The two component calls at each step
see the same object and callback. Production renders once per step
and computes once per mount or change. In both modes the equal
update retains both identities.

TLA tree/l3/memo-attempts/MemoAttempts.tla#StrictReplay

<a id="b3"></a>
### B3: Keep the committed pair through discarded work

A mount that suspends after both hooks has no layout publication.
Retrying with unchanged empty dependencies creates a fresh pair
and publishes once. In a separate mounted tree, changing 1 to 2
and suspending computes a new pair without publishing it. Restoring
1 publishes the original pair without another factory call.

TLA tree/l3/memo-attempts/MemoAttempts.tla#AttemptLifetime

<a id="b4"></a>
### B4: Refresh a compatible function family

The development renderer accepts a family update through the
DevTools refresh callbacks. Replacing before with after keeps the
state initialized to before and replaces the memoized pair even
with empty dependencies. The production renderer omits both refresh
callbacks. A normal update of before there keeps the pair and state.

TLA tree/l3/memo-attempts/MemoAttempts.tla#HotRefresh

<a id="b5"></a>
### B5: Observe comparator calls around a bailout

Mount a at state zero. The comparator sees a and skip, returns true
and skips rendering. It next sees a and ref and again returns true.
The changed ref still causes a render. Comparing ref and change
returns false and renders change. Updating the child's own state
to one renders change again without calling the comparator.

TLA tree/l3/memo-attempts/MemoAttempts.tla#ComparatorEffects

## Sources

- OBSERVED B1–B4, `Source packages/react-reconciler/src/ReactFiberHooks.js:455@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberHooks.js:2991@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberHooks.js:3005@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:3024@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-reconciler/src/ReactFiberReconciler.js:892@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberHotReloading.js:177@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberHooks.js:523@bd1b10d8245d`.
- OBSERVED B5, `Source packages/react-reconciler/src/ReactFiberBeginWork.js:530@bd1b10d8245d`.

## Invariants

B1 checks both identities, computation count and ordered diagnostics.
B2 adds render counts and factory result selection. B3 checks the
attempted identities and layout count. B4 distinguishes invalidation
from remount by the retained state. B5 checks each comparison and
render in order.

## Model

`MemoAttempts` selects one of ten scenarios on a mutation renderer.
A pair observation reports object and callback equality with the
first render, total factory calls and the selected call number.
The primary checks development and the alternate production. The
refresh probe uses the renderer's injection hook for a single
family. The comparator records its own arguments. No claim extends
to repeated overlapping refreshes, arbitrary effects, further retries
or contextual equivalence of a memoization rewrite.

## Rulings

[R-321](#r-321) records the checked bound, [R-322](#r-322) the
invalid inputs and [R-323](#r-323) the mode differences.

## Verification and completion

Run `react-tla check --only MemoAttempts --only MemoAttempts.alt` and
`pnpm exec vitest run tree/l3/memo-attempts/conformance.test.mjs`.
The runs use development and production at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1.

## R-321

Checked bound. Each configuration exhausts 29 states.
Ten mutants fail. Forty traces pass and forty controls changing
reuse, state retention or comparator order fail. Two lengths expose
the shared prefix. One unsuccessful attempt on each side of first
publication distinguishes initial loss from committed retention.
No general cutoff is inferred.

## R-322

Evidence review UNDOCUMENTED. Equal common prefixes can survive invalid arity
changes despite the development warnings. Adding a list warns and
dropping it is silent. Both builds agree. B1 records the observed
result for diagnosis only. It supplies no premise for changing
dependency shape in a program transformation.

## R-323

Evidence review INTENDED. The development gates in the hook and renderer sources
account for double invocation, refresh support and diagnostic output.
Both modes preserve the first result of each computation and agree
on committed cache lifetime in the suspended examples.
