# Flight ordered Map and Set correspondence

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node client and server (Node webpack)

## Intent and status

This supplement to [LLP 0093](0093-flight-wire.explainer.md) explains the proposed native Map and Set constructor step for complete ordinary input lists, and the proposed producer and decoder correspondence for the addressable acyclic fragment below. The source argument applies to the Node webpack pin
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. React 19.3.1 is a separate
black-box check, not a source equivalence claim.

Checked credit is limited to the cited
model configurations and rulings. Broader claims remain open.

## Behaviour

### B1: Preserve iteration and allocation, not just content

TLA tree/l4/flight-wire/FlightWireCollections.tla#CollectionRoundTrip

The Map copies the decoded pairs in authored iteration order and the Set
copies the decoded members in authored iteration order. Construction does not
copy the objects referenced by those positions. For the addressable fragment,
a shared array is the same allocation at its Map key, Set member and ordinary
model path, whereas two equal-content authored arrays remain distinct.
Which first visit gives an array its address can change with settlement
order. The address itself is not an observation.

### B2: Construct after the input outline is ready

TLA tree/l4/flight-wire/FlightWireCollections.tla#ReadyInputs
TLA tree/l4/flight-wire/FlightWireCollections.tla#CanDrain
TLA tree/l4/flight-wire/FlightWireCollections.tla#Completes

A constructor consumes the completed input list. An alias reads the completed
selected slot, not a parser placeholder. For the acyclic row dependencies below, the proposed source correspondence would compare observations across arrival and demand timings under full delivery and service. The checked collection profiles are specified in B3 and Bounded sensitivity. This is not
a claim of promptness or that fulfillment of the enclosing value implies
settlement of all its Promise fields.

### B3: checked bound for two ordinary result graphs with collection aliases

TLA tree/l4/flight-wire/FlightCollectionBound.tla#Publication
TLA tree/l4/flight-wire/FlightCollectionBound.tla#ResultsMatch
TLA tree/l4/flight-wire/FlightCollectionBound.tla#CanFinish
TLA tree/l4/flight-wire/FlightCollectionBound.tla#Finishes

In pinned webpack Node production, take the two B1 authors with and
without root fields `a` and `b`. In each, three independent pending
root fields fulfill with ordinary records. The Map result has a Map
with keys `a, b` and values `"first", "second"`, an ordinary path to
`a`, and an empty Map. The Set result has a Set with members `b, a`,
a path to `b`, and an empty Set. The distinct arrays `a` and `b` both
contain `["fruit", 7]`. The third result has paths to all four
constructors themselves. Its fields and the other outcomes are fixed
before choosing either settlement order.

Use prompt pipe on an accepting writable, with the root batch followed
by one batch per settlement. The Map and Set tasks can settle and fully
retry in either order, and the alias result retries last. Model roles
are root 0, Map 1, Set 2, alias result 3. On either walk the first
collection's lists get IDs 4 and 5, the second's 6 and 7. For the root
anchor, both lists read fields of 0. Otherwise the first list defines
the arrays, and the second list and both ordinary paths read 4. The
last result reads collection and empty slots of 1 and 2, not slots
inside an outline. Thus each strong edge points strictly back in
physical occurrence order, and every read traverses an ordinary
path or ends at a constructor destination. The four exact native words
are 337 bytes for either root-anchor order and 323 and 315 bytes for
the outline-anchor Map-first and Set-first orders respectively. The
native adapter checks all row text and boundaries against these
recipes before replaying the captured bytes.

