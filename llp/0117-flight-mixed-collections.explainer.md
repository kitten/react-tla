# Production Flight ordinary DAGs with addressable Maps and Sets

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node main transport and client (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

The **closed-outline mixed DAG** family extends the production ordinary
result argument in [LLP 0112](0112-flight-ordinary-end-to-end.explainer.md)
with native Maps and Sets, including direct strong native Promise keys
and members. An ordinary allocation may first be defined in a result or
in a private collection outline. A Promise can first be discovered at
either kind of position without giving its fulfillment an ordinary home.
The constructor result is different from that outline. These cases describe a proposed correspondence at the React pin
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, not release parity.

## Behaviour

### B1: Derive framing from the author, not a completed decode

TLA tree/l4/flight-wire/FlightMixedCollections.tla#HandleCharge

Charge every fresh ID in the combined walk, including the
private constructor inputs. A first strong-handle visit spends one
authored Promise token even in a key or member. Repeated occurrences
spend none. The same inventory bounds every schedule. Definition lengths and the next byte for each empty definition come from
its own leaf and referring model, not from EOF.

### B2: Publish each constructor at its own destination

TLA tree/l4/flight-wire/FlightMixedCollections.tla#WriterReady
TLA tree/l4/flight-wire/FlightMixedCollections.tla#RoleBinding
TLA tree/l4/flight-wire/FlightMixedCollections.tla#HandleRoles
TLA tree/l4/flight-wire/FlightMixedCollections.tla#NoSettlementDebt

The outline supplies a completed ordered input. The mapper writes one
fresh collection to the defining result or field, never to the outline's
ID. A retained lookup of the destination returns that same collection.
Promise owners keep their own result slots regardless of which walk
materializes any shared value. A direct strong key or member is already
usable when its canonical chunk is acquired. Neither its position nor
native insertion creates a prerequisite on the chunk’s result.

### B3: Compare completed schedules and then recover the author

TLA tree/l4/flight-wire/FlightMixedCollections.tla#Payload
TLA tree/l4/flight-wire/FlightMixedCollections.tla#AliasPartition
TLA tree/l4/flight-wire/FlightMixedCollections.tla#Completes

The proposed source correspondence compares ordered values, presence, result owners and alias partition across completing schedules, modulo reference renaming. Separately, that common observation corresponds to
the authored graph with the ordinary projections of LLP 0112. The
constructor keeps each Map key and value and Set member in its authored
iteration position. No identity exception is added.

### B4: Preserve mixed outline writers in the two fixed positive words

TLA tree/l4/flight-wire/FlightClosedOutline.tla#Publication
TLA tree/l4/flight-wire/FlightClosedOutline.tla#NoResultDebt
TLA tree/l4/flight-wire/FlightClosedOutline.tla#Observation
TLA tree/l4/flight-wire/FlightClosedOutline.tla#Finishes
TLA tree/l4/flight-wire/FlightClosedOutline.tla#ExcludeWitness

In the [fixed mixed-outline slice](0117-flight-mixed-collections.explainer.md#closed-outline-measurements),
the first outer writer determines whether the Set lives in the private
Map pair or the ordinary result field. The other walk reads that exact
destination after its row has closed. A positive text definition supplies
the Set member, a binary definition supplies a Map value, and a separately
owned successful Promise is usable in both collection and ordinary slots
before its result arrives. The fixed legal row delivery and demand
programs preserve ordered observations and identity, including service
after normal EOF.

<a id="b5"></a>
### B5: Follow equal arrays across nested constructor destinations

TLA tree/l4/flight-wire/TraceOutlineOrders.tla#NestedIdentity

Replay each [LLP 0125 B5](0125-flight-collection-order-witness.explainer.md#b5)
capture unchanged. Read the root and then both results, with demand
started before rowwise or bytewise input, or after rowwise input and
normal EOF. Require repeated handle identity and different owners.
Check the three Map entries, both native Set brands and sizes and
the record's own keys. The first Map value is the record's s, distinct
from t. The last two Map keys are separate arrays with content `[7]`.
They must be the two s members in order and the two t members in
reverse order. This tests identity independently of array contents.
Open ancestors, arbitrary nested graphs and failed service stay open.

## Boundary contract

Use all host, configuration, delivery and successful service premises of
the LLP 0107 main-only production resource profile. Profiling, ledgers,
and diagnostic routing are out. As in LLP 0107 use safe ordinary paths,
immutable same-realm records, dense arrays and exact ordinary leaves.
Add same-realm native Maps and Sets with unmodified iteration and no
custom properties, hooks or prototype changes. Take their fixed native
iteration lists as authored edges (both components for Map), in addition
to ordinary slot and successful native Promise outcome edges. This finite
graph must be acyclic. Root and outcomes are not thenables. Strong
handles may occur in ordinary slots and Map values. Direct Map keys and
Set members are exact short strings, null, booleans, finite numbers other
than negative zero, admitted record, array, binary or collection
identities, or ordinary direct strong native Promise handles. Their
nested payloads may use the ordinary domain. No claim
about custom equality, pre-insertion history or rejected outcomes is made.

Use the following *input-side* test in addition to the numeric test below.
It consumes authored identities, ordered slots, iteration lists and
fulfillments only. It is not a test of produced rows, parsed output or
whether a client managed to finish.

1. Give root and each Promise its own logical task. Start at root.
   In the ordered ordinary walk, discover each handle without descending
   into its outcome. After each outer walk choose any discovered but
   unvisited result task next. Check **every** such choice, ignoring
   restrictions from real settlement timing. Each ordered walk uses
   ordinary own-field enumeration and increasing array indices.
2. Record one home (logical task and slot path) at ordinary first
   materialization, before walking children. At a fresh Map or Set home,
   recursively walk a new private task with a fresh dense array as root
   and, for a Map, fresh dense two-element pair arrays. Visit their slots
   in iteration order. Append that completed outline before resuming the
   containing walk. The home of the collection remains the containing
   slot. At a repeated visit record a read, not a second traversal.
   Append each outer model at the end of its walk. Record binary/text
   definitions immediately before their referring model in the sense of
   precedence, not necessarily adjacency.
3. Require all first homes to be a task root or extensions of registered
   inline ancestors. Check every foreign by-value read against the append
   order: its home model must precede the reading model. This includes
   input reads by constructors. In particular an outline cannot use a
   path into its still-open enclosing task. Ordinary same-row aliases are
   allowed only along inline own-slot paths ending at an earlier inline
   record/array shell or an installed binary slot, with no alias,
   constructor or deleted field in the path. Same-row reads of a
   constructor destination are not certified here. A foreign path can
   **end** at a constructor destination, not traverse its interior.
   Handles are not by-value reads.

The enumeration is finite by authored acyclicity, identity dedupe and one
visit per discovered result task. It is a sufficient structural check,
not a required scheduler or a claim of minimal admission. For example,
root can carry two independent repeated handles. One successful result
contains a Map followed by an ordinary path to one of its keys, the other
a Set followed by a path to one of its members. Both lists share two
distinct equal-content arrays. Either outline can give those arrays their
homes, or earlier root fields can give them homes. To exercise the
collection destinations themselves, each of two competing outcomes can
contain both shared collections, visiting them in opposite orders and
reading ordinary paths to the keys after both collection slots. The
second outcome then reads both completed destinations. Empty collections
also take this path.

For a direct-handle example, use two further distinct native Promises
with equal scalar fulfillments. Put both in the Map as keys (also reuse
each as its own associated value) and in the Set as members, in opposite
orders. Put explicit ordinary slots for both handles after both
collection positions in each competing result. If neither handle is
visible in the root, the first visited outline discovers both. Reversing
the winning result switches first discovery from keys to members. An
earlier pair of root slots instead exercises prior reservation. The
handle results contain no edge back into these collections or their
owners.

Ordinary leaf definitions, nested outline walks with backward reads, and
Promises discovered inside outlines do not require changing the test.

## Sources

- OBSERVED B5, `Source packages/react-client/src/ReactFlightClient.js:2664@bd1b10d8245d`.

[LLP 0096](0096-flight-wire-collections.explainer.md) audits the Map/Set
snapshot, outline and constructor paths, including stable aliases to
objects defined in the outlines. The producer registers a path before
constructor dispatch and outline retry is synchronous
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4346@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4371@f732f2ad70f3`).
The client applies the native mapper to the initialized input and revives
the containing slot in place
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3175@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
[LLP 0107](0107-flight-ordinary-certificate.explainer.md) supplies the
ordinary registration, leaf-emission and local patch audits. Its strong
branch audit (including
`Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`
and
`Source packages/react-server/src/ReactFlightServer.js:5001@f732f2ad70f3`)
applies to each synthetic pair/member slot because its values go through
the same ordinary serializer. LLP 0112 audits ordinary chunk retention
and the direct strong-marker return
(`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`).
[LLP 0100](0100-flight-row-completion.explainer.md) supplies the framing
and ranked writer rules. LLP 0112 B5 supplies the independent authored
allocation and result-owner interpretations.

## Invariants

- INV-MIXEDCHARGE TLA tree/l4/flight-wire/FlightMixedCollections.tla#HandleCharge
- INV-MIXEDHANDLES TLA tree/l4/flight-wire/FlightMixedCollections.tla#HandleRoles
- INV-MIXEDNODEBT TLA tree/l4/flight-wire/FlightMixedCollections.tla#NoSettlementDebt
- INV-MIXEDREADY TLA tree/l4/flight-wire/FlightMixedCollections.tla#WriterReady
- INV-MIXEDBINDING TLA tree/l4/flight-wire/FlightMixedCollections.tla#RoleBinding
- INV-MIXEDPAYLOAD TLA tree/l4/flight-wire/FlightMixedCollections.tla#Payload
- INV-MIXEDALIASES TLA tree/l4/flight-wire/FlightMixedCollections.tla#AliasPartition
- INV-MIXEDCOMPLETES TLA tree/l4/flight-wire/FlightMixedCollections.tla#Completes

- INV-CLOSEDOUTLINE-FIFO TLA tree/l4/flight-wire/FlightClosedOutline.tla#Publication
- INV-CLOSEDOUTLINE-NODEBT TLA tree/l4/flight-wire/FlightClosedOutline.tla#NoResultDebt
- INV-CLOSEDOUTLINE-RESULT TLA tree/l4/flight-wire/FlightClosedOutline.tla#Observation
- INV-CLOSEDOUTLINE-DRAIN TLA tree/l4/flight-wire/FlightClosedOutline.tla#Finishes
- INV-CLOSEDOUTLINE-WITNESS TLA tree/l4/flight-wire/FlightClosedOutline.tla#ExcludeWitness

## Model

### Joint reservation and framing certificate

Extend LLP 0107's disjoint authored sets P (Promise identities), B
(binary identities) and L (eligible long-text slots) with C (collection
identities). Include in L each long-text occurrence of at least 1024
UTF-16 units in an authored collection position, keyed by collection,
ordinal and component, in addition to result and ordinary slots. Count
a shared container's own slots only once. The synthetic array/pair
allocation keys are private to one collection outline. Pair arrays
reserve no IDs. The outer root reserves zero. The last possible ID is
bounded by `|P| + |B| + |L| + |C|`. The length bound is the maximum of
the exact UTF-8 lengths of L and native window byte lengths of B (or
zero). Both bounds must be at most 2^31 − 1, using mathematical
integers. Even an empty list is an ordinary newline model, not a
zero-byte length row.

Induct over the walk stack and the ordered slots of its top task.
Ordinary root and outline roots start registered. Fulfillment changes
the reserved Promise task's model, not the object's home. The ordinary
root exception emits the home once and never reopens a previously
defined object at a different task. Ordinary first visits extend inline
addresses, including via synthetic pair indices, before dispatch.
The collection branch retains its already assigned address while its
fresh list task runs. It descends in authored height (the synthetic list
and pair steps just expose the authored edges), so cannot revisit the
same collection as an ancestor. Returning the marker does not relocate
the collection or expose the synthetic arrays as authored identities.
An alias stops the walk. Hence every collection consumes its own unused
C token and every private list walks its eligible positions once.
In a pair's key slot or a member slot the ordinary serializer reaches
the same strong-Promise branch as at a plain field. In this no-context
profile, its first visit reserves the result task, charges the
Promise's P token, and stores the strong marker in the request-wide
identity table. This is a task reference, not a by-value address into
the outline. Native settlement cannot interrupt that walk or assign the
fulfillment a home before its own serialization. Any later key, value,
member or ordinary slot visit returns the recorded marker. The root
exception cannot reopen a Promise because root and successful outcomes
are not thenables. In particular neither repeated insertion roles nor
settlement allocate a second result ID. The B and L charging proof
likewise applies inside ordinary and private tasks.
No other reservations or length header roles are reached in this profile.
The candidate accounting compares each prefix's post-root
reservations plus unused tokens with the input inventory. This argument counts even IDs not observed by callers.

The synchronous nested retry queues the private model before its
constructor's containing model. Completion of each walk, not reservation
order, determines model order. With these no-hook inputs the source walk
therefore follows one enumerated abstract walk, and the field/path tests
apply before client service. Leaf definitions are fresh, queued before the
first referring model even when that model is private, and not named by
any earlier reader or handle. That model supplies a later nonempty byte
for every zero-width binary definition. The proposed framing correspondence uses the LLP 0100 cases for the
FIFO word, including empty callbacks and normal close. Neither admission nor the bound is based on a trial decode.

### Joint writer and retention certificate

Fix authored keys (including collections) and result owners before any
schedule. Separately name the writer destinations: root and each Promise
result, ordinary own slots, private input positions and each canonical
collection home. If a home is itself a result or slot, the constructor
is that destination's writer, not a second writer. Allocating a shell
or filling a slot during revival is not a separate grant.

Induct on completed model order. Every foreign prerequisite has arrived
under FIFO by the time the containing model can initialize. It is either
ready or a retained model that synchronously initializes by the induction
hypothesis. Each required native definition is already installed.
Same-row ordinary patches have only the LLP 0107 unpatched sources.
They write and discharge their own destinations and cannot read a
constructor placeholder. After these local steps the private list has
all of its slots filled. The constructor's bare outline token reads that
list with the native mapper at the actual destination. Both normal
revival and root primitive-marker revival store its result there once.
One initialization per retained model and one token at that home mean
one constructor call. Later foreign aliases use ordinary identity reads
of the finalized slot, not a repeated constructor token or a reassigned
mapper. A model holding an alias to a collection publishes that alias
at its own result slot. The list and pair shells do not escape through
any authored destination, although their *children* can be read by path.

As in LLP 0112, the canonical handle can be acquired independently of
its successful result. All its occurrences bind the authored Promise's
reserved model chunk. Distinct Promises have separate slots even when
their eventual payload is the same collection. No dependent model
needs to wait for a handle's settlement to use that handle as a value.
At a key or member position, revival of the strong marker returns the
chunk itself, even when receipt or service of its result has not
happened. The ready outline contains that reference, not a pending
by-value patch. The native mappers consume dense pair/element positions
and compare references for insertion. They do not call `then`, assimilate
the handle, read its result, or create result-read debt. Thus a
constructor depends on outline publication, not any result named by a
handle in that outline. Eventual outcome observation still needs the
separate successful result demand of LLP 0112.
No foreign blocked-reference debt is needed in these generated FIFO
words. Local patch debt drains before publication. Receipts before
demand retain the recipe, early demand cannot grant a partial value,
and normal close after complete delivery cannot invalidate a needed
input. Finite prerequisite rank and service of the designated demands
suffice for drain under the stated success premises, not under arbitrary
starvation. Rank the expanded writer graph by append order and local
phase (allocation and leaf writes, eligible local patches, publication).
Constructor input reads decrease the row rank even when the outline ID
is larger than the destination's ID. Local patches decrease phase and
never depend on publication of their own row. Handle creation is a
leaf, not a dependency on its result. The rank argument does not
reorder concrete callbacks.

### Observation and authored inverse

Each committed destination stores the value from its fixed authored
recipe. A physical collection, ordinary shell, binary value or canonical strong
handle extends an injective allocation map on authored keys only at
its first construction, materialization or canonical chunk creation.
A path retains that exact reference. Private list identity and first
address are not observations. The proposed correspondence matches visible references by key and
requires matching destinations. Its alias comparison includes distinct
equal-content keys, repeated occurrences of one handle and distinct
handles with equal outcomes. In scope are ordered collection positions
(both Map components), ordinary slot presence and payload, and the
successful results indexed by owner in the designated demand closure.
The bijection preserves collection iteration and reference lookup
using transported keys, not lookup by original cross-process objects.
It does not identify a chunk with the native authored Promise or
compare Promise status or identity at intermediate times.

Separately induct on authored height for payload correspondence.
Use LLP 0112 B3 for ordinary scalar, binary and own-slot rules, including
R-087 deletion only at plain-record undefined fields. Pair and member
arrays retain dense positions, including undefined Map values.
Exact scalar key/member equality is SameValueZero in the admitted
domain. For object keys or members it is reference identity, whose
reflection follows from injectivity, not from comparing payloads.
For a direct handle compare its authored Promise key to the canonical
chunk key. Its result edge is interpreted separately at that owner's
destination by the same height induction, never by comparing
fulfillments to infer handle identity.
By LLP 0096's ordered prefix induction, no second key/member can collapse
into a previous position. Each native insertion reuses the key, value
or member allocation, without cloning it. This recovers iteration order
and payload, not merely agreement between schedules. The binary
backing placement projection stays exactly R-082. No projection is
used to erase a difference between completed decodes.

### Bounded sensitivity

With explicit bounds the abstract model covers two competing collection result
owners and two further handle owners with equal scalar fulfillments.
Either constructor can win first discovery, or root can supply earlier
handles and array homes. The model counts first-visit handle charges
during production, separates FIFO receipt from enabled commits, and
allows constructor commit before either handle result is available.
Both competing outcomes retain both collections. Main and alt vary
the number of array keys and starting homes. Zero keeps two distinct
empty collections and no direct handles.

The insertion fold compares references and retains original positions.
Fault controls cover premature input use, reversed order, merged arrays,
coalesced equal-result keys/members, copied constructor aliases, rebound
outer handles, a split Set handle, and a repeated reservation. The
settlement-debt control adds a result prerequisite to the constructor
write. It can still complete and preserve the final observation, but
fails the readiness check when the outlines and containing row are
ready and the handle results are not. The finite model checks these
cuts, not concrete framing, source reachability, all graphs or all
demand patterns. The source cases explain the proposed bridges beyond the finite
profiles. R-093 records an admitted case where the completed comparison
fails.

## Rulings

[R-093](0096-flight-wire-collections.explainer.md#r-093) records an admitted pinned failure
for the exact shared Map and Set authors that alternate bare-result-first
and field-first publication. Bare-result-first reconstructs two collections
while field-first preserves one. Both schedules retain the authored
iteration. The failed premise is retained registration at the first
constructor occurrence. The written admission test and observed alias
partition stay in force for this case.

All-order coverage still has no qualified pass. The source explanation describes all completing
schedules for the named family and neither changes what is legal under all-order coverage nor
supplies a cutoff or qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin)
records the counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight outline-orders` checks six nested deliveries under R-129. Splitting the nested Set, merging the arrays or swapping the reversed members violates `NestedIdentity`.

Run LLP references, pairing and the abstract mixed model controls on the
exact committed snapshot.

```sh
pnpm check llp-refs
pnpm check pairing
pnpm flight mixed-collections -- "$report_dir"
```

For B1–B3 there were no mixed runtime or wire probes. B4 adds the
separate fixed-word check and public replay. From the repository root
check the fixed model with `pnpm check --only FlightClosedOutline`.
For the public replay, use lock-matched dependencies in the
pre-refresh repository archive (`d5a96215^`) and set `pinned_artifacts`
to the historical stamped `.react` directory. Run from the archive root:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-closed-outline-source.mjs "$pinned_artifacts"
```

Each word uses 2,281 bytes and whole-row writes. Each of the two
publication orders exercises early root demand and root demand after EOF.
The exclusion controls witness both outer results before H's row,
retention and late service. Existing ordinary
identity and collection evidence are provenance, not mixed-run evidence.
Their SHA256SUMS SHA-256 digests are respectively
`af864775dc955527ae33bf9ad9e5b23e064aa596200ceb1605768505c4870b65`
and `1086572e22d8c22b0006655ac24ecdca81f403f8470b0afb2afad536fb314c54`.
The prior mixed proof's evidence manifest SHA-256 is
`2419cd31284527d750ea809e767dceaac85f9280cd692d83ce98705f3df7d05c`.
It predates this direct-handle extension.

Next roles include outlines that read open ancestors, same-row
constructor aliases, nonaddressable paths, contextual retries, and lazy
or cyclic writers. Other constructor
roles (e.g. FormData, Blob, Error, elements), streams and iterators,
weak or unsuccessful results, partial delivery, ancillary development
and ledger work, split routing and broader renderers require their own
correspondence. [LLP 0159](0159-flight-blob-root-fields.explainer.md)
B13 gives one for Blob values of a fresh Map and Blob members of a
fresh Set held directly by a root field, where the list waits on
later Blob rows, its B14 for such collections at the end of fresh
record and array paths, also in a Promise result, its B17 for
such a collection as the whole result of a Promise, and its B19 for
fresh trees of records, arrays, Blobs, Maps with scalar keys, Sets
and fulfilled native Promises at any depth. A missing certificate is not evidence of a failed
round trip or completed-pair difference.

`pnpm check` runs main and alt and the mutant in
`tree/l4/flight-wire/mixed-collections.mutants.mjs`. It makes the early
control unconditional in alt and violates `WriterReady`.

<!-- Ruling records -->

## Closed outline measurements

At the historical React pin `f732f2ad70f3`, root is `[A,B,A,B]`
for two independently pending native Promises. X and Y are distinct
arrays, each `[7]`. A resolves to `{map,x:X,h:H}` and B resolves to
`{set,x:X,h:H}` in those own-field orders. The Map has ordered pairs
`["set",set]`, `[X,bytes]`, `[Y,H]`. The Set has ordered members
Y, X, H and 1024 lambdas (2048 UTF-8 bytes). The byte leaf is one
standalone Uint8Array containing LF, colon and comma. H is an
independent native Promise with outcome `{message:"done",values:[null,false]}`.
It is pending until both containing results have been published.
There are no cycles, hostile payload paths, or reads of a constructor
slot in an open ancestor.

Keep A and B pending through root publication, then release both in
one turn, in each of the two orders. The synchronous outline and
native-ping argument in [LLP 0125](0125-flight-collection-order-witness.explainer.md)
explains why changing these jobs changes the encoded word, not just
delivery of one captured word. Apply the LLP 0117 reservation/framing
and writer certificates with three Promise tokens, two constructor input
tokens and one token each for bytes and text. No ID is reserved by an
inline record, array or pair. The exact physical append order is:

| First result | Root | Text | Set list | Next | Next | Next | Next | H result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0 | 6 | 4 | bytes 7 | Map list 3 | A 1 | B 2 | 5 |
| B | 0 | 5 | 3 | B 2 | bytes 7 | Map list 6 | A 1 | 4 |

Native everystate 0.4.7 exhausted all four initial states, with 1,588
generated and 711 distinct states and no queued states left. It
checked eventual drain under weak progress and detected all 13
registered controls. The failure controls cover a forward outline
read, ID overlap, early observation, added settlement debt, using
the private list as a constructor destination, merged key identity,
split handle identity, reversed Map order, and loss of progress.
Exclusion controls witness grants before H in both orders and both
retention and successful late service after EOF.

Eligible scope is only this two-word, one-author positive LLP 0117 B4
slice with fixed row delivery and the two demand programs. The check
abstracts complete row framing. It does not cover arbitrary byte cuts,
alternate demand programs, other graphs or orders, empty native
definitions, other native byte types or scalar families, or the full
ordinary leaf inventory. It gives no cutoff, whole-row closure,
scope-wide all-order coverage pass or change to the existing counted failures.

### Reproduction

Use lock-matched dependencies and stamp-matched offline artifacts.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightClosedOutline --timings
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

For the recorded source replay, use the repository archive
`d5a96215^` (`9637fccc`) with lock-matched dependencies. Set
`react_artifacts` to the stamped `.react` directory for React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.
Run from the archive root:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-closed-outline-source.mjs "$react_artifacts"
```
