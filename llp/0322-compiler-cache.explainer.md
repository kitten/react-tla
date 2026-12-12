# Compiler memo-cache runtime

**Type:** Explainer
**Status:** Active
**Systems:** React Compiler runtime cache at the pin

## Intent and status

The `c` entry uses a component's render-local sequence of cache
rows. This profile treats a compiler cache entry as an input/result
pair. It checks a constant row width of two and caller-selected numbers
of rows.

## Behaviour

### B1: Read the row for the current call position

Rows begin with the memo-cache sentinel. Each call reads a separate
row in the checked render word. A later render starts its row index
again at the first row.

TLA tree/l0/compiler-cache/CompilerCache.tla#RowsByCallPosition

### B2: Select the cache sharing policy by build

With ordinary OSS copy-on-write, an interrupted attempt does not
replace committed cache entries. A later attempt can still read the
previously committed rows. The alternate models the source's shared
policy with visibility of speculative writes after the component
has mounted, under the paired-write precondition. An initial attempt
has no committed rows to share.

TLA tree/l0/compiler-cache/CompilerCache.tla#CachePolicy

### B3: Keep inputs and results paired

The modeled compiler caller supplies a complete input/result pair
with each write. The cache relation checks that the result in each
modeled row belongs to its input.

TLA tree/l0/compiler-cache/CompilerCache.tla#PairedWrites

### B4: Use caller-supplied row counts

A fixed caller discards a draft and commits a later draft at zero
exploration budget.

TLA tree/l0/compiler-cache/CompilerCacheCaller.tla#CallerProgress
TLA tree/l0/compiler-cache/CompilerCacheCaller.tla#CallerCache

## Sources

- COMMENTED B1–B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:1169@f732f2ad70f3`.
- TESTED B2, `Test packages/react-reconciler/src/__tests__/useMemoCache-test.js "reuses computations from suspended/interrupted render attempts during an update"`.
- DERIVED B4 from the imported actions.

## Invariants

Rows retain the call-position discipline and the checked cache policy.

## Model

`CompilerCache` separates the current and prepared cache values.
The runtime observes cache rows through `react/compiler-runtime`
and checks the copy-on-write policy with an interrupted update.

## Rulings

R-143 records the finite profiles.

## Verification and completion

Check both configurations, the zero-budget caller and the mutants.
Replay initial rows, a suspended attempt, and its replacement on
the pin and release.
