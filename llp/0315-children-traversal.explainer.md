# Children traversal and identity mapping

**Type:** Explainer
**Status:** Active
**Systems:** React.Children client traversal

## Intent and status

The contract projects the public traversal of a child collection into
an ordered sequence of entries. This profile covers arrays, nullish
input, a boolean slot, text, and opaque element and Fragment leaves.

## Behaviour

### B1: Visit collection members in order

A nullish argument yields zero visits. A boolean in a collection
contributes a null visit. Traverse nested arrays in order. A Fragment
element contributes a single visit regardless of its contents.
`count` and `forEach` observe this traversal.

TLA tree/l0/children-traversal/ChildrenTraversal.tla#OrderedVisits

### B2: Filter empty results and retain the key path

For a non-nullish input, identity mapping and `toArray` omit null
results. A top-level nullish input passes through `map`, while
`toArray` returns an empty array. The path of a
retained element includes the positional or explicit-key segment
at each visited array level. A single keyed element and a
one-element array containing it yield the same path. The checked
profile projects key path segments before their string escaping.

TLA tree/l0/children-traversal/ChildrenTraversal.tla#FilteredWithPaths

### B3: Require an element for only

`Children.only` accepts an element directly and rejects the
collection that contains it.

TLA tree/l0/children-traversal/ChildrenTraversal.tla#SingleElement

### B4: Allow caller-supplied observations

The caller uses `Probe` directly with the nested array and then the
one-element array. With an empty input alphabet and zero explorer
budget, `CallerProgress` checks that each next step is enabled.
`CallerResults` checks four visits and three outputs at position 1,
then failure of `only` and one output at position 2.

The two driver steps must advance one position at a time, preserve the
zero budget and stop at position two. The selected examples must be
`nested` then `wrapped`. The caller checks the full observation for
each example, so an equivalent decision on a different input cannot count.

TLA tree/l0/children-traversal/ChildrenTraversalCaller.tla#CallerProgress
TLA tree/l0/children-traversal/ChildrenTraversalCaller.tla#CallerResults

## Sources

- COMMENTED B1 and B2, `Source packages/react/src/ReactChildren.js:155@f732f2ad70f3`.
- TESTED B1, `Test packages/react/src/__tests__/ReactChildren-test.js "should be called for each child in nested structure"`.
- COMMENTED B2 and B3, `Source packages/react/src/ReactChildren.js:437@f732f2ad70f3` and `Source packages/react/src/ReactChildren.js:455@f732f2ad70f3`.
- DERIVED B4 from the importable contract.

## Invariants

`Probe` sets `selected` and the three observations together. Every
named input in the alphabet is reachable on the first `Next` from
positive budget. `OrderedVisits` and `FilteredWithPaths` compare the
complete projected sequences. `SingleElement` compares the Boolean
verdict and has a positive witness only in the primary profile
(`single`). The caller can advance from position 0 to 1 to 2 without
changing the budget. Both specifications admit stuttering and have
no fairness clause.

## Model

`ChildrenContract` supplies `Visit`, `ToArray`, and `Only`.
`WalkItems` appends one segment per array edge, recurses into that
member and concatenates the suffix in index order. The leaf cases
emit one entry, with a null entry for boolean and nested nullish
slots. `ToArray` filters the resulting entries without rewriting
their paths. The model uses the empty string as its absent-key
sentinel, so explicit empty-string keys need a different encoding.

## Rulings

R-134 records the finite profiles for this slice. LLP 0325 supplies
separate evidence for four callback replacement shapes. [LLP 0419 B1](0419-child-paths.explainer.md#b1)
adds the finite array induction and empty and escaped key encoding.
B3 checks iterable, lazy and thenable inputs. The checked projection gives
a library caller visit order and selected element paths on these
inputs. It leaves element reference identity, generated key strings
outside the fixture alphabet, and reconciler lifetime under tree
rewrites open.

## Verification and completion

Run `react-tla check --only ChildrenTraversal --only ChildrenTraversal.alt --only ChildrenTraversalCaller`.
The primary allows two probes over `nested`, `single`, `empty` and
`wrapped`. The alternate allows one probe over `nested` and `empty`.
The `empty` case supplies a top-level `null`.
The literal top-level undefined case and a direct Fragment argument
to `only` are source/model cases outside these runs.

Use the shared `children` fixture command in
[LLP 0325](0325-children-map-replacement.explainer.md#verification-and-completion)
for the four traversal inputs. The replay checks the `count` and
`forEach` agreement, callback indexes, visit kind and value,
`toArray` kind and value and element paths, and the `only` verdict
and return identity. Visit paths and non-element output paths are
model fields without runtime observations. `toArray` uses the same
source traversal as identity mapping. A dropped nested element path
segment disables the replay transition.
Both traversal and mapping must move in one step from the unselected
state to the requested input name.

<!-- Ruling records -->

## R-134

correspondence, finite verification. CHILDREN TRAVERSAL AND IDENTITY MAP. Everystate
exhausted 9 primary, 3 alternate and 3 zero-budget caller states.
The primary allows two observations over four fixed inputs, and the
alternate one observation over two of those inputs. The caller
supplies the nested and wrapped input in sequence. Eight isolated mutants
were rejected. Four observations each replay at the pin and on
React 19.3.1 in development and production. The replay also rejects
a dropped nested path segment. This ruling credits the recorded
identity-map profiles. Arbitrary child trees, callback-supplied
replacements, lazy and iterable resolution, and string key escaping
are outside these profiles.

## Core API evidence

The [original source reading](../conformance/react-api-source-index.md#core-api-reading)
precedes LLPs 0315–0325. Their [ledger](../conformance/core-api-bound-evidence.ndjson)
records 33 primary, alternate and caller searches. The strict gate
includes 68 core rows across source and release. R-134 through R-146
limit credit for legacy entries, source forks and renderer wrappers.
