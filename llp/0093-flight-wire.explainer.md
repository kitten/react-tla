# Flight wire composition and Suspense

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node transport and React DOM

## Intent and status

The wire contract composes the [server](0091-flight-server.explainer.md) and
[client](0092-flight-client.explainer.md) leaves for successful strong
thenable delivery over Node webpack. It distinguishes the full-grammar contract
from the checked slice and records the round-trip qualifications under the identity and content projections. No bundler lookup or server actions. The
unbundled registry package is a security placeholder, not a second binding.

## Behaviour

### B1: Successful encode and decode preserve the value

The model grammar is a root record with a string label and an ordered,
nonempty vector of independent strong thenables, each eventually fulfilled
with a string. Equality compares the label and the vector's length and
the string at each position after settlement. It ignores object and
thenable identity, wire IDs, presentation timing, and debug metadata.
The observed DOM equality compares the host tags and ordered text/children
of the fixture, including the root heading and one span per position
at completion. Matching HTML alone is not the value oracle.

TLA tree/l4/flight-wire/FlightWireContract.tla#RoundTrip

### B2: Admissible complete deliveries agree

For a given response, the data consists of one root frame and one terminal
value row for each distinct referenced ID. A schedule delivers each complete
logical row once, after server publication, then ends the client stream.
Neither an unresolved forward reference nor a child arriving before first
root read forbids the schedule. A byte transport delivers each row's bytes
in order, with no interleaved prefixes or gaps. Permuting rows before
framing a stream is not reordering TCP bytes in flight. The concrete
fixture retains leading connection metadata and carries any supported
same-ID development attachment immediately before its row. No claim is
made about reordering arbitrary Flight rows with ordering constraints.

The second client starts fresh, on the same immutable server output.
The checker compares two independently reached completed decoded models
(the label and ordered fulfilled slots), not host trees. Decoded convergence requires
completed decoded equality for every legal arrival order with fixed authored
inputs and outcomes. The final rendered tree implication below is separate.

TLA tree/l4/flight-wire/FlightWireContract.tla#OrderIndependent

### B3: The bridge respects both leaves

A server publication combines settlement and append in one abstract step.
Root receipt projects one root-reference row per branch and decodes the
label in the adapter. Each projection renames its own child to local
slot 1. The root schema reserves global ID 0 and maps the i-th position
to logical ID i. Concrete IDs are normalized by the position of the
strong reference in the actual root row, never by arrival order.
Each child feed updates only its projection. A root read demands all
root projections. Each branch may be demanded only after the root makes
the handle visible. End closes all projections. Each adapter step
at a reachable state must be accepted by the corresponding leaf
relation. Duplicate rows, missing rows, errors and abort are outside
this successful wire slice, not forbidden by earlier leaf contracts.

TLA tree/l4/flight-wire/FlightWireContract.tla#LeafRefinement

### B4: The explorer cannot hide completion behind its bound

Before the second session completes, an offer is enabled. For a width of
`n`, a complete pair takes exactly `6n + 8` offers. The producer reserves
`n` slots and publishes `n + 1` rows once. Each client receives
`n + 1` rows, reads the root, demands `n` children and ends. One `Again`
separates the clients. The shipped budgets of 20 and 14 are reached at
completion for widths two and one respectively.
While budget remains, each enabled event must have a successor shared
by the wire offer and the explorer. The transport refinement checks
this against the public event guard as well. The zero-budget wire
caller and the panel caller each require every permitted event in
their own driver. The panel derives the guard with `ENABLED` on the public
`Offer` relation and requires the corresponding step to advance its count.
This catches a dropped replay or a driver that
allows a root read only after end, even if other steps remain possible.
Enabledness is not fairness.
Actual completion assumes settlement, delivery, end and demand, and for
the DOM fixture a renderer that gets to run.

TLA tree/l4/flight-wire/FlightWireContract.tla#Progress
TLA tree/l4/flight-wire/FlightWireContract.tla#Exhaustive
TLA tree/l4/flight-wire/FlightWireCaller.tla#Caller

TLA tree/l4/flight-wire/FlightPanelCaller.tla#Panel
TLA tree/l4/flight-wire/FlightTransportRefinement.tla#TransportRefinement

#### Streamed panel

Import [FlightTransportContract](../public/contracts/FlightTransportContract.tla)
through `@0no-co/react-tla/contracts/flight-transport.tla`. The
[caller](../tree/l4/flight-wire/FlightPanelCaller.tla) sets `Branches` to its
own width. Run `react-tla check --only FlightPanelCaller` for the
two-panel example or select `FlightPanelCaller.alt` for one branch.
[TransportRefinement](../tree/l4/flight-wire/FlightTransportRefinement.tla)
compares the initial state, enabled events, next observations, readiness and
completion to the wire model at both bounds above. Check all offered
successors for each event on both sides. An extra successor for another
publication is invalid even when the correct publication is also offered
and the reachable state set is unchanged. Its mapping reads private
state. Library callers use only the public event relation and observations.

| Webpack Node entry | Observation | Limit |
| --- | --- | --- |
| `react-server-dom-webpack/server.node` → `renderToPipeableStream` | Reserve and publish complete logical rows | No writable callback or byte timing |
| `react-server-dom-webpack/client.node` → `createFromNodeStream` | Feed rows, read the root and demand visible handles | No parser or loader equivalence |

These paths identify the [binding fixture](../harness/flight/flight-wire.mjs).
The DOM server API with the same render name belongs to Fizz. G83 still
excludes bundler integration.

1. Under `flightIndependentStrings`, supply an immutable function mapping
   position 0 to `"panel"`, 1 to `"$news"` and 2 to `"weather"`. The last
   two positions are independent successful strong references. Use the
   validated plain and doubled-dollar grammar. Arbitrary strings, including
   lone surrogates ([LLP 0327](0327-flight-lone-surrogate.explainer.md)),
   are outside this comparison.
2. Under `flightRowDelivery`, start at `Initial(input)`. Pass each event
   through `Offer(before,event,after)`. For example, reserve 1 and 2, publish
   0, 2 and 1 and feed 0. Use authored positions even if wire IDs differ.
   Each child maps to slot 1 of a separate decoder with root slot 0.
   ReadRoot makes both handles visible. Demand 1 and 2, then feed 2.
   In `View(after).branches`, weather is fulfilled and news still waits.
   Feed 1 and Finish. Never feed twice or before publication. Preserve
   within-row bytes, framing, metadata and channel order. A second receiver
   starts with Again after completion and reads the same output afresh.
   The caller saves the first result separately.
3. Under `flightDemandProgress`, require actual settlement, delivery, normal
   end and visible demand to obtain completion. Finish can precede demand.
   Ready observes fulfillment. Compare `Tree` only at Complete. The result
   is panel, news and weather in authored order, even after reverse arrival.
   A child-before-root replay supplies no producer scheduling guarantee.

