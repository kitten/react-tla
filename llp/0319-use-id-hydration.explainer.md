# useId across server output and hydration

**Type:** Explainer
**Status:** Active
**Systems:** React DOM client and Fizz Node at the pin and 19.3.1

## Intent and status

The profile observes ID equality and distinctness for a matching tree,
hook order and root prefix. Keep those inputs fixed when relating a Fizz
render to a DOM hydration. [B5](#b5) isolates two cases in which the
DOM and the hooks disagree even though both nodes survive.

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

The single step must record both occurrences at the same left position
in server, hydration and update tokens. A second path can produce a
distinct ID without exercising the second hook. The client pair uses its
own family and serials. The zero budget stays unchanged and the caller
cannot offer another observation.

TLA tree/l4/use-id/UseIdCaller.tla#CallerProgress
TLA tree/l4/use-id/UseIdCaller.tla#CallerUsesOwnPaths

<a id="b5"></a>
### B5: Compare retained attributes and committed hook values separately

Supply the server and client prefix and ordered (tree path, local
occurrence) pairs independently. One root renders two spans with identical
initial tags and text. The server calls two hooks at one position with
prefix `scope`. Compare the emitted IDs with both layout reads and with
the attributes after hydration and after one text-only update.

| Client | Hook IDs at both commits | Development diagnostics | Production diagnostics |
| --- | --- | --- | --- |
| Same prefix and occurrences | Both equal the server IDs | 0 | 0 |
| Prefix `other` | Both differ from the corresponding server IDs | 1 | 0 |
| Two sibling paths with one hook each | Both differ from the corresponding server IDs | 1 | 0 |

On the pin and 19.3.1 both original nodes and attributes survived at both
commits. Each mismatch emitted one development console error about
unpatched attributes during hydration. Neither commit reported a
recoverable error in any case. Stable hook values and retained nodes
alone therefore cannot certify an ID association. An ID-dependent caller
must establish matching inputs and compare the two observations directly.

`UseIdHydration` checks these three pairs in both modes at the server,
layout and update steps. It compares opaque tokens only for these inputs.
There is no general implication from different inputs to different IDs.
Keep [structural recovery](0407-dom-entry.explainer.md#b4), Suspense,
replacement, multiple roots, arbitrary path encoding and
[other dispatchers](0433-id-dispatch.explainer.md#b1) separate.
Calling the hook inside an effect is outside the observation.

TLA tree/l4/use-id/UseIdHydration.tla#RetainedIds

## Sources

- COMMENTED B1–B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:3511@f732f2ad70f3` and `Source packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js:1159@f732f2ad70f3`.
- DERIVED B4 from the imported observation.

- OBSERVED B5 in [the two-span replay](../tree/l4/use-id/conformance.mjs) with
  `Source packages/react-reconciler/src/ReactFiberHooks.js:3584@bd1b10d8245d`.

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

Prefix comparison must move from `none` to `scope` in one step. Check
the actual server, hydration, update and client token tuples against the
fixture's ordered paths and hook occurrences. The single-component root
is named `left` in `UseId`. Two hooks on that path and two siblings can
give identical equality and distinctness results.

Hydration replay must visit `server`, `layout` and `update` in order,
so that the updated IDs cannot stand in for the first layout. Each state
preserves the supplied server and client words, prefixes and build mode.
Check the attribute and hook tokens, retained nodes and diagnostics at
their own phase. Both prefix and path mismatches can give two differing
hook IDs and one development warning.

From an install run the bounded profile and both real 19.3.1 modes.

```sh
react-tla check --only l4/use-id/UseIdHydration.cfg
for mode in development production; do
  NODE_ENV=$mode node -e "
    import('@0no-co/react-tla/tree/l4/use-id/conformance.mjs')
      .then(m => m.observeUseId({source: 'release', mode: process.env.NODE_ENV}))
      .then(rows => console.log(JSON.stringify(rows)))
  "
done
```

Read `encoded`, then each of `layout` and `update`. The `hooks`,
`attributes`, `retained`, `warnings` and `recoveries` fields distinguish
the ID source, node identities and cumulative diagnostics. The model has
18 states. Each of the three server and client pairs must admit the
full server snapshot in both builds. Two controls drop the production
starts or exclude the mismatches that warn in development. A third
keeps all six starts but also enters at layout with no server step.
The six other controls include falsely inferring agreement from
reuse, fabricating recovery, repeating the first ID, duplicating a
supplied occurrence, reporting a warning before hydration and skipping
layout. Deriving the expected ID from the same token constructor used
for both commits previously hid a duplicate second ID at all 18 states.
The independent check compares both positions with their supplied
prefix, path and occurrence at each phase. Replay rejects a replaced node and a mismatch
whose observed hooks are overwritten with server attributes. Each
process also checks the original matching siblings.

The matching-input profiles run independently of the pinned replay.

```sh
react-tla check --only UseId --only UseId.alt --only UseIdCaller
```

Source checkout only.

```sh
NODE_ENV=development pnpm exec node kit/replay/core-api.mjs use-id main development mutation
NODE_ENV=production pnpm exec node kit/replay/core-api.mjs use-id main production mutation
```

The selectors include eight model mutants for family, prefix and occurrence
changes, update instability and caller faults. With the
[pinned build](0485-reading-evidence.guide.md#build-provenance), replay Fizz Node into DOM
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
one path with two hook occurrences. Eight mutants were rejected.
Two profiles replay Fizz Node output into DOM hydration and a fresh
client root at the pin and React 19.3.1 in both modes. Snapshot the update's
mutable layout log before mounting the client root so later client layout
callbacks cannot appear in the update log.
The checked equality families do not give a cutoff for IDs in
differing trees, the full path encoding, or other dispatchers.
