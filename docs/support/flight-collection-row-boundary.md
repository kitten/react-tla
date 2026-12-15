# Q69 evaluation of the two Map/Set rows

Base `5161603`, React `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The rows can share the ordered-input, destination and retained-demand
arguments. They cannot share a positive whole-row ruling. A Promise can
publish a bare Map or Set successfully without registering that collection
as a source address. Authored acyclicity, earlier publication and a
syntactically ordinary task-root path do not imply registration.

## Source and completed-pair evidence

For either native kind, root is `[p, q]` with two independent pending
native Promises. The fixed results are the collection itself for `p`
and `{collection: sameCollection}` for `q`. Entries are ordered exact
short scalars. Pipe on an accepting Node writable, wait for root,
settle either Promise, wait for its batch, then settle the other.
The [public replay](../../scripts/flight/collection-row-boundary.mjs)
compares all actual bytes to independent recipes. In particular:

| First outcome | Physical model order | Final collection identity |
| --- | --- | --- |
| bare | root 0, outline 3, bare 1, outline 4, field 2 | Two distinct objects |
| field | root 0, outline 3, field 2, bare 1 | One shared object |

In both orders, Map has the two ordered pairs `["a",7], ["b",7]`,
or Set has the ordered members `"b", "a"`. Root grants two distinct
handles, each with its designated successful result. The early-demand
replays see grants only at the corresponding complete result rows,
with neither result needed to deliver or grant the other. Each word
is replayed unchanged with rowwise FIFO, bytewise FIFO (including
cuts before the newline) and demand after normal EOF. Every replay
completes. The equality difference is observable **after both results
fulfill**, not an intermediate placeholder or a timely-service claim.

In `ReactFlightServer.js`, fulfillment assigns `newTask.model` and
pings at 1849–1850. This does not register the newly assigned result.
The retry at 7754–7769 invokes the terminal branch with `emptyRoot`
as parent. On a miss, 5058–5089 only registers an extension when the
parent has an entry. The fresh Map/Set then takes 5098–5102 and returns
a marker through 4346/4371 after the synchronous private outline at
4226. When the resolved value is this marker, 7800–7818 writes a model
line without entering the object-registration branch. Thus row 1
really holds a completed constructor value but has no source dedupe
entry for the original allocation. The later field encounter misses
and legitimately emits another list and constructor. Field-first
registers `$2:collection` before dispatch and later uses that entry
through 5038–5057. On the client, 3175 selects the constructor mapper
at each actual constructor marker, and 2891 constructs from its
completed input. An already initialized own-slot read via 2664 uses
the existing value rather than rerunning the native mapper. This
explains both the identity difference and why completion and payload
checks alone cannot catch it.

The source discriminator is whether the first visit creates a
**retained registration for that identity**, not whether a private
outline, a public task result, or both have been emitted. It applies
before choosing any contents of the two collections and does not
depend on list length, binary leaves, handle keys, parser chunking or
cross-queue order. A bare result referencing an earlier registered
field is valid, as field-first demonstrates. An unshared bare
result's successful construction is also not in question. No
malformed input, parser injection, error handling, synthetic row
mutation or release build is involved.

## Checked obstruction and eligibility

The [paired-order model](flight-collection-row-boundary/FlightCollectionRowBoundary.tla)
abstracts only the two source-induced words, taking Map and Set to
the same roots, outline dependencies and constructor identity test.
It checks monotone unique publication, FIFO receipt, initialized grants
for separate public demands and fair completion. Initialization may
run eagerly or on retained rows, and subscriptions can occur before or
after EOF. Whole-row receipts soundly abstract byte partitions of these
ASCII LF-terminated model lines under LLP 0100 B1. Independent order
and payload assertions are on the public replay, not on symbolic
slot data that the model does not represent. `Identity` asks whether
both destinations agree on the shared identity once all observations
and EOF are present. This fails with the pinned producer. The
counterfactual `RegisterBare` control makes the later visit use the
bare destination and exhausts with identity and completion intact.
It is a model sensitivity control, not a patch or a proposed React
behavior.

Native everystate 0.4.7 explored 1,990 generated / 688 distinct states
with completion and publication enabled, and rejected the identity
invariant when enabled. The registered control explored
1,154 generated / 440 distinct states and passed. Both exhaustive
runs left zero states queued.

**Addressable acyclic Map/Set (LLPs 0096/0097).** The split schedule
does not satisfy LLP 0096's source registration condition, and its
bare outcomes are outside that LLP's ordinary-record outcome
fragment. This is an exclusion witness for equating task-root
placement with addressability, not a counterexample to the restricted
theorem. LLP 0096 B3 remains eligible exactly as ruled. Its model
exhausted 10,730 generated / 3,136 distinct states with seven detected
faults. The pinned adapter completed 16 replays. No joint checked
row bound covers varying address homes, arbitrary nested
collection/list shapes and the LLP 0097 binary key/member/value
window inventory with both producer and demand roles. The separate
binary checks do not make B3 such a bound.

**Mixed ordinary closed-outline (LLP 0117).** The example meets the
literal authored task-root home and precedence tests in the boundary
contract. In the bare-first authored walk the private list precedes
result 1 and the hypothetical read of result 1 is backward. In the
field-first walk the list precedes result 2 and the read of its
field is backward. There are no local constructor reads, open
ancestors or pending native definitions. The claimed producer
simulation for fresh whole-result constructors fails before the
client rank argument can apply. If “home” instead requires actual
retained source registration at every read in every walk, the split
author is excluded, but that strengthens the written input test.
A repair must simulate registration, including the terminal marker
branch, rather than assume that a bare constructor obtains an
address just by completing. Even with this restriction, a sound
source lemma is not itself a checked whole-row bound. LLP 0117 B4's
two exact words remain eligible under its own fixed-word ruling.
Its model exhausted 1,588 generated / 711 distinct states and its
four pinned public projections conformed. The abstract direct-handle
model is useful for no-settlement-debt sensitivity but lacks the
joint framing and public demand correspondence for the broad row.
In particular B4 is not coverage of distinct equal-result direct
Promise keys and members, the ordinary leaf inventory, or empty
native definitions under the mixed walk.

Q60 does not let one reduce an arbitrary counterexample to either
old bound. Deleting a producer can remove the first defining walk or
switch a destination to a new outline. Deleting a shared child can
remove the only observed split. Collapsing an outline chain can
remove the last outstanding writer or the nonempty byte needed to
finish an empty definition. Normalizing an allocation or a Promise
to its payload can change key/member equality or omit separate
result demand. The two source-proved FIFO framing steps do not
provide a reduction of producer words, or a violation-preserving
reduction of fair noncompletion. No such cutoff is established here.
The small paired check is a negative eligibility test, not an
additional positive author slice or a narrowed replacement row.

## Proposed exact Q69 ruling

> Do not mark either collection producer/observed-role row formally
> closed. Retain LLP 0096 B3 only for its existing four words and
> LLP 0117 B4 only for its existing two words, with their respective
> checked demand and FIFO scopes. A collection occurrence used by
> identity in another task requires an actual retained source
> registration in every compared walk. Successful bare-result
> publication does not suffice. The current LLP 0117 authored
> task-root test does not establish this premise: an unregistered
> shared Map or Set encountered first as a whole Promise result can
> reconstruct at a later field, whereas field-first preserves
> sharing on the pinned main production API. Retain the original
> order, payload, demand, FIFO and completion obligations. Admit
> no exception erasing the identity difference, no unbounded cutoff
> and no additional scope-wide Q62 pass or counted FAIL. The
> narrower source-qualified rows still require jointly checked
> producer and observed-role bounds for their remaining dimensions.

## Reproduction

For the recorded run, set `repo` to checkout `deedd338` and `artifacts`
to the existing `.react` directory stamped for React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Run from the lock-matched
dependency checkout without installing or building.

```sh
sh "$repo/docs/support/flight-collection-row-boundary/check.sh"
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec \
  node "$repo/scripts/check-flight-collection-row-boundary.mjs" "$artifacts"
```

The historical production webpack Node server and client bundle SHA-256
digests are `4efafce0e79b820c42df284119c95118f525ee57735ddfdcdd34d0b8fd2cf5dc`
and `a0293199f0e02edb1d37e621518cfdad1a90bf83a6521d3c9a4b54ebb5c5b076`.
The runner prints each exact word's length and digest.

For a refreshed-pin rerun, set `repo` to the current checkout and
`artifacts` to its stamped `.react` directory for React
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`.

```sh
pnpm --dir "$repo" --config.verify-deps-before-run=false --offline flight collection-row-boundary \
  --mode production -- "$artifacts"
```