To check presentation separately, project **one** visible handle into the
[client bridge](0092-flight-client.explainer.md#b6). That profile has no
escaped tokens. Map a successful branch to its own plain model token and
a pending branch to a waiting read. An urgent suspension can show fallback.
A background update can keep the shell visible. Server errors and missing
rows at EOF are separate decoder inputs, outside successful transport.
Neither a combined renderer guarantee nor eventual recovery follows.

For abort or stalled writes use the [server model](0091-flight-server.explainer.md).
For arguments use [ordinary replies](0294-flight-ordinary-reply.explainer.md),
[multipart](0296-flight-ordinary-multipart.explainer.md) and
[reply values](0298-flight-reply-values.explainer.md). For invocation and
results use [actions](0295-flight-server-actions.explainer.md),
[progressive forms](0297-form-progressive-enhancement.explainer.md) and
[action results](0300-flight-action-result.explainer.md). The
[byte-stream profiles](0259-flight-paired-stream-isolation.explainer.md)
require exclusive backing for the positive case. Disjoint ranges of a
shared allocation can still detach together at native enqueue (R-100).

### B5: Incomplete fragments do not settle a pending reference

The fixture commits fallback before either referenced value is available,
then observes one branch reveal while the other remains in fallback.
Both branches resume in their authored positions. The other schedules
reverse the two deliveries and place one child before the root. The
captured model rows are sliced in-order inside the ID/header or payload,
before the terminating newline, and inside the root's UTF-8 code point.
The harness compares listener observations, DOM snapshots and pinned
chunk stages across incomplete fragments. Replay treats fragments as
stuttering and requires both matching projected observations and a
complete end. The launcher supplies hidden abstract reservations and
publications. For the live case it inserts each publication at the first
fragment for that slot, and for captured deliveries it inserts all
publications before input. Before reducing the replay words to a set,
the launcher verifies the build, mode and all three schedules. It requires
the three fragment checkpoints before each feed, the two demands after
the root feed and the final end in the intended order. This catches a
schedule or fragment lost consistently in every build. The launcher
checks the original label before symbolic renaming. It also checks
the three pinned stages at each checkpoint, allowing the retained child
to initialize early under profiling. A development debug attachment can
already leave the pre-root child pending at its first fragment. Its
reservation then stays fixed through the remaining fragments. A retained
child may advance from a recipe to fulfillment during a root fragment
in development. Every subsequent sample must preserve fulfillment.
The harness checks the renderer and stages. Before projection the
launcher also compares the captured data rows with their authored
values, reservation IDs and settlement order. Pinned reservations
precede the root model that names them. Each stream delivers its
development attachments and data rows before its single close.
Check these events in order, the HTML at every cut and the live
commit history. The replay observation consists of the root result kind, label,
branch results and closed flag.

TLA tree/l4/flight-wire/TraceFlightWire.tla#Replay

### B6: Binary rows do not encode a view's backing-buffer edge

A record may carry an `ArrayBuffer` and a `DataView` over that same
buffer. The two rows encode a buffer and a view's byte window, but
neither row encodes a link from the view to the separately sent buffer.
Consequently `record.view.buffer === record.buffer` need not survive
an otherwise successful round trip. This is ordinary serialisation with
no actions, module lookup, debug dependency, cancellation or invalid
bytes. Backing-buffer projection allows this specific loss in the value comparison. Shared
ArrayBuffer storage between typed arrays or DataViews, or between an
explicit buffer and a view, need not survive. This rule is prose-only.

<a id="b7-round-trip-still-requires-ordinary-object-identity"></a>

### B7: Ordinary records need not retain shared identity

Callers cannot assume that a shared ordinary record remains shared.
Colon-bearing field names cannot register the record in the server's
path dedupe map. Without an existing entry each occurrence can be
encoded inline and revived separately. Ordinary-record projection permits this
loss of identity, not a change to either record's fields or values.
This rule is prose-only.

### B8: Production Error data loses its authored message

An Error passed as model data, rather than thrown, reconstructs as a generic
Error in production. Differing authored messages can produce identical
complete output. The client must still produce an Error, not a record,
string, null, rejection or missing field. An Error value has no production
digest. This is a content projection, not an identity exception.

Development keeps the supported Error content, including the name, message,
cause and aggregate entries. React parses, filters and reconstructs the
diagnostic stack rather than transporting its original string (R-085).
An empty development message becomes React's explicit no-message fallback
(R-086). These are separate qualifications, not permission to ignore
nonempty messages or to collapse causes or aggregate entries. This rule is
prose-only.

### B9: Plain records need not preserve own undefined fields

For value round-trip only, omit a plain record's own enumerable string-keyed
field edges whose value is undefined. This does not omit the root undefined
value, any array position, any defined field, or undefined values in
dedicated containers. The byte parser's plain-record branch deletes such
keys and the server explicitly mirrors that behaviour when building tee
copies. The authored-versus-decoded projection does not apply when
comparing two decoded results for arrival-order independence.

TLA tree/l4/flight-wire/FlightWireOps.tla#ProjectedRoundTrip

### B10: Retained operations initialize to a normal form in the ordered-stream slice

This second model uses immutable logical operations, including a root
outline, an outlined record target, and a stream with start, two items
and close sharing one ID. The first item depends on the record target,
the second is an independent array containing undefined. Publication
and delivery respect the same-ID order. Demand, target initialization,
stream drain, and transport end can interleave. Decode observes the
retained target only after initialization. Stream drain can lag delivery
but cannot let the array overtake the blocked item or let close bypass
either item. The result is checked against an authored record whose
defined field is retained and an authored array whose undefined position
is retained. No sorting of decoded results is needed. All unfinished
states have a state-changing next step. Publication and receipt prefixes
are checked against the authored ordinal sequence and outline addresses
independently of
the wire metadata. Every enabled publication, receipt, demand, record
initialization, root read, stream step and end must remain individually
available, with only one operation per step. The model does not assert
scheduler fairness.

TLA tree/l4/flight-wire/FlightWireOps.tla#DecodedNormalForm
TLA tree/l4/flight-wire/FlightWireOps.tla#CanFinish

### B11: Committed paths and object-stream prefixes refine a fixed acyclic graph

Whole rows can be retained before initialization. A committed model or
item has the fixed observation of its initialized dependencies. Opening
an object stream exposes a stable handle, not its eventual contents.
Enqueues extend only the producer-ordinal prefix. The controller closes
after the last enqueue. Transport end records delivery completion and
cannot stand in for stream close. Neither bounded fixture can strand work
before the root, stream and transport are complete. For each fixture
the check derives stream predecessors, requested dependencies and
commit eligibility independently from its fixed graph. Every eligible
receipt, demand, commit and end must advance its own field. Each model
commit follows receipt and demand. A payload write must also mark its
occurrence complete in the same step. Enqueued length reflects exactly
the committed stream items. The authored item values are independent of
the decoder's local fruit and array constructors.

TLA tree/l4/flight-wire/FlightWireDecoder.tla#InitializedPaths
TLA tree/l4/flight-wire/FlightWireDecoder.tla#OrderedPrefix
TLA tree/l4/flight-wire/FlightWireDecoder.tla#NoStrandedWork

### B12: Authored paths survive changes in producer placement

For the anchored data walks below, a path resolves to an allocation
for its authored value, whether written inline or reached through an
outline. Two retained-identity paths resolve to the same allocation
exactly when they name the same authored object. Pending root attempts
do not begin the data walk. A resumed task reuses its logical obligation,
not a new authored position. Distinct stream handles stay distinct and
completed streams keep their authored item boundaries. The driver must
consume exactly the configured suspension and ping pairs, allocate both
handles before publication and admit either eligible branch as anchor.
It admits every fresh handle ID, eligible visit and stream end. A step
cannot reorder the item and copy or end their stream prematurely.

TLA tree/l4/flight-wire/FlightWireProducer.tla#AuthoredPaths
TLA tree/l4/flight-wire/FlightWireProducer.tla#ProducerProgress

### B13: A nested strong reservation can forward after suspension

A published strong reference keeps its reserved row ID. If a competing
ordinary task registers the pending value first, retry fills the reserved
row with a forward to that existing definition and leaves its address
unchanged. The parent remains blocked until both the forward and its
target are ready. The parent and a later use reach the same allocation.
The bounded driver checks stable IDs across steps, one ping per retry
and the configured number of additional suspensions. Installing the
target stays independent of retry, and each eligible reference must
be able to resolve. The check excludes inert and extra successors.

TLA tree/l4/flight-wire/FlightWireReservation.tla#StableReservation
TLA tree/l4/flight-wire/FlightWireReservation.tla#OriginalReference
TLA tree/l4/flight-wire/FlightWireReservation.tla#ReservationProgress

### B14: A simple row cycle drains without reading a hole

Each row in this closed ring provides a concrete shell and has one
strong backpatch slot for its successor's stable projection. A cycle
cut may consume that projection before every slot in the target row
is filled. Own-path traversal and any shallow constructor reads must
not cross a backpatch slot. On completion all slots match the authored
locations, including the closing inline alias. The root observation
is taken after the synchronous decoder work drains, not from a
reentrant listener on an individual chunk.
In B14–B16 each permitted receipt, demand, parse, individual cut or
wake, and observation must be selectable through the actual driver.
Each arrival adds one row and cannot also take demand. Input during a
synchronous drain is excluded in B15 and B16. A probe cannot substitute
for unfinished work. Observation requires
a quiescent ready root and changes only its own flag. B16 checks both
the root notice and the final observation independently.

TLA tree/l4/flight-wire/FlightWireCycle.tla#StableSlots
TLA tree/l4/flight-wire/FlightWireCycle.tla#CompletedRing
TLA tree/l4/flight-wire/FlightWireCycle.tla#NoStrandedRing

### B15: Root side waits survive a cycle cut

A ring with additional strong slots at its root may partially drain
while an acyclic target is missing. The cut still reads only a stable
projection of an allocated shell. A cut discharges its own slot, not
the other waits on its source row. The root cannot resolve until all
its side slots are filled. Once the requested rows arrive, the
native Promise observer sees the full authored graph after the final
synchronous drain, irrespective of which internal slot was cut.

TLA tree/l4/flight-wire/FlightWireBranchCycle.tla#StableBranchSlots
TLA tree/l4/flight-wire/FlightWireBranchCycle.tla#PartialDrain
TLA tree/l4/flight-wire/FlightWireBranchCycle.tla#CompletedBranch
TLA tree/l4/flight-wire/FlightWireBranchCycle.tla#NoStrandedBranch

### B16: Multi-cycle waits drain without requiring early root visibility

For finite strongly referenced row graphs with stable own projections,
cutting one wait does not require the newly exposed shell to be ready.
Detached listeners left unresolved are reattached, and the attached waits
between parsed handlers remain acyclic. Once all reachable rows have arrived,
demand and synchronous wakes fill every slot. A root Promise continuation is
a complete observation for the closed two-cycle fixture but is not by itself
a whole-graph completion signal when an off-root row has a side wait.

TLA tree/l4/flight-wire/FlightWireMultiCycle.tla#AcyclicAttached
TLA tree/l4/flight-wire/FlightWireMultiCycle.tla#MultiObligations
TLA tree/l4/flight-wire/FlightWireMultiCycle.tla#StableMultiSlots
TLA tree/l4/flight-wire/FlightWireMultiCycle.tla#NoStrandedMulti
TLA tree/l4/flight-wire/FlightWireMultiCycle.tla#MultiObservation

### B17: A deferred selection needs its writer, and migration does not pay

A reference through a deferred destination needs the unique writer to
have committed that slot before selection. Waiting for a handler that
owns the writer is sufficient on the ordinary ready path in the checked
slice. An eligible cut can instead select the pre-write placeholder. A lazy hop that transfers a live reference
changes its target and cursor, not its owner, destination or unpaid count.
Check for a returning path before an attachment becomes searchable.
The checked migration model assumes a finite, ordered cursor itinerary.
Neither a general producer guarantee nor a React simulation follows.

TLA tree/l4/flight-wire/FlightWireDeferred.tla#WriterBeforeRead
TLA tree/l4/flight-wire/FlightWireDeferred.tla#DeferredValues
TLA tree/l4/flight-wire/FlightWireDeferred.tla#MigratedDAG
TLA tree/l4/flight-wire/FlightWireDeferred.tla#MigratedProgress
TLA tree/l4/flight-wire/FlightWireDeferred.tla#ConsumesRank
TLA tree/l4/flight-wire/FlightWireWriterCut.tla#CutFootprint
TLA tree/l4/flight-wire/FlightWireWriterCut.tla#CompletedCut

## Boundary contract

| Owner | Input / observation | Relation or guarantee |
|---|---|---|
| Caller | `Initial(v)` with `v \in Inputs` | A fresh server and client response. |
| Server | `Reserve(i)`, `Publish(i)` | Single assignment. The adapter checks reserve, settle and emit against Server Offer. These are observations/choices, not public React API calls. |
| Transport | `Feed(i)`, `Finish` | Published terminal rows only, exactly once, end only after the full row set. In the model server close is collapsed into first client end. A concrete server may close earlier. |
| Client | `ReadRoot`, `Demand(i)`, `View(s)`, `Tree(s)` | Visible handles may be demanded once. Waiting is observable. `Tree` is meaningful as a successful result only when `Complete` and `Ready`. |
| Comparison driver | `Again` | Retain the first observation and the server's rows, reset all client state, explore a second schedule. |
| Composition | `Offer(s,e,t)` | Pure caller-facing relation on these events. Use `Offer` to check event membership and the resulting step together. `Enabled` and `Apply` operate on events already in `Alphabet`. Only the config driver counts events. |

This is a safety decomposition. No leaf assumes wire equivalence.
The server supplies unique IDs and stable payloads. The adapter assumes
a correctly framed byte stream and the supported payload grammar.
The client guarantees the meaning of a retained row on demand or a
later row for an already-demanded handle. Framing, UTF-8, JSON, actual
thenable callbacks and renderer commits are executable observations for
the fixture, not a claimed implementation-wide simulation proof.

## Sources

- COMMENTED strong thenable outline and wire decoding.
  `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`.
- COMMENTED Node input dispatch, byte framing and model resolution.
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:71@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`.
- COMMENTED Error serialization and diagnostic reconstruction.
  `Source packages/react-server/src/ReactFlightServer.js:5470@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4259@f732f2ad70f3`.
- COMMENTED deliberate mirroring of absent undefined record fields.
  `Source packages/react-server/src/ReactFlightServer.js:3701@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3920@f732f2ad70f3`.
- OBSERVED own-field deletion follows
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`.
- OBSERVED real fallback, reveal and final value in [wire evidence](0093-flight-wire.explainer.md#wire-replay-results).

## Invariants

- INV-WIRE TLA tree/l4/flight-wire/FlightWireContract.tla#RoundTrip
- INV-WIRE TLA tree/l4/flight-wire/FlightWireContract.tla#OrderIndependent

## Model

The configured models check escaped and ordinary string tokens at their
finite widths and alphabets. The proposed wider abstraction uses a
single token for an ordinary atom and a marker and payload for an
escaped one. It compares logical slots with stable IDs independently
of string contents. The wait-before-row and retained-read cases explain
the proposed componentwise agreement. The general transfer beyond the
configured profiles remains open.

The bounded profiles below are `.cfg` files in
[`tree/l4/flight-wire`](../tree/l4/flight-wire). Use
`react-tla check --only <profile-name-without-.cfg>` to select one profile.

| Profile | Exact inputs and bounds | Reachable case exercising the rule |
|---|---|---|
| `FlightWireContract`, `FlightWireContract.alt` | Respectively two branches, atoms `"a"` and `"$b"` with `"$b"` escaped, budget 20, and one branch, atoms `"x"` and `"$y"` with `"$y"` escaped, budget 14 | Reserve and publish all slots. Feed a child before the root in one client and after root read and demand in the other. Both sessions end with all branches demanded. This exercises the leaf offers, both INV-WIRE guards and the exact budget boundary. |
| `FlightWireCaller` | Two branches, `"caller"` at root and right, escaped `"$caller"` at left, budget 0 | Complete the first session and call `Again`. The caller can consume every offer in the second session and compare both completed observations at zero budget. |
| `FlightWireOps` | Six operations, including four with the stream ID. Record `gone` is undefined and `keep` is pear or plum. Second item is a one-position array with undefined. | Receive the items and terminal before the target, install the target, initialize root, drain both items and close. End can precede drain after receipt of every operation. |
| `FlightWireDecoder`, `FlightWireDecoder.alt` | Variant 1 has seven operations. Variant 2 has eight, adding an independent target dependency for the second item. | Deliver the stream prefix while its first target is missing. In variant 2, deliver the second target after the first item drains. Complete root, enqueue both items, close the controller and end transport. |
| `FlightWireProducer`, `FlightWireProducer.alt` | Respectively two suspensions with ID pool `{1,2}`, and zero with `{2,3,4}`. Two handles in both. | Consume the suspension and ping pairs where configured, publish the two handles and visit either branch first. Emit the shared item and distinct copy, then close both handles. |
| `FlightWireReservation`, `FlightWireReservation.alt` | Respectively ID pool `{1,2}` with one extra suspension and `{3,4,5}` with zero | Choose distinct reservation and definition IDs. Register a definition, consume the retry budget, forward, install, resolve the parent and visit the later alias. |
| `FlightWireCycle`, `FlightWireCycle.alt` | Two and four ring rows with probe budgets one and zero | Demand and parse the full ring. Cut a waiting slot, patch the rest and observe after drain. |
| `FlightWireBranchCycle`, `FlightWireBranchCycle.alt` | Two ring rows and one side row with one probe. Three ring rows and two side rows with zero probes. | Demand and drain the ring before delivering the last side row. The resulting partial drain exercises the unavailable-side guard. Finish the side waits and observe. |
| `FlightWireMultiCycle`, `FlightWireMultiCycle.alt` | Two petals, no side row and one probe. Three petals, side owned by handler 2 and zero probes. | Demand and parse the root and arm rows, classifying detached waits and filling reachable slots. The closed fixture checks the root notice. In the alternate, hold the side row back across root notice and deliver it before the final observation. |
| `FlightWireDeferred`, `FlightWireDeferred.alt` | Four handlers. Two references with one probe, or three with the returning inner wait and zero probes. | Receive the writer and commit the anchor. Select it before the inner handler arrives, then receive the inner handler. The returning case cuts the migrated wait. |
| `FlightWireWriterCut` | Two first-row choices, zero probes | Take each choice through first delivery, cut and wake. Both intermediate cut footprints reach their own completed states. |

The completion witnesses describe finite runs. Enabledness and rank
checks constrain the available moves. A scheduler may still stutter.

### Flight constructor inventory and value observations

The runtime type union and dispatcher at the pin are the source of this
inventory, not the constructors expressible by B1. The table describes
serialization images and candidate observations, not a ruling that all
other observations can be ignored. Server elements and lazy components
are evaluated on the server. Their accepted image is the resulting model,
not a closure that the client can invoke.

| Authored family | Wire form / reconstruction | Distinguishing observation |
|---|---|---|
| Null, boolean, number, undefined | JSON literals and markers for negative zero, infinities, NaN and undefined | SameValue for scalars, with property presence tested separately |
| String, bigint, symbol | JSON string with dollar escape, or length-tagged text; decimal bigint marker; global symbol registry key | Code units, integer value, registry key |
| Date | ISO marker for a valid Date | Timestamp |
| Record and array | JSON fields and positions, references to outlined IDs or to paths from those IDs | Enumerable own string keys and their values, array length and positions, array identity across paths. Ordinary-record projection omits ordinary record identity |
| Map and Set | Outlined ordered pairs or members, reconstructed as Map or Set | Ordered iteration with multiplicity, including identity of keys and members other than ordinary records |
| FormData and Blob | Outlined entries or MIME type and byte chunks | Ordered FormData entries including repeated names, and Blob type and bytes |
| Binary | ArrayBuffer `A`; Int8 `O`, Uint8 `o`, Uint8Clamped `U`, Int16 `S`, Uint16 `s`, Int32 `L`, Uint32 `l`, Float32 `G`, Float64 `g`, BigInt64 `M`, BigUint64 `m`, DataView `V` | Type and bytes, with the view-to-backing identity edge omitted under backing-buffer projection |
| Error value | Development `$Z<id>` outline or production bare `$Z` | Mode-specific Error content as in B8 |
| Iterable / iterator | Synchronous iterable materialized into an array or fragment; a self-iterator outlines a sequence | Yield order. Synchronous iterator return value is not encoded |
| Thenable and lazy result | Strong promise handle or lazy chunk; feature-gated weak thenables can also stay pending across close | Eventual fulfillment value, rejection or permitted non-settlement, not the timestamp or native Promise brand |
| ReadableStream | Object `R` or byte `r` start; model rows or byte `b` operations; close `C` or error | Ordered item trace, or concatenated bytes and BYOB support without enqueue boundaries (R-089), and terminal outcome |
| Async iterable / iterator | Repeatable `X` or single-shot `x` start; model rows; close `C` optionally carrying the return model, or error | Ordered yields, final return or rejection, and repeatable versus single-shot reading |
| React element | Element marker and positional model, including type, key and props; server-only element evaluation happens first | Client render tree with ordered children and keys under fixed render inputs |
| Flight ledger data / total | Feature-gated outlined ledger data and total handles | Inventory only. Eventual ledger result and bookkeeping correspondence are not established |
| Client/server/temporary reference | Client import row plus reference, outlined server reference, or lookup in a configured temporary-reference set | Inventory only. Module loading stays out with Node webpack, server actions remain action, and the empty-stub fixture has no temporary-reference set |

Component/error info records in the union may be ordinary record payloads
or debug metadata. Debug-only marker forms are not additional authored data
constructors. Only global symbols and supported named built-ins take their
respective value cases. Arbitrary functions, local symbols and class
instances do not gain a by-value encoding. This is a constructor inventory,
not a complete acceptance predicate for every host value or nesting.

The executable coverage for this inventory includes scalar special values
and large text, valid Date, simple/cyclic records and arrays, ordered Map/Set,
FormData/Blob, the complete list of binary tags, mode-specific Error,
synchronous iterable and iterator, strong thenable, host element and
server lazy component, object and BYOB streams, and both async iterator
forms. It is representative constructor coverage, not coverage of the
cross-product of nesting, identity, dependency and failure paths.
In particular the experimental `$w` weak status, ledgers, rejection
paths and reference lookups are source-audited, not tested by this
successful replay. The pin's `enableFlightWeakThenables`,
`enableFlightLedgers` and `enableFlightObjectReferences` follow
`__EXPERIMENTAL__` (`ReactFeatureFlags.js:85,96,99`).

Define the observation on authored and received values independently
of the wire. Use the rooted labelled graph after server element
evaluation, with the constructor observations above. An edge label
distinguishes, for example, an own field from an array position or the
ith Map key. Thenable outcomes and operation-indexed stream and
iterator results add labelled edges. Order, multiplicity, termination
and repeatability are value observations, not transport choices.

First remove the view-to-backing edge under backing-buffer projection. Retain binary type and
byte window, explicit buffer nodes and identity at explicit value paths.
The erased edge is not usable to test sharing by equality or writes.
For production compare an Error-as-data node as a generic Error atom:
omit its redacted name, message, stack, environment, subtype detail and
cause or aggregate edges. This does not omit elsewhere-reachable values,
change observations on enclosing data, or remove identity comparisons
between paths ending at Error nodes. The harness separately requires the
actual generic Error prototype and message and the absence of a digest.
For development compare supported name, message, cause presence and
value, aggregate entries and environment (use the request environment
when no string environment was supplied). Compare diagnostic frames
after the configured server filter, not the raw stack string. Compare
empty messages as the fixed no-message diagnostic, independently of
encoding or decoding. No general waiver applies to Error metadata.

Omit only the field edges specified in B9, on both sides of round-trip
equivalence, without consulting the encoded rows.

Then compare the resulting rooted graphs by their finite paths from
the root. Require the same paths and the same constructor and local
observations at each path, including outgoing labels. For every pair
of paths ending at objects other than ordinary record nodes, also
require agreement on whether the two paths reach the same object.
Here ordinary records are plain by-value record objects, not arrays
or dedicated built-ins. Ordinary-record projection removes the identity test for ordinary
record nodes, not the edges that lead to or from them.

R-090 under ordinary-record projection qualifies only a repeated successful top-level plain-array
item of an object stream. When both compared paths end at item roots for
the same authored array, and the authored walk has no independent ordinary
model address for that array, the round trip need not preserve that pair's
shared identity. Determine addressability from the authored visits and
registration rules, not from a decoded alias split. A stream ID and item
ordinal do not supply an ordinary model address. Item boundaries, order,
content and completion still match, and all other identity comparisons
still apply, including comparisons with distinct arrays and comparisons
of descendants. An array with an independent ordinary-model address does
not get this exception.

The structural comparison uses equality of observations. The narrow
R-090 waiver is a condition on the authored walk, not a general equivalence
between arbitrary decoded graphs.
Finite paths need not have a length bound. They observe cyclic values
without requiring acyclicity or equating a cycle with a record missing
a field. Equivalently, for a finite graph first compare matching labels
and observations by revisiting pairs of already compared nodes. For
any two such matched pairs, check whether their first nodes are the
same exactly when their second nodes are the same, subject only to the
ordinary-record and R-090 exceptions above.
A shared record and two equal copies can agree, but an extra field, a
changed value, or a change in sharing of a non-record descendant can
still distinguish them.

### Concrete delivery and logical schedules

For a fixed complete Node response byte word W, the transport delivery
relation is all partitions into consecutive nonempty byte intervals
whose concatenation is W, with end after the last interval. Empty events
have no data effect. This follows from the data/end callbacks on the
Node transport. The parser carries the row ID, tag, remaining length and payload
prefix across byte boundaries.
A frame is an ID in hex and colon, followed either by a newline-delimited
tag/payload or by a length tag, hex byte count, comma, and exactly that
many bytes. Binary payloads need not be UTF-8 or exclude LF. A length
header, UTF-8 code point, or payload may span callbacks. This relation
never changes byte order. The proposed framing transfer compares logical parser positions and
payload prefixes at equivalent consumed offsets across callback cuts. The
newline branch consumes LF only as a delimiter, and the length
branch uses its remaining count even when the payload includes LF.
The parser's byte-stream `b` path is special. It can enqueue a
prefix before row completion. Its framing observation must concatenate
bytes in order, not assert one enqueue per row. These framing facts
do not by themselves prove decoder or renderer equivalence.

Logical delivery across publication schedules is a separate relation.
Use operation instances `(channel, id, ordinal, kind, payload)`, not a
map from ID to terminal row. A schedule must deliver a published operation
once, preserve the start, ordered enqueues and terminal of each stream,
and end only after the operations on the channel. Ordered development
dependencies are retained as in B2. A reference is not by itself a
precedence edge between the reference's lexical occurrence and a distinct
value row. Outlined path lookups do depend on initialization of their
targets. This is a necessary discipline for comparing logical schedules,
not a sufficient permission to permute every different-ID pair. For B2 the abstract relation is complete by construction, not an
enumeration of the pin's possible server outputs. In the stream control
a different authored yield order is a different value, not an equivalent
delivery.

### Round-trip checks and counterexample

The [backing-buffer projection replay](0093-flight-wire.explainer.md#wire-identity-controls) shows identical
bytes for shared versus detached backing and for shared versus distinct
ordinary records under colon-bearing keys. After the backing-buffer and record projections those
pairs agree under the value comparison. Its changed-byte and
changed-field controls remain distinct.

The [historical ordinary-record projection replay](0093-flight-wire.explainer.md#ordinary-record-projection-scope-check)
observed that `Error("pear")` and `Error("plum")` encoded as the same
production word but kept different messages in development. B8 now
makes that production loss intentional in the comparison, without
ignoring other fields. The error and field projection replay retains both positive and negative
mode controls and checks development cause, aggregate entries, environment,
stack filtering and the empty-message fallback.

The plain records `{}` and `{fruit: undefined}` emit different model
rows but both decode without an own `fruit` field. This distinguishes
encoding from decoded equality. R-087 classifies the loss under error and field projection and
B9 qualifies the authored-versus-decoded comparison. The
[reconciled draft](0093-flight-wire.explainer.md#undefined-record-fields) retains
the presence witness. The qualification is independent of delivery.

### Publication-schedule relation at the pin

Use a witnessed execution relation rather than all permutations of decoded
frames. For fixed authored inputs (including the values or outcomes of
external settlements), a legal schedule has a producer execution and a
consumer execution connected by ordered byte queues. These are the source
transitions defining the relation:

1. Request work and task retries allocate IDs and enqueue writes, using
   `performWorkWithRequest`, `retryTaskWithRequest` and the serializers.
   A continuation can run only when enabled by its settlement or stream
   read. Within each ReadableStream or async iterator the controller start
   precedes its progress writes, the next read follows the current
   progress callback, and close/error terminates that sequence. No
   arbitrary permutation of IDs is introduced at the bridge.
2. At a flush, sample the actual request queues, including the writes
   queued as consequences of other tasks. Write debug sideband first if
   configured, and on main write imports, hints, feature-gated ledgers,
   in-band debug, regular output and errors in the order visited by
   `flushCompletedChunks`. Retain FIFO within each queue and atomic pairs
   through backpressure. This is priority **per flush**, not a global
   precedence between every row of each kind. In particular ledger
   backpressure can suspend the flush before regular rows. This rule
   preserves cross-ID producer dependencies without inventing them from
   lexical reference order.
3. A delivery consumes a nonempty prefix of the pending bytes of one
   channel. The queues contain only previously written bytes. Frame state
   is per channel, model state is shared. The parser can dispatch a
   completed data operation or an in-order byte-stream prefix. It cannot
   assemble a frame using bytes from both channels. Keep in-band
   metadata in its source position. When configured, a debug channel can
   supply a dependency in the shared response, so it is not an
   independently discardable prelude.
4. Run the client dispatch and initialization transitions induced by
   callbacks and renderer demand. An outlined cross-ID path is evaluated
   on its initialized target or deferred through the chunk's dependency
   mechanism, including cycle handling. A stream's queued model items
   and terminal continue after any blocked predecessor, not at whichever
   referenced chunk settles first. The relation records these dependencies
   rather than assuming that a row immediately yields a public value.
5. Each channel may report end only after its producer closes it and its
   pending bytes drain. Main end resolves ledger totals with a readable
   debug channel configured, and response close waits for both ends.
   Close handles unresolved chunks, not a synthetic successful model
   publish. In a successful comparison require the observations under
   test to complete. Do not classify a schedule as illegal just because
   its observations differ.

This operational relation gives a source witness criterion. It does
not reduce general realizability to a static dependency graph or prove
a client commuting theorem. The two live settlement orders meet the
criterion by running the actual producer and shipping each captured
frame in source order. The early-child synthetic replay is a separate
test of the client and B2, not evidence that this producer emits a child
before the root.

### Decoded convergence before rendering

Separate producer correspondence from consumer schedule independence.
Within one serialization, immutable operation occurrences carry their
payload and same-ID ordinal. Across producer executions, chunk IDs may
be allocated differently and the number or placement of outlines can
change. A bijection of allocated IDs is not a general correspondence
proof. Compare eventual decoded observations at authored value paths,
including identity where the contract retains it, rather than raw row
sets. Equal authored settlements also do not fix the wall-clock order
of their callbacks.

#### Fixed graph and observation

Fix a finite set of row occurrences with immutable payloads, one model
row per ordinary Flight ID, and one sequence per object-stream ID
(start, zero or more items, close). Each item is a distinct occurrence,
not another ordinary model at that ID. The root is a model occurrence.
Take JSON scalars, escaped strings and inline number/BigInt/undefined
tokens, plain data records and dense arrays, strong by-value outlines,
and references to object-stream handles. Record keys exclude the reserved
prototype key removed by the reviver. Outlined paths are fixed own
field or array index paths in the initialized target, and never traverse
stream internals. No user mutation, cancellation or effectful observation
intervenes. An outline in an ordinary record field must return a defined
value. The immediate reviver deletes an undefined field, whereas the
delayed callback writes its resolved slot. R-087's authored-field
projection does not justify equating these decoder operations. Inline
undefined follows the reviver rule, and arrays retain their positions.

Models and items have value dependencies on each outline target or
referenced stream start, including references in nested slots. Structural
recursion is confined to the row's finite JSON tree. Add effect edges
between consecutive stream occurrences from start through close. A
handle depends on start, not on items or close. Require the union of value
and effect edges to be acyclic. This imposes no numerical bound on rows,
streams, items, nesting or path length. Row delivery respects each
stream's ordinal order separately. Abstract cross-ID delivery order
overapproximates Node publication, not TCP byte reordering.

Observe fulfilled root and demanded values, with successful ordered
items and end of each designated stream under complete non-mutating
reads. Retain scalar semantics (including negative zero and NaN), own
field presence and array positions. Each inline container has a row
occurrence and syntax position as its allocation site. An outline
refers to the existing target or selected site/handle rather than
cloning it. Compare retained aliases by this site correspondence across
responses, not cross-response pointer equality. Ignore callback times
and reveal history. This does not promise preservation of authored
identity by the encoder.

#### Node decoder simulation

Use Buffer input on the selected webpack Node binding, retained response,
normal end, and no separate debug channel. Development metadata is
stuttering only when it is inert for this observation and its
dependencies. Metadata which can block a value needs a separate proof.

| Concrete transition | Abstract effect |
|---|---|
| Node data callback, partial row | Save parser state and bytes, stuttering on operations. At newline dispatch one complete occurrence, even when a callback supplies more rows. |
| Ordinary model dispatch | Receive the occurrence. Retain a resolved model, or begin initialization when a pending demand exists. |
| Root demand or outline lookup | Mark a model needed. Start parsing a retained row. An initialized outline reads the fixed own path. A pending or blocked target registers a slot and path and increments the dependency count. |
| Initialization or reference wakeup | Private parse work and placeholders stutter. A wakeup reads the initialized path, fills the slot and decrements the count. Commit the model only on initialization completion. |
| Stream start and item dispatch | Receive start and commit the handle. Receive each item. If already behind a blocked tail, its pending chunk is resolved by the predecessor's listener. Commit an item at controller enqueue, not item dispatch. |
| Stream stop row | Receive close. The closed flag latches the request, but with a blocked tail the real close is a listener on it. Commit at controller close. Reads may still drain earlier enqueues. |
| Node transport end | Mark ended after all rows dispatch. No demanded wire ID is missing. Queued item chunks belong to the controller chain rather than the response ID table. The controller ignores the global end error after accepting its own close row. End does not produce a successful stream terminal. |

The Node callback and byte state machine are in
`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:71@f732f2ad70f3`
and `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`.
Induct over consumed bytes of a fixed valid newline-framed word. The
stored ID/tag phase and buffered payload summarize its unfinished row.
At a boundary, the string decoder reads buffered UTF-8 slices and the
final payload before dispatch, so even splitting a code point does not
change the row word
(`Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`).
This is not a claim about arbitrarily splitting JS strings or about
identical scheduling opportunities within one versus several callbacks.
The BYOB path can enqueue partial rows and is outside this simulation.

Retained rows and the slot walker follow
`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
and `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`.
The immediate and deferred outline walkers read the same own slots in
this grammar, without elements, lazy wrappers or constructor maps
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
Each slot is resolved by its local revival or its registered callback.
Distinct deferred writes commute. A parse begun early may block, but
other operations cannot see its provisional data, since there is no
cycle. The handler completes at zero dependencies
(`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
For the concrete stream correspondence, when the last queued model
clears the tail before initialization, require it to enqueue before any
further item or terminal dispatch on that handle, including if it
blocks again. Acyclicity alone does not imply this premise.
Stream callbacks register enqueue before the successor or terminal
listener on the same tail. The wake loop runs those listeners in list
order (`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3980@f732f2ad70f3`).
Transport end takes the distinct normal-end path in
`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`
and `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`.
A single callback can realize several abstract steps, for example
receive a retained target, commit it, and enqueue waiting items in
order before returning.

#### Dependency-rank induction

Define each occurrence's normal observation in topological order.
A start allocates its handle. A model or item evaluates finite local
syntax, reviving literals and replacing outlines with initialized path
selections. A close has the successful terminal observation. The
initialized-path invariant says that any committed value equals this
evaluation and all its value predecessors have committed. The
stream-prefix invariant says that enqueues are an initial segment of
the normal items, and that a committed close implies the full segment.

The candidate base case starts before any commitment or prefix publication.
Receive, demand and private work would preserve it by leaving both
observations unchanged. At a commit, take rank zero for an
occurrence without predecessors and one plus the maximum predecessor
rank otherwise. The proposed induction assumes that committed inputs already have
their normal observations. Local token, container and path evaluation is
deterministic on these inputs, so the commitment satisfies the path
invariant. In the concrete stream step, listener order handles a
represented predecessor, and the tail-clearing premise prevents a
dispatch from bypassing an unrepresented predecessor. The enqueue case requires the preceding effect to have committed and
any successor to wait. This would extend the prefix by exactly one
normal item. Close needs the last effect,
including start for an empty stream. The proposed transfer uses the same listener order and tail-clearing
premise to require the full prefix at concrete close.
The proposed source correspondence requires transport end to leave
both invariants unchanged and compares completed fixed-graph
schedules, including retained aliases. The two models below check
only their fixed occurrence graphs. With all
rows supplied and enabled work serviced, the least-rank outstanding
dependency of a demanded root or stream effect can make progress. This
is not a fairness claim about Node or a comparison of stuttering runs.

B11's TLA configs instantiate these rules with an independent second
item (seven occurrences) and an alternate with a separate outlined
target for the second item (eight occurrences). There is no explorer budget in this driver. The B4 public,
alternate and zero-budget checks are separate. Replaying real rows
exercises the simulation cases, not the induction, and is not a proof
about the release bundle's internals.

#### Independent producer correspondence

An authored path begins at a designated result or stream item ordinal,
then follows own field names or array indices. The roots and path labels
are assigned before serialization. At a stream-valued path observe the
handle and the labelled sequence of results, including end, not the
handle's internal properties. When a strong thenable is used to start an
independent model task, designate its successful fulfillment as a data
root. This cuts out the outer promise marker and its thenable semantics,
not its fulfillment row or any outlines used by that row. It does not
claim a decoder theorem about the uncut Promise constructor.

For each concrete producer execution, relate each authored slot to
the syntax slot visited for it, recursively through any displaced
by-value task. Define its destination by following references to an
ordinary row and a sequence of path labels, or to a stream start. When
following a path into a row, continue resolving references at lookup
sites. The terminal destination for an inline object is its occurrence
and position, including item ordinal when applicable. This relation is
built from authored visits and the producer's reservations, not by
asking whether two decoded results happen to be equal.

Use successful, stable data walks of B11 with no context-induced
element/array conversion, custom serialization, or overwritten or
abandoned data reservations. For the following source argument, each
retained object with more than one authored visit must first be
registered at an addressable site before any other visit uses it. This
condition is on the walk, checked by the registration cases below, not
on replay equality. A first visit can be a task root or a child of a
registered parent through a colon-free slot. A single-use inline tree
needs no address unless a reused descendant needs to be anchored there.
A stream item index is not an outline address. An unregistered item can
still reuse a prior reference, or allocate a single-use value. Require
defined outline field results and the B11 dependency DAG, including
stream effects. These conditions do not characterize all successful
producer executions.

**Abstract relational argument.** Maintain a partial table of authored
objects and their reserved addresses, initially empty. Each entry has
an obligation to emit a definition at the reserved site, or to forward
to an already reserved site for the same object. A forward never
creates a new allocation. Entering an addressable child extends an
address with the actual own slot label. Visiting an unreserved object
allocates one syntax site or reserves a fresh task that will supply one.
Visiting a reserved object uses its address except when discharging the
definition itself. For ordinary records multiple sites are permitted,
but each visit still walks the same labelled values, and there is no
waiver for aliases of retained descendants. At a suspension before a
data walk the pending obligation keeps its authored root and no branch
of that walk has been installed. Resuming it can suspend again, visit a
new definition, or forward to one installed in the meantime. Allocating
a fresh row ID changes the concrete address of an obligation, never
which authored value it represents. On successful completion no
reachable obligations remain unresolved.

Induct over these producer steps. Fresh sites cannot merge distinct
objects, and reuse, forwarding and the first-registration condition
prevent splitting any retained alias class. Scalar encoding and slot
visitation agree locally with B11. The stream pump adds one ordered
item occurrence per successful non-done read and a close at done.
The proposed transfer uses B11's dependency-rank cases to compare
authored paths with selected sites. Matching those path-to-site
relations across completed runs remains open beyond the checked
producer profiles.
Only ordinary-record projection ordinary-record identity and R-087's error and field projection undefined record
field projection apply here. No backing-buffer projection edges or error and field projection Error content occur.
Array positions, aliases, multiplicity and stream order still matter.

**Pinned implementation correspondence.** Fresh task reservations use
the request's incrementing ID, and strong-thenable fulfillment installs
the value on the original reserved task before pinging it
(`Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`).
At a task root, `retryTaskWithRequest` evaluates destructively before
walking the returned data. A suspension there restores PENDING and
hooks ping to the same task. On a successful data return it associates
the result with that task and enters the row walker. If a different
written reference for the result already exists, the destructive
root visit instead returns that reference. At nested positions
`renderModel` can spawn a new obligation on suspension, writing a
strong reference for a non-node but a lazy reference for a React node.
Only the former belongs to this grammar, and only if the continuation
satisfies the stable-reservation assumptions
(`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`).
This is not a proof that arbitrary suspended nested work satisfies those
assumptions.

The row walker uses array indices and own record keys. The written map
either returns a prior reference, permits the active root to define
itself once, or extends a registered parent's address for a colon-free
key. A non-addressable path cannot register its child by this mechanism.
A stream reuses its task ID for successive rows and does not register
a new by-value root at each item. Its handle reference is to the start,
not a model target for its items
(`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`).
R-090 exhibits the limit of the anchored producer theorem. Repeating an
unanchored array at two item roots loses that alias within the acyclic
decoder grammar. This walk is outside the theorem and uses only the
narrow public round-trip caveat above.

**Replay and bounded checks.** The paired runs retry the same root
twice before returning the data shell. Opposite successful fulfillment
orders move the inline allocation between two model rows and reverse
which model contains a strong outline. Reversing stream visitation also
moves the item occurrences to a different wire ID. Each run is
independently compared with the authored array values, identity
partition and stream results. The unmodified response is decoded by
the same selected binding. The TLA configs explore the two first
definitions, distinct stream-ID assignments, and retry/ping for their
cfg parameters with a zero-suspension alternate. They are a finite
operational check of the path relation, not a state-by-state check of
React's producer or a clock fairness proof. See the
[producer evidence](0093-flight-wire.explainer.md#producer-placement-controls).

#### Nested strong forwarding

For the checked B13 case, a keyless Fragment under an ordinary parent
sets the implicit-slot flag before visiting its array child. The live
fixture uses a one-shot non-enumerable thenable probe to suspend before
array registration or traversal, with no change to the array's authored
positions. The caught model is the array, not the Fragment, so
`renderModel` reserves a strong row, hooks the wakeup and restores the
parent context. The implicit slot prevents `createTaskWithID` from
installing an early dedupe entry. A separate fulfillment row visits the
array through its own colon-free `fruit` slot and registers that path
while the original row is still pending
(`Source packages/react-server/src/ReactFlightServer.js:2960@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).

The retry takes the same task ID. The destructive root visit returns the
competing entry's reference, since it differs from the retry's own
by-value ID. This string takes the terminal branch of
`retryTaskWithRequest`, which emits it under the reserved ID and does
not rewrite the dedupe map. A later visit still refers to the competing
path. On the decoder, the parent's strong lookup blocks on the
reserved row. When it arrives, its own strong lookup selects the
competing row's initialized `fruit` slot. Both lookups use the model
identity mapping, not construction of a new array. Completion of the
forward wakes the original lookup and releases the parent
(`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).

This discharges B12's stable-reservation assumption for one nested
strong suspension before a data walk, with a winning ordinary path
registered before successful retry. It does not cover reservations
that already own a dedupe entry, context-induced conversion, lazy
references or cyclic paths. The bounded B13 checks distinguish
producer registration and decoder installation and allow the latter
on either side of forwarding. A finite number of pings can retry or
consume the cfg suspension budget. After the budget is consumed,
forwarding, installation, observation and later reuse are one-shot
steps. The progress check excludes stranding under completing schedules,
not infinite stuttering or a gate that never pings.

#### First backpatch case and remaining obligations

One model may contain an inline array and strong self-row references
whose paths go only through already allocated inline containers.
For this case the parser returns the row shell; completion saves it on
the handler, selects internal reference listeners, and defers external
listeners. The internal references select their existing sites without
crossing a hole, write their destination slots, and discharge the
handler's dependencies. These writes commute because each slot has one
writer and no path selection reads any such slot. A public callback
waits for completion. The self-array and its alias in the smoke test
exercise this case
(`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).

A separate leaf extension admits a fresh length-framed text row used as
a defined scalar outline target. For well-formed JS strings,
`serializeLargeTextString` reserves a fresh ID, and `emitTextChunk`
writes exactly the UTF-8 payload size before the bytes. The parser's
length phase assembles exactly those bytes before text dispatch, even
for embedded newlines or a split UTF-8 character. `resolveText` installs
the string directly rather than parsing it as a JSON or Flight token.
These parser cases motivate the proposed fragmentation-independent scalar observation, including preservation of the string when used as a defined outline. This adds no
identity site or new dependency mechanism. The argument is for fresh
ordinary text targets, not text items on a reused stream ID or strings
with unpaired surrogates
(`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`).

#### Closed simple row cycles

**Source explanation domain.** These cases describe the proposed invariant. Checked credit is limited to the cited fixed graphs and rulings. Fix a successful Node webpack response whose value rows form
one finite simple directed cycle (at least two rows), with demand only
at its root. Rows are distinct model IDs with exactly one strong
dependency slot per row and no other value or effect dependencies.
Each row has a fresh plain record or dense array shell. An edge either
selects an identity location by own path through allocated inline
containers, or builds a Map from a dense array of inline pairs with
defined distinct string keys and inline record values. The Map reads
only the outer array's elements and each pair's key and value, not
properties of the record values. Every slot read by a path or by this
constructor is an immutable local field or inline allocation edge,
never a destination of a deferred write. These conditions are on the
row image and its correspondence to the authored graph, not permission
to construct arbitrary rows. Other fields in the proved fixture family
are plain data with defined short scalar leaves. No getters, custom
iterator, root forwarding row, thenable or lazy value inside the ring,
debug dependency, reserved field names, module, stream, error or abort.
The source explanation uses ordinary built-ins. The simple ring condition is on **rows**, not the number of revived
objects in the cycle.

**Authored instances.** Start with a root containing an inline record,
give that record a one-entry string-keyed Map, and nest zero or more
further one-entry Maps through fresh record values. In the innermost
value put a field pointing back to the original inline record. These
graphs have one data walk per record or Map site. The server registers
the root and the inline record before walking its fields, so the
innermost reference names the original own path, not a second copy.
Each Map converts entries to an outlined array and emits its reference
in the containing row. The entry pair and its value record are inline
in the new row. The proposed chain induction accounts for one forward Map edge per enclosing row and one identity edge back to the inline record. The relevant server steps are task-root
registration, the existing-entry and parent-path branches, and Map
outlining at lines 7741–7827, 5035–5092 and 4346–4354 of
`packages/react-server/src/ReactFlightServer.js` at the pin.
Each Map is constructed once at its own slot. Distinct authored
locations have distinct decoded allocations, and the closing edge
selects the original record location. The correspondence is a rooted
graph isomorphism on authored locations, not equal JS pointers across
responses. The identity and content projections make no additional identification in
this family. This does not extend B12 to arbitrary cyclic producer walks.

**Schedules and observation.** Use the same immutable published rows in
each fresh client. Keep the connection prelude first, dispatch each
complete model row once in any order only after publication, and place
EOF after all rows. Bytes within a row retain their order. Demand may
precede rows, follow any prefix, or follow EOF if all rows are retained.
The observer uses the native Promise continuation for the root, after
the synchronous dispatch or demand turn drains. Neither arbitrary
reentrant chunk callbacks nor enqueue timing have this guarantee.
There are no stream items in this domain.

**Source argument.** JSON allocates each shell and its inline objects.
A pending outline records its handler and destination, leaving a private
slot to patch. A retained outline initializes recursively. The handler
does not expose a provisional shell for cycle work until its own parse
returns and installs the shell on the handler. An already initialized
row is read through the normal own-path case. A blocked cycle can use
the handler's shell instead, either as a nested parse returns or in the
listener list detached when a pending row arrives. Here the unresolved
row relation is a subgraph of a simple directed ring. While any member
has yet to parse, there is no cycle available to cut. When the last
member establishes the closing wait, following the unique internal
waiter around the ring finds the returning handler. Nested parses use
the completion path, and a pending row with detached waiters uses the
post-initialization wake path. These paths together cover retained and
demanded arrival, including a demanded row whose initialization parses
other retained rows. Function listeners do not participate in cycle
search.

The selected reference uses the target's already established projection
and writes the one private destination. In particular, own presence alone
would not suffice if that slot held the parser's placeholder. In the Map
case neither the inline pair nor its inline value allocation is
provisional as a *slot*. Only a field inside the value record can still
be unfilled. The native Map copies the string key and the record identity,
not that field. For the closing reference, the inline record path is
similarly independent of its unfilled fields. Every fill therefore
installs the same allocation or shallow Map contents regardless of
which edge is cut. A fill discharges the row's only wait. It wakes its
predecessor, or the predecessor immediately uses that initialized row
when its nested parse returns. The proposed induction would account for the remaining slot fills without another input or event-loop turn and establish the full ring at quiescent root readiness.
The Promise job can only observe that normal form, even if the root's
own dependency count reaches zero before all synchronous wakeups finish.
EOF is neither a backpatch nor a source of successful values. This
argument assumes finite walks within the runtime's resource limits.

See the pinned client at lines 723–841, 1014–1041, 1232–1354,
2016–2066, 2083–2272, 2328–2396, 2664–2888, 2891–2897 and 6505–6557
of `packages/react-client/src/ReactFlightClient.js`. The executable model
contracts synchronous parse and wake into finite microsteps and permits
any cut of the full ring. It is not a JS source simulation. Each config
checks slot selection, the authored vector of aliases at observation,
and that an unfinished input has work left. This unique vector implies
completed schedule independence without sorting results or using one
decode as the other's oracle. With explicit bounds the cfg chooses ring size and
optional stuttering probes. The caller relation `Offer` has no fuel
parameter. The alternate runs a longer ring with zero probe budget.
The negative controls select a hole, change an allocation, publish
before drain, suppress caller choices and disable cycle cutting. They edit only the abstraction.

#### Root-branched row cycles

**Domain and authored graph.** Keep B14's internal ring, allocation,
projection and observation restrictions. Add one or more strong slots
on the root row, each holding a distinct one-entry string-keyed Map
with a fresh inline record of scalar data. Each extra Map outlines a
separate row containing its entry array and no outgoing edges. None
of these Maps or their records is shared with another authored
location. The root now has multiple strong slots, but its SCC has
only the original ring edges. The root's inline record is still the
closing anchor. The same server walk and Map outlining as B14 yield
one new side row per extra Map without duplicating the anchor.
The proposed extension concerns finite rings and finite positive numbers of these root side slots within runtime limits. Arbitrary internal branching in an SCC is outside that extension. The identity and content projections introduce no new losses in this family.

**Allocation and selection.** The top-level shells and inline pair
and record allocations are independent of deferred writes. In
`completeChunkInitialization` the handler installs its value and
chunk before looking for returning listeners. For retained rows this
includes listeners registered by nested parses. For already requested
rows, `resolveModelChunk` also passes pre-parse listeners to
`wakeChunkIfInitialized`. Either route can use a blocked shell only
on a returning initialization-reference path. A side row cannot
lie on such a path since it has no outgoing wait. Whether the target
is initialized or cut, the selected own slots and the shallow Map
input are identical. `fulfillReference` assigns the destination before
decrementing the handler count. An immediately returned value fills
its slot without adding a wait. Consequently every written slot
denotes its authored location (or a fresh Map with the authored key
and value identity), regardless of write order. No deferred write
changes a path or pair location read by another fill.

**Partial drain.** If demand and the ring rows are present but a side
row is absent, the ring still parses. An intact waiting ring must
close at the last participating parse or detached-listener wake, as
in B14. The search follows waiters in reverse edge direction, and
the extra outgoing root waits do not add a returning path. A side
row parses and becomes ready without waiting for the ring. Cutting
one internal edge breaks the wait cycle, but readiness can propagate
only through rows whose remaining dependency counts are zero.
`initializeChunkIfUnblocked` requires a zero dependency count, so
the root cannot release its function listener while a side slot is
missing. If the cut releases a non-root handler, propagation can run
up to the blocked root. If the cut instead fills the root's own
internal slot, the root can remain blocked and its predecessor can
still be waiting for it. The source explanation assumes neither a particular cut
direction nor a full synchronous drain during this prefix.

For the two-row ring, deliver the root, demand it, then deliver the
ring Map row while withholding the side row. The Map row's parse
waits on the root's inline identity. Its detached listener from
the root then finds the returning path and installs the root's Map
slot. The root still waits for the side Map, and the ring Map row
still has its closing alias to fill. Conversely, with both ring
rows retained before demand, the root parses the ring Map row
recursively and the nested listener on the root supplies the
closing identity at root parse completion. Both prefixes still
require the side row to release the root.

**Completion and equality.** After the last requested side row is
available its listener fills the corresponding slot. If the ring is
not yet fully delivered, the same update is retained and final drain
waits for all necessary rows. With all rows available and demand
issued, repeated initialization of retained targets reaches every
shell. A remaining intact ring is cut. The unresolved internal
edges then form a directed path or subpaths. With no side waits,
their sinks are ready and each wake or nested return removes an
edge. The number of unfilled slots strictly decreases until none
remain. If the root becomes ready before the remaining wakeups,
its function listener can enqueue the native Promise job but
cannot run the continuation inside that synchronous stack. At
quiescent root readiness every side row has completed. The root
ring slot could only fill after a cut or through a chain of ready
targets leading to a cut, so every ring shell was already parsed.
With no remaining side waits the ring has drained. This also applies
when the first demand occurs after EOF, since EOF supplies no
value and all rows are retained. The comparison would require a rooted isomorphism to the authored locations for each legal delivery. It compares the observed graph in each client.

The pinned client source is
`Source packages/react-client/src/ReactFlightClient.js:758@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3` and
`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`.

**Abstract checks and conformance.** B15 abstracts each fill by its
destination and target allocation label, contracts the synchronous
work into finite parse/patch steps, and permits any intact internal
ring cut. Transport and native Promise observation occur between
drains. Every internal step increases the number of parsed rows or
written slots, so the quiescent checks plus the enabled observer
after delivery and demand give completion for a driver that runs
the drain and the Promise job. The safety spec does not assert
liveness under infinite stuttering. Explicit configuration leaves ring size, side count
and optional stuttering probes in the configs, with zero probes in
the alternate. Mutants alter the allocation, ignore external waits,
observe before the drain, drop caller choices or suppress the cut. They are abstract
negative controls, not alternative wire payloads.
[Runtime evidence](0093-flight-wire.explainer.md#cyclic-decoder-schedules) checks the
original producer orders and separately replays legal orders of
the captured rows. It observes the root's pending prefix and final
graph, not private handler state or the actual cut direction.

#### Multi-cycle row graphs

**Authored instance.** Register a root record with an inline `home`
record. Store distinct one-entry Maps at two fields on `home`. Each Map
holds its own inline value record with a reference back to `home`.
The server registers `home` before walking either field. Each Map reserves
a fresh outline with a concrete entry array, and the existing-entry branch
uses the original `home` address from each value record. The row graph is
therefore two directed cycles sharing the root, not two serializations of
the root allocation. More Map fields add petals by the same argument.
A leaf record may hold a further one-entry Map containing only fresh scalar
data, adding a dependency-free row off the root. The server steps are those
in B14, including the parent-path and Map-outline branches. For a cut to a
Map row, the constructor reads only the allocated entry pair, string key
and inline record identity. For a cut to the root, the reference reads the
inline `home` slot, not a Map field. This gives a producer-realizable SCC
with two internal cycles and more than one outgoing internal wait.

**Premises for the general drain argument.** Use one retained or delivered
successful model row per ID, whole-row dispatch in a legal order, a demanded
root, and finitely many reachable rows and strong slots within runtime
limits. No forwarding shells, lazy hops, stream locks, extra asynchronous
handler dependencies, user callbacks during revival, or reentrant input
or observers. Each parsed row has a single handler for any waits. Its shell
and every own slot read by a reference (including the shallow reads of its
mapper) are already final when its parse returns. Filling a slot changes
only that destination, creates no waits, and does not initialize another
row except by releasing already parsed handlers. These premises describe
a decoder argument. The authored walk above establishes them for the
instance, not an inverse compiler for every graph satisfying them.

**Classification and preservation.** Orient a live reference from the
waiting handler to the target chunk. Count it exactly once until written.
An attached edge between completed parses is searchable in reverse via
the target's resolve list. An unfinished parse has no recorded handler
chunk, so its outgoing waits cannot yet be traversed in reverse. Function
listeners are not edges. Pending targets are not parsed vertices. Keep the
invariant that the visible graph has no directed cycle when searched and
at parse and dispatch boundaries. Recording the new handler and detaching
its list are consecutive bookkeeping steps with no search between them.

1. On parse completion the handler records the shell and chunk.
   The cycle scan detaches incoming listeners created inside the parse.
   The older listeners on a pending arrival were already detached by
   `resolveModelChunk`. Making the new vertex's outgoing edges searchable
   cannot make a cycle without some incoming edge at this vertex.
   During nested parses, enclosing handlers with no recorded chunk
   cannot supply a return path yet.
2. For a detached reference from a source to this vertex, a reverse search
   from the source detects exactly a path from the vertex back to the
   source in forward orientation (including a self-wait). Thus restoring
   the candidate would close a cycle exactly when selected for cutting.
   Multiple candidates share the same target. A simple path starting there
   cannot need any of the other incoming candidates. This is why testing
   them while the list is detached does not miss a cycle.
3. `completeChunkInitialization` classifies the full nested list, restores
   the noncyclic group before applying the cyclic fills, and removes the
   corresponding rejection entries for cuts. A fill writes first and
   decrements the source's count. The resulting synchronous wakes can
   delete more edges but cannot add one under the premises. A candidate
   selected in the batch is still an owed slot even if intervening wakes
   have removed its returning path. A deferred candidate remains attached
   if the target is still blocked, or is woken if the target becomes ready.
4. `wakeChunkIfInitialized` separately handles the older detached list.
   If the row is ready it wakes the list. Otherwise it tests each reference
   against the current attached graph, splices successful cuts, and
   rechecks the target status after each fill. On readiness it wakes the
   remainder immediately; if still blocked it reattaches the remaining
   references and function listeners. Deleting edges during the scan
   cannot make a previously unsuccessful search succeed. Reattaching
   the survivors cannot create a cycle by the same shared-target argument.
   A reference whose source is still parsing can wait here; its
   activation is covered at that source's own parse completion.

In particular, with root demand followed by the two Map rows, the first
Map arrival can fill the root's first Map slot while the root still waits
for the second Map. The Map's closing alias waits on the root. The second
arrival supplies another cut and the zero-count root wakes both closing
aliases. With both Maps retained before root demand the backedges are
instead classified together during the root parse completion. Neither
trace requires every remaining edge to be cut. Each is either cut in its
own activation/reattachment scan or paid by a ready-target wake or nested
return.

**Accounting, independently of equality.** In the B16 slice the unit
is the reference object created by `waitForReference`, not the target ID.
It binds one source handler, parent allocation, key, path and mapper.
JSON revival visits the destination once, and distinct fields or array
positions are distinct destinations even when their target is the same.
`waitForReference` increments or creates the handler count once and
installs the same reference in the resolve and rejection lists. These
are two notification routes, not two debts. On the successful path the
resolve obligation is in exactly one place: attached, in a detached
batch, or in the running fill. Detaching and restoring move it without
counting again. A cut or readiness wake consumes it once, writes the
bound destination, then decrements that same handler's count before
checking for a zero-count wake. An immediate parse return writes its
own destination without acquiring a debt. No parser, sibling fill or
readiness notification overwrites a paid destination. The proposed accounting invariant counts each handler's live references at bookkeeping boundaries, including temporarily detached ones. This excludes
the separate error, debug, asynchronous and element bookkeeping.

**Equality, independently of accounting.** Associate each authored
inline record with the allocation made by its defining JSON walk, and
each retained Map identity with the allocation made at its unique
constructor slot. A plain outlined identity reference returns the
associated allocation. For the petals, the backedge walks the
already-final own `home` field, which points to the one allocation for
authored `home`. A forward edge reads an allocated entry array, its
present pair, its string key, and the allocation of its inline leaf.
`new Map` copies the key and leaf reference in order. It does not read
the leaf's later-patched fields. The side Map similarly uses its
defined key and leaf. Constructors allocate once per destination in
this fixture. Scalar fields come from the immutable payload. For a
general B16 instance, require the same local producer-to-mapper
argument for each entry in the graph: identity, exact own path and
mapper read footprint, including enumeration and identity used by a
constructor. At any immediate return, cut or wake, those reads must
already denote the authored inputs and cannot thereafter change.
The proposed induction on writes uses deterministic selection and
mapping to account for each commitment, including in states with
unpaid references. This explains each edge of the observation once it is
written. It does not infer that a write is correct from the absence
of waits. The proposed completion comparison would recover the rooted authored graph from the allocated vertices and edges under the existing projections.

**Completion.** After all rows arrive and demand runs, every referenced
retained target is recursively initialized or already parsed. If a parsed
source encountered an absent target, it installed a listener and arrival
initializes that target; a cut also requires an installed target shell.
Induct on reachability from the root to account for all shells. At
quiescence, unresolved waits are attached, with no unprocessed detached
batch. Every blocked row has an outgoing wait and any ready row has woken
its incoming references. A nonempty wait graph would then have a blocked
sink with no outgoing wait, contradicting the zero-count initialization
and wake paths. Equivalently, repeatedly remove sinks and discharge their
incoming edges. Each parse or fill spends a finite obligation, so this
argument cannot require another event-loop turn after the last required
dispatch or initial demand. The proposed completion argument uses this measure to account for all destinations and uses the separate write invariant to compare their values. This is conditional on delivery, demand and observation running, not fairness
under indefinite stuttering.

**Visibility and off-root blockers.** In the closed petal fixture each
root Map slot requires its distinct row even when filled by a cut.
Consequently root readiness implies every row has arrived, and the native
Promise observer runs only after the synchronous drain. This does not hold
for the same fixture with an extra side Map stored in the left leaf. Send
root, demand, then send left and right before the side. Each arrival can
cut its root wait, and the root can be ready even though the left leaf's
side slot still waits. The same bytes demanded after all rows exposes the
side immediately. Once the side arrives, its acyclic fill drains the
remaining wait and the retained graph matches the authored graph in both
runs. R-091 records this timing distinction. The convergence
observer for this extension samples after all reachable model rows and
demand have drained, not necessarily in the first Promise continuation.
This observation premise neither erases the earlier difference nor changes
the public arrival-order clause. It does not extend to renderer effects.

#### Deferred paths and migrating waits

**Track the writer.** The producer may register an object at its
parent's address before choosing the child's encoding. In the checked
control, a strong thenable emits an anchor record containing a Map.
The parent-path registration records the Map at the anchor's `map`
field, and the first occurrence emits a Map constructor token and a
separate entry row. Another strong thenable emits a reader record
reusing the Map, so the existing-entry branch emits the anchor's
`map` address. These are actual producer outputs, not inferred
from a fabricated row graph. See
`Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`
and
`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`.
The unique writer is the constructor
obligation on the anchor's field. With the entry row missing when the
anchor parses, that destination is not final just because it is own.

The root's two promise handles do not block on their fulfillment.
The entry row has no dependency, and the anchor never waits on the
reader. The strong wait graph has reader-to-anchor and anchor-to-entry
edges only, so there is no eligible early cut of the reader edge at
either listener scan or at parse activation, in any legal delivery.
The initialized fast path selects only after the anchor's parse and
writes. If the reader waits, the anchor's readiness wake also follows
the writer, since the writer commits before the count can reach zero.
This explains writer-before-selection for the control, including when
both waits are created before the entry row arrives. The replay
checks the actual Map type, contents and shared identity on original
bytes and every complete logical-row order, not private cuts. Neither record identity under
ordinary-record projection nor a content comparison under error and field
projection can substitute for that Map check. There is no new counterexample or evidence review ruling from this control.

**Eligible cuts (R-092).** Let `A` be the anchor promise's record row,
`E` the Map's outlined entries and `F` a second strong promise whose
result is the same Map. The authored Map contains an inline record at
string key `entry`, with its `alias` pointing back to that Map. At the pin,
uncontextual task creation registers the anchor root, and the regular
object branch registers its Map at `A:map` *before* dispatching to the
Map serializer. Outlining creates a fresh task for the entry array and
retries it synchronously, so its alias uses that registration before
the anchor row is published. On the second promise's retry the
already-registered Map root forwards to `A:map` rather than becoming
a second constructor. The emitted dependencies are `A → E` (Map
mapper), `E → A` (own `map` then identity) and `F → A` (forward with
the same path). The root's promise handles do not take on these debts.
See server lines 1699, 3490, 4004, 4216, 4346, 4998–5100 and
7741–7815 at the Node webpack pin.

With the root delivered and its promises demanded, hold `F` until
after the pair. The two legal orders have different writers at the cut.

| Pair order | Eligible cut | Footprint and commitment |
|---|---|---|
| `A`, then `E` | Arrival of `E` detaches the constructor reference. The entries parse installs its alias wait on blocked `A`. The return scan finds the entries handler through that wait. | The Map mapper reads the outer array, present pair, string key and inline record allocation, all already final. It does not read the record's alias. This cut writes `A.map`; readiness of `A` then wakes the alias and the alias reads the committed Map. |
| `E`, then `A` | The entries row is retained. Parsing `A` initializes it, and its alias waits on the still-parsing `A`. The constructor then waits on blocked `E`. The parse-completion scan at `A` finds the return through `E`'s incoming constructor reference. | Identity mapping of `A.map` reads the own `null` placeholder installed by the constructor's wait. The cut writes and pays the alias. Entries readiness wakes the constructor, which reads the same stable shallow footprint and commits the Map. No route remains to replay the paid alias. |

The selected shell is the entries allocation in the first cut and the
anchor record in the second. The destination writer is unique in both
orders, but producer registration, outline publication and forwarding do
**not** imply writer-before-selection. The independently forwarded
result sees the committed Map in both runs. The post-drain object
difference is Map versus null, not merely an identity relation or an
early snapshot. [Runtime evidence](0093-flight-wire.explainer.md#multi-cycle-controls)
checks the two schedules, every permutation of the four complete rows,
and unmodified bytes. `FlightWireWriterCut` contracts the two cited
schedules into delivery, cut and wake steps. It checks the cut-time
destinations and final distinction. Everystate 0.4.7 exhausted seven
states and rejected both mutants: treating own as ready and replaying
the paid alias. It is not the migration model or a proof for
other constructor footprints.

**Migration and progress.** Index a live obligation by handler identity
and destination, and give it a current chunk and semantic cursor.
During intermediate lazy unwrapping, `fulfillReference` can take the
value from its own handler, initialize a retained payload and reread
its status, or search for a return path on a blocked payload. If it
finds a cycle it continues from the selected handler's shell. If it
must wait, it splices the consumed prefix, attaches the same reference
on the inner chunk's resolve/reject routes, and returns before writing
or decrementing. The old active resolve obligation is transferred,
not copied. Starting a first wait from `getOutlinedModel` is not this
transfer. The final lazy loop also differs: it can leave a lazy value
for the mapper rather than migrate behind it.

In the abstract relation with one relevant handler per chunk, use
handler vertices and exclude the running reference's previous edge
from the search. Inserting its new edge into an attached DAG is safe
exactly when there is no target-to-owner path (a self-loop counts).
Otherwise use a cut only with a certified stable projection of the
returning handler. If the target is pending, retest when activation
makes its outgoing edges searchable. Nested initialization can change
the graph before a migration recheck. A cut that migrates is not an
edge deletion argument for the rest of the batch: revalidate each
later *reattachment* against the current graph, or prove the source's
batch scans preserve the invariant without that revalidation. Also
account for ownership while a fill runs and for retirement of the
old rejection route, particularly when a cut is running before the
old target is initialized. The current model does not simulate either
of the source's listener batches for migrations.

For the proposed conditional progress argument, count unparsed demanded
shells, unpaid destinations (including not-yet-registered ones), and
remaining steps in their certified cursor itineraries, in that order.
A parse spends a shell, a write spends a destination, and a migration
spends a semantic hop without paying a count. The itinerary must
bound both own hops and lazy payload unwrappings, including
synchronous ones. A path string length is not a rank: the splice can
remove zero keys, and several wrappers can sit at the same key.
With finite scan work between these steps, a preserved DAG and no
pending rows or other debts, the sink argument gives drain. This
requires a proof that the producer and client-inserted wrappers yield
such an itinerary, including reentry and resumed cursor equivalence.
The model supplies one hop, not that implementation proof. Its
returning-inner alternate checks an already-active target and a
late activation, with no explorer budget used by the relation.

**Chunk listeners and handler ownership.** A blocked target chunk's
resolve and reject lists are incoming notification routes for potentially
many owners. They do not sum into one target-handler count. A reference
owns a fixed handler, allocation, key and mapper. It initially adds
one to that handler, and a successful fill writes before decrementing.
A zero-count, nonerrored handler wakes the chunk in its completion
field if it is still blocked. In the ordinary record/array slice,
`beginChunkInitialization` resets the parser frame, and
`completeChunkInitialization` binds its one handler to that chunk
before searching. A handler without a bound chunk is not yet a
searchable source. For the two R-092 cuts the bound row handlers are
distinct and this mapping is injective. Traversing a completion
chunk's incoming reference objects is the reverse wait graph, so
chunk equality at the base of the search identifies the returning
shell. Function listeners are not edges. A forwarded result has
its own handler and destination, even if it targets the same chunk
and path as another listener.

Model arrival saves both old lists before parse. Its wake scan tests
and runs one candidate at a time, removes the matching rejection
route by object identity, rereads status and either wakes, rejects
or reattaches the remainder. Parse completion instead detaches
newly added backreferences, classifies them all before running any,
strips cut references from the reject list and reattaches both
deferred routes before filling the cut batch. A synchronous
completion can therefore wake the restored listeners. The running
fill either pays its owner after its write, migrates the same
reference on both routes without payment, or rejects its owner.
A rejection route dispatches to that owner, not the owner of the
target shell. The first error latches, and a bound blocked completion
chunk propagates it via its own rejection routes. If failure arrives
before binding, ordinary parse completion consumes the error latch.
This describes routing, not a general rejection-drain theorem.

Outside the ordinary slice, distinguish row chunks from the fresh
completion chunks created for blocked elements, which are reachable
through client-created lazy wrappers. Also distinguish chunk readiness
owned by a stream's debug handler from the controller's item and
terminal operations. Asynchronous module/bound-reference debts and
halted dependencies need not have a searchable reference edge at all.
A general simulation still needs to prove active handler ownership and
searchability by phase, including reentry, migration while a batch is
detached, and error or debug handoff. Chunk equality alone is not that
proof.

Client source at the Node webpack pin:
`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:758@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3` and
`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`.

**Abstract checks.** The model contracts parse-stack activation and both
listener-list paths into one parse and a detached candidate batch.
Classification is sequential with arbitrary candidate order and can
interleave ready wakes. It checks distinct debt counts and destinations,
stable shell selection against authored contents, the attached DAG,
quiescence after full delivery and demand, and the closed fixture's
root-notice observation separately from the full-delivery observation.
It is not a source simulation, a private listener trace, or a fairness
specification. With explicit bounds the cfg sets the petal count, side owner and
optional probe budget. The alternate adds a third petal and an off-root
side row with zero probes. `Offer` has no budget parameter. The mutants
install an uncut returning wait, select a wrong shell, drop a deferred
reattachment, skip count payment, drop caller choices and notify before the drain.
[Runtime evidence](0093-flight-wire.explainer.md#multi-cycle-controls) separately
checks actual producer bytes and legal logical-row delivery schedules.

The B17 model starts with abstract reserved obligations and an explicit
writer slot. It checks cursor selection, one unchanged unpaid reader
on transfer, cycle recheck, progress and a decreasing rank in both
configurations. It does not replay source lazy objects. Reentrant
observers and ordered stream enqueue and terminal visibility still need
separate arguments.

**Constructor and channel obligations.** This inventory distinguishes
checked slices from the remaining correspondence work. Line ranges
refer to the pinned server and client files listed below.

| Boundary | Established by current or historical evidence | Remaining proof |
|---|---|---|
| Registration and forwards (server 3490, 4216, 4998–5145, 7741–7815) | The R-092 Map slot, fresh entries and root forward follow the producer walk above. The earlier reservation slice covers its checked retries. | Classify winning addresses across suspension, contextual elements and stream item parents from the authored walk. Relate each reference to one defining allocation and enumerate path writers before allowing a cut. |
| Compound outlines (server 4346–4432, 4496–4515; client 2891–2973, 3045–3260) | R-092 checks shallow Map construction and refutes readiness of an own Map slot. | Prove each Map key/value and Set member read, including identity, order and duplicate collapse. FormData reads each pair and appends, Blob reads type and parts, iterators consume the outlined sequence. Their inputs and effects are not implied by a stable container shell. Check element field rewrites, lazy payloads and module/server-reference async completion separately. |
| Atomic values and framing (server 4061–4090, 5470–5513, 6518–6575; client 4259–4276, 5859–5990, 6188–6330) | Existing scalar, Error and binary controls check their projections and distinguish length-framed payloads from newline rows. | Prove all tag/length/UTF-8 and reconstruction correspondences, including split rows, byte windows, and Error data versus rejection. |
| Ordered channels and terminals (server 1872–2080, 8001–8230; client 3906–4256, 6064–6088, 6569 onward) | The ordered object-stream control checks close behind a blocked enqueue, independent of transport EOF. | Compose data and terminal queues for object and byte streams, text, async iterator return/error and abort/close. Keep weak handles, ledger end and debug sideband obligations distinct from strong model completion. |
| Render bridge | The fixed bounded renderer has no final input from reveal history. R-088 shows that unrestricted rendering can retain that history. | Keep graph equivalence separate from render input/domain and final-tree correspondence under decoded convergence. |

### Final tree under fixed render inputs

For the bounded fixture the renderer's only final inputs are the
resolved label and the two slots by authored position. The heading
uses the label, each boundary has a fixed key, and the branch's only
operation is to read its thenable and return a span. Once both reads
succeed, no fallback or prior reveal has any input edge to the final
tree. This application-level argument and both real, independent
publication schedules support the claimed final tree for the fixture.

For general Node webpack, equality of decoded graph observations would still
not imply unrestricted final React DOM tree equality. A second
renderer in the replay uses identical component definitions and empty
initial state in both runs, with no user events or varying props,
context or environment. Each revealed branch appends its fixed
position to state in a layout effect. The final output is `1,2` or
`2,1` depending on the legal settlement and delivery. This is an actual
React counterexample to the unrestricted tree reading, not merely a
failure to prove it. Under decoded convergence the final-tree implication applies only
after the compared decoded observations and renders complete, with fixed
component definitions, initial state, props, context and environment
and no varying external inputs. A renderer qualifies when its final tree
is a function of those inputs and the completed decoded model, with no
dependency on delivery or reveal history (including history retained
indirectly in state or effects). Equal completed models then give equal
final trees by substitution. Fixed inputs alone do not qualify the
layout-effect fixture. Intermediate trees need not match. The renderer
condition never restricts the decoded-model guarantee.

The source argument and inventory also use these locations at
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.

- `packages/react-server/src/ReactFlightServer.js` lines 544–577 (type
  union), 1872–2080 (stream/iterator ops), 4061–4090 (scalar markers),
  4346–4432 and 4496–4515 (compound outlines), 4433–4441 and 6518–6565
  (view allocation and framing), 4732–5358 (model dispatcher and
  deduplication, including 5059–5092 for the colon-key exception),
  5470–5513 (Error), 8001–8230 (flush queues and end).
- `packages/react-client/src/ReactFlightClient.js` lines 766–802 and
  2664–2750 (blocked cycles and outlined paths), 2891–2973 and 3045–3260
  (structured values and markers), 3906–4256 (stream controllers),
  4259–4276 (production Error reconstruction),
  5484–5515 and 5859–5990 (binary reconstruction), 6064–6088 and
  6188–6330 (operation dispatch and framing), 6515–6557 (model revival),
  6569 onward (response close).

## Rulings

R-081 records the debug-sideband boundary. R-082 records the observed
backing-buffer alias loss and the backing-buffer projection equivalence qualification. R-083
records the ordinary-record projection ordinary record qualification. R-084 records error and field projection redaction,
R-085 the development stack transformation and R-086 the empty-message
fallback. For another identity-only difference or intentional, source-documented
wire loss, match the pin and check the release black-box. Record the
independent equivalence, public caveat and conformance control without a new
question. R-087 records deliberate omission of undefined plain-record
fields. Other discrepancies follow the ordinary evidence review ruling method without
stopping for a new question. The round-trip projections do not weaken
decoded arrival-order equality. R-088 records the decoded convergence render-domain ruling
and its paired producer witness. R-089 records the byte-stream boundary projection.
R-090 qualifies only the unanchored stream-item array identity comparison under ordinary-record projection.
R-091 records off-root visibility before full delivery. R-092 records a
completed-model arrival-order counterexample at a deferred cut. Earlier
rulings are unchanged.

## Verification and completion

The source checkout uses `pnpm flight wire` with the pinned Flight artifacts (see `react-tla explain build`). The two-branch trace uses zero explorer budget
and the authored label and branch tokens from the fixture. It rejects a
premature prefix result and a word truncated before end. The wire command
also runs the concrete constructor, stream, placement and cycle controls.
See [wire evidence](0093-flight-wire.explainer.md#wire-replay-results)
and the [scope replay](0093-flight-wire.explainer.md#wire-identity-controls). See also
[ordered decoder evidence](0093-flight-wire.explainer.md#fixed-graph-controls),
[producer placement evidence](0093-flight-wire.explainer.md#producer-placement-controls),
[cyclic row evidence](0093-flight-wire.explainer.md#cyclic-decoder-schedules) and
[multi-cycle and deferred-path evidence](0093-flight-wire.explainer.md#multi-cycle-controls).
Full-grammar round-trip is not established. R-092 records a completed-model
discrepancy. The deferred-path harness exercises both the ordinary path
and the eligible cut using captured bytes. The lazy migration check uses
the abstract cursor model. R-088 records the separate
final DOM discrepancy for a history-dependent renderer. Decoded convergence limits the
rendering claim, and the Flight checks cover only the stated bounds.
General producer, decoder and final-tree correspondence remain open.

<!-- Ruling records -->

## R-081

INTENDED fixture boundary. Development async instrumentation can emit debug
dependencies between data rows. Treating every debug row as an
independent prelude is not an admissibility rule. The controlled fixture
uses the webpack Node write-only debug channel for optional sideband
bytes and retains each main-stream debug attachment with its original
same-ID model row. The main stream still passes through the real client.
The successful value fragment does not claim equivalence for profiler
or debug metadata. No gate allowance.

## R-082

Backing-buffer projection. CONTRACT QUALIFICATION.
The webpack Node encoder emits identical main-stream bytes for an ordinary
ArrayBuffer and DataView sharing it and for the same record with an
independently backed view. The decoded view does not observe writes to
the decoded buffer, though both retain their original bytes. This agrees
on `f732f2ad70f3334c7631b4cf7da413b0471521ea` and React 19.3.1 in
development and production. Backing-buffer projection allows round-trip equivalence to ignore
only backing-buffer identity, including sharing between typed arrays or
DataViews. The legal arrival-order requirement is unchanged. See
[LLP 0093 B6](0093-flight-wire.explainer.md#b6-binary-rows-do-not-encode-a-views-backing-buffer-edge)
and the [wire scope replay](0093-flight-wire.explainer.md#wire-identity-controls). No gate allowance.

## R-083

Ordinary-record projection. CONTRACT QUALIFICATION.
Two colon-bearing field names can name
the same ordinary object, but webpack Node serialises the object twice.
A record with two distinct equal-looking objects gives identical bytes.
Both decode with distinct objects. The pin skips path deduplication for
these keys in `ReactFlightServer.js:5059–5092`. See the
[wire scope replay](0093-flight-wire.explainer.md#wire-identity-controls) for both modes of the pin
and release and the changed-field control. Callers cannot assume a
shared ordinary record remains shared. Only round-trip equivalence is
qualified, not legal arrival-order independence. Follow the standing
identity-only guidance in ordinary-record projection. No gate allowance.

## R-084

Error and field projection. INTENDED production Error
redaction. `ReactFlightServer.js:5470–5513` explicitly omits Error content
to avoid leaks and does not call `onError` or register a digest for an
Error value. `ReactFlightClient.js:3201–3215,4259–4275` reconstructs a generic
Error. The [wire replay](0093-flight-wire.explainer.md#error-and-field-projection-replay) checks distinct
messages collapsing in production and staying distinct in development
on both builds, and distinguishes an authored AggregateError from its
generic production image. [LLP 0093 B8](0093-flight-wire.explainer.md#b8-production-error-data-loses-its-authored-message)
defines the mode-specific value observation. No arrival-order waiver.

## R-085

INTENDED development stack
projection. At the pin
`ReactFlightServer.js:308–330,5470–5480` explicitly filters stack frames
to save bandwidth and replay overhead. `ReactFlightClient.js:4923–4960`
reconstructs diagnostic frames. Compare the filtered frame observation, not a
byte-identical stack string. The [error and field projection replay](0093-flight-wire.explainer.md#error-and-field-projection-replay)
keeps or drops the same named frame on the pin and release. Other supported
Error content is still observed. No arrival-order waiver.

## R-086

INTENDED development no-message
diagnostic. The client expressly chooses
the no-message diagnostic for empty Error and AggregateError messages at
`ReactFlightClient.js:4323–4341`. Compare the authored empty message as that
fixed diagnostic, not as redacted arbitrary text. The
[error and field projection replay](0093-flight-wire.explainer.md#error-and-field-projection-replay) checks empty versus the nonempty
message cases on the pin and release. No arrival-order waiver.

## R-087

Flight follow-up, error and field projection standing instruction. INTENDED, source-documented
plain-record own-field loss, reclassified by the implementation audit
follow-up. Both modes and builds encode a present own `undefined` field
and an absent field differently but decode both as absent.
`ReactFlightServer.js:3701–3709` specifies that tee copies omit
undefined properties to mirror byte parsing, and `:3920` explicitly
documents the client deleting those keys. The plain-record branch of
`ReactFlightClient.js:6541–6554` performs the deletion. Presence remains
observable. Round-trip equivalence projects out only own enumerable
string-keyed undefined fields of plain records. It does not project
out array positions or qualify arrival-order equality. The
[reconciled draft](0093-flight-wire.explainer.md#undefined-record-fields) links the executable
control and archived four-profile evidence. No gate allowance.

## R-090

Flight producer correspondence. CONTRACT QUALIFICATION under standing ordinary-record projection. Two ordered successful object-stream items
that are the same authored array decode as distinct arrays with equal
content on the pin and React 19.3.1, in both modes. Server
`ReactFlightServer.js:1872–1970` allocates one stream task for all items,
`:7872–7891` serializes each separately, and `:5059–5092` only extends an
existing parent entry. The stream item's synthetic parent has none. The
source describes the reused row ID, not an intentional array-identity
loss. The [paired producer replay](0093-flight-wire.explainer.md#producer-placement-controls) supplies both
the loss control and the preserved alias once the same array has an
ordinary model address. Qualify only the shared-identity comparison between
repeated successful top-level plain-array items of an object stream with
no independent ordinary-model address in the authored walk. Do not infer
eligibility from decoded results. Preserve item boundaries, order,
content and completion, and all other identity comparisons. No
arrival-order or final-tree change, gate allowance.

## R-091

Flight multi-cycle correspondence, evidence review. OBSERVATION BOUNDARY. Root Promise fulfillment does not imply a fully
backpatched reachable graph while a required row is still undelivered.
For one immutable, benign generated response, demand after the root row
and hold the left leaf's side row until the root continuation runs. That
continuation sees the side Map is not yet available. With the same rows
and order but demand after delivery, the first continuation sees the Map.
Both pin and React 19.3.1 show the difference in both modes. Retaining the
early result and inspecting it after the final synchronous dispatch
observes the complete graph as well. See the [paired control](0093-flight-wire.explainer.md#multi-cycle-controls).
This refutes treating first root fulfillment as a complete observation
for this domain. It is not an ordinary-record projection identity exception, an error and field projection round-trip loss,
or a waiver of arrival-order comparison at complete delivery. No public
contract or finding closure changes.

## R-092

Flight deferred writer cut, evidence review. REACT-BUG. On identical valid webpack Node producer bytes, with all rows
delivered and all demanded handlers drained, a Map entry's ordinary
`alias` is either the authored Map or null depending on the legal
logical-row order and, in development with timing rows, when the
decoder starts tracking I/O. The producer's original bytes also give null.
Both the pin and React 19.3.1 show this in development and production.
The cut reads the own destination before its constructor writes there.
The paid alias is never replayed. See [LLP 0093 B17](0093-flight-wire.explainer.md#b17-a-deferred-selection-needs-its-writer-and-migration-does-not-pay)
and the [paired control](0093-flight-wire.explainer.md#multi-cycle-controls).
Unlike R-091 this difference persists after drain. Ordinary-record projection does not equate
null with a Map, and error and field projection has no documented intentional loss here. No
equivalence, arrival-order or final-tree qualification and no upstream action.

The checker comparison replay of `checkDeferredPath` used the webpack Node bundles at
bd1b10d8245d and 19.3.1 in development and production. In each of the four
runs the original word lost the nested Map alias after drain. Eight of 24
delivery orders preserved it before the development I/O timer. The
[controlled timer sweep](#multi-cycle-controls) also varies when that
timer fires while replaying the same bytes. See the local reproduction.

## R-095

Flight wire, decoded convergence, proof reuse and finite verification. SERVICED LATER SUBMISSION. A fixed
consumer program may submit its complete immutable list of returned
chunks after the root callback when pinned React conformance checks
establish the later submission and primary commit for that program.
The application submits once, after capture is complete. The list
retains each actual returned chunk, including reserved and fresh
surplus positions. React service and retained reachability are
premises. The renderer keeps the existing read syntax and final-tree
projection. The existing root-callback rules continue to apply to
root-callback submissions.

The fixed five-call text-yield return evidence in `1ace79c` (LLP 0269)
checked three graphs and 48 pinned React DOM replays, including calls
that span C and EOF, followed by later submission and stable primary
commit. The ruling admits the observed submission policy. Each cell
still requires checked correspondence for its own call program and
actual registrations. Optional decoded convergence read-syntax lifts remain frozen.

## R-098

FIXED CYCLIC GRAPHS. Close the row at the five
[captured cyclic authors](0093-flight-wire.explainer.md#cyclic-row-bound) with bounded
ownership and completed-observation correspondence for the audited
self-row knot, ring, root-branched ring, closed petals, and petals
with off-root side debt. For those words, observe after all reachable
writes and synchronous drain. R-091 still governs first root notice.
The captured off-root side-debt word delivers the side row before the
root. The side-last schedule is separate decoder evidence. Alternate
row orders do not establish additional producer choices. The audited
source mapping applies at the checked stable destinations, including
both parser-local self-row writes. General producer-order comparison,
repeated row pairs, and multiple handlers or shells per chunk remain
open. There is no cutoff.

## R-102

ROW 69. Run `NODE_ENV=production pnpm exec node conformance/flight/cases/object-streams/producer-offset.mjs pin`
from a prepared checkout, repeating with `release` and both development
variants. One default loop and one fresh four-byte BYOB loop (minimum
one) each start with a pending read. Repeat the same producer error
word within each build. Keep BYOB capability, each read result, the
consumed bytes, closed rejection and a repeated rejected read before EOF.

All 40 traces observed the authored rejection. Joined delivery, a cut
after the first payload, a two-byte cut, that cut with a service turn,
and service after each payload yielded 4, 4, 2, 4 and 8 bytes respectively.
At offset four all three concatenations were `[145,0,10,254]`, including
the two-read case. Under R-094 the unequal prefixes are **distinct
completed observations**. Error discards unread bytes. The same terminal
does not establish equal consumed bytes. No whole-row credit or general
error-prefix equality follows.

See the [producer dispositions](0098-flight-wire-constructors.explainer.md#finite-verification-dispositions-for-producer-rows-52-54-55-and-81), the [coverage review](0090-flight.explainer.md#coverage-review-of-earlier-rulings) and the [correspondence recheck](0090-flight.explainer.md#correspondence-review-of-flight-checked-bounds).

## Undefined record fields

Error and field projection superseded the R-087 draft. With empty webpack Node manifests,
render `{}` and `{fruit: undefined}` via `renderToPipeableStream`, then
decode via `createFromNodeStream`. Neither invokes the error callback.
The roots are `0:{}` and `0:{"fruit":"$undefined"}`, yet
`Object.hasOwn(value, 'fruit')` is false for both. This held with whole
words and byte-at-a-time delivery on React `f732f2ad70f3334c7631b4cf7da413b0471521ea`
and 19.3.1 in both modes. The client deletes the key in the record walk
(ReactFlightClient.js 3243, 6541–6554). The tee mirrors deletion
(ReactFlightServer.js 3701–3709, 3920). Project away only own enumerable
string-keyed undefined record fields. Keep array positions and the
presence control in the [error and field projection replay](0093-flight-wire.explainer.md#error-and-field-projection-replay).

## Cyclic row bound

At local base `c8c1f5e`, the pinned production webpack Node Flight
server and client support the following finite bound for ordinary successful
values. Each author has one immutable captured word. The completed read
compares the rooted graph with the author, including own slots, ordered
Map entries, and closing aliases. The first root Promise continuation
gives a completed read for the first four authors. For the fifth,
sample the retained graph after every reachable row has arrived, root
demand has run, and synchronous fills have drained.

| Author | Producer model row IDs in order | Replay schedules | Distinct checker states |
| --- | --- | ---: | ---: |
| Root with `knot = [knot]` and `alias = knot` | 0 | 160 | 14 |
| Root's inline home with one Map, whose leaf links back to home | 1, 0 | 8 | 30 |
| Same ring with a separate side Map on home | 1, 2, 0 | 30 | 82 |
| Two petals, left then right, with distinct Maps and leaf records sharing home | 1, 2, 0 | 30 | 74 |
| Same petals with a separate side Map on the left leaf | 2, 1, 3, 0 | 144 | 190 |

Permute captured rows for the decoder only. Split each before its
terminator and vary first demand at whole-row prefixes and after EOF.
Root, left, right, side with demand after root exposes a missing Map at
first continuation, then fills the same object. These 372 schedules
give no general producer-order reduction.


The recorded build uses `39ba62ce`, `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

`Flight case: cyclic-row-bound`.

For a refreshed-pin rerun, use the current checkout and its `.react`
directory stamped for React `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`.

```sh
pnpm flight cyclic-row-bound --mode production -- \
  <pinned-.react-directory> <everystate-binary>
```

```sh
node src/cli/model-check.mjs --only FlightWireCycle --only FlightWireBranchCycle \
  --only FlightWireMultiCycle --jobs 3 --workers 1
```

Each replay reuses the existing positive ring and petal harnesses.
Its report counts only the five matched authors, with larger ring
controls also exercised by those harnesses. Temporary specializations
check the one-row ring and the two-petal star with the left leaf as side
owner. The six applied registered faults are rejected for unstable
selection, omitted cut, attached cycle, wrong shell, lost listener, and
unpaid count. A separate reachability check witnesses root notice while
at least one debt remains. The last command checks the three primary
configurations and their ten registered faults.

This supports a checked-bound ruling at the five exact authors, at the recorded
producer words and replay bounds. A larger producer comparison still
needs common authored instances across the proposed production choices.
A larger client graph needs a destination key per reference when row
pairs repeat, and a correspondence for every new mapper footprint.
Several handlers or shells per chunk would require a new justification
of the chunk-equality return test and the wake responsible for each debt.

## Multi-cycle controls

Run `pnpm flight wire -- .react/flight-wire-scope/multicycle/replay`
for each host build (source and 19.3.1), both modes and both field
traversals. Decode each capture first, then permute whole rows with
prelude first and the last byte withheld at each checkpoint. Per
traversal all 30 closed-SCC schedules show both Maps pointing home
at first continuation. The 144 off-root schedules admit the missing
side Map above, but all complete with the authored graph.

For two strong thenables the acyclic deferred writer precedes the
reader across all 24 row orders. Keep same-ID attachments together.
In the cyclic control, `deferredCut.wireBase64` retains the original
bytes. The forwarded Map is always the anchor. With root first and
forward last, entries before anchor leave a null alias, anchor before
entries restores the cycle. Original bytes lose the alias. Both outcomes
are drained. The launcher requires all 24 distinct permutations for each
deferred fixture. It checks the anchor at the last of root, anchor and
writer delivery and the reader after all four rows.

The first sweep drains promise reactions between rows using a Node
next-tick checkpoint. This keeps all four rows ahead of the response's
zero-delay I/O timer. The alias survives exactly when the writer follows
both root and anchor. Eight orders preserve it and 16 lose it.

A separate cyclic sweep yields to a zero-delay timer after zero, one,
two or three rows. Each cut runs all 24 orders with the same bytes. In
React 19.3.1 development the anchor and reader have timing attachments.
Each attachment precedes its own model row and contains only a finite
numeric time. A later attachment cannot supply the same subscription
point, even when the saved bytes agree with the reordered rows.
After the timer, each such attachment can subscribe to a pending chunk
before the root demands it. See the timer and listener paths in
`Source packages/react-client/src/ReactFlightClient.js:3502@bd1b10d8245d`
and `Source packages/react-client/src/ReactFlightClient.js:3707@bd1b10d8245d`.
For each order, take the earliest of the root and the timed anchor or
reader deliveries after the cut. The alias survives if the writer follows
that first demand and the anchor. This gives 12, 10, 8 and 8 surviving
aliases respectively. The other three build and mode pairs have no
timing attachments on these rows and retain the original eight per cut.

For example, delivery in reader, anchor, writer, root order can restore
the alias when the timer fires before the anchor. Both public callbacks
still run after row four. An uncontrolled immediate between deliveries
once yielded nine aliases in the release development sweep. Its mix of
timer positions cannot serve as a deterministic prediction. The launcher
checks each order at each controlled cut so swapping two outcomes cannot
preserve credit. This is the Map defect in R-092, independent of early
visibility.

## Flight verification runs

These are independent historical runs, with the owner links giving the
applicable bounds. Do not sum overlapping profiles. The initial sweep at
`8a2d4f6` did not close all-order coverage. For later row dispositions see R-103 through
R-106 and the separate pairing review. The full early run log is at
`1a41df10a89ddde26777898639dc76d01fe8f4f6`.


### Paired stream audit

The historical paired-stream batch `fa03a8e` covered 105 abstract orders under an isolation premise. The audit reproduced 243,750 states, ten fault controls and six witnesses. The landed [two-word checks](0259-flight-paired-stream-isolation.explainer.md#model) verify a narrower delivery contract and product. Only this narrower scope earns credit.

- **finite verification complete development endpoints** — [LLP 0239](0239-flight-complete-endpoints.explainer.md#rulings) records the audited split greeting slice. The existing abstract checks exhausted 72, 256 and 28 distinct states. The pinned development replay passed twelve positive schedules across two argument profiles, two replay settings and three deliveries. Reading after both EOFs succeeds, but the app is already readable once both complete words arrive, even before either EOF. Joint service with active ledgers or other ordinary and sequence writers is still open.
- **finite verification ordinary Date and registry symbol** — The audited `531146d` evidence closes one producer and observed-role row at the [LLP 0133 ruling](0133-flight-date-symbol.explainer.md#rulings). The bound is the union of B5, the five ordinary B6 profiles and B7. B7 exhausted 15,960 distinct states, caught five registered mutants, and matched 48 pinned productions and 144 reads. The audit also reproduced B5 and B6. R-092 continues to distinguish authored Date alias loss from decoded slot identity. Larger DAGs and combinations outside the ruled union remain outside the bound.

### Finite verification synchronous iterable producer rows

The audited `7ef77d8` evidence closes the self-iterator and distinct iterable rows at the [LLP 0240 rulings](0240-flight-sync-iterable-row-bound.explainer.md#rulings). Nine authors per branch cover the retained self cursor and the independent array cursors for scalar and already homed object yields. Ten first-seen object controls stay outside the distinct-iterable credit. The fair graph exhausted 2,260 distinct states, nine controls and six witnesses fired, and the pinned replay matched 1,092 reads.

- **finite verification capture families under write pressure** — The audited evidence in `477f002` is filed under [LLP 0241](0241-flight-capture-pressure-bound.explainer.md#rulings), closes the B13 row at its explicit finite bound. Safety and service each exhausted 1,401,240 distinct states. All 12 selected controls fired. Six native schedules cover direct root and ledger stops, staging overflow, and repeated real drains. Explicit configuration carries the separate intra-row sticky capacity obligation.
- **finite verification mixed closed-outline collection admission** — The audited `deedd33` account identifies an admitted Map/Set author whose completed alias partition differs between two legal settlement orders. Both orders preserve iteration and complete. The documented input test continues to admit the author. The source registration premise for a bare Promise result is open. LLP 0117 B4 keeps its two-word bound, and LLP 0096 B3 keeps its distinct four-word bound under the registered-home premise. The open-row tally and counted failures are unchanged.
- **finite verification Error as data** — The audited `746fe5b` evidence closes the Error-as-data row at the [LLP 0246 ruling](0246-flight-error-data-bound.explainer.md#rulings). The three credited graphs preserve their mode-specific values and admitted aliases in development and production. The graph exhausted 592 states with fair completion and rejected four faults. Twenty pinned captures and over 11,900 public replays passed. The exact development replay count varies with the diagnostic time-origin prefix width. Unhomed and cause-first placements are controls outside the credited graphs.
- **finite verification complete development endpoints with joint service** — The audited `00b1deb` model and native evidence close the healthy endpoint row at the [LLP 0244 ruling](0244-flight-split-joint-service.explainer.md#rulings). The bound includes the LLP 0239 greetings and two joint authors with an ordinary Promise, single-shot sequence, console replay and a bit-ledger total. The joint graph exhausted 1,620 states, caught 14 faults and maps to 3,176 pinned deliveries.
- **finite verification successful async sequence producer evidence** — The audited [LLP 0250 envelope](0250-flight-async-sequence-row-bound.explainer.md#rulings) records the profiles with same-author framing, ownership, observed roles and fair completion. The broader single-shot and repeatable rows remain open for the unruled callback, composition and rejection obligations.
- **finite verification addressable acyclic Map and Set** — The audited [LLP 0243 ruling](0243-flight-addressable-collection-bound.explainer.md#rulings) closes the producer row at the 312 registered-home schedules from the revised `bddac9c` snapshot. Five dependency graphs exhausted 7,972 states. Three model faults and 936 observation perturbations were caught. All 1,248 pinned positive replays passed. The bound covers thirteen positive 16-byte binary kinds and leaves zero-width definitions, wider nesting, mixed kinds and other writer schedules open.
- **finite verification in-band metadata and ledger roles** — The audited `4fc6863` evidence closes the metadata and ledger row at the [LLP 0251 ruling](0251-flight-metadata-ledger-bound.explainer.md#rulings). Eight exact inline and split authors passed 128 pinned deliveries. The fair graph exhausted 4,392 states, caught five faults and reached five witnesses. The total is gated by main EOF even when the Promise still waits on its debug owner. The pinned client boundary uses ordinary outlined references. Temporary references and broader topologies remain open.
- **finite verification native binary windows** — The audited [LLP 0242 bound](0242-flight-binary-window-bound.explainer.md#rulings) covers 26 exact profiles over all thirteen Node webpack kinds, with positive root and Promise definitions and empty iterator items. Safety and service each exhausted 13,127 states. Six faults were detected. The pinned replays matched 3,312 root/iterator and 1,344 Promise runs. The row remains open for other definition naming and reservation routes and ordinary empty definitions.
- **finite verification mixed-root attachment and callback cells** — The audited `025e352` evidence closes the LLP 0156 and LLP 0157 attachment and callback cells at the [LLP 0253 ruling](0253-flight-mixed-site-pair-callback-bound.explainer.md#rulings). The exact programs admit two passive top-level registrations per run. All 556 configurations exhausted 879,683 TLA+ states, seven faults were caught, and 3,000 pinned replays conformed. Native callbacks were observed in checkpoint batches. Earlier reentry and one-adoption evidence keeps its separate scope. The iterator tally is 16 open, 60 bounded closed, and two counted FAILs.

### Finite verification successful native byte streams

The audited [LLP 0257 bound](0257-flight-native-byte-row-bound.explainer.md#rulings) in `bea18a5` and `cda79ba` extends the successful evidence to four authors, with default and admitted minimum-one BYOB programs, ordered payload receipt, and local completion. The native audit reproduced 177,159 schedules and 457 controls. The full row stays open for error, cancellation and the remaining service cases.

- **finite verification renderer composition for single-shot, hint and record yields** — The audited [LLP 0254 ruling](0254-flight-demand-render.explainer.md#rulings) closes the LLP 0126 and LLPs 0143–0144 composition cells at the three exact modeled profiles. The pinned replay matched 69 runs, including intermediate and post-EOF demand and admitted hint erasure and re-splitting. The audited [LLP 0267 ruling](0267-flight-record-yield-render.explainer.md#rulings) closes the LLPs 0150–0151 composition cell at its three exact four-call programs. The 36 replays matched ordered writer readiness, renderer wake registrations and primary commit. Combined user callbacks remain outside that composition bound. Each ruling uses the existing final-tree projection and conditional React service. The iterator tally is 13 open, 63 bounded closed, and two counted FAILs.
- **finite verification long-field return composition** — The audited [LLP 0149 B14 ruling](0149-flight-iterator-record-long-fields.explainer.md#b14-compose-the-exact-three-call-programs-with-the-positional-renderer) closes the composition cell for the three exact complete-row programs. The audit reproduced 1,038, 1,302 and 1,302 distinct states and 36 pinned replays with the existing renderer reads. The iterator tally moves to 12 open, 64 bounded closed, and two counted FAILs.
- **Wire observation and capture rulings** — [R-093](0096-flight-wire-collections.explainer.md#r-093) rules the pinned mixed closed-outline Map/Set disagreement as a React bug. The alias partition stays observable. The exact audited pairs are unpassed, with an allowance limited to those pairs. The React 19.3.1 production replay reproduced the same four words and both alias partitions. Audited enrollment `d4cf385` adds two retained producer FAILs to the pinned report. These are findings within one open row, separate from the iterator cell tally. - [R-094](0098-flight-wire-constructors.explainer.md#r-094) compares completed runs of the same designated consumer program and retains every serviced outcome, including the consumed prefix and terminal when designated. An unpaid interrupted program remains outside completed-pair equality. - [R-095](0093-flight-wire.explainer.md#r-095) admits serviced later immutable-list submission for exact programs with pinned React correspondence. Checked composition must carry each actual returned chunk and registration through stable primary commit with existing read syntax. These dispositions leave the closure counts pending their corresponding checks and leave the two surplus-read failure/late-pipe failure allowances as recorded.
- **R-094 checked transport certificates** — The audited [LLP 0262 envelope](0262-flight-transport-envelope.explainer.md) exhausted 1,134 per-run and 144,896 paired states. Thirteen registered faults were caught. A receipt cut can leave a fixed-list program unpaid while a read-through-terminal program has completed. The checked comparison retains every serviced result and can witness disagreement between completed runs. Concrete same-program transfer for failure, cancellation and configured partial responses remains open.
- **R-095 mixed-root immutable call lists** — The audited [LLP 0270 bound](0270-flight-serviced-immutable-list.explainer.md) in `dbdc9e3` closes two composition cells for the four exact LLP 0156/0157 programs. The safety and fair graphs each exhausted at 98 distinct states for three profiles and 170 for repeatable main. All 26 controls fired. Each of the 31 pinned replays retained the actual chunks and committed its frozen list. Repeatable-main surplus stays shared when reserved and distinct when fresh. The iterator tally is 10 open, 66 bounded closed and two counted FAILs.
- **R-095 outlined returns and mixed surplus** — The audited [LLP 0269 bound](0269-flight-text-yield-return-render.explainer.md#rulings) closes the shared LLP 0145/0147/0148 composition cell and the three LLP 0152–0154 composition cells. Seven outlined-return graphs exhausted, seven mixed-route witnesses were reached, and nine shared faults were caught. All 180 outlined-return replays preserved the actual captured chunks and reached stable primary commit. The merged checker also passed 141 existing composition replays. The iterator tally is 6 open, 70 bounded closed and two counted FAILs.
- **R-095 Blob outcome and root-field composition** — The audited [LLP 0271 bound](0271-flight-blob-render.explainer.md#rulings) in `7f3295c` closes the LLP 0158 and LLP 0159 composition cells at their four exact profiles. Each fair graph exhausted, two mixed-route witnesses were reached, and 54 pinned replays matched. The shared checker reproduced the primary and alternate configurations and caught all six registered controls, including omitted commit fairness. The iterator tally is 4 open, 72 bounded closed and two counted FAILs.
- **finite verification mixed collections with moving registered homes** — [LLP 0247](0247-flight-mixed-collection-row-bound.explainer.md) adds eight authored products in both writer orders. The Set home moves between the private Map pair list and a registered result field. The checked words combine distinct Promise keys and members with equal fulfillments, retained array aliases, outlined text, and positive 16-byte Uint8Array or DataView windows. The audit reproduced 78,768 distinct states, six model faults, 16 producer words, 48 public replays, and 48 observation controls. The mixed producer row stays open, with both exact R-093 FAILs retained.
- **finite verification explicit per-slot Promise rejection** — [LLP 0264 B6–B8](0264-flight-ordinary-terminal-evidence.explainer.md#rulings) closes the fixed ordinary rejection row for two native Promise slots and two subscriptions per slot. The bound covers both E-row orders, complete same-slot receipt, fair grant and service, and retained pending and late observations in both modes. The pin preserves the authored digests, preserves the development messages, and redacts the production messages. The audit reproduced 2,696 distinct states, six named faults, and 16 pinned public replays. Other reason graphs, dependencies, and iterator rejection are outside this bound.
- **finite verification joint ordinary production** — [LLP 0249 B1–B3](0249-flight-joint-production-row-bound.explainer.md#rulings) adds bounded positive credit for 12 joint authors with registered collection homes, sequence-free or with one successful single-shot or repeatable sequence. The audit reproduced 52 words over 104 captures and 74,136 public replays. The paired model exhausted 337,624 distinct states and caught all eight faults. Joint Root 9 keeps its own scope. First materialization as a bare shared collection result remains outside the positive bound, with both exact R-093 failures retained. The joint producer row stays open for broader registration and schedules, including late symbol writers and flush pressure. The tally stays at 18 open and 17 bounded closed.
- **finite verification accepted scalar abort** — [LLP 0264](0264-flight-ordinary-terminal-evidence.explainer.md#rulings) closes the fixed attached three-sibling cut with the kept scalar written and fulfilled before abort. Both cancelled siblings retain their original slots and receive one shared revived Error with the authored digest and mode-specific message. The independent audit reproduced twelve public cases across the pin and React 19.3.1. The model exhausted 9,352 distinct states and the combined branch caught all fifteen named abort faults. The capacity-paused queued-unwritten cut retains source and model evidence under LLP 0108 B9.
- **finite verification successful object-stream profiles** — [LLP 0263](0263-flight-object-stream-development-bound.explainer.md#rulings) records partial credit for the exact nonempty production and patched-development authors. The shared checker passed three configurations and fourteen controls. The native reruns included 48 mixed production and 48 patched-development replays. The full row still needs unpatched B7 timing-D observations across the four Blob placements, empty direct items, and zero-length owned view definitions in ready models. Producer totals remain 17 open and 18 bounded closed.
- **finite verification ordinary Blob and FormData completed observations** — [LLP 0245](0245-flight-native-constructor-row.explainer.md) checks identical complete words with the same consumer program under early and post-EOF demand. The independent audit reproduced the two retained null slots in the early shared author and both aliases in the late author. [LLP 0098 B6](0098-flight-wire-constructors.explainer.md#b6) locates both transitions at individual demand prefixes. [R-096](0245-flight-native-constructor-row.explainer.md#r-096) rules the exact combined pinned production pair a React bug. [R-097](0245-flight-native-constructor-row.explainer.md#r-097) records the separate undocumented File name and timestamp loss and receiver generation. The row stays open. Producer totals stay 17 open and 18 bounded closed. The R-096 checker enrollment is tracked separately.
- **finite verification evaluated host and suspended child** — [LLP 0248](0248-flight-evaluated-host-row.explainer.md#rulings) connects contextual producer retry, decoder chunk identity and readiness, and the final primary tree for twelve pinned production authors. The audit reproduced 1,321 distinct states in each bridge configuration, thirteen faults, 24 ordinary mounts, and 24 matched probe traces. The row remains open for broader contextual work and renderer programs. R-088 and the proof reuse freeze stay in force. Producer totals remain 17 open and 18 bounded closed.
- **finite verification archived late-pipe failure owed service** — [LLP 0272](0272-flight-rejecting-x-owed.explainer.md#rulings) joins receipt, dispatch, and direct callback service for the three designated post-EOF calls in the archived late-pipe failure pair. Both schedules deliver all three notifications and keep the differing second outcome. The independent audit reproduced the 68-state paired check, the 20-state abstract residual control, and all five faults. The residual illustrates a completed notification program with a row still undispatched. A concrete final-empty dispatch correspondence remains open. The iterator tally stays four open, 72 bounded closed, and two counted FAILs.
- **R-096 exact failure enrollment** — The pinned production report retains one combined ordinary Blob/FormData FAIL under [R-096](0245-flight-native-constructor-row.explainer.md#r-096). The audit reproduced ten checker tests and graded the committed 2,638-row report with zero unexpected failures and zero unused allowances. The exact allowance preserves all previous report rows. The two R-093 producer FAILs and this one R-096 FAIL span two open producer rows. The two iterator FAILs remain the surplus-read and late-pipe failures.
- **finite verification cyclic ownership and completed demand** — [R-098](0093-flight-wire.explainer.md#r-098) gives bounded credit to five captured cyclic authors. The audit reproduced the five finite graphs and six specialized faults, plus 372 matched replay schedules. These include the five captured producer orders and separate decoder permutations. The side-last decoder witness preserves R-091: first notice can precede the off-root write. General producer-order comparison and larger handler graphs stay open.
- **finite verification configured partial receiver** — [LLP 0273](0273-flight-partial-slot.explainer.md#rulings) checks one retained slot with two probes, configured EOF and weak marker policy, and completion without credit for an unreceived fulfilled value. The audit reproduced 240 distinct states and all six faults. An admitted Node producer lifecycle and any resume correspondence remain open. Producer totals stay 17 open and 18 bounded closed.
- **finite verification successful sequence correspondence after R-095** — [LLP 0250](0250-flight-async-sequence-row-bound.explainer.md) and the landed composition checks cover the same fixed authors and call lists for the two LLP 0126 B12 words, four LLP 0152–0154 return words, LLP 0156 and LLP 0157 main words, and the LLP 0158 and LLP 0159 Blob profiles. [LLP 0270](0270-flight-serviced-immutable-list.explainer.md) also checks both mixed alternates at its exact root-prefix/rest relay. The broader landmark slicing bound still applies to the two main words. The application callback and renderer registration evidence concerns separate programs. Their concurrent service needs a checked transfer. The single-shot and repeatable producer rows also retain broader writer, schedule, and rejection obligations. Producer totals remain 17 open and 18 bounded closed, with no change to post-rejection service or the iterator tally.
- **finite verification positive binary return owners** — [LLP 0274](0274-flight-binary-owners.explainer.md#rulings) adds a fresh explicit async-sequence return beside the ordinary root fields for each of the 13 positive native kinds. Definition install precedes reference. The outline, sequence handle, and reserved read cell retain their separate roles. The audit reproduced 10,519 distinct states per configuration, seven faults, and 3,681 public replays. The remaining reservation routes and ordinary empty definitions keep row 52 open.
- **finite verification acyclic deferred writer correspondence** — The [B17 acyclic bound](0093-flight-wire.explainer.md#deferred-successor-measurements) ties the production FIFO word and six complete-row decoder orders to the original slot writer. A transferred reference keeps its unpaid obligation until it can read the committed Map. 48 and 25 distinct states in the existing abstract configurations and detected all five registered faults. The concrete evidence is source-derived. Cyclic cut eligibility and writer readiness remain open.
- **finite verification paired stream isolation** — [LLP 0259](0259-flight-paired-stream-isolation.explainer.md#rulings) checks both fixed orders under exclusive frame delivery and accepting service. The 628 paired replays cover default demand only. The broader producer row stays open, leaving totals at 17 open and 18 bounded closed.
- **finite verification mixed alternate callback and renderer service** — [LLP 0275](0275-flight-serviced-alternate-callbacks.explainer.md#boundary-contract) checks one passive observer per issued site and stable primary rendering together for the two alternate words at the LLP 0270 two-write relay. The audit reproduced 216 distinct states per profile, five faults, 28 matched replays, and 31 baseline replays. The exact suffix covers the empty text successor byte in single-shot alternate, and repeatable alternate keeps the long-first reader order. Other attachment schedules, native adoption, broader framing and the general producer rows remain open. Tallies stay unchanged.
- **finite verification joint production under writable pressure** — [LLP 0276](0276-flight-joint-production-pressure.explainer.md#rulings) checks accepting and backpressured words for two root-home joint authors. The independent audit reproduced four captures, eight replays, a 632,051-state combined graph, and both new faults. Under pressure the second result grants the retained Set before the first result's missing symbol arrives. Both first-result subscriptions then grant the same object. This supplements LLP 0249 for the fixed late-pipe pressure schedules. The broader joint row stays open. Producer totals remain 17 open and 18 bounded closed.
- **finite verification archived rejecting-word framing** — [LLP 0277](0277-flight-rejecting-x-framing.explainer.md#rulings) records bounded framing credit for the three archived complete the surplus-read and late-pipe failures words. The audit reproduced 100 quotient states and six faults. The interval reduction preserves completed-row dispatch across every positive contiguous offer of those words. Broader publication and final-empty dispatch remain open. All serviced outcomes stay in the comparison, and the iterator tally stays four open, 72 bounded closed, and two counted FAILs.
- **finite verification archived rejecting callback service** — [LLP 0278](0278-flight-rejecting-x-callbacks.explainer.md#rulings) checks two passive direct or native registrations on the four archived surplus-read failure/late-pipe failure schedules. The audit reproduced 43,614 distinct states and all eight faults. The projection retains every designated outcome, including surplus-read failure A3 and late-pipe failure A2, and checks cell binding, common error reason, optional callback silence, and separate native jobs. Broader attachment programs and reentrant error delivery remain open. The iterator tally stays four open, 72 bounded closed, and two counted FAILs.
- **finite verification rejecting renderer boundary** — The four archived schedules retain the full call vectors checked by [LLP 0278](0278-flight-rejecting-x-callbacks.explainer.md). A renderer with fixed reads of A1 and B1 would see the same fulfilled values within each pair under the existing read syntax and primary service premises. The differing surplus-read failure A3 and late-pipe failure A2 observations remain in the completed comparison. Both pairs fail full decoded equality. The composition cell remains open for pinned renderer correspondence on the exact call list and actual React registrations. No renderer conformance or new decoded convergence credit is claimed for these rejecting programs.
- **finite verification mixed main callback and renderer service** — [LLP 0279](0279-flight-serviced-main-callbacks.explainer.md#boundary-contract) joins passive callback service and stable primary commit for the seven- and ten-call main programs at the fixed LLP 0270 relay. The audit reproduced 342 and 489 states, all seven controls, 34 main replays, 59 regressions, and 4,116 separate landmark edges. Prefix observers receive every designated outcome, including the shared retained cells. Deferred observers see the same values after the stable commit. Broader publication, flush, slice and callback programs remain open. The producer and iterator tallies are unchanged.
- **finite verification fixed cycles and evaluated-host closures** — The closure review counts [R-098](0093-flight-wire.explainer.md#r-098) for the original fixed cyclic dimensions. The five authors cover self-row patching, simple and root-branched cycles, closed petals, and off-root debt, including ownership and completed observation. Producer totals move to 16 open and 19 bounded closed. [R-099](0237-flight-evaluated-host.explainer.md#r-099) closes the evaluated-host and lazy row at the LLP 0237 and LLP 0248 profiles. The checked bridge covers contextual producer retry, decoded target identity and readiness, and a stable primary commit with the existing renderer reads. Producer totals move to 15 open and 20 bounded closed. The producer and iterator FAILs are unchanged.
- **finite verification ordinary object-stream terminal cuts** — [LLP 0281](0281-flight-object-error-cuts.explainer.md#rulings) checks one two-item producer and a serial reader through rejection plus one post-EOF read. The audit reproduced 35 states, both consumed-cut witnesses, and four faults. Only the two-item archive contains the complete read program. The queued-error archive supplies the one-item prefix and first rejection, and its repeat rejection is source-derived. Preserve the distinct consumed histories and the separate successful post-close cancel program. No counted failure or allowance is added. Producer totals stay 15 open and 20 bounded closed.
- **finite verification lazy and weak writer admission** — [LLP 0282](0282-flight-outcome-slot.explainer.md#rulings) checks one outcome slot and a competing abortable task. The audit reproduced 3,330 distinct states, seven faults, and the completed probe witnesses. A dropped weak notification creates no writer debt. An admitted but unreceived row stays owed even when the receiver halts. A lazy wake remains separate from the retry result. Concrete weak producer-to-receiver correspondence and broader retry and alias graphs remain open. R-099 keeps its separate successful lazy scope. Producer totals remain 15 open and 20 bounded closed.
- **finite verification nested strong reservation service** — [LLP 0283](0283-flight-reservation-service.explainer.md#rulings) checks both strong lookups, fair service, and the later alias and distinct copy under a supplied same-array certificate. The audit reproduced 3,962 distinct states and eight faults. The historical word receives the definition before the forwarding row. The reverse order is abstract only. Public-author reachability remains open, and producer totals remain 15 open and 20 bounded closed.

### Finite verification ordinary-only incomplete transport

[LLP 0092](0092-flight-client.explainer.md#b1-a-row-is-not-a-read) and the archived client checks support an ordinary-only program that observes a fulfilled root and then its child callback. With the same authored fulfillment, a retained complete child row supplies that fulfillment. The root-only receipt cut completes the callback with the missing-slot transport error. An explicit authored E retains its own rejection when received. The analogous omitted-E comparison is source-derived. This bounds ordinary-slot service under normal non-partial EOF. The mixed ordinary/stream comparison in [LLP 0262](0262-flight-transport-envelope.explainer.md) still needs concrete correspondence. No tally change. The row 65 artifact inventory found no verified unpatched timing-on pair at the pin. The three distinct stamped local trees had matching patched development bundles, with the component performance track disabled. Omission of D is therefore expected in the 48 recorded development replays. The timing-on model still needs a matched runtime observation for the four nonempty B7 placements.

- **finite verification key-first mixed collection reservation** — LLP 0247 also checks the key-first corner with Set-outline array homes and a positive 16-byte Uint8Array. The Map-first producer reserves both handles at its first pair keys. The Set-first producer reserves them in the Set and reuses them as Map keys. The audit reproduced 18 total words, 54 replays, 54 observation controls, 78,768 distinct states, and six model faults. Both R-093 failures remain enrolled, and row 54 remains open.
- **finite verification archived single-shot rejection frontiers** — [LLP 0284](0284-flight-iterator-application-error.explainer.md#rulings) checks separate abstract slot programs at frontier four with five calls and frontier three with four calls. The audit reproduced 19 and 15 distinct states and all eight faults. The bound retains the item outcomes, authored error provenance and digest, every surplus call, and normal EOF. It leaves diagnostic equivalence, framing and general producer delivery outside the slot certificate. Row 67 remains open alongside its separate successful bound.
- **finite verification fresh File metadata correspondence** — [LLP 0285](0285-flight-fresh-file-metadata.explainer.md) checks the same encoded recipe for two authored metadata pairs and retains the raw generated name and timestamp at both sampled clock values. The fresh values agree on ordered entries, MIME, and bytes. The full authored fields and the two clock samples differ in the respective literal comparisons. The audit reproduced all four states, and the shared checker caught four registered faults. R-097 retains the raw observations. Row 55 remains open.
- **finite verification joint first-visitor definitions** — [LLP 0249 B5](0249-flight-joint-production-row-bound.explainer.md#b5-charge-a-shared-binary-identity-and-outlined-text-slot-to-the-first-result-visitor) checks the shared binary and outlined-text definitions in both visit orders of a successful registered-home joint author. The audit reproduced four captures, 32,776 public replays, the 721,345-state combined model, and all eleven controls. The first visitor writes both definitions, and the later result uses its retained field. The original registration and Ordinary Rejecting X obligations remain open.
- **Abstract local object-stream cancellation** — [LLP 0286](0286-flight-object-local-cancel.explainer.md) checks the completed post-close cancel program. The archived driver sends its commands in one turn. Two additional tail-release timings are abstract schedules. All modeled completions keep the first read, fulfill the tail, observe EOF, discard the unread second value, and then return done with undefined. The audit reproduced 16 distinct states and five faults. Row 66's concrete pair and wider cancellation obligations remain open. No tally change.
- **Abstract two-call repeatable reader certificate** — [LLP 0288](0288-flight-rejecting-x-two-calls.explainer.md) checks a separate two-call-per-reader program under the accepting word certificate. It retains all four site outcomes and both passive registrations. Both readers receive the same item and retained rejection under the stated service premises. The model allows row dispatch to interleave within a received slice. Concrete host checkpoints and producer-to-demand correspondence remain open. The surplus-read and late-pipe failures retain their original programs and counted FAILs.
- **Row 70 delivery.** [R-100](0259-flight-paired-stream-isolation.explainer.md#r-100) records 628 isolated paired drains and detachment under ordinary shared delivery. Row 70 credits the isolated two-word bound only.
- **finite verification of unpatched B7 timing-D** — The independently audited unpatched build at the React pin supplies runtime evidence for the four nonempty B7 Blob placements. [LLP 0263](0263-flight-object-stream-development-bound.explainer.md#verification-and-completion) records build provenance and bundle digests. The audit reproduced eight captures with D at the pending Blob ID, including after C, and 48 conforming row, byte and burst replays. Row 65 remains open for empty direct items and zero-length owned view definitions. The LLP 0288 offer refinement dispatches all rows completed by one offer in order within that action. Native jobs drain at a separate checkpoint. The audit reproduced 63,330 distinct states, ten controls on the refined model, and all fourteen archived framing and callback controls. The concrete producer and host correspondence remains open. The original programs and FAILs for the surplus-read and late-pipe failures stand.
- **finite verification ordinary transport callback program** — [LLP 0290](0290-flight-ordinary-transport-observation.explainer.md#rulings) checks the same root-then-child callback program through normal non-partial EOF. The exact rerun generated 42 states, exhausted 26 distinct states, and caught all five named faults. A missing-slot callback completes the program while leaving the authored result unpaid. The omitted-E case remains source-derived. Mixed and stream correspondence remain open. No tally change.
- **finite verification B12 passive application and renderer service** — [LLP 0289](0289-flight-single-shot-render-callbacks.explainer.md#rulings) checks each B12 ordinal separately with a passive observer and the production renderer in the same run. The audit reproduced 36 replays, 9,336 zero-yield and 22,194 mixed distinct states, and four faults. Every run issues the full call list, preserves the reserved and fresh surplus shapes, and commits the frozen capture. React coverage is aggregate. The individual registration correspondence uses LLP 0254. Row 67 remains open for broader writers, delivery and demand programs, and rejecting or stopped obligations. No tally change.
- **finite verification object-stream direct empty text** — [LLP 0291](0291-flight-object-stream-empty-text.explainer.md#rulings) checks an empty direct text item followed by nonempty text or local C. The audit reproduced 96 public replays across production, patched development, and unpatched timing-on development, plus four selected models and eighteen controls. An offer ending at the comma leaves the item pending. The successor byte dispatches it exactly once and remains available to the next row. Empty direct views and zero-length owned definitions remain open. No tally change.
- **Row 65 owned views.** [R-101](0263-flight-object-stream-development-bound.explainer.md#r-101) records installation, owner order and completed demand for three placements in twelve traces.
- **finite verification direct empty object-stream view** — [LLP 0292](0292-flight-object-stream-empty-uint8.explainer.md#rulings) records the archived C-followed drains and a conditional model for final and nonfinal direct views. The shared checker passed the 221-state model, six faults, and four completion witnesses. The archived stream's waiting head masks first-byte readiness from the reader. The nonfinal placement and other timing cuts remain conditional. Owned definitions remain outside this bound.
- **finite verification positive cross-task binary path** — [LLP 0293](0293-flight-binary-retained-path.explainer.md) checks one nested record path across two distinct Promise owners. The audit reproduced 285 stock replays and three instrumented boundary traces. The later recipe names the model owner. Its nested binary lookup finds the already installed definition, and both results retain one view allocation. Other reservation routes remain open. No tally change.

## Deferred successor measurements

Base `57df1e3`, React pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
This evidence concerns [LLP 0093 B17](0093-flight-wire.explainer.md#b17-a-deferred-selection-needs-its-writer-and-migration-does-not-pay).
The [existing acyclic producer control](0093-flight-wire.explainer.md#multi-cycle-controls) puts
the Map writer on the anchor's own `map` field. The reader waits on the
anchor, whose readiness implies that the writer has committed. The
[fixed cyclic correspondence](0093-flight-wire.explainer.md#cyclic-row-bound) allows cuts
through already installed allocations with stable read footprints. A
deferred selection needs the writer of each slot in its actual read
footprint, including the mapper's reads.

Use webpack Node production and ordinary strong native Promises. A
fresh small root is `{anchor: pa, reader: pr}`. The anchor result is
`{node: <span data-map={m} />}`, with no children, ref, or component
evaluation. The reader result is `{alias: m}`, with the same Map
`m = new Map([['entry', 'value']])`. The producer services the root
while both Promises are pending, then serializes the anchor outcome
before settling the reader. Two native Promise gates allow this order
independently of the client. Use a fresh request, ordinary host format
context, and successful accepting transport.

| Role | Model |
| --- | --- |
| Root | `{"anchor":"$@A","reader":"$@R"}` |
| W, entry outline | `[["entry","value"]]` |
| A, anchor result | `{"node":["$","span",null,{"data-map":"$QW"}]}` |
| R, reader result | `{"alias":"$A:node:props:data-map"}` |

The synchronous outline precedes A in the production word, giving
model-row order `0,W,A,R` under the specified producer service.
The decoder proof also allows each of the six permutations of the
three unchanged outcome/outline rows after row 0. Register passive
demand on both strong handles after row 0 and before the suffix.
Deliver complete rows once, then normal EOF. These additional
orders are receiver schedules over an immutable word.

| Suffix order | Reader route |
| --- | --- |
| `R,A,W` | R registers on A. A's initialized wake selects `node`, transfers the same R reference to blocked E, and returns before writing or paying R. W commits E's Map and wakes the R reference. |
| `A,R,W` | R starts from ready A. The immediate walker encounters blocked E and enrolls its first wait there. |
| `R,W,A`, `W,R,A` | R waits on A. W is available when A parses, so A's ready wake reads the direct element and committed props slot. |
| `W,A,R`, `A,W,R` | R reads from ready A, through the direct element or through the initialized payload E. |

### Remaining correspondence

This joins the writer and continuing reader debt on a finite acyclic
source-derived decoder bound. The FIFO word gives the direct-write
control. The transfer requires the stated decoder schedule. A concrete
cyclic extension still needs an independently produced word and a
reachable returning candidate whose exact projection is already
committed, with the correct handler shell selected at each eligible
cut. A transfer during a cut also needs a correspondence for the
surviving batch and live route pair at the next search boundary.
The acyclic word gives neither precondition for that cyclic extension.
No capture, replay or source-wide liveness claim is part of this check.

### Abstract checks

With the lock-matched Everystate 0.4.7 dependencies, the focused
`node src/cli/model-check.mjs --only FlightWireDeferred --only FlightWireDeferred.alt --jobs 2 --workers 1 --timings`
check passed both existing configurations (48 and 25 distinct states).
The five registered faults were rejected: early writer selection,
payment on migration, skipped cycle recheck, missing wake, and cursor
rewind. Those checks concern the existing bounded abstraction. The
per-token rank argument explains the proposed extension beyond those
checked profiles under the stated service premises.

## Wire identity controls

Run `pnpm flight wire -- .react/flight-wire-scope/backing-buffer/replay`. For each
target and mode the JSON report contains the captured main-stream bytes
in `scope.binary[*].wireBase64` and the authored and two decoded
observations. The pin is `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The release is React, React DOM and webpack Flight 19.3.1. Both use
webpack Node and an empty manifest. The existing wire fixture reports
pin instrumentation and all four runs record bundle SHA256s.

### Backing-buffer identity (R-082)

| Case | Authored shared backing / sees write | Decoded shared backing / sees write |
|---|---|---|
| Shared buffer | true / true | false / false |
| Detached control | false / false | false / false |
| Shared buffer, changed second byte | true / true | false / false |

In all four runs the first two cases have the same complete main-stream
bytes (hex below) and decode alike. Both the original byte word sent in
one write and its one-byte fragmentation reproduce the loss. No rows are
forged, dropped, or moved for this counterexample.

```text
313a41322c0aff323a56322c0aff303a7b22627566666572223a222431222c2276696577223a222432227d0a
```

The bytes contain `1:A2,`, two bytes, `2:V2,`, two bytes, then the root
model with references `$1` and `$2`. In each binary payload `0a` is data,
not a row boundary. The changed-byte control changes the two payloads
and the decoded byte values. Backing-buffer projection permits the backing identity loss but
does not equate different byte windows.

### Ordinary record identity (R-083)

With either a shared record or two distinct equal records under the
ordinary string keys `left:fruit` and `right:fruit`, all four runs emit
this complete row (followed by LF):

```text
0:{"left:fruit":{"label":"pear"},"right:fruit":{"label":"pear"}}
```

Each decoder returns distinct records under both deliveries. The
changed-field control replaces the right-hand label with `plum`,
changing both the bytes and the decoded observation. The reports
store these three rows in `scope.recordAlias`. Neither input contains
binary views. This refutes full round-trip under backing-buffer projection without invoking
a loose definition of legal arrival order. See
[LLP 0093 B7](0093-flight-wire.explainer.md#b7-round-trip-still-requires-ordinary-object-identity).

### Other controls

The graph control separately observes a
self-cycle, shared references and a distinct equal-looking record, Map
key and Set member identity, a promise resolving to the shared object,
and special scalar values. The stream control observes two distinct
yields and the async iterator's return. Reversing the source yields
changes the observation without constructing an illegal stream order.

The positive observations apply only to their inputs. They do not prove
a total Node webpack encoder or the general legal-order convergence conjunct. The bounded string/strong-thenable
TLA properties still check only their original grammar.

## Cyclic decoder schedules

`pnpm flight wire -- <report-directory>` runs pin
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and release 19.3.1 in
development and production. Each profile checks the original byte
sequence and every logical row permutation of two-, three-, and
four-row rings. First demand runs before the first row, after every
prefix, or after EOF. Each permuted model row is split before the
terminator. The report stores the captured rows, orders, demand
positions, runtime versions and bundle hashes. The launcher checks
each ring, branched ring and two-cycle group against its producer
row IDs. Every order must be a permutation, each demand position
must be in range, and every pair must occur once. The off-root
snapshot must distinguish the side-last early witness from retained
demand after delivery. All 182 schedules per
profile use fresh clients and compare own fields, Map contents, and
closing identity against the authored graph. Prefix checks use a
native Promise continuation, not an instrumented chunk callback.

The model and its abstract negative controls run in the model suite.
Neither the bounded checks nor the source argument changes the decoded convergence
render domain or the existing authored-value projections.
EOF does not finish outstanding cyclic work.

[B15](0093-flight-wire.explainer.md#b15-root-side-waits-survive-a-cycle-cut)
adds a separate side Map to the root's inline record. Its outlined
entry row is acyclic. The two fixtures have two or three ring rows
plus that side row. In each profile, the script decodes both original
producer byte streams and checks all 174 logical-row/demand schedules.
In 30 of those schedules the root is demanded before the last row,
which is the side row. Once demand is issued in those schedules,
the native Promise continuation must stay pending through the
partial side row, then observe the authored graph before EOF.
The report records the side row ID and actual producer row order
separately. The producer emitted the side row before the root, so
the side-last schedules are legal delivery replays, not live
producer orders. The test does not see handler counts or cuts.
The alternate TLA config checks two side waits, which are covered
by the source argument but not these runtime fixtures.

## Fixed graph controls

| Config | Distinct states (tla-ts and TLC) | Shape |
|---|---:|---|
| FlightWireDecoder | 348 | A path through a retained record, a blocked first item, and an independent second item |
| FlightWireDecoder.alt | 691 | The second item has its own record dependency after the first item drains |

The four new mutants expose premature path commitment, item overtaking,
early controller close and lost demand propagation. The previous
FlightWireContract, alternate and zero-budget FlightWireCaller still
check 10,912, 376 and 1,364 distinct states respectively. FlightWireOps
retains 1,236. The ten earlier mutants remain in the same focused run.

Run `pnpm flight wire -- <report-dir>` for the Node evidence. The
ordered fixture takes the actual newline rows from the webpack Node
producer. The first item reuses the nested object of a previously
serialized Promise fulfillment. The second is an independent array
with an own undefined position. Replay moves the model row and its
same-ID metadata, if present, as a group, preserving the stream's
start, item and terminal ordinals. The Promise is a producer device for
obtaining the real outline and checking its identity, not a constructor
claimed by the fixed-graph model.

With the target held back, all three pending reads remain pending after
the two item rows and the close row are dispatched. Delivering the
target yields the outlined record, the array and then done, preserving
the alias to the target path. With the target already supplied the same
result is available immediately after the stream rows. In both cases
done is observed while the transport is still open. Each row order is
tested with whole groups and byte-by-byte input, including the split
UTF-8 label. These are two tests of the same graph, not a claim that
every real producer uses that graph or can emit both orders.

The four profiles are the pinned f732f2ad70f3334c7631b4cf7da413b0471521ea
artifacts and npm 19.3.1, each in development and production. The check
records artifact hashes, authored producer rows, delivery order, read
prefix, final observation and alias. The existing forward/reverse
publication and renderer-history controls run alongside these checks.
The decoder checks do not change the identity and content projections or the decoded convergence
render-domain ruling (R-088).

## Producer placement controls

The outer task suspends twice on server-only gates. After it publishes
the shell, settle the two strong thenables in either order, withholding
the second until the first fulfillment model is captured. The actual
stream values reuse that shared array and then carry an equal but
distinct array. The shell's thenable markers and inert development
metadata are outside the acyclic value subgraph. The acyclic slice has
two fulfillment models, two stream starts, two item occurrences and two
closes. The losing fulfillment and first item point to the winning
model's own `fruit` slot. No value reference points back into its own
row. The empty stream swaps wire IDs with the nonempty one independently
of the changed fulfillment placement.

The unmodified responses must retain all four authored path observations
and the identity partition (both fulfillment arrays and the first item
shared, the equal second item distinct). Record omission, own undefined
array position, negative zero, NaN, BigInt and dollar-escaped UTF-8 have
separate assertions through local values as well as encoded row checks.
The fixture does not compare callback timings or generic object
enumeration order. Read completion and the two distinct handles are
checked. The existing ordered decoder fixture separately replays fixed
rows in different orders.

The paired R-090 controls enqueue the same array twice, an equal but
distinct array, and a different item. They hold the anchored stream
until the authored ordinary fulfillment visit has registered its array
at `fruit`. The unanchored walk has only the item-root visits. This
schedule selects the scope before decoding. Both compare all item
results and all other alias pairs, and separately check the observed
split in the unanchored control and reuse in the anchored control.
A self-array backpatch smoke test is outside the acyclic graph and is
not a proof of arbitrary cycles. Neither control changes arrival-order
or final-tree requirements.

A separate large-text scalar control checks the length prefix against
UTF-8 byte length, payload against the authored well-formed string, and
a defined root field against the decoded result. It contains embedded
newlines and is also decoded with a buffer split inside a multibyte
code point.

The retry/placement config has 80 distinct states. Its zero-suspension
alternate with a larger stream-ID pool has 218. The three new mutants
separately split a shared class, merge two equal but distinct classes,
and lose a pending-task ping.

### Nested strong reservation

[LLP 0093 B13](0093-flight-wire.explainer.md#b13-a-nested-strong-reservation-can-forward-after-suspension)
explains why a contextual reservation does not claim the array's
address and why retry keeps the row but reuses the winning path. The
same command captures actual producer bytes in all four profiles.
Ignoring inert development metadata, each produces these rows in order.

```text
0:{"nested":"$1","winner":"$@2","later":"$@3"}
2:{"fruit":["olive"]}
1:"$2:fruit"
3:{"fruit":"$2:fruit","copy":["olive"]}
```

The test holds the retry gate until the winning definition is written.
It feeds unmodified chunks to the live decoder while rendering, checks
the parent is still blocked after row 2 and observes its completion
before ending the input or settling the later task. Row 3 tests that the
winning address was not overwritten. Its same-content copy tests that
content equality did not merge distinct allocations.

The bounded reservation configs have 30 and 66 distinct states. The
alternate uses different IDs and a zero budget for additional
suspensions. Both check the original reference, the winning address
and absence of stranded work. The three mutants overwrite that
address, allocate anew at the forwarding site's decoder lookup and
prevent the original parent from waking, respectively. The additional
suspension in the default cfg is a model step, not a claim that the
live fixture suspends twice.

## Wire replay results

In each of pin development/production and React 19.3.1
development/production, the server emitted the root before either authored
promise settled. The live consumer committed both fallbacks, then the left
span with right fallback, then both spans. Fresh consumers read the same
captured rows in root/right/left and right/root/left order. The latter
committed left fallback with an already available right span. All three
ended with the same ordered DOM and authored values. The root contains
a dollar-leading multibyte string and the right branch a dollar-leading
ASCII string. Artifacts, data rows, delivery observations, and the pin's
server and parser probes are saved per run.

The ordinary client exports and the React/React DOM server exports
coexist in one Node realm. Only the server bundle loader substitutes
the two server dependencies. The release bundle bytes are unchanged.
The pinned server probes cover allocation and prepared output for all
three data IDs. Client probes verify that incomplete fragments do not
dispatch a data row, missing dependencies are pending, an early child is
retained, and end runs once. Development profiling can initialize an
already retained child before explicit demand. Neither that internal
transition nor elapsed reveal time is part of public equivalence. The
optional development debug channel is captured out of band. A recognized
same-ID main-stream attachment travels with its row.

The public projections, including the DOM checkpoints, match across
the four target/mode combinations. Both checkers accept all four traces
(66 distinct states each) and reject the premature-prefix observation
and a trace truncated before end.

### Model checks

Both the repository checker and TLC 1.7.4 passed the three configs and
caught six mutants. The dollar-prefix mutant fails round-trip without
an order comparison. The arrival-index mutant fails order independence
without a round-trip oracle. The other controls spend an extra explorer
tick, eagerly read an unrequested branch, remove demand for the second
branch, and prevent close.

| Config | Generated | Distinct | Queued |
|---|---:|---:|---:|
| Two branches, 20 explorer events | 21,112 | 10,912 | 0 |
| Alternate alphabet, one branch, 14 explorer events | 604 | 376 | 0 |
| Two-branch caller, zero explorer events | 2,639 | 1,364 | 0 |

`pnpm check` passed 125 configurations and caught 412 mutants. All
528 prior configuration and mutant results remain present. All 88
tests passed, alongside LLP references and pairing, 20 checker controls,
176 leaf-mutant checks, and the existing server and client replays.

The read-only gate across both sources, modes and hosts returned
10,504 rows, with 8,376 passes, eight expected R-002 failures and
2,120 skips. It reported zero unexpected failures, unused allowances
or snapshot drift. The rows match the client run excluding wall time.
R-002 covered eight render-adjustment retention witnesses, one per
source, mode and host combination.

### Ordinary-record projection scope check

Ordinary-record projection qualifies ordinary record identity in the
round-trip comparison only. The historical
[backing-buffer projection scope replay](0093-flight-wire.explainer.md#wire-identity-controls) remains unchanged. Its
record and backing witnesses still run, including the changed-field
and changed-byte controls.

The full round-trip now has a separate non-identity blocker. With
`{ fruit: new Error("pear") }` and `{ fruit: new Error("plum") }`, no
server error callback fires and the client fulfills the root. On the
pin and React 19.3.1, production emits the same complete bytes for both
values (`0:{"fruit":"$Z"}` followed by LF, hex
`303a7b226672756974223a22245a227d0a`). In both delivery partitions
the decoded `fruit` is an Error with the same generic message. In both
development builds the decoded messages match the different inputs.
The reports store the authored messages, bytes and public decoded
observations in `scope.errorValues`. See [LLP 0093 B8](0093-flight-wire.explainer.md#b8-production-error-data-loses-its-authored-message)
for the left-inverse argument. This is Error as data, not a thrown
exception, reordered operation or malformed frame.

The ordinary-record projection replay still checks actual fallback, reveal, final observations,
fragment sensitivity and complete end in all four runs. The focused
checker retains the default and alternate configs, the zero-budget
caller and six mutants. The configs again reached 10,912, 376 and 1,364
distinct states with nothing left queued. These checks do not establish
general legal-order convergence. The full repository checker and gate results above are
the earlier wire baseline, not new ordinary-record projection results.

### Error and field projection replay

Error and field projection's Error-as-data control runs against the grey-box pin
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and the unmodified production
and development release bundles. The release packages resolve to React,
React DOM and webpack Flight 19.3.1, reconciler 0.34.0 and scheduler
0.28.0. Each report records the actual loaded bundle hashes.

- Production collapses `pear`, `plum` and a detailed AggregateError
  to the same complete row and decoded generic Error, without firing
  `onError` or adding a digest (R-084). Development distinguishes the
  messages and keeps the detailed name, cause, aggregate entry and
  environment, with separately controlled stack filtering and the explicit
  empty-message fallback (R-085, R-086).
- The expanded constructor controls include every typed-array tag,
  ArrayBuffer and DataView, large multibyte text, FormData with a repeated
  name, Blob, both synchronous iteration forms, server lazy evaluation
  and a rendered host element. The element control delivers both real
  development channels, preserving each channel's byte order. The
  ReadableStream controls distinguish object item order from the byte
  sequence and read boundaries of a BYOB stream (R-089). The async
  iterator controls check single-shot and repeatable consumption and the
  return result. The earlier scalar and cyclic graph checks still run.
- The own-undefined-field control uses ordinary successful Flight model
  frames. Both modes of both builds drop the field. The follow-up
  classifies this as an intentional, source-documented error and field projection loss (R-087).
  The control still distinguishes the encoded rows and checks actual
  presence in the decoded values.
- Two **independent live** server runs settle left then right and right
  then left. They emit the root before either settlement, preserve each
  actual publication order, commit both fallbacks and then independently
  reveal the first branch. The completed decoded values and history-free final DOM are the same
  in both. The history-sensitive fixed-input control commits final outputs
  `1,2` and `2,1` (R-088). It records layout-effect commits in React
  state, not bytes. The synthetic early-child replay is retained as a
  separate parser test. Neither byte-at-a-time delivery nor synthetic
  replay is used to establish the existence of two different server
  schedules.

The historical ordinary-record projection raw manifest was verified at SHA256
`991924a9b7d524515f1558784b3c4faaa900029a2a47a18596a688b3c4ec82f5`.
The error and field projection evidence, including the paired producer runs for R-088, is identified by
the SHA256SUMS digest
`bf379d2c2cb2ba389b1e53cf243f522d7f3fe3d8bdc1d6e7a29fd480b3b1cb71`. The
`replay-final/` and `tlc-final/` directories contain real run JSON,
bundle hashes, per-target traces, checker logs and both negative replay
controls. Each checker accepted eight fixture traces at 66 distinct states
each and rejected both controls. The focused model checks retain the
20-event config, alternate alphabet and zero-budget caller (10,912,
376 and 1,364 distinct states, respectively), alongside all six mutants.

The SHA256 of `observations.json` is
`ad3fbaee592437aae65becf7d6030d26ceb8d748f0a00854fa06de3c57eb73a8`.

### R-087 follow-up

The original four-profile witness is unchanged. The new replay also
checks a nested plain record with a defined field beside an undefined
field and an array with an own undefined position. Whole-word and
byte-at-a-time delivery both preserve the defined field and the array
position while omitting the record field. The older two-live-schedule
Suspense and history-sensitive controls still run.

The new `FlightWireOps` config explores 1,236 distinct states on both
tla-ts and TLC. Four mutants detect lost root demand, retention of an
undefined record field, dropping an undefined array position, and
stream close overtaking a blocked item. The existing 20-event,
alternate alphabet and zero-budget caller configs and their six
mutants still pass their respective positive and negative checks.
The model covers a fixed acyclic operation graph. It is not an
implementation refinement proof or a full-grammar round-trip proof.

## Wire coverage matrix

[Deleting a complete row](0175-flight-length-row-framing.explainer.md#b7)
preserves the compared passes after rebasing. [Removing a controller](0180-flight-empty-placement.explainer.md#b10)
can preserve a local dispatch step while changing its owner.
These checks leave the row 52 generalization open.


The bd1b10d8245d production DOM replay checks [list submission](0162-flight-final-tree-lift.explainer.md#b50)
and [two lazy targets](0248-flight-evaluated-host-row.explainer.md#b9).
Row 82 remains bounded. Updates, hydration and general render service
are outside the compared histories.


Development at bd1b10d8245d adds [inline accounting](0109-flight-development-resources.explainer.md#b4)
and [split endpoints](0095-flight-debug-sideband.explainer.md#b4).
The timer update and controlled I/O replay do not establish
track-enabled timing or natural lookup. The split captures cover
one diagnostic Promise with both outcomes and two drain orders.


Baseline `fdbd0a648b43ee0a43c691be86dee8b811b4c149`. Use the
[schedule relation and quantifier](0090-flight.explainer.md#wire-schedule-obligations), the
[Node webpack inventory](0093-flight-wire.explainer.md) and
Include serviced calls after rejection in decoded equality. Fix the binding, mode, configuration, authored
input and external outcomes before comparing schedules. An abort cut, a
stream's consumed cut, and an iterator's reservation frontier are not
automatically fixed by those choices. The table records what happens
when a local proof needs such a cut. It does not add it to all-order coverage.

The rows are an obligation partition by **role**, not disjoint classes
of inputs. A mixed input incurs every applicable row and the joint
refinement obligation. In particular two leaf proofs do not cover
their union when either changes the other's writers or observations.
“Missing” is the first unsupported inference at that boundary, not a
claim of illegality or a failing runtime test.

### Delivery and evidence keys

- **W** means all consecutive nonempty FIFO partitions of each complete
  produced word, with the corresponding end, appropriate Buffer
  ownership and the stated demand/service. It does not move logical
  rows. **P** means W for every word from the particular certified
  producer, with only its actual publication choices. **L** means a
  fixed-instance logical occurrence relation with explicit own-handle or
  dependency constraints. Use L as a decoder abstraction only, not a
  reachability witness for alternate producer words. **D** means FIFO
  per configured channel with legal interleavings, not independent
  close on every channel. **I** means interrupted transport, not W.
- **Across words** means equality of the stated projection for all
  legal completing pairs in the named proof domain. **Local** means
  conditional constructor, adapter, or fixed-instance theorem.
  **Evidence** means an audited observation or regression, not universal
  coverage. **Open** means no complete application of the theorem.
- A physical occurrence is identified by channel, ID, ordinal and
  role, not by payload equality. Task slots, constructor destinations,
  authored identities where justified, and handle ordinals are logical
  owners. Auxiliary definitions provide inputs, never additional
  observable outcomes. The same physical ID may represent different
  roles in different responses. Where roles or identity lack a common
  certificate the table says so.

### Coverage by producer and observed role

The row numbers preserve the identities used by R-103 through R-106.

| Row | Fixed authored inputs and outcomes | Occurrence, writer and identity across words | Legal delivery | Actual completion and projection | Covered proof or evidence | First missing concrete premise |
| --- | --- | --- | --- | --- | --- | --- |
| 48 | Inline null, Boolean, number (including special values), undefined, escaped text, bigint | Model destination owns the token | finite verification for the 15 fixed FIFO authors in LLP 0189. W, or P with the ordinary producer certificate, for broader scope | SameValue or code units, with record own presence and array indices distinct | LLP 0099, LLP 0107 and [LLP 0189](0189-flight-inline-tokens.explainer.md#rulings) | Broader placements and configurations |
| 49 | Ordinary valid native Date and registry symbol | Date allocation belongs to the materialized result or container slot. A symbol key reserves an import-priority model recipe, which can arrive after a reader | finite verification bounded delivery for the B5, ordinary B6 and B7 families. P remains the source grade for the broader pinned main-production ordinary DAG | Date epoch and decoded alias partition separately. Registry key identity, own fields and results after immediate or delayed service | [LLP 0133](0133-flight-date-symbol.explainer.md) checks completed-pair equality at the B5–B7 bounds and explains the separately ruled authored Date alias loss. [LLP 0133 ruling](0133-flight-date-symbol.explainer.md#rulings) closes the row at the union of B5, the ordinary B6 profiles and B7. [B7 evidence](0133-flight-date-symbol.explainer.md#shared-shell-measurements) includes healthy write pressure and post-EOF service. [B9](0133-flight-date-symbol.explainer.md#b9) checks valid Date slots and registry imports on two additional producer words | [R-092](0133-flight-date-symbol.explainer.md#authored-date-round-trip-historical-r-092) qualifies authored shared Date identity across distinct ordinary production slots only. [Nonfinite Date placements](0133-flight-date-symbol.explainer.md#r-183) have a separate bound. Sentinel placements outside the two checked B6 positions and broader producer profiles are not certified |
| 50 | Addressable plain record/dense array DAG, ordinary leaves and successful native Promise fields, fixed fulfillments | Root and distinct Promises own model results. Authored allocations name aliases even if first address or ID moves. Same-row patches read ready identity only. Handles share their own sites, independent of result readiness | finite verification for the two authors and four FIFO words in LLP 0210. P with LLP 0100 framing derived by LLP 0107 (production), LLP 0113 (development warnings) or LLP 0114 (inline timing with the host cut), or proved independently for each word | Demand root and designated results, with all reachable writes ready. Ordered paths, retained aliases, own fields in the admitted family, results by handle | Proposed end-to-end comparison across words and projected authored round trip in LLP 0112, composing LLP 0107 with the decoder leaves. Late demand, early demand and swapped settlements are controls. [LLP 0210](0210-flight-addressable-dag-bound.explainer.md#rulings) records the checked bound. [LLP 0107 B4](0107-flight-ordinary-certificate.explainer.md#b4) and [LLP 0112 B16](0112-flight-ordinary-end-to-end.explainer.md#b16) add one author with a nested Promise and two first visitors | All-mode framing or an alternative refinement outside the resource profile. Outside the addressable walk, registration and writer correspondence, not a blanket waiver under ordinary-record projection or R-087 |
| 51 | Nonempty plain text at root or in one native Promise field, successful | Ordinary model owns result, inline text or fresh definition supplies its scalar. No direct ordinary length-result in these placements | finite verification for four authors with the 1,023/1,024-unit boundary. P for the wider scope, with representable UTF-8 length if outlined | Model result observed, including after normal end. Code units for inline text and scalar Unicode on raw UTF-8 branch | [LLP 0199](0199-flight-plain-text-bound.explainer.md#rulings) records the checked bound. LLP 0106 and LLP 0107 give the broader role and composition evidence. Direct stream text is a different role | Classify broader direct ordinary placements and prove full string semantics outside the scalar raw-text branch |
| 52 | Native ArrayBuffer and all Node webpack typed views/DataView, including empty windows, success | Fresh definition supplies native value, repeated reference reuses it. Logical allocation distinct from backing offset and from equal-byte allocations. Ordinary task model owns result where proved | W for framing, P for LLP 0107 and direct authored Uint8Array root/one Promise placement under their premises | Committed demanded values, type, window and explicit path aliases. For zero bytes, actual dispatch needs following input at comma cut | LLPs 0097, 0099, 0100, 0107. Backing-buffer projection omits only backing edge for round trip. [LLP 0242](0242-flight-binary-window-bound.explainer.md#rulings) records 26 checked finite profiles for positive definitions and empty iterator items. [LLP 0274](0274-flight-binary-owners.explainer.md#rulings) adds positive explicit return outlines for all 13 kinds. [LLP 0293](0293-flight-binary-retained-path.explainer.md) checks one cross-task nested retained view path. [0175 B6](0175-flight-length-row-framing.explainer.md#b6) and [0180 B9](0180-flight-empty-placement.explainer.md#b9) compare parser passes and two empty payload routes on the current production pin. [0099 B4](0099-flight-wire-value-eof.explainer.md#b4) adds selected successful and truncated reads. [LLP 0242 B5](0242-flight-binary-window-bound.explainer.md#b5) adds mixed widths and ordinary empty definitions. [LLP 0293 B4](0293-flight-binary-retained-path.explainer.md#b4) repeats the retained path at the current pin | Inventory all routes that can name or reserve a definition before install. Prove role and later nonempty input for any additional empty placement rather than deriving either from EOF |
| 53 | Addressable acyclic Map/Set with fixed iteration lists and successful ordinary results | Ordered pair/member lists are input outlines. Constructor owns destination. Aliases into outlines name authored objects, not constructor input-list identity. LLP 0097 adds stable binary leaves | P for qualifying authored walks, W within a walk, fixed acyclic writer refinement | Completed lists before constructors; demand relevant results. Ordered iteration, key/member identity and distinct equal allocations | Proposed correspondence across qualifying words in LLPs 0096–0097. [LLP 0096 B3](0096-flight-wire-collections.explainer.md#b3-checked-bound-for-two-ordinary-result-graphs-with-collection-aliases) records the four-word finite verification slice. [LLP 0243](0243-flight-addressable-collection-bound.explainer.md#rulings) closes the row at the 312-schedule registered-home bound. [0100 B4](0100-flight-row-completion.explainer.md#b4) checks one shared Map value and separates two constructed orders | Zero-width definitions, other positive sizes, mixed kinds, broader nesting and sharing, and other writer schedules remain open |
| 54 | Main-only production closed-outline mixed ordinary/Map/Set DAG | Authored Promise, binary, text and collection charges cover private lists as well as result walks. A registered constructor destination provides the alias home. A bare Promise fulfillment can lack that registration | P for the checked LLP 0107 production configuration, conditional on independent author admission | Ordered fields and iteration, scalar/native payloads, result owners and reflected aliases across ordinary and collection paths, including served demand after EOF | LLP 0117 joint reservation/framing and writer certificate, with separate scoped authored inverse. [B4](0117-flight-mixed-collections.explainer.md#closed-outline-measurements) records two exact words. [LLP 0125 B5](0125-flight-collection-order-witness.explainer.md#b5) adds two nested captures with [identity checks](0117-flight-mixed-collections.explainer.md#b5). [B4 of LLP 0096](0096-flight-wire-collections.explainer.md#b4) retains both R-093 differences. [LLP 0247](0247-flight-mixed-collection-row-bound.explainer.md) adds a positive slice with moving registered Set homes and distinct equal-result Promise keys and members | [The admission audit](0096-flight-wire-collections.explainer.md#collection-row-boundary) finds an admitted shared Map or Set whose bare-first order decodes two objects and whose field-first order decodes one. [R-093](0096-flight-wire-collections.explainer.md#r-093) retains both exact FAILs under the written input test. Open-ancestor outline reads, other local constructor aliases, handle key and member schedules beyond LLP 0247, and other constructor or ancillary roles still need evidence |
| 55 | Native Blob and FormData, fixed contents, successful part reads and allocations | Blob type and ordered parts, FormData ordered entry recipe. Constructor at destination, not input allocation. Fresh separate authored values in the lemma | W plus admitted part/service order. Across words requires role certificate such as LLP 0104 | Demand constructed value. Type and concatenated bytes, ordered names including duplicates, strings versus files, file MIME and bytes | [LLP 0098 B5](0098-flight-wire-constructors.explainer.md#b5-construct-the-root-slots-from-their-own-completed-inputs) records the two distinct-Blob/FormData authors beyond the checked profiles. LLP 0098 local content, LLP 0100 mixed fixture, LLPs 0101–0104 for designated fresh Blobs | [R-096](0245-flight-native-constructor-row.explainer.md#r-096) rules the exact completed shared-constructor pair with null slots under early demand. [R-097](0245-flight-native-constructor-row.explainer.md#r-097) records undocumented authored File metadata loss and generated fields. The row remains open |
| 56 | Error as data, mode and authored metadata fixed | Development outline and constructor destination versus production generic Error token. Not a terminal E outcome. Repeated Error sites require identity correspondence | W in existing controls. P not certified generally | Demand revived Error; mode-specific content/diagnostics and admitted aliases, not error callback time | LLP 0093 B8 and R-084 round-trip evidence. [LLP 0246](0246-flight-error-data-bound.explainer.md#rulings) closes the row at the checked root, homed and aggregate-first graphs in both modes | Other placements remain open. The controls show split Error identity at unhomed colon-key sites and split cause identity in development with the cause-first placement |
| 57 | Synchronous self-iterator with fixed finite yields, successful | An outline stores the dense input and the enclosing field owns the retained cursor. The synchronous return is not encoded | finite verification at the nine exact authors for this branch ([LLP 0240](0240-flight-sync-iterable-row-bound.explainer.md#rulings)). P for the main-only production closed ordinary walk of LLP 0131, W for the audited mixed fragment | Actual early or late drain through first done, with order and both directions of alias correspondence at admitted sites | [LLP 0131](0131-flight-sync-self-iterator.explainer.md) source explanation, with three exact authors of this branch checked under [LLP 0131 B6](0131-flight-sync-self-iterator.explainer.md#b6-exhaust-the-finite-synchronous-iterator-pair). LLP 0093 inventory and LLP 0100 mixed fixture remain separate evidence. The [LLP 0240](0240-flight-sync-iterable-row-bound.explainer.md#rulings) ruling closes this row at the checked bound | Broader placements and writer families, context, string input and configurations beyond the certified self branch |
| 58 | Distinct synchronous iterable with fixed finite scalar or already addressable object yields, successful | The inlined dense array is owned by the root field. A later alias reads that array. The snapshot provides no first object address and the synchronous return is not encoded | finite verification at the nine exact authors for this branch ([LLP 0240](0240-flight-sync-iterable-row-bound.explainer.md#rulings)). P for the pinned main-only production unkeyed byte-input walk of LLP 0132 | Early or late completed root and actual native array drains, own indices, alias preservation and reflection including the iterable field | [LLP 0132](0132-flight-sync-distinct-iterable.explainer.md) source explanation, with three exact authors of this branch checked under [LLP 0131 B6](0131-flight-sync-self-iterator.explainer.md#b6-exhaust-the-finite-synchronous-iterator-pair). The [LLP 0240](0240-flight-sync-iterable-row-bound.explainer.md#rulings) ruling closes this row at the checked bound | First-seen object yields without an independent home, broader placements and writers, context, string input and other configurations |
| 59 | Nested strong reservation, success after suspension, competing ordinary path | Reserved slot persists; forwarding points at the winning allocation, not a copy | P only for certified B13 placement, plus W; model varies installation separately | Both strong lookups finish and later reuse selects same array | LLP 0093 B12–B13 source case and [LLP 0283](0283-flight-reservation-service.explainer.md#rulings) conditional decoder-service check | Public-author reachability of the same-array certificate and stable reservations across other context, early dedupe, lazy and retry paths |
| 60 | Self-row patches, simple and root-branched cycles, closed multi-cycle petals and off-root side debt | Within a fixed graph, shell identity and unique destinations. For cuts the selected path must read only ready slots and each debt retains its handler | L under the respective fixed-graph hypotheses, W for genuine words. Reversing authored traversal is not a fixed-input producer-order witness | Same-row publication after patches; cyclic closure after required writes and drain. Root Promise notice is insufficient with off-root debt (R-091) | LLP 0161 B11 parser-local patches, LLP 0093 B14–B16 cycle arguments, and [R-098](0093-flight-wire.explainer.md#r-098) closes the row at the exact five captured authors and decoder replay bounds | Common authored instance across general producer choices; exact handler-to-shell and listener-to-debt mapping outside the audited cuts |
| 61 | Deferred path into a constructor or lazy successor, fixed demanded writers/outcomes | Distinct reader destination, writer and cursor. Moving wait does not pay debt | L for model; W for the acyclic control | Required writer committed before selection; observe demand after all migrations and writers drain | LLP 0093 B17 acyclic control and abstract transfer invariant. [Proposed acyclic source correspondence](0093-flight-wire.explainer.md#deferred-successor-measurements) describes six complete-row decoder orders. The 48- and 25-state checks cover their abstract profiles | Concrete handler-aware simulation of arbitrary lazy/transferred and cyclic debts, including reentrant or ordered effects |
| 62 | Native Promise rejection with an explicit ordinary per-slot error, fixed outcome | Task slot owns one E result. Mode-specific error token supplies reason, not an authored Error-as-data constructor | P under audited task producer/receipt shape plus W | Pending or late subscription actually rejects from retained result, not missing-slot close | LLPs 0091–0092 and 0108 give ordinary ownership and retained rejection. [LLP 0264 B6–B8](0264-flight-ordinary-terminal-evidence.explainer.md#rulings) closes this row at the two-slot, two-registration bound for the fixed Error/digest pairs in both modes | General cause, payload, identity, additional dependencies, and other authors remain outside this bound |
| 63 | Accepted request abort, fixed prepared/outstanding partition for the local lemma | Prepared results retain owners. Outstanding results keep original slots, each with an abort outcome. Shared error definition is a dependency, never an extra result | P at server boundary, W assumed for conditional client adapter. Public fixture uses FIFO producer writes and normal end | Compare kept results and aborted subscriptions, pending and late. The fixture distinguishes the authored digest from EOF and retains the published root literal | LLP 0108 B5 conditional service and public evidence for one unresolved Promise field. LLPs 0091–0092 separate endpoints. [LLP 0264](0264-flight-ordinary-terminal-evidence.explainer.md#rulings) closes this row for the attached three-sibling cut with the kept scalar delivered before abort and one shared revived Error for the two cancelled slots | The queued-unwritten cut has pinned source and model evidence under LLP 0108 B9. Other partitions, value dependencies, and full reason graphs remain open |
| 64 | Lazy, arbitrary thenable, weak status and suspended component outcomes | Ordinary strong task slot is not a general certificate for feature-gated weak/lazy handles or contextual retries | W/P when produced, no general certificate | Designated fulfilled/rejected result or legitimately retained non-settlement; missing service is not proof of the latter | LLP 0093 source inventory, LLP 0090 boundary, and [LLP 0282](0282-flight-outcome-slot.explainer.md#rulings) one-slot admission, retry and configured EOF model | Establish concrete producer and receiver correspondence for enabled roles, trace writer/retention at normal and partial close and prove outcome and aliases under demand |
| 65 | Successful object ReadableStream, audited plain Blob/view first item, direct text/view second item; also one direct nonempty text control. [LLP 0163](0163-flight-stream-ready-successors.explainer.md): one LLP 0101 head at any ordinal with any finite number of ready ordinary items before and after it (direct well-formed text or view, or fresh unshared plain record/dense array trees with null, Boolean, finite number, well-formed string and fresh view leaves), then normal C. LLP 0163 B7 `OSR-D`: the same class with only direct well-formed text or Uint8Array items after the head, in the `NODE_DEV` webpack Node server and client, main only, console replay off, no authored ledger use and no authored ledger tag in any admitted row | Start installs handle, item ordinals own distinct offers, local C owns terminal. Writers belong to item/Blob destinations. Direct item is not an ordinary result; C supplies later bytes for empty direct item. In LLP 0163 the next nonempty input completes an empty direct item, and a zero-length view definition completes no later than its own nonempty model row. In B7 the timing `D` row at the Blob ID, the `R` debug attachment and the `C` pending decrement do not touch controller order | P in LLPs 0101/0103 and 0104, W/L under their own premises elsewhere. LLP 0163: P source explanation only, over all admitted FIFO cuts. No reachability guarantee for each position of the head's Blob input row. [LLP 0163 B8](0163-flight-stream-ready-successors.explainer.md#b8-a-bounded-production-reader-preserves-the-delivery-readiness-and-completion-roles) records a finite verification slice for the three exact nonempty production authors. LLP 0163 B7: P source explanation only. The LLP 0101 development runs are a separate instance and not evidence for the class. No all-order coverage outcome change | Actual controller enqueue and close, then full reader drain to done. Keep item boundaries and retained aliases | Across words for certified shape; LLP 0106 direct-text control; LLP 0094 and 0093 B11 local prefix argument. LLP 0163 discharges the LLP 0094 tail proviso and the LLP 0093 B11 premise for its class, with ready successors that never wait. [LLP 0263](0263-flight-object-stream-development-bound.explainer.md#rulings) adds exact nonempty production and development bounds, including unpatched B7 timing D at all four Blob placements. [LLP 0291](0291-flight-object-stream-empty-text.explainer.md#rulings) checks one nonfinal or final direct empty text item behind the waiting head | [LLP 0292](0292-flight-object-stream-empty-uint8.explainer.md#rulings) records archived C-followed direct view drains and a conditional model for both placements. Concrete nonfinal direct views remain open. [R-101](0263-flight-object-stream-development-bound.explainer.md#r-101) covers three owned-view placements. Retargeted tail with multiple blocked successors (a second item that can wait), other direct/final empty placements, non-addressable shared items and identity outside the certified shapes. Development limits of B7: a ready model after the head, console replay, a debug channel and split output |
| 66 | Failing object ReadableStream after fixed successful producer prefix; local reader cancel after successful close as separate action | Same ordinal owners, but controller error or local discard changes unread queue, not fulfilled reads. Reader cancel is not request abort | W/P in audited prefix shapes with their legal read/effect cuts | Reads through rejection or local done. Keep already observed prefix, not discarded items | LLP 0094 B1/B4 and LLP 0108 local proof. [LLP 0281](0281-flight-object-error-cuts.explainer.md#rulings) checks distinct consumed cuts in one abstract serial program and retains the existing native error after EOF | The queued-error archive omits the final read of that program. Exact concrete completed-pair evidence remains open. Prove general rejected item model, early cancellation and producer/cancel interactions separately |
| 67 | Single-shot async generator with fixed successful items and explicit return, or audited ordinary producer error | Same-handle item ordinals and terminal own indexed slots. Return has its own writer closure. Error frontier is max(terminal ordinal, calls at receipt) | W/P under audited shapes; L for certified slots | Demand and settle indexed items and return or rejection; extras as assigned. Do not compare settlement order or wrapper identity | LLPs 0094, 0101–0103 and 0108 B6. Successful certified shape agrees across words; error law is conditional on frontier. LLPs 0126 and 0143–0154 in the [iterator family ledger](#iterator-family-ledger). [LLP 0250](0250-flight-async-sequence-row-bound.explainer.md#rulings) records the audited successful producer and observed-role envelope | General item/return writers; classify different legal frontiers for completed observations instead of treating them as the same certificate |
| 68 | Repeatable async iterable, fixed yields/return or error | Start kind and per-reader logical indices need a mapping. Single-shot slot argument cannot establish repeatability | W in constructor controls | Per-reader result sequence, repeatability, terminal, aliases and all serviced `next()` outcomes, including late reads of retained slots | LLP 0130 gives shared storage and separate cursors for the audited family. B6–B8 show a completed-pair disagreement under post-rejection service. [LLP 0250](0250-flight-async-sequence-row-bound.explainer.md#rulings) records the audited successful producer and observed-role envelope | Current pinned behavior fails convergence in the audited rejecting case. Wider correspondence remains open |
| 69 | Native byte ReadableStream, fixed ordered windows, success or ordinary error | Handle ID and byte-row ordinal identify receipt; semantic observation uses concatenated byte offsets, not enqueue boundaries. Local C/E owns terminal | W, including owned split buffers, with audited BYOB demand conditions | Actual default/BYOB drains to done or observed prefix through error. Retain BYOB capability, not arbitrary read boundaries (R-089) | LLP 0094 B5–B6 local prefix/fill and LLP 0102 style offset induction. Error need not drain unread bytes. [LLP 0211](0211-flight-native-byte-producer.explainer.md#rulings) records two exact successful finite verification authors. [LLP 0257](0257-flight-native-byte-row-bound.explainer.md#rulings) records the four-author successful bound, including first demand after EOF | Native pending BYOB/minimum and terminal cases outside the audit, error/cancel comparisons beyond [R-102](#r-102) and wider cross-handle effects |
| 70 | Paired ordinary byte and two-item object streams, fixed success and disjoint handle/writer closures | Role edges, owned byte windows and object sites yield one certificate despite different relative publication | P on shared main FIFO, not D; LLP 0104 B3 BYOB restrictions | Observe root and handles, both actual drains and done. Product of byte word and ordered object observations | [LLP 0259](0259-flight-paired-stream-isolation.explainer.md#rulings) checks two captured orders under exclusive frame delivery and accepting service | Bounded correspondence for both drains with the fixed adapter. [R-100](0259-flight-paired-stream-isolation.explainer.md#r-100) demonstrates a client bug on ordinary delivery. Shared writers, broader byte demand, active metadata and other endpoints remain open |
| 71 | Complete main/debug endpoints in eligible development graph, selected debug configuration and replay flag | Frame state local, response writers shared. Data value and console prerequisites need separate names. Only eligible missing diagnostic references can be replaced | D preserving each endpoint order and actual configured end predicate | Required app value publishes after inputs. Console and endpoint events are separate; LLP 0095 observes app projection | LLP 0095 local proof for fixed successful graph. Inert metadata stutters only where justified. [LLP 0239](0239-flight-complete-endpoints.explainer.md#rulings) records the bounded split greeting evidence. [LLP 0244](0244-flight-split-joint-service.explainer.md#rulings) closes the row at the greeting and two joint-profile bounds | Other debug dependencies, writer orders, ledger topologies and demand schedules remain open. App equality does not establish diagnostic equality |
| 72 | In-band metadata, ledger data/total, configured argument/reference dependencies | Stable roles for ledgers and dependency owners across main and auxiliary work still needed. Per-flush queue priority is not global precedence | P/D by actual configured producer steps | Observe required results, bookkeeping insofar as designated, and values that wait on them. Main end can matter to totals without paying arbitrary debt | LLP 0093 role inventory and operational relation, LLP 0095 eligible-debug subset. [LLP 0251](0251-flight-metadata-ledger-bound.explainer.md#rulings) closes the row at eight pinned inline/split authors and their checked FIFO deliveries | Other ledger topologies, configurations and metadata projections still need writer and service correspondence. Bundler/module loading is out with Node webpack, server actions/replies belong to action, and the empty stub supplies no temporary-reference set. These exclusions do not decide other dependency cases |
| 73 | Configured partial response, resumable or intentionally unresolved work | Pending slot identity must persist across the admitted partial lifecycle. Qualification is not established by seeing a pending handle | Per configured FIFO/end semantics, not ordinary W close behavior by default | Distinguish a designated pending result from an unpaid observation or a later resumed result | [LLP 0273](0273-flight-partial-slot.explainer.md#rulings) checks configured EOF, retained lookup identity, and probe completion versus a fulfilled row still owed in a one-slot receiver | Establish the admitted Node webpack producer lifecycle and task/row correspondence for the supplied prefix. Resumption needs a separate producer and receiver lifecycle |
| 74 | Failed or incomplete transport if admitted by the observation under comparison | Missing occurrence has no receipt or certified producer terminal. Byte prefixes can already be visible | I, do not reclassify as complete W or infer producer reachability from a truncated control | Absent ordinary slot can reject at close; early byte prefix and late rejection are different observations. A transport failure is not a successful drain | LLPs 0092, 0098 and 0108 local distinctions and archived controls. [LLP 0262](0262-flight-transport-envelope.explainer.md) checks the abstract same-program classification under [R-094](0098-flight-wire-constructors.explainer.md#r-094). [LLP 0290](0290-flight-ordinary-transport-observation.explainer.md#rulings) checks the ordinary-only root-then-child cases | Specify which mixed and stream interrupted runs have designated completed observations under the existing contract, and prove those separately if admitted |
| 75 | Exact R-088 record and two successful native Promise string slots, experimental pinned webpack Node production | Root and two original task IDs own their models. Task units add no wire writers, ledger values or drain debt | finite verification closed for the exact fixed author with normal Node and FIFO service. See [LLP 0112 B14](0112-flight-ordinary-end-to-end.explainer.md#b14-exhaust-the-r-088-producer-and-observed-roles) | Root and both fulfilled slots match by authored role. Under independent B5 render service, the visible primary tree is fixed | [LLP 0112 B7](0112-flight-ordinary-end-to-end.explainer.md#b7-adapt-the-pinned-r-088-production-fragment-with-ledgers-enabled) composes the source adapter and [LLP 0111 B5](0111-flight-quiescent-render.explainer.md#b5-certify-the-r-088-primary-tree-on-the-pinned-dom-path) | Active ledger capture, writes, reuse and consumption, other builds/authors and broader renderer correspondence are not certified |
| 76 | Ordinary dense root `[p, p]` with one successful native Promise, experimental pinned webpack Node production | Root and one strong task own their models. The second position records a foreign-unit edge, buffered without a declaration, row, reservation or drain debt | finite verification for the exact 27-byte author and normal Node/FIFO service. Root then result, with all admissible byte partitions and early/late demand | Both positions expose the same retained handle. One designated fulfillment subscription through each position sees the fixed string, including after clean EOF | [LLP 0112 B8](0112-flight-ordinary-end-to-end.explainer.md#b8-reusing-one-ordinary-promise-records-an-undeclared-ledger-edge) gives source correspondence; [LLP 0188](0188-flight-dense-promise-alias.explainer.md#rulings) rules the checked bound and observed buffered edge | Capture profiles are tracked separately. Active or declared ledgers, repeated subscriptions, pressure, abnormal close, other authors and renderer demand remain outside this ruling |
| 77 | Ordinary dense root `[p, d, t]` capturing the already discovered native Promise `p` in one bit ledger, experimental pinned webpack Node production | Root and one strong task own their models. The capture adds a rowless reuse unit with an `F` edge to the task unit, and no task, reservation or second writer | finite verification for the exact 80- and 103-byte authors and normal Node/FIFO service. Ledger rows precede each batch's models, are unpaid and precede close, with all admissible byte partitions | Both positions share one handle with the fixed string. The total fulfills only after normal EOF: `false` with no write, `true` with one write in the reused task | [LLP 0112 B9](0112-flight-ordinary-end-to-end.explainer.md#b9-capturing-an-already-discovered-promise-declares-one-empty-total) and [B10](0112-flight-ordinary-end-to-end.explainer.md#b10-one-write-in-the-reused-promise-task-reaches-the-capture) give source correspondence; [B15](0112-flight-ordinary-end-to-end.explainer.md#b15-exhaust-captured-promise-reuse-with-one-bit-ledger) rules the exact checked bound | Other ledger kinds, multiple or nested captures, captures before discovery, async or cache writes, forwarded totals, stopped ledger lanes, abnormal close, development builds and renderer demand remain open |
| 78 | Ordinary dense root `[d, p, t]` capturing the not yet discovered native Promise `p` in one bit ledger, `p` fulfilling with a synchronous component that writes once, experimental pinned webpack Node production | Root, the fresh capture task and its child Promise task own their models. The capture unit is the capture task's unit and the Promise unit is its child. The later bare `p` adds only an `F` edge from the root unit, with no task or reservation | finite verification for the exact writing author (110 FIFO bytes) and normal Node/FIFO service. Ledger rows precede each batch's models, are unpaid and precede close. Every flush stays below 4096 bytes, so no host `false` stops a queue | Positions 0 and 1 share one handle with the fixed string, independent of EOF. The capture reaches the write only through the child edge. The graph is final before the result row, and the total fulfills with `true` once normal EOF is served | [LLP 0112 B11](0112-flight-ordinary-end-to-end.explainer.md#b11-a-capture-before-discovery-owns-the-promise-task-through-a-child-edge) records the checked bound and the 72-byte no-write control | Other ledger kinds, multiple or nested captures, async or cache writes, forwarded totals, stopped ledger lanes, abnormal close, development builds and renderer demand remain open |
| 79 | Ordinary dense root over `m` native Promises, `n ≥ 1` captures of them in one bit ledger and any total handles, each capture wrapper once, captures may overlap on one Promise, each Promise settling once with a string or a synchronous component that writes, experimental pinned webpack Node production | Root, each fresh capture task and each Promise task own their models. IDs are fixed by the walk. Each Promise has one task unit, at most one fresh capture as its creator and an `F` edge from each reuse capture and from the root unit for direct reuse | finite verification for the two exact layouts and eight words in LLP 0192. P proposed source correspondence for the broader author class under normal Node/FIFO service and this size condition: all rows together below 4096 bytes and the root line at most 1365 units, so each row is staged and no flush fills a view. The ledger row set is fixed; only batch order varies. Ledger FIFO constraints hold before each batch's models and before close | Positions share a handle exactly when they name the same Promise, independent of EOF. The checked LLP 0192 profiles compare totals after normal EOF against their captured Promise's component write. The proposed transfer to every legal completing schedule remains open | [LLP 0112 B12](0112-flight-ordinary-end-to-end.explainer.md#b12-a-finite-family-of-captures-of-native-promise-work) describes the proposed broader correspondence and contains B9–B11; [LLP 0192](0192-flight-capture-family-bound.explainer.md#rulings) checks the bounded producer and observed roles. [B2](0192-flight-capture-family-bound.explainer.md#b2) adds 64 concrete histories with changed overlap and root pressure | Other B12 layouts and counts are not formally closed. Other ledger kinds, several ledger types, nested captures, nested Promise values, async or cache writes, forwarded totals, authors beyond the size condition, abnormal close, development builds and renderer demand remain open |
| 80 | The same family without the size condition, up to the largest row ID `0x7fffffff`, over a healthy Node writable whose sampled `write` can return `false` | Ownership, IDs, rows and queue order are as in B12 and do not depend on write results or drain time | P proposed for the broader author class under healthy writable premises: ordered acceptance even on `false`, a later `drain` on the same writable never inside a call, no early error or close, and ordered delivery. Staged and direct writes both sample capacity. A ledger stop retains its suffix and returns before model rows and close. A resumed flush hands over ledger rows before any model row and can stop again after a ledger prefix. Close follows every ledger and model row | LLP 0193 and LLP 0241 check their exact pressure profiles. The proposed B12 observation transfer across general write, drain, pipe and byte schedules remains open | [LLP 0112 B13](0112-flight-ordinary-end-to-end.explainer.md#b13-the-capture-family-over-full-words-and-node-backpressure) describes the proposed source correspondence, and the explicit configuration `FlightCapturePressure` model checks the finite queue argument with main, alt, zero, witnesses and controls. Model traces are not claimed concretely reachable. [LLP 0193](0193-flight-capture-root-pressure.explainer.md#rulings) records two exact direct-root-stop authors beyond the checked profiles. [LLP 0241](0241-flight-capture-pressure-bound.explainer.md#rulings) closes the B13 row at the checked joint pressure bound, including ledger stops, staging overflow, repeated drains and the separate finite explicit configuration sticky-capacity check. Row-ID representability is a source bound. Allocation is a separate premise, and the 4096-byte view is only a staging parameter | B12's other open items, IDs above `0x7fffffff`, allocation failure, string-chunk readers, and writables that fail the premises remain open |
| 81 | Joint main-only production root combining the LLP 0107 DAG and Promises, LLP 0133 Dates and symbols, LLP 0117 closed-outline collections and at most one LLP 0126 returning single-shot or LLP 0130 repeatable iterator field with fresh disjoint outcome trees; no hint emission; a fixed call program; Flight ledgers off. The pinned build has the flag on, and only the mixed input of [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B10 with single-shot handles is bridged to it (B12), and the mixed input of [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md) with successful `X` fields and any finite number of readers (B8) | Tokens are keyed by identity or slot. Promise, binary, long-text and registry keys are shared across family walks and charged to the first visitor; only iterator keys are private. The start row precedes the root, which waits for the handle. Each definition keeps its reader in the regular FIFO. A symbol definition can arrive after its reader and wakes it. The terminal owns `t`; E is an error-queue row with rank 1 over the joint authored DAG, ordered only after the start row and items of its own handle, and only under an accepting writable. Cross-queue order facts come only from the [LLP 0135](0135-flight-flush-cut.explainer.md) flush cut | P for every word of an admitted author, with the import loop stop allowed at any regular position. Ordinary Rejecting X needs a writable that accepts every write | Root, results by handle, alias partition, iterator items and terminal, and every serviced call of the program. A single-shot handle has one reader on one cursor; a repeatable X has per-reader cursors. Ordinary Rejecting X only when every reader makes at most `t` calls | [LLP 0134 B7–B9](0134-flight-producer-word-certificate.explainer.md#b7-classify-each-input-exactly-once): token and rank inductions over the family LLPs, with the checked, proposed family and assumed parts separated. The abstract `FlightWordCertificate` model checks the rules with witnesses, premise controls and fault controls; it gives no source correspondence and no gate grade. [LLP 0134 B10](0134-flight-producer-word-certificate.explainer.md#b10) checks two orders of one shared one-byte author at [actual flush cuts](0135-flight-flush-cut.explainer.md#b8). [Joint Root 9](0238-flight-joint-root-bound.explainer.md#rulings) records one exact successful finite verification author. [LLP 0249 B1–B3](0249-flight-joint-production-row-bound.explainer.md#rulings) adds 52 successful words from 12 authors with retained collection homes. [LLP 0276](0276-flight-joint-production-pressure.explainer.md#rulings) checks two joint profiles with a late symbol and independent result service under normal drain. [LLP 0249 B5](0249-flight-joint-production-row-bound.explainer.md#b5-charge-a-shared-binary-identity-and-outlined-text-slot-to-the-first-result-visitor) checks first-visitor ownership of the shared binary and outlined-text definitions in two successful joint words | Broader symbol writers, flush cuts, registration, and demand schedules remain open. LLP 0134 B7 classifies each input once, in order: the exact audited surplus-read failure input is the existing counted FAIL; an input in this row's domain is eligible for the proposed correspondence; every other input is open, with or without a named role. Any other Ordinary Rejecting X input with a call beyond `t` is open, not surplus-read failure, since a surplus call alone shows no discrepancy. The open-role table names diagnostics, ledgers, split endpoints, hints, shared or first-seen identities in yields, several readers of one single-shot handle and rejecting X without an accepting writable |
| 82 | Evaluated server elements/lazy components, client host elements, fixed render inputs | Preserve evaluated model, positional element/type/key/props and ordered child paths; no client invocation of server closure | P/W under each proved model fragment; rendering adds its own legal work | First completed decoded model; separately final committed tree for a history-independent renderer | [LLP 0111 B5](0111-flight-quiescent-render.explainer.md#b5-certify-the-r-088-primary-tree-on-the-pinned-dom-path) certifies the pinned R-088 primary tree given completed decoded equality and commit service. The history-retaining companion refutes unconditional tree equality. [LLP 0237](0237-flight-evaluated-host.explainer.md#rulings) records one fixed synchronous evaluated-host slice beyond the checked profiles. [R-099](0237-flight-evaluated-host.explainer.md#r-099) closes the row at this synchronous profile and the twelve [LLP 0248](0248-flight-evaluated-host-row.explainer.md#rulings) suspended authors | Deeper and repeatedly suspended trees, additional outstanding targets, format scopes, client-module reads, and other renderer programs still need ownership and decoded convergence factorization |

The review leaves 20 bounded and 15 open producer rows. R-093 accounts
for two counted failures and R-096 for one. A row can have a checked
slice while its broader correspondence remains open. See the
[verification runs](0093-flight-wire.explainer.md#flight-verification-runs).

### Shared ordinary discharge

Use LLPs 0092, 0096–0101 and 0106–0108 in this order. Each implication
has an applicability check. It is not an assertion that every concrete
site can enter the chain.

1. **Classify before receipt.** For a task, name the result by the root
   or authored Promise. For a stream, name the handle and ordinals.
   For a constructor, name its destination separately from input
   lists or byte parts. In each word classify fresh definitions, model
   results, controller starts, item occurrences and terminal
   occurrences before trying to match observations. In particular an
   earlier read of a strong handle creates no wait on a fresh binary
   definition and commits no result.
2. **Install before lookup or account for an actual waiter.** In the
   LLP 0107 ordinary queue proof, the fresh text/binary definition
   precedes the first referring model. Earlier models cannot name
   its fresh ID. At a comma cut the referring model supplies later
   input even for a zero-byte definition. The same reasoning covers
   the distinct audited Uint8Array root/field and long-text
   placements. Use the independently justified definition edges for
   binary inputs of LLPs 0097–0101, not an inference from arrival of
   the enclosing model. Direct sequence items instead require an
   installed controller and a preserved occurrence ordinal, and the
   audited local C supplies later input for an empty item. A pending
   **model** outline may wake with its destination and mapper intact.
   Fresh native-definition installation does not establish that
   arbitrary earlier pending listeners will wake.
3. **Do not grant on a placeholder.** An ordinary backward read can
   initialize the earlier retained model with ready dependencies.
   A local same-row patch can read an inline identity along an
   unpatched path and pay exactly its own debt. For the collection
   DAG and admitted Blob writers use completed arguments and the
   rank proof instead. All these paths implement the same
   no-premature-service rule: a grant has a retained answer or a
   private initialization recipe with all external prerequisites
   paid. Ordered stream effects impose an additional predecessor
   condition; iterator service uses the selected slot, not that
   effect chain. Receipt, handle readiness, C acceptance, and an
   unserviced demand are not grants of dependent results.
4. **Preserve the recipe through close.** A delivered ordinary
   model without demand is retained, not an absent pending chunk.
   The audited explicit E path similarly retains its terminal.
   An existing demand can be served once ready; a late demand uses
   the same retained recipe. Neither reads an alternate answer from
   clean EOF under those premises. This transports the lifecycle
   proof to the admitted ordinary task paths and transports ordinary
   writer readiness to the sequence bridges. It does not discharge
   the shared-error abort alias. For streams preserve the effect
   debt and unread queue until actual service, with distinct local
   terminal semantics. For success, full input and eventual writer,
   effect and reader service give finite drain. For error, an owed
   read remains serviceable even if its answer changes.

For the admitted ordinary slots this motivates a candidate late-demand lemma.
Fix independently certified answers and their concrete occurrence mapping.
Project each slot to `absent → retained → ready → observed`, with an
independent demand bit. Retained can contain unpaid prerequisites.
Ready denotes the no-external-debt cut above, not necessarily native
fulfillment. A concrete synchronous step can traverse several arrows.
Each arrow has a sole reason: actual result receipt, prerequisite
discharge, and service of demand, respectively. No other slot fills
that destination, and a lookup of an alias cannot allocate a substitute.
The candidate step argument asks whether readiness and service keep the certified answer,
early demand cannot serve before readiness, and late demand cannot
lose a retained ready answer. In the admitted normal-close cases all
recipes used by the comparison are delivered and have their concrete
ready inputs installed or retained. Close supplies none of the arrows
and cannot erase a recipe or its needed input. The proposed invariant would support reuse across model success, installed
native inputs, acyclic constructor destinations and explicit ordinary
rejection without replaying each terminal timing. The claim concerns
each slot's observed result, not the order of user callbacks. It stops
at the first unproved receipt, grant or retention edge.

LLP 0105's disjoint writer squares, the next-ordinal cases and the
prefix/offset product motivate a proposed reduction of relative demand
and publication at those abstract interfaces. They presume stable roles and footprints,
not a protocol-wide cutoff. Progress needs its own finite decreasing
debt and service premise. A bounded replay across producer orders and a synthetic row swap
with the same ID set also cannot replace either lifting argument.

This argument still requires per-word producer correspondence. For
LLP 0107’s production profile, charge post-root reservations to the
authored Promise, binary identity or eligible text slot. LLP 0100
also needs exact definition byte counts and a later referring model
for each empty definition. The profile excludes diagnostics, profiling
and ledger reservations. Finite output and normal EOF do not establish
these premises for arbitrary words.

### Iterator family ledger

The 13 families have six obligations each. The final count is 72 finite
closures, four open cells and two counted failures. The first twelve
families have bounded evidence on each axis, possibly at **different**
profiles. Do not take their product. The rejecting family keeps the
two differing outcomes. A finite control on an open axis does not close it.

Each row covers word/block slicing, calls through the terminal ordinal,
surplus calls, attachments and callbacks, completion, and composition
under decoded convergence. Each “bounded” cell refers only to the cited family's exact
programs and the [verification runs](#flight-verification-runs).
For source arguments, see the historical matrix at
`60478f12:docs/support/flight-wire-coverage-matrix.md` lines 294–306.
Source arguments alone confer no checked credit.

The production pin bd1b10d8245d adds four finite comparisons.
[Joint byte and iterator service](0129-flight-byte-iterator-product.explainer.md#b6)
checks 180 deliveries and [waiting-head reads](0163-flight-stream-ready-successors.explainer.md#b9)
check 60. [Synchronous drains](0131-flight-sync-self-iterator.explainer.md#b7)
compare shared and distinct cursors. [Rejecting reads](0130-flight-repeatable-iterator.explainer.md#b18)
retain the surplus-read and late-pipe failures and distinguish [empty residue](0140-flight-rejecting-x-receipt.explainer.md#b8)
from an item dispatched on a real successor. The general grades remain unchanged.

[Concurrent hint owners](0144-flight-generator-hints.explainer.md#b8)
and [publication replays](0146-flight-publication-block.explainer.md#b10)
add two-request observations and two fixed record yields with seven
terminal shapes. They carry no general async-context or service claim.

[Layout and submission](0179-flight-surplus-item-layout.explainer.md#b7)
and [surplus service](0155-flight-iterator-surplus-next.explainer.md#b20)
compare 24 producer captures and 120 client programs at the pin.

At bd1b10d8245d a [mixed pair](0156-flight-multiple-iterator-fields.explainer.md#b48)
compares [callback order](0160-flight-iterator-callback-delivery.explainer.md#b12)
in both builds. Production [shared Promise holders](0164-flight-same-holder-shared-promise.explainer.md#b14)
keep one handle. [Repeated Blob leaves](0158-flight-blob-leaves-mixed-root.explainer.md#b38)
give distinct yield objects and an early null return alias on the named
words. No arbitrary mixed-root credit follows.

| Family | Slicing | Terminal | Surplus | Callbacks | Completion | Composition |
| --- | --- | --- | --- | --- | --- | --- |
| [LLP 0126](0126-flight-iterator-producer.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0143](0143-flight-iterator-hints.explainer.md), [LLP 0144](0144-flight-generator-hints.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0145](0145-flight-iterator-scalar-return.explainer.md), [LLP 0147](0147-flight-iterator-record-return.explainer.md), [LLP 0148](0148-flight-iterator-long-text-return.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0149](0149-flight-iterator-record-long-fields.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0150](0150-flight-iterator-record-yield.explainer.md), [LLP 0151](0151-flight-iterator-record-yields.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0152](0152-flight-iterator-record-yields-scalar-return.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0153](0153-flight-iterator-record-yields-record-return.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0154](0154-flight-iterator-record-yields-long-text-return.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [LLP 0159](0159-flight-blob-root-fields.explainer.md) | bounded | bounded | bounded | bounded | bounded | bounded |
| [Rejecting X](0130-flight-repeatable-iterator.explainer.md) | open | late-pipe failure FAIL | surplus-read failure FAIL | open | open | open |

### Open correspondence

| Open producer row | Evidence still needed for closure |
| --- | --- |
| Native binary definitions | Pre-install naming and reservation inventory with per-route correspondence. The checked positive root, Promise, return and nested path roles do not include a pending fresh definition lookup or ordinary empty definitions. |
| Mixed closed-outline collections | Wider registered homes and producer schedules, including the written admission gap evidenced by both exact R-093 failures. |
| Ordinary Blob and FormData | Shared-constructor correspondence with the R-096 failure retained, and an authored and generated File metadata observation rule under R-097. |
| Nested strong reservation | Public-author reachability of the same-array catch before registration and the supplied forward/definition certificate. |
| Deferred constructor and lazy successor | A checked concrete transfer with eligible cyclic cut, committed selection footprint, and continuing ownership through later batch search. |
| Lazy, weak and contextual outcomes | Concrete producer-to-receiver mapping for weak admission/drop, thenable outcomes, and supplied-prefix EOF, beyond the fixed successful lazy authors. |
| Successful object streams | Nonfinal direct empty views and wider wake/tail cuts remain open beyond the owned definitions in R-101. |
| Failing and locally cancelled object streams | A concrete complete same-program pair through all designated reads, plus rejected item models and earlier cancellation cases. |
| Single-shot async sequence | General item and return writers and separate legal error frontiers, with joint producer delivery to the full serviced program. |
| Repeatable async sequence | Wider writer, cursor and service correspondence, and the rejecting branch. Retain all post-rejection service results and the exact surplus-read and late-pipe failures. |
| Native byte streams | [R-102](#r-102) covers two fixed reader programs. Other demands, cancellations and error offsets need separate checks. |
| Paired byte and object streams | R-100 excludes unrestricted delivery because shared storage can detach. |
| Configured partial response | Admitted Node producer lifecycle mapping authored pending and fulfilled occurrences to the retained receiver slots. Resumption requires its own lifecycle. |
| Failed or incomplete transport | Concrete mixed-stream correspondence for the same designated completed program. The ordinary root-then-child check covers a separate program. |
| Joint production | Joint Ordinary Rejecting X publication-to-service within the accepting domain, plus actual retained registration across admitted producer choices. |

The four open Ordinary Rejecting X iterator cells are:

- **Word, blocks, and slicing.** LLP 0277 covers the three archived complete
  words. A legal final-empty owed row and its actual dispatch remain open.
- **Attachments and callbacks.** LLP 0278 covers exactly two passive
  registrations on the archived profiles. Wider programs and error-loop
  reentry need correspondence.
- **Completion.** LLP 0272 covers all three late-pipe failure calls. Settled calls alone
  do not establish dispatch of the final-empty owed row.
- **Composition and decoded convergence.** The fixed common fulfilled reads give a
  conditional primary projection, while full completed equality fails
  on the surplus-read and late-pipe failures. The exact rejecting call program lacks pinned
  correspondence for actual React registrations and commit.

### Accepted abort

The first missing general bridge in the accepted-abort branch is more
specific. LLP 0108 B5 now has public evidence for one fixed cut. Pending
demand and demand after all output both get the authored digest before
client end. First demand after end gets that digest too. This does not
establish grant correspondence for all legal orders.

A static proof must trace the ordinary slot's alias to the common error
definition under the actual flush/receipt order, including both
definition-already-present and referring-slot-already-demanded states
when reachable. Track pending, blocked, rejected or retained recipes
and their waiter ownership until the exact slot can supply its own
terminal with no help from EOF. Prove that ancillary metadata cannot
change that result and that the close sweep cannot replace it. Then
apply B5 to pending and late demand and separately compare any
schedule-dependent accepted partitions. The audited producer delegates
error provenance to this edge, while the audited client leaf explicitly
does not cover it. Thus the common-error grant cannot be discharged
from their conjunction.

The prior abort evidence has SHA256SUMS digest
`fe1d62ff467bb5d1288a0a811ca3124e803abfbd5dec17a2b362e6b82f842921`.
The earlier static snapshot has digest
`797191347de6c84198e434e8b83ba8a97fa5c6a252c7274f18d8d7fb0391eaa6`.
Neither proves client refinement through the common-error edge.

### Post-rejection service rejecting repeatable iterable

Count every serviced outcome at the same designated sites, even after
rejection. The surplus-read failure source and model seals
show the third read rejecting versus returning done. The proposed
fixed-ordinal rule in LLP 0130 B11 is a separate comparison. The
Late-pipe failure source seal and models
show the second read fulfilling with null versus rejecting with late
pipe. Both are completed disagreements. Neither original audit ran
React. See [R-156](0090-flight.explainer.md#r-156) for later replays.
Only main production enrolls those two failures and the three producer
failures. All-order coverage still has no qualified pass. The decoded convergence digest in LLP 0162
still lacks its manifest.
