# Child paths across nested inputs and mapped results

**Type:** Explainer
**Status:** Active
**Systems:** React.Children traversal, key composition and child resolution

## Intent and status

Extend [LLP 0315](0315-children-traversal.explainer.md) and
[LLP 0325](0325-children-map-replacement.explainer.md) to several
occurrences, including two appearances of the very same element.

## Behaviour

<a id="b1"></a>
### B1: Count occurrences, carry the parent path and keep empty keys

For finite array trees of ordinary React elements, strings, numbers,
bigints, booleans and nullish values, visit leaves in depth-first
left-to-right order. Each boolean and nullish slot occupies a callback
index with value null. A top-level nullish argument has zero visits.
The index spans the whole traversal. A repeated reference has a visit
for each occurrence.

For each edge use the local zero-based index in base 36 unless the
element has an explicit string key. Prefix that key with a dollar sign
and replace each original equals sign with `=0` and colon with `=2`.
The empty key gives `$`. Join segments with colons after an initial
dot. A sole leaf uses the same path as a one-element array. `toArray`
drops the null visits and preserves the paths of the retained elements.

TLA tree/l0/child-paths/ChildPaths.tla#OccurrenceOrder
TLA tree/l0/child-paths/ChildPaths.tla#ArrayPaths

<a id="b2"></a>
### B2: Attach replacements to their source occurrence

A direct element result keeps the source path. If its non-null key
differs from the source key, prepend the replacement key with each run
of slashes lengthened by one, followed by a slash. A changed empty
key therefore prepends just a slash. For an array result, lengthen
slash runs in the source path and append a slash, then each retained
result's own B1 path within that array.

For example, mapping the second child of the first group, keyed
`=:a//b`, to an array whose first element has an empty key produces
`.0:$=0=2a///b/.$` for that element. Direct false and true results
survive, direct nullish results disappear, and a null in an array
result disappears under its inner traversal. Output length does not
change the next source index.

TLA tree/l0/child-paths/ChildPaths.tla#ReplacementPaths

<a id="b3"></a>
### B3: Resolve the container at its existing path

The replayable iterable supplies the same order as its array. A
resolved lazy value or fulfilled thenable supplying that array
continues at the wrapper's path. A pending promise in either form
escapes as that same promise. After fulfillment a fresh traversal
produces the items. A rejection escapes on retry as the original error.

TLA tree/l0/child-paths/ChildPaths.tla#Suspension

## Sources

- OBSERVED B1, `Source packages/react/src/ReactChildren.js:41@bd1b10d8245d`, `Source packages/react/src/ReactChildren.js:74@bd1b10d8245d`, `Source packages/react/src/ReactChildren.js:273@bd1b10d8245d` and `Source packages/react/src/ReactChildren.js:366@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react/src/ReactChildren.js:63@bd1b10d8245d` and `Source packages/react/src/ReactChildren.js:207@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react/src/ReactChildren.js:95@bd1b10d8245d`, `Source packages/react/src/ReactChildren.js:186@bd1b10d8245d`, `Source packages/react/src/ReactChildren.js:289@bd1b10d8245d` and `Source packages/react/src/ReactChildren.js:321@bd1b10d8245d`.

## Invariants

B1 checks the callback word, count and filtered paths. B2 checks the
typed replacement sequence. B3 checks suspension and retry.

### Induction for B1

Fix a prefix p and starting callback index n. For a subtree let L be
its list of occurrences at p. The claim is that traversal visits L
at consecutive indices starting at n, returns its length, and appends
the corresponding retained results in order. A leaf invokes the
callback once after normalization, emits the chosen result and returns
one. An empty array returns zero without a callback. These are the
base cases. The outer nullish shortcut precedes this recursion.

For an array, suppose the claim holds for each member at its extended
path. After the first j members the running count is the sum of their
lengths, and the output is their concatenation. The next recursive
call receives the same callback counter and the path extended by the
segment for local index j. By the induction hypothesis it consumes
exactly the next block of indices and appends exactly its retained
suffix. Adding its length establishes the loop assertion for j+1.
At array end this proves the claim. Filtering cannot renumber any
edge because the source path is chosen before the recursive call.

This source argument assumes stable input, total callbacks and
sufficient stack and storage. It covers arbitrary finite nesting in
the recurrence. It supplies no unbounded lazy termination or identity
claim for remounts. The checked B2 and B3 words are finite.

## Model

ChildPaths runs eleven visits, then two resolution checks. The driver
compares count, forEach, map and toArray on four container shapes.
A separate recursive oracle checks 1,000 combinations of ten leaf or
empty-array choices, a 38-place word crossing the base-36 boundary
and a six-level word.

## Rulings

[R-266](#r-266) bounds the replay. [R-267](#r-267) covers abrupt reads.

## Verification and completion

Run `pnpm check --only ChildPaths` and
`pnpm exec vitest run tree/l0/child-paths/paths.test.mjs` after building React.

## R-266

Q69 checked bound under Q4. The four words give 56 distinct states.
Four mutants fail. Each development and production process at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1 accepts
four traces and rejects four alterations. The induction uses the array
recurrence independently of these counts.

## R-267

INTENDED under Q4. On both builds the pending child interrupts the
traversal and the failed child propagates its reason. The reader must
retry explicitly after successful settlement. No failed read is
credited as an empty result.