Each word contains only newline-delimited ASCII JSON model rows with
single-digit IDs and no embedded line delimiter. With stable, ordered
buffers and normal EOF, [LLP 0100 B1](0100-flight-row-completion.explainer.md#b1-a-frame-produces-one-complete-occurrence)
projects every FIFO byte partition to exactly those row receipts.
Partial rows do not publish, and a multi-row chunk is a particular
sequence of consecutive receipts. The model allows service between
any two receipts, even where one host callback would not yield.
Initialization can read only complete retained rows, filling each
once. A demanded alias result may initialize its two prerequisites
even before a public demand for either sibling result. The eager and
retained paths use the same mapper and destination by B2. Demand is
once per designated result after observing the root handles. The
fair service check also permits demand after normal EOF and requires
all four public observations, not merely arrival of the root or
visibility of three handles.

The checked bound is the four start states (two anchors and two
orders), eight rows per word, and this complete-demand program.
There is no cutoff for larger graphs. This is W for those four words
and a producer witness for the named phased schedules, not P for
arbitrary batching, host pressure or settlement programs. Other
nesting and sharing, additional address placements, binary leaves
from LLP 0097, mixed outlines, cyclic/deferred writers, abnormal
delivery, and other builds are not closed by B3.

<a id="b4"></a>
### B4: Retain the two R-093 differences on the current pin

TLA tree/l4/flight-wire/TraceOutlineOrders.tla#ConstructorHome

Use the [collection row boundary](0096-flight-wire-collections.explainer.md#collection-row-boundary)
authors on production Node at bd1b10d8245d. Wait for root and
then for the first result write before the second settlement.
For each kind and order demand before rowwise or bytewise receipt,
or after rowwise receipt and normal EOF. Check the two handles,
ordered scalar contents and native brands. Compare the actual row
IDs and constructor tokens. A registered field first supplies
`$2:collection` to the bare result. Bare first gives the field a
new constructor and the two objects are distinct. Both R-093
discrepancies remain enrolled. The registered case gives no
identity guarantee outside its premise.

## Sources

- OBSERVED B4, `Source packages/react-client/src/ReactFlightClient.js:2891@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-client/src/ReactFlightClient.js:2898@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:4346@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4371@f732f2ad70f3`
  take the native iteration snapshot and emit `$Q` or `$W`.
  `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`
  creates and retries a fresh outline with no key path or implicit slot.
- `Source packages/react-server/src/ReactFlightServer.js:3505@f732f2ad70f3`
  registers a context-free task root. The ordinary descent
  (`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`)
  and deduplication (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`)
  reuse a previously written reference or extend the registered parent
  address before the constructor or array branch.
- `Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`
  assigns the fulfilled model and pings its strong task.
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  registers the ordinary resolved model root before emitting its object walk.
  The client's `$@` case returns the chunk handle without making its completed
  value a prerequisite of the enclosing field
  (`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`).
- `Source packages/react-client/src/ReactFlightClient.js:3175@f732f2ad70f3`
  selects the constructor mapper. The mappers call native constructors
  (`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`).
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  revives arrays and record slots in place.
- `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  initializes retained rows on demand, traverses own record and array slots,
  and applies the mapper on the initialized path.
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
  records the destination, path and mapper on a wait.
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  handles arrival, and
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  traverses, maps, writes the destination and pays the dependency.
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  wakes listeners when the handler drains.

## Invariants

- INV-WIRE TLA tree/l4/flight-wire/FlightWireCollections.tla#CollectionRoundTrip
- INV-WIRE TLA tree/l4/flight-wire/FlightWireCollections.tla#ReadyInputs
- INV-WIRE TLA tree/l4/flight-wire/FlightWireCollections.tla#CanDrain
- INV-WIRE TLA tree/l4/flight-wire/FlightWireCollections.tla#Completes
- INV-WIRE TLA tree/l4/flight-wire/FlightCollectionBound.tla#Publication
- INV-WIRE TLA tree/l4/flight-wire/FlightCollectionBound.tla#ResultsMatch
- INV-WIRE TLA tree/l4/flight-wire/FlightCollectionBound.tla#CanFinish
- INV-WIRE TLA tree/l4/flight-wire/FlightCollectionBound.tla#Finishes

## Model

### General constructor step

Let an authored finite Map have iteration list of pairs `(k_i, v_i)`,
and an authored finite Set have iteration list `x_i`. Suppose the input
outline has exactly those positions, in order, with each leaf decoded to
its related value. For the keys of the Map and the members of the Set,
require preservation and reflection of their native equality
(SameValueZero). For object entries this premise means a common
allocation for shared identities and different allocations for distinct
identities. It is stronger than equality of the bodies of the arrays.

Induct on the length of the ordered prefix. The empty prefix gives an
empty collection. Each next Map key or Set member is absent from the
previous prefix because native iteration lists contain no duplicate keys
or members and the relation reflects and preserves equality. Therefore
insertion extends iteration by exactly one position. The inserted key
and value or member is the decoded value itself, not a new allocation.
The whole constructor takes one fresh collection identity. If that
constructor slot is later referenced by identity, its allocation is
returned as-is rather than running the constructor again. This explains
the constructor step for any finite length with these premises,
including Map values containing retained references. It does not by
itself establish those premises for another wire constructor. In
particular ordinary-record projection's record projection is not permission to merge distinct
Map keys or Set members.

### Producer and decoder correspondence for the restricted fragment

Take immutable same-realm built-ins with ordinary iteration, plain records
with defined enumerable data fields (safe address names without colons
or `__proto__`), dense plain arrays, and exact scalar leaves such as
short strings, booleans, null and finite numbers other than negative zero.
Use a finite acyclic authored graph. Strong native Promises, if present,
are independent root fields that fulfill once with fresh ordinary records.
There are no contextual slots, custom serialization hooks, suspension
inside a walk, deferred writers, or graph-affecting diagnostics.
Consider only placements with these conditions:

1. Each retained object has one defining encounter, at a fresh task root
   or a slot whose chain of parents already has an ordinary address.
   Subsequent encounters use that address. Check this on the authored
   walk and source registration branches, before decoding. Do not count
   paths through the interior of a revived Map or Set as ordinary
   addresses. A path may end at the slot holding one.
2. Inline pair and member lists are dense. Any strong read between model
   rows, including each constructor's read of its list, goes to a
   prerequisite in a finite DAG. No same-row identity reads are used in
   this argument. The Promise handles themselves are not such reads.
   This is a condition on the source-induced row graph, not implied by
   acyclicity of authored object edges alone.

On the producer, induction over the visited slots registers a defining
root or extends an existing address through a plain field or array index.
A fresh Map pair list starts at an outlined root. Its pair index registers
the pair and the pair's index zero registers the key, unless already
registered elsewhere. A fresh Set list likewise supplies a direct member
index. This works when the first address is in either outline, even
though the outline is not a public value. `Array.from` retains iteration
order and the original entry references. Later encounters produce path
references, not additional inline definitions. Different authored arrays
are different keys of the producer dedupe map, so equal contents cannot
merge their defining visits.

For decoding, induct on a topological ordering of the induced DAG.
Parsing a defining array gives one allocation for its own slots.
A strong read from a ready row uses the finalized slot immediately.
If the row is missing or blocked, the waiter carries the same path,
destination and mapper until completion. Since there is no returning
dependency, no cycle cut is needed. The last prerequisite write drains
the handler after its destination is filled. A collection mapper thus
receives the final list in either case and the constructor proof
applies. Each demanded row initializes once. For the covered strong
Promise fields, demanding the successful outcome uses the same row
argument, separately from reading the enclosing model. The proposed progress argument uses a next ready prerequisite in a finite DAG after complete delivery. Servicing that work is the candidate route to the same graph observations across byte delivery and demand timings. Between different
qualifying authored walks this equality is up to allocation renaming,
never raw row IDs.

### Concrete correspondence

The fixture uses two distinct arrays of equal content. The Map keys
are `a, b` and the Set members are `b, a`. Each settled record has a
separate ordinary path to one of them and an empty collection control.
In the root-anchor variant `a` and `b` are additionally root fields.
In the other variant the first settlement creates the definitions.
In the pin production capture, the Map-first outline holds definitions
at `$3:0:0` and `$3:1:0`. The Set-first outline instead holds the
definitions at `$3:1` and `$3:0` respectively. The second collection
outline and both ordinary paths use those addresses. In the root
variant the outline lists use `$0:a` and `$0:b`. The constructor
tokens point to outline IDs, not to the public sibling collection.
These graphs meet both placement conditions without a self-row read.

### Bounded sensitivity

The model allocates symbolic identities with identical array bodies.
Arrival and initialization are separate transitions and are independently
scheduled where enabled. Every missing row can arrive before or after
its prerequisites. Only an arrived row may initialize, and each eligible
initialization must be selectable without waiting for unrelated rows.
A step changes one arrival or one initialized slot and preserves the
anchor origin. The definition step may represent inline
work within an actual outline, not an extra wire row. The model
compares the initialized Map, Set and separate paths to independent
authored observation sequences. Fault runs make the Map snapshot early,
split a path alias, merge equal-content keys with native overwrite
semantics, or reverse Set iteration.

With explicit bounds, the cfg sets the cardinality and allowable anchor origins.
The main config has two arrays and Map, Set and ordinary-path
origins. The alternate has four arrays and Map and ordinary-path
origins. The standalone zero-count config uses the ordinary-path
origin. It still requires both empty constructors and the empty path
to initialize. Its empty observations exercise readiness and drain.
Iteration order and alias separation are exercised by the nonempty profiles. All three explore to exhaustion,
including eventual drain under weak fairness of the finite abstract
work action. They do not simulate parsing individual bytes, prove
producer placement, or establish coverage of all collection graphs.

## Rulings

This fragment adds no identity exception under ordinary-record projection
and no content exception under error and field projection. Earlier assumptions are unchanged. Decoded convergence governs the separate final-tree implication. B3 records a checked-bound ruling for the four exact words. The full INV-WIRE obligation is not closed.

## Verification and completion

At bd1b10d8245d, `pnpm flight outline-orders` checks twelve R-093 deliveries under R-129. Restoring either split identity, using a second marker for a registered Map or losing registered Set identity violates `ConstructorHome`.

```sh
pnpm flight wire-collections -- "$report_dir"
NODE_ENV=development pnpm exec node harness/flight/flight-wire-collections.mjs pin
NODE_ENV=production pnpm exec node harness/flight/flight-wire-collections.mjs pin
NODE_ENV=development pnpm exec node harness/flight/flight-wire-collections.mjs release
NODE_ENV=production pnpm exec node harness/flight/flight-wire-collections.mjs release
```

The harness uses the public webpack Node producer and consumer with empty
manifests. It captures unchanged bytes in three phases with both settlement
orders, then checks early demand with phase delivery and byte-at-a-time
delivery, and late demand after complete retained delivery. The early
schedules check that only the first outcome has published at the first
settlement boundary. Both modes and builds check ordered iteration,
contents, shared identities and the two equal-content distinct controls.
Reports contain the exact captures and SHA-256s for the bytes and loaded
bundles. Replay does not reorder emitted rows or manufacture bytes.

What remains is to classify collection placements outside the restricted
fragment, including unaddressable first visits, same-row references and
cyclic or deferred initialization. For mixed collections, prove each
key/member equality relation and each child projection separately,
including record keys, binary views, elements, thenables and Errors.
Then compose with the rest of the grammar and its convergence obligations:
partial streams, text and binary dispatch, stream/iterator ordering and
termination, weak references, ledger/debug interactions, and suspension
and context-dependent reservation. These do not follow from the ordered
list induction or from the bounded tests.

The `wire-collections` launcher runs main, alt and the manual
zero-count profile, plus the four fault controls above.
The model checker runs main and alt and the registered mutant in
`tree/l4/flight-wire/wire-collections.mutants.mjs`. It makes the reverse
control unconditional in alt and violates `CollectionRoundTrip`.

For B3, use an existing lock-matched native everystate 0.4.7 and a
stamped pinned production build. Both commands are offline.

```sh
pnpm flight collection-bound -- "$report_dir/model" "$everystate"
FLIGHT_ARTIFACTS="$artifacts" FLIGHT_COLLECTION_BOUND=1 NODE_ENV=production \
  pnpm exec node harness/flight/flight-wire-collections.mjs pin > "$report_dir/native.json"
```

The baseline explores 10,730 generated and 3,136 distinct states with
zero queued and checks eventual completion on the full state graph.
Seven faults are detected with the same checks enabled: premature
publication, merged equal keys, reversed entries or members, a split ordinary
alias, outline-owned constructor identity, and re-construction on an
alias read. The native report records 16 replays, covering eager phase
and bytewise delivery, and post-EOF demand with and without first
demanding aliases ahead of the sibling results. It includes the exact
captured words and bundle digests.

<!-- Ruling records -->

## R-093

Flight wire, ordinary-record projection and post-rejection service. REACT-BUG at the pinned webpack Node
production build. For the exact shared Map and Set authors in the
[collection admission audit](0096-flight-wire-collections.explainer.md#collection-row-boundary), bare
Promise result first reconstructs two collections and field first
preserves one. Both legal orders finish with the authored iteration.
The written LLP 0117 admission test covers both. Bare-result publication
can skip retained registration of the constructor result. INV-WIRE
keeps the alias partition observable. The allowance applies only to
these two authored pairs and their audited schedules. The check must
retain the disagreement and record it as a failure. A black-box run on React 19.3.1 webpack Node production reproduced both
partitions and all four wire digests. The release run does not extend the
pinned allowance. The checker retains two FAIL rows under the exact
R-093 allowances enrolled in `d4cf385`. No change to producer
behavior or the surplus-read and late-pipe allowances.

## Collection row boundary

Base `5161603`, React `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The rows can share the ordered-input, destination and retained-demand
arguments. They cannot share a positive whole-row ruling. A Promise can
publish a bare Map or Set successfully without registering that collection
as a source address. Authored acyclicity, earlier publication and a
syntactically ordinary task-root path do not imply registration.

### Source and completed-pair evidence

For either native kind, root is `[p, q]` with two independent pending
native Promises. The fixed results are the collection itself for `p`
and `{collection: sameCollection}` for `q`. Entries are ordered exact
short scalars. Pipe on an accepting Node writable, wait for root,
settle either Promise, wait for its batch, then settle the other.
The public replay ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/values/collection-row-boundary.mjs`)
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
cuts before the newline) and demand after normal EOF. Every replay completes. Identity differs after both results fulfill.

The [paired model](../conformance/flight/flight-collection-row-boundary/FlightCollectionRowBoundary.tla)
checks the two orders with separate demands, FIFO, publication and
fair completion. Whole ASCII rows use LLP 0100 B1. The public replay
checks payload and order. Identity requires both results and EOF.
Run `pnpm exec sh conformance/flight/flight-collection-row-boundary/check.sh`
for the actual graph, the named Identity failure (exit 12) and the
RegisterBare sensitivity control.

Native everystate 0.4.7 explored 1,990 generated / 688 distinct states
with completion and publication enabled, and rejected the identity
invariant when enabled. The registered control explored
1,154 generated / 440 distinct states and passed. Both exhaustive runs left zero states queued.

The reduction does not let one reduce an arbitrary counterexample to either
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

The recorded pre-refresh run used archived commit `deedd338`
(`deedd338:docs/support/flight-collection-row-boundary/check.sh` and
`Flight case: collection-row-boundary`) against a
lock-matched dependency checkout and existing `.react` directory stamped for
React `f732f2ad70f3334c7631b4cf7da413b0471521ea` (in the current checkout the model and check live under
`conformance/flight/flight-collection-row-boundary/`).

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
