# Children.map replacement paths

**Type:** Explainer
**Status:** Active
**Systems:** React.Children.map on the client

## Intent and status

Reuse the traversal from LLP 0315 and observe one callback result as
a replacement element, an array of replacements, or an omitted result.

## Behaviour

### B1: Compose mapped keys with the original path

Returning an element with the same explicit key preserves the
source path. A different explicit mapped key prefixes the source path.
For a returned array of the checked keyed elements and a null slot,
the source path prefixes each retained element's relative path.
Returning null produces an empty output array for the non-null input.

TLA tree/l0/children-traversal/ChildrenMapping.tla#ReplacementPaths

### B2: Accept caller-supplied paths

The fixed caller invokes `Probe` for the changed key and then the
returned array, with zero budget and an empty case alphabet.
`CallerProgress` checks enabledness at positions 0 and 1.
`CallerPaths` checks the length and replacement prefix at position 1
and the length and second entry's source path at position 2.

TLA tree/l0/children-traversal/ChildrenMappingCaller.tla#CallerProgress
TLA tree/l0/children-traversal/ChildrenMappingCaller.tla#CallerPaths

## Sources

- COMMENTED B1, `Source packages/react/src/ReactChildren.js:202@f732f2ad70f3`.
- TESTED B1, `Test packages/react/src/__tests__/ReactChildren-test.js "should retain key across two mappings"`.
- DERIVED B2 from the imported actions.

## Invariants

`ReplacementPaths` compares the whole sequence against `Expected`
whenever `chosen # "none"`. Every listed case can be chosen in the
first step. The caller reaches positions 1 and 2 in order without
changing the budget. Stuttering is legal in either specification
and there is no fairness clause.

## Model

`Probe` uses the first `Visit` entry and passes `Original.key` to
`MappedEntry`. Every admitted input has exactly one source occurrence
and the original key is always `k`. `MappedEntry` uses `ToArray` to
drop the null slot and preserve the relative paths. For a scalar
element replacement, the explicit prefix is empty when its key equals
`Original.key`. The nested source in `group` contributes the two
segments `<<0, "k">>` to both output entries.

## Rulings

R-146 records the finite profiles. The contract gives a library a
key-provenance check on a single occurrence. A general model needs
to iterate all source occurrences, relate each callback to its own
original key, and derive the serialized escaping and concatenation
rules. Iterable, lazy, thenable, mixed scalar outputs and multiple
source occurrences remain open. Equal projected keys alone leave
map fusion, repeated mapping equivalence, element field preservation
and state continuity of rewritten trees open.

## Verification and completion

Run `pnpm check --only ChildrenMapping --only ChildrenMapping.alt --only ChildrenMappingCaller`.
The primary allows two probes over `same`, `changed`, `group` and
`omitted`. The alternate allows one probe over `group` and `omitted`.

From a workspace set up by LLP 0001, compare `react.sha` with
`.react/built.sha` and the React checkout HEAD for the main replay, then run
`NODE_ENV=development pnpm exec node kit/replay/core-api.mjs children main development mutation`.
Repeat with `source` set to `release` and replace both occurrences of
`development` with `production` for production runs. The gate runs the
same React.Children operations for the persistence host setting.
The combined fixture checks callback count, index and input identity
and compares each emitted key's projection to the result of `Probe`.
A dropped replacement prefix disables the transition. The decoder
rejects malformed keys outside its simple fixture grammar.

The source citation is at React `f732f2ad70f3`. For the R-146
historical main replay, use react-tla archive
`9637fcccd3b7f5898644af5338f4bc4d245b8778`, run
`pnpm install --frozen-lockfile` and `pnpm build:react` there, then
run the same fixture against that archive's `react.sha`. In the
current checkout, build the SHA from `react.sha` and use the same
command. LLP 0315 shares this archive and replay.

<!-- Ruling records -->

## R-146

Plan 14a, Q69. CHILDREN MAPPED KEY PATHS. Everystate exhausted
9 primary, 3 alternate and 3 zero-budget caller states. The
primary admits two observations over four mapper profiles and
the alternate one observation over two profiles. The caller
provides a changed-key case and the returned-array case. Four
mutants were rejected. All four shapes replay on the pinned and
published React exports in both modes. The scope is one source
occurrence per callback word and the simple fixture key alphabet.
The remaining iterable, lazy, thenable, and general escaping cases
carry no cutoff or correspondence claim in this ruling.
