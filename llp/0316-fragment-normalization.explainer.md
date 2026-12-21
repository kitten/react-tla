# Fragment normalization and child continuity

**Type:** Explainer
**Status:** Active
**Systems:** React client reconciliation

## Intent and status

Check which outer sibling description reaches the existing reconciliation
contract when one child is wrapped in a Fragment. The checked profile
has one keyed stateful child.

[LLP 0442 B4](0442-child-lifetime.explainer.md#b4) separately replays
ref-bearing and keyed descendants, mixed siblings and the explicit
empty-string key.

## Behaviour

### B1: Unwrap one unkeyed Fragment without a ref at the top

The top-level Fragment wrapper is transparent when its element key
is null and its ref prop is undefined. This step runs once at the
current reconciliation boundary. The inner wrapper of a nested
pair remains an outer sibling group. A keyed Fragment or one with a
defined ref prop also remains a group, including the explicit null ref
case in the source guard. The model uses a Boolean for this guard.

TLA tree/l0/fragment/FragmentNormalization.tla#OuterShape

### B2: Preserve the lifetime when the normalized description is retained

The plain child and the same child inside one transparent wrapper
preserve state. Adding another wrapper or introducing a keyed group
can replace the previous outer sibling and remount the child.
Keeping the same keyed group and child preserves the state in the
checked pair of renders.

TLA tree/l0/fragment/FragmentNormalization.tla#Continuity

### B3: Allow independent callers

An explicit caller checks the transparent and nested cases at zero
exploration budget with an empty case alphabet. `CallerProgress`
checks that the next action is enabled at positions 0 and 1.
`CallerContinuity` compares the lifetime tokens, expecting equality
at position 1 and inequality at position 2.

TLA tree/l0/fragment/FragmentNormalizationCaller.tla#CallerProgress
TLA tree/l0/fragment/FragmentNormalizationCaller.tla#CallerContinuity

## Sources

- COMMENTED B1, `Source packages/react-reconciler/src/ReactChildFiber.js:1851@f732f2ad70f3`.
- TESTED B2, `Test packages/react-reconciler/src/__tests__/ReactFragment-test.js "should not preserve state between unkeyed and keyed fragment"`.
- DERIVED B2 and B3 using LLP 0025 after normalization.

## Invariants

`OuterShape` compares the single requested description and
`Continuity` compares the old and new outer lifetime tokens.
Each named pair is reachable on the first positive-budget `Next`;
the two caller steps use `Probe` directly. Both specifications permit
stuttering without fairness.

## Model

`Normalize` removes at most one wrapper. `OuterDescriptions` projects
one key and type pair. `Sibling!Numbered` gives the old description a
lifetime token and `Sibling!Example` offers the requested description
through `Sibling!Allows`. Both sibling lists meet the unique-key
premise because each has one entry. The equal descriptions in
`transparent` and `stable` retain the old token. The changed descriptions
in `nested`, `keyed` and `refed` receive a fresh token. These are
outer lifetime checks. The runtime replay separately observes the
descendant's state token.
Its one-step witness must select the requested pair. The token alone
cannot distinguish stable keyed children from a transparent wrapper.

## Rulings

R-135 records finite checks for these profiles. The ref case models
wrapper retention at this boundary. The replay leaves refed
continuity open. LLP 0324 checks a separate DOM ref and listener word.
A library rewrite inserting one transparent wrapper has a state
preservation witness for the matched singleton pair. A rewrite theorem
needs a relation from outer lifetimes to descendant state, in both
directions of the rewrite and across larger, ordered, potentially
mixed sibling lists. The empty string is a model sentinel for the
absent key, so the explicit empty-string key also needs a distinct
encoding and fixture.

## Verification and completion

Run `react-tla check --only FragmentNormalization --only FragmentNormalization.alt --only FragmentNormalizationCaller`.
The primary allows two probes over the five pairs described above.
The alternate allows one probe over `nested`, `keyed` and `refed`.

Run `NODE_ENV=development pnpm exec node kit/replay/core-api.mjs fragment main development mutation`.
Repeat for `release`, both modes, and the persistence host setting.
Each fixture renders one pair in a fresh root, reads the committed
child state token before and after, and rejects the opposite verdict.
The runtime observes continuity for four unrefed pairs. Outer
descriptions and the refed pair are model observations.

R-135's historical main run uses the archive and matching React
build named in [LLP 0325](0325-children-map-replacement.explainer.md#verification-and-completion).
The same command in the current checkout uses the SHA from `react.sha`.

<!-- Ruling records -->

## R-135

correspondence, finite verification. FRAGMENT NORMALIZATION. Everystate exhausted 11 primary,
4 alternate and 3 zero-budget caller states. The primary allows two
observations over five fixed pairs, and the alternate one observation
over three pairs. The caller supplies the transparent and nested
profiles. Five isolated mutants were rejected. Four unrefed pairs
replay at the pin and on React 19.3.1 in development and production.
The replay rejects the opposite continuity observation for each pair.
The model checks one layer of top-level normalization and feeds one
outer sibling to the existing reconciliation contract. The refed case
covers the normalization guard in the model. DOM Fragment instance
behavior and larger group topologies need separate evidence.
