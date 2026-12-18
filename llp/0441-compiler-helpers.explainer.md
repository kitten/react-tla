# Compiler compatibility, guards and mutation diagnostics

**Type:** Explainer
**Status:** Active
**Systems:** React Compiler compatibility runtime and read-only utility

## Intent and status

A library using the compiler runtime needs to know when slots survive,
which helpers require an older dispatcher shape and when mutations
become observable. These rules extend [LLP 0322](0322-compiler-cache.explainer.md).

## Behaviour

<a id="b1"></a>
### B1: Retain slots and reset their contents

When the React namespace supplies its compiler runtime, the compatibility
package delegates c directly. With that entry hidden at module load,
it uses useMemo to create an array tagged by the memo cache sentinel.
On the checked renderer, the fallback reuses its array during updates.
Native c supplies a different array with the prior slot value. Both
start empty, retain the first write, return to two empty slots after
reset, and allocate fresh empty storage after a key change.

TLA tree/l0/compiler-tools/CompilerHelpers.tla#CacheReuse

<a id="b2"></a>
### B2: Check the dispatcher shape before relying on a guard

The unmodified compatibility guard cannot enter its first frame on
either React target. In a separate legacy-shaped dispatcher control
a guard blocks useState, forwards useMemoCache, allows useState in
a nested expected-Hook frame and blocks it again after that frame.
Popping the outer guard restores the original dispatcher. A further
pop throws. The runtime's own make-read-only export throws its
unimplemented error. B4 uses the separate utility.

TLA tree/l0/compiler-tools/CompilerHelpers.tla#GuardStack

<a id="b3"></a>
### B3: Separate registered counters from retained cells

After mount the registry has one counter at zero. Each of two updates
increments the retained cell but the registry is empty after both
commits. Clearing the registry leaves the detached cell at two.

The structural check logs a changed field once for repeated identical
reports. A second-level change is reported and a third-level change
is ignored. A changed map value reports its lookup path.

TLA tree/l0/compiler-tools/CompilerHelpers.tla#RegistryLifetime

<a id="b4"></a>
### B4: Observe writes immediately and shape changes on the next pass

The separate read-only utility returns the original object. Writing
a tracked property logs the write and updates its backing value.
Reading a nested object installs the same tracking there. A delete,
a replaced descriptor and an added field are reported on the next
scan. The new field then reports assignment immediately. A current
field, a configured skipped class and a nonconfigurable property
produce no events in this word. The second render reads both updated
numbers.

TLA tree/l0/compiler-tools/CompilerHelpers.tla#MutationLog

## Sources

- OBSERVED B1, `Source compiler/packages/react-compiler-runtime/src/index.ts:23@bd1b10d8245d` and `Source compiler/packages/react-compiler-runtime/src/index.ts:186@bd1b10d8245d`.
- OBSERVED B2, `Source compiler/packages/react-compiler-runtime/src/index.ts:136@bd1b10d8245d` and `Source compiler/packages/react-compiler-runtime/src/index.ts:192@bd1b10d8245d`.
- OBSERVED B3, `Source compiler/packages/react-compiler-runtime/src/index.ts:228@bd1b10d8245d` and `Source compiler/packages/react-compiler-runtime/src/index.ts:252@bd1b10d8245d`.
- OBSERVED B4, `Source compiler/packages/make-read-only-util/src/makeReadOnly.ts:69@bd1b10d8245d` and `Source compiler/packages/make-read-only-util/src/makeReadOnly.ts:91@bd1b10d8245d`.

## Invariants

B1 checks slot values and array identity. B2 checks the guard sequence.
B3 checks registry size, saved counts and exact reported paths. B4
checks all six mutation records and the two committed value pairs.

## Model

CompilerHelpers selects native or fallback and runs mount, update,
reset, remount and diagnostics. Zero represents the sentinel. Writes
are positive. The compatibility bundle receives the tested React
namespace through its single import. B1's fallback hides one export.
B2's positive control uses a separate legacy slot, with no change to
React's dispatcher. The actual guard failure is asserted first.

## Rulings

[R-350](#r-350) bounds these profiles. [R-351](#r-351) and
[R-352](#r-352) record guard and counter failures.
[R-353](#r-353) records explicit exceptions and control limits.

## Verification and completion

After `pnpm build react` and `pnpm build compiler`, run
`pnpm check --only CompilerHelpers` and
`pnpm exec vitest run tree/l0/compiler-tools/compiler.test.mjs -t 'compiler helpers'`.

## R-350

Q69 checked bound under Q4. Twelve distinct states and four mutants.
Each development and production build of React
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1 accepts
both slot traces and rejects a missing mutation and a retained value
after reset. There is no general bound on edits or nested frames.

## R-351

REACT-BUG under Q4. The runtime advertises React 19 as a peer. It
selects the modern client internals, then reads the obsolete
ReactCurrentDispatcher.current. Pushing the first guard throws
TypeError before the guard can check any Hook on either build.

## R-352

REACT-BUG under Q4. The render counter effect cleans up on every
update, then registers only when its ref is null. Cleanup retains
the ref. The live component therefore disappears from the registry
after the first update. Clearing registered counters misses it.

## R-353

INTENDED under Q4. The guard explicitly rejects unexpected Hooks
and stack underflow in the legacy control. The runtime's own
read-only stub explicitly throws. The legacy controls check individual
entry assumptions and give no released React 17 or 18 conformance.
