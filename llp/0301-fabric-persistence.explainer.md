# Fabric persistence publication

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric

## Intent and status

Apply the persistence vocabulary of @ref LLP 0070 to the direct children of
one Fabric surface. LLP 0302 follows those snapshots through native offers,
pulls and completed mounts.

## Behaviour

<a id="b1"></a>
### B1: A candidate has distinct logical children

Before the first preparation the draft must be inactive. The host,
coordinator and revision histories must be empty. Starting with an
active empty draft preserves both graph counts in both profiles because
the first discard can still reach the empty surface.

A child set lists the root's direct children in order. For every active
draft, each identity belongs to the configured tag set and occurs at most
once. The same logical identity may appear again in a later revision,
including at another position. Preparing a draft already requires this
shape. At every free slot the explorer must admit each valid ordered
draft and preserve the supplied order. Swapping the two children at
preparation reaches the same set of snapshots and the same 9,126 states.
The independent input check rejects that permutation. For every word
over the tag alphabet up to the number of tags, the cardinality of its
set of children independently decides uniqueness. Trading the valid
singleton `b` for the duplicate pair `b,b` otherwise preserves both graph
counts and evades the library's duplicate-`a` example.

TLA tree/l4/fabric/FabricSurface.tla#DraftWellFormed

<a id="b2"></a>
### B2: Publish the entire candidate

The direct library starts with an empty history before replacing the first
child set. The oracle checks the first pair, its reversal and the empty
third set directly. At each proper prefix a replacement must be
available, and every replacement must append exactly one set.
Stuttering or jumping to the full word would skip observations. Reusing the input word as the expected history used
to accept a repeated pair or a nonempty final set at the same four states.

`WholePublication` compares the complete revision and submission
histories. `Publish` appends the selected draft to both in one step,
including an empty child set. `Discard` clears the draft and leaves
both histories unchanged. The model assigns the submission entry from
the draft and checks the revision history against it. Both choices
must be enabled exactly while a draft is present. Each successor must
clear the draft and either preserve both histories on discard or append
the actual draft to each on publication. These obligations apply to the
ordinary profiles. Preparation and discard leave the entire coordinator
and host unchanged. Publication adds the offer without consuming it.
Offer, pull and mount cannot erase the next draft or rewrite a published
snapshot. Clearing the draft in any of these three steps preserves all
9,126 distinct states and 20,381 generated states, but loses the caller's
selected children at a particular cut. The zero-budget caller uses the direct relations.

TLA tree/l4/fabric/FabricSurface.tla#WholePublication
TLA tree/l4/fabric/FabricSurfaceLibrary.tla#DirectChildren

## Boundary contract

At the source boundary, React hands an ordered child set to
`completeRoot` and React Native uses it as the replacement children in a
shadow-tree commit. The model projects a successful ordinary commit as
one publication. Its tags stand for logical child identities across
revisions. Native object allocation, cloning and sealing are source
details outside the projection.

## Sources

See the persistence, `completeRoot` and `completeSurface` entries in the
[Fabric source index](../conformance/react-native-source-index.md).
The historical Fantom fixture and trace adapter are preserved at
`6cf20f7a6fe35b0196c2732baf9827aca3a1f4f7` with React
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and React Native
`f10676275fa7b6e0c56632e6b0fe6742b1887c09`.

## Invariants

INV-HOST applies to distinct direct-child identities. TLA tree/l4/fabric/FabricSurface.tla#DraftWellFormed
INV-ATOMIC applies at publication. TLA tree/l4/fabric/FabricSurface.tla#WholePublication

## Model

For `fabric-surface`, declare `directSurfaceChildren`. Pass one
immutable ordered child set for one surface to `Snapshot` and append a
successful publication with `Replace`. Supply distinct direct-child
tags and an initially empty history. Bounds are two tags and three
revisions or one tag and two revisions. `FabricSurfaceLibrary.cfg`
checks the two-tag reorder followed by empty replacement. Repeating
the first set fails `DirectChildren`. Publication does not imply
mount. `Newest` and `MountOrder` use separate coordinator and transaction
premises in [LLP 0302](0302-fabric-mounting.explainer.md). No coalescing,
retry or eventual delivery follows. See the
[JS and native evidence](0424-fabric-compat.explainer.md#fabric-capabilities).

`FabricSurfaceContract` defines parameterized predicates for snapshot
shape and history extension. The ordinary `FabricSurface` profiles
enumerate valid drafts and cap successful publications. Discard consumes
no revision slot, so prepare/discard may repeat. The specification allows
stuttering and supplies no fairness for publication or mounting.

## Rulings

[R-111](0302-fabric-mounting.explainer.md#r-111) records the checked bound.

## Verification and completion

Run `react-tla check --workers 1 --only FabricSurface --only FabricSurface.alt`.
The primary profile has tags `a` and `b` and three revisions. It can
prepare and publish `<<a,b>>`, `<<b,a>>` and the empty set. The alternate
has tag `x` and two revisions and can discard a prepared `<<x>>`, then
prepare and publish either `<<x>>` or the empty set. The duplicate-child
control removes the draft filter in the two-tag profile. The partial
publication control puts an empty set in the revision history for a
nonempty submission.

The [Fantom reproduction in LLP 0302](0302-fabric-mounting.explainer.md#verification-and-completion)
counts calls to `completeRoot` for the expected surface and reads completed
outputs for the reorder and empty-root sequence. Replay supplies the
expected draft words as inputs. The probe records surface IDs and
rendered `testID` values, so clone identity and intermediate shadow
snapshots are outside its observations.
