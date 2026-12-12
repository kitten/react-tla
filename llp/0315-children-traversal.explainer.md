# Children traversal and identity mapping

**Type:** Explainer
**Status:** Active
**Systems:** React.Children at the pinned React build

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

Identity mapping and `toArray` omit null results. The path of a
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

A caller can traverse the nested and one-element profiles with an
empty explorer alphabet and zero explorer budget.

TLA tree/l0/children-traversal/ChildrenTraversalCaller.tla#CallerProgress
TLA tree/l0/children-traversal/ChildrenTraversalCaller.tla#CallerResults

## Sources

- COMMENTED B1 and B2, `Source packages/react/src/ReactChildren.js:155@f732f2ad70f3`.
- TESTED B1, `Test packages/react/src/__tests__/ReactChildren-test.js "should be called for each child in nested structure"`.
- COMMENTED B2 and B3, `Source packages/react/src/ReactChildren.js:437@f732f2ad70f3` and `Source packages/react/src/ReactChildren.js:455@f732f2ad70f3`.
- DERIVED B4 from the importable contract.

## Invariants

The explorer checks the visited values, filtered output and
key paths against each profile's expected result.

## Model

`ChildrenContract` supplies `Visit`, `ToArray`, and `Only`.
`ChildrenTraversal` is a finite explorer of caller inputs.
`ChildrenTraversalCaller` supplies a fixed input word.

## Rulings

R-134 records the finite profiles for this slice. Callback-supplied
replacement elements and arrays, iterable and lazy children,
and string key escaping need their own correspondence evidence.

## Verification and completion

Run the primary, alternate and zero-budget configurations and the
isolated mutants. Replay the four observations at the pin and
published release in development and production. A replay with
a dropped nested key-path segment must be rejected.
