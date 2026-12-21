# Compiler memo-cache runtime

**Type:** Explainer
**Status:** Active
**Systems:** React Compiler runtime cache at the pin

## Intent and status

The `c` entry uses a component's render-local call positions. The
profile uses fixed-width rows of two slots and a compiler-provided
input/result pair for each modeled write.

## Behaviour

### B1: Read the row for the current call position

`Begin` resets the row index and records the current rows as `atStart`.
`Read` visits the next position and reports its contents before writing
a pair. `RowsByCallPosition` compares the last reported row with the
corresponding start row and checks that later rows still equal their
start rows. In React a newly allocated row starts with memo-cache
sentinels, represented by `<<0, 0>>` here.

TLA tree/l0/compiler-cache/CompilerCache.tla#RowsByCallPosition

### B2: Select the cache sharing policy by build

`CachePolicy` compares current and draft while an attempt is started.
With ordinary OSS copy-on-write, current equals `atStart` until commit.
With sharing and a prior mount, current equals draft even during the
attempt. `Discard` preserves current in both cases, so a later attempt
starts with committed rows under copy-on-write and can see speculative
writes under sharing. The sharing policy has no current row to reuse
before an initial commit.

TLA tree/l0/compiler-cache/CompilerCache.tla#CachePolicy

### B3: Keep inputs and results paired

`PairedWrites` requires every draft row to have result equal to ten
times its input, including the empty row's numeric sentinel projection.
`Read` constructs a complete pair in one action. React supplies the
row and relies on generated code to keep the pair coherent.

TLA tree/l0/compiler-cache/CompilerCache.tla#PairedWrites

### B4: Use a caller-supplied row count

The fixed caller initializes two rows with copy-on-write independent of
the explorer configuration. It reads and discards a draft, then reads
and commits a later draft. `CallerProgress` checks next-step
enabledness through position 6. `CallerCache` checks a sentinel row
at position 5 and final pairs `<<2, 20>>` and `<<3, 30>>` at position 7.

The caller checks both rows, the draft and the copy policy at every
step. Since the first attempt never mounts, changing the sharing policy
would leave the final pairs unchanged. The caller must still exercise
copy-on-write and discard the first draft.
The cursor advances once per call and stops at the last position.

TLA tree/l0/compiler-cache/CompilerCacheCaller.tla#CallerProgress
TLA tree/l0/compiler-cache/CompilerCacheCaller.tla#CallerCache

## Sources

- COMMENTED B1–B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:1169@f732f2ad70f3`, including the atomic-write rationale for the alternate flag.
- TESTED B2, `Test packages/react-reconciler/src/__tests__/useMemoCache-test.js "reuses computations from suspended/interrupted render attempts during an update"`.
- DERIVED B4 from the imported actions.

## Invariants

The row and pair invariants hold during partial visits as well as at
commit and discard. The cache-policy comparison is guarded by the
started phase.

## Model

The primary can begin, read two rows, discard, then begin again and
read the previous current rows. The alternate can read a row before
mount while current stays empty. To exercise mounted sharing with only
one input value, commit an initial attempt that leaves a row empty,
then read that row in the second attempt. The resulting write changes
both draft and current. This branch uses the model's admitted partial
row visits.

The specs admit stuttering without fairness. The cache relation
can support a library proof that assumes a fixed call order and
complete input/result writes on a miss. The model writes on every
`Read` and equates results by a pure arithmetic function. A rewrite
that changes when computations run, the inputs they depend on, or
the identity of their results needs its own equivalence argument.

## Rulings

[R-143](0322-compiler-cache.explainer.md#r-143) records 166 primary states
(two attempts, two rows and inputs 1 and 2 under copy-on-write), 53
alternate states (two attempts, three rows and input 1 under sharing)
and eight caller states. Sharing is source and model evidence here.
Dynamic row sizes and hot reload are outside the profiles.
[LLP 0440](0440-plugin-entry.explainer.md#b3) adds generated calls
and [LLP 0441](0441-compiler-helpers.explainer.md#b1) checks the
compatibility package and its fallback.

## Verification and completion

```sh
react-tla check --only CompilerCache --only CompilerCache.alt --only CompilerCacheCaller
NODE_ENV=development node kit/replay/core-api.mjs compiler-cache main development mutation
```

The selectors include nine model mutants for wrong row, policy,
pair and caller behavior. With the
[pinned build](0485-reading-evidence.guide.md#build-provenance), repeat for `main` and
`release`, `development` and `production` (matching `NODE_ENV`),
and `mutation` and `persistence`. The fixture drives the real
`react/compiler-runtime` dispatcher, samples two rows on the mount,
a suspended attempt and its sync replacement, and checks published
host results 30, 30 and 40. The replay rejects a replacement that reads
the suspended attempt's speculative first row. That fixed replay has
three attempts and drives the actions directly with zero explorer
budget. The acceptance trace must advance from position zero through
all twelve actions, including the final commit.

<!-- Ruling records -->

## R-143

correspondence, finite verification. COMPILER CACHE. Everystate exhausted 166 primary,
53 alternate and 8 zero-budget caller states. The primary permits
two attempts with two rows of width two and two input values under
the copy-on-write policy. The alternate uses three rows and one
input value under the source's shared-cache flag. Sharing starts only
after a mount commits, since the initial render has no published rows.
Nine mutants were rejected. The observable copy-on-write word replays in all eight
pin/release, mode and host variants through the actual
`react/compiler-runtime` dispatcher. It checks that replacing a
suspended attempt starts from committed rows. The shared flag is
source/model evidence only. The ABI assumes a constant size per
call position and compiler-provided paired writes. Dynamic sizes
and hot reload are outside these profiles.
