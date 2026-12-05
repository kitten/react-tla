# Flight wire composition and Suspense

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node transport and React DOM
**Date:** 2026-12-05

## Intent and status

Plan 9 round 3 composes the [server](0091-flight-server.explainer.md) and
[client](0092-flight-client.explainer.md) leaves for successful strong
thenable delivery over Q18. It distinguishes the full-grammar contract
from the checked slice and records the round-trip qualifications under Q52–Q54. No bundler lookup or server actions. The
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
The checker compares two independently reached final trees, not a tree
to a sort or copy of itself.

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

An unfinished session has an enabled move. The shipped explorer configs
have enough steps to finish two sessions even on their longest path.
The zero-budget caller explores the same relation for its own fixture
without invoking the explorer counter. Enabledness is not fairness.
Actual completion assumes settlement, delivery, end and demand, and for
the DOM fixture a renderer that gets to run.

TLA tree/l4/flight-wire/FlightWireContract.tla#Progress
TLA tree/l4/flight-wire/FlightWireContract.tla#Exhaustive
TLA tree/l4/flight-wire/FlightWireCaller.tla#Caller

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
complete end. DOM scheduling and stage probes are independently asserted
in the harness, not inferred from the abstract client results.

TLA tree/l4/flight-wire/TraceFlightWire.tla#Replay

### B6: Binary rows do not encode a view's backing-buffer edge

A record may carry an `ArrayBuffer` and a `DataView` over that same
buffer. The two rows encode a buffer and a view's byte window, but
neither row encodes a link from the view to the separately sent buffer.
Consequently `record.view.buffer === record.buffer` need not survive
an otherwise successful round trip. This is ordinary serialisation with
no actions, module lookup, debug dependency, cancellation or invalid
bytes. Q52 allows this specific loss in the value comparison. Shared
ArrayBuffer storage between typed arrays or DataViews, or between an
explicit buffer and a view, need not survive. This rule is prose-only.

<a id="b7-round-trip-still-requires-ordinary-object-identity"></a>

### B7: Ordinary records need not retain shared identity

Callers cannot assume that a shared ordinary record remains shared.
Colon-bearing field names cannot register the record in the server's
path dedupe map. Without an existing entry each occurrence can be
encoded inline and revived separately. Q53 permits this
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
states have a next step. The model does not assert scheduler fairness.

TLA tree/l4/flight-wire/FlightWireOps.tla#DecodedNormalForm
TLA tree/l4/flight-wire/FlightWireOps.tla#CanFinish

## Boundary contract

| Owner | Input / observation | Relation or guarantee |
|---|---|---|
| Caller | `Initial(v)` with `v \in Inputs` | A fresh server and client response. |
| Server | `Reserve(i)`, `Publish(i)` | Single assignment. The adapter checks reserve, settle and emit against Server Offer. These are observations/choices, not public React API calls. |
| Transport | `Feed(i)`, `Finish` | Published terminal rows only, exactly once, end only after the full row set. In the model server close is collapsed into first client end. A concrete server may close earlier. |
| Client | `ReadRoot`, `Demand(i)`, `View(s)`, `Tree(s)` | Visible handles may be demanded once. Waiting is observable. `Tree` is meaningful as a successful result only when `Complete` and `Ready`. |
| Comparison driver | `Again` | Retain the first observation and the server's rows, reset all client state, explore a second schedule. |
| Composition | `Offer(s,e,t)` | Pure caller-facing relation on these events. `Enabled` and `Apply` expose the executable adapter. Only the config driver counts events. |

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
- OBSERVED real fallback, reveal and final value in [round 3 evidence](../docs/support/flight-wire-round-3.md).

## Invariants

- INV-WIRE TLA tree/l4/flight-wire/FlightWireContract.tla#RoundTrip
- INV-WIRE TLA tree/l4/flight-wire/FlightWireContract.tla#OrderIndependent

## Model

For any finite width and any string alphabet with its dollar-leading
subset, the modeled encoder forms a single-token word for an ordinary
atom and a marker followed by the original atom for an escaped one.
The decoder's length cases return the payload in either representation.
This abstraction preserves the distinction between an escaped string
and a reference. The schema fixes distinct IDs independently of string
values. In any admissible completed schedule, row i has the immutable
server payload for i. If read before its row, the listener is initially
waiting and delivery sets the result. If read after its row, the same
decoder reads the retained payload. End cannot remove a complete row.
Independence follows componentwise, not from assuming the final tree
in the client transition. This argument does not depend on the small
config alphabets or widths.

### Q18 constructor inventory and value observations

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
| Record and array | JSON fields and positions, references to outlined IDs or to paths from those IDs | Enumerable own string keys and their values, array length and positions, array identity across paths. Q53 omits ordinary record identity |
| Map and Set | Outlined ordered pairs or members, reconstructed as Map or Set | Ordered iteration with multiplicity, including identity of keys and members other than ordinary records |
| FormData and Blob | Outlined entries or MIME type and byte chunks | Ordered FormData entries including repeated names, and Blob type and bytes |
| Binary | ArrayBuffer `A`; Int8 `O`, Uint8 `o`, Uint8Clamped `U`, Int16 `S`, Uint16 `s`, Int32 `L`, Uint32 `l`, Float32 `G`, Float64 `g`, BigInt64 `M`, BigUint64 `m`, DataView `V` | Type and bytes, with the view-to-backing identity edge omitted under Q52 |
| Error value | Development `$Z<id>` outline or production bare `$Z` | Mode-specific Error content as in B8 |
| Iterable / iterator | Synchronous iterable materialized into an array or fragment; a self-iterator outlines a sequence | Yield order. Synchronous iterator return value is not encoded |
| Thenable and lazy result | Strong promise handle or lazy chunk; feature-gated weak thenables can also stay pending across close | Eventual fulfillment value, rejection or permitted non-settlement, not the timestamp or native Promise brand |
| ReadableStream | Object `R` or byte `r` start; model rows or byte `b` operations; close `C` or error | Ordered item trace, or concatenated bytes and BYOB support without enqueue boundaries (R-089), and terminal outcome |
| Async iterable / iterator | Repeatable `X` or single-shot `x` start; model rows; close `C` optionally carrying the return model, or error | Ordered yields, final return or rejection, and repeatable versus single-shot reading |
| React element | Element marker and positional model, including type, key and props; server-only element evaluation happens first | Client render tree with ordered children and keys under fixed render inputs |
| Flight ledger data / total | Feature-gated outlined ledger data and total handles | Inventory only. Eventual ledger result and bookkeeping correspondence are not established |
| Client/server/temporary reference | Client import row plus reference, outlined server reference, or lookup in a configured temporary-reference set | Inventory only. Module loading stays out under Q18, server actions remain round 4, and the empty-stub fixture has no temporary-reference set |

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

First remove the view-to-backing edge under Q52. Retain binary type and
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
or dedicated built-ins. Q53 removes the identity test for ordinary
record nodes, not the edges that lead to or from them.

These conditions are equality of observations and so define an
equivalence relation, without consulting encodings or decoder results.
Finite paths need not have a length bound. They observe cyclic values
without requiring acyclicity or equating a cycle with a record missing
a field. Equivalently, for a finite graph first compare matching labels
and observations by revisiting pairs of already compared nodes. For
any two such matched pairs, check whether their first nodes are the
same exactly when their second nodes are the same, except for ordinary
records.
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
never changes byte order. For complete, well-framed rows, consuming
a prefix maintains the same logical parser position and payload
prefix whether that prefix came from one callback or several. The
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

The [Q52 replay](../docs/support/flight-wire-scope.md) shows identical
bytes for shared versus detached backing and for shared versus distinct
ordinary records under colon-bearing keys. After Q52 and Q53 those
pairs agree under the value comparison. Its changed-byte and
changed-field controls remain distinct.

The [historical Q53 replay](../docs/support/flight-wire-round-3.md#q53-scope-check)
observed that `Error("pear")` and `Error("plum")` encoded as the same
production word but kept different messages in development. B8 now
makes that production loss intentional in the comparison, without
ignoring other fields. The Q54 replay retains both positive and negative
mode controls and checks development cause, aggregate entries, environment,
stack filtering and the empty-message fallback.

The plain records `{}` and `{fruit: undefined}` emit different model
rows but both decode without an own `fruit` field. This distinguishes
encoding from decoded equality. R-087 classifies the loss under Q54 and
B9 qualifies the authored-versus-decoded comparison. The
[reconciled draft](../docs/support/flight-wire-undefined-field.md) retains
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

For a finite successful acyclic fragment, suppose each initialized
value has a fixed set of predecessor observations and a deterministic
revival rule on them. Include ordered stream progress and terminal
operations as predecessors, and keep stable handles for references.
On any completing run, induct on predecessor rank. A predecessor-free
value is revived from its own immutable payload. A dependent value can
commit only after its predecessors, whose results are independent of
the schedule by induction. Thus each result is the same function of
the same payload and predecessor values. In particular a stream
observation is a prefix of the ordered revived items until its terminal
is available, then exactly the full sequence and terminal. For a byte
stream use concatenated prefixes, not their enqueue boundaries. This
proves a sufficient condition on a **fixed** operation graph, not that
the full React decoder satisfies that condition or that all producer
executions yield the same observations.

The source basis for the acyclic fragment is retained model rows and
initialization on demand (`ReactFlightClient.js:1014,1337`), outlined
target initialization or suspension (`:2664–2750`), and the
`previousBlockedChunk` chain that defers stream enqueue and close
(`:3980–4073`). B10 checks one nontrivial dependency shape against an
independent authored observation. Its transition system overapproximates
cross-ID logical order for that shape. It does not assert that every
checked order is a realizable Node publication. The transport and
Suspense replays check actual React on their separate fixtures.

For round-trip, the corresponding proof has a different premise. On
a finite acyclic authored graph, assign each constructor an independent
local observation rule. If serialization followed by revival of that
constructor recreates its labels and local observations modulo Q52–Q54,
and its children correspond at those labels, induction from leaves
gives equality along every finite value path. Identity is a separate
obligation even for this acyclic case. The reconstruction must preserve
which retained paths share a node, not just recreate equal subtrees.
For example, locally correct Map entries do not on their own establish
that a reconstructed key denotes the same object reached elsewhere.
The B10 record and array checks discharge these local rules only for
their concrete scalar subgrammar. The existing constructor inventory
specifies observations for additional local rules, not their proofs.

To lift this argument, establish the abstraction of parser callbacks
(including BYOB partial dispatch), initialization and terminal handling
for each constructor, then show that producer-side changes in outlining
and ID allocation preserve the resulting observable graph. In
particular, ordinary induction on dependency rank does not cover
cyclic outlines. A cycle-aware proof must account for partially
initialized nodes and backpatching without treating unfinished objects
as public results. Also open are the interaction of shared values and
alias-preserving reconstruction across compound constructors, async
iterator return and rejection, weak and ledger paths when enabled, and
debug-channel dependencies and close. Representative round trips are
controls for these obligations, not proofs for arbitrary nesting or
publication. None of this requires a ruling on a renderer with history.

### Final tree under fixed render inputs

For the bounded fixture the renderer's only final inputs are the
resolved label and the two slots by authored position. The heading
uses the label, each boundary has a fixed key, and the branch's only
operation is to read its thenable and return a span. Once both reads
succeed, no fallback or prior reveal has any input edge to the final
tree. This application-level argument and both real, independent
publication schedules support the claimed final tree for the fixture.

For general Q18, equality of decoded graph observations would still
not imply unrestricted final React DOM tree equality. A second
renderer in the replay uses identical component definitions and empty
initial state in both runs, with no user events or varying props,
context or environment. Each revealed branch appends its fixed
position to state in a layout effect. The final output is `1,2` or
`2,1` depending on the legal settlement and delivery. This is an actual
React counterexample to the unrestricted tree reading, not merely a
failure to prove it. A history-free rendering assumption would avoid
this witness, but it is not part of the current public clause.

Pin `f732f2ad70f3334c7631b4cf7da413b0471521ea` source locations for this
argument and the inventory, in addition to the Sources above:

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
backing-buffer alias loss and the Q52 equivalence qualification. R-083
records the Q53 ordinary record qualification. R-084 records Q54 redaction,
R-085 the development stack transformation and R-086 the empty-message
fallback. For another identity-only difference or intentional, source-documented
wire loss, match the pin and check the release black-box. Record the
independent equivalence, public caveat and conformance control without a new
question. R-087 records deliberate omission of undefined plain-record
fields. Other discrepancies follow the ordinary Q4 ruling method without
stopping for a new question. None of these changes the arrival-order conjunct. R-088 records the fixed-input stateful
renderer witness. R-089 records the byte-stream boundary projection.
Earlier rulings are unchanged.

## Verification and completion

Run `pnpm check:flight-wire` after `pnpm build:react` and
`pnpm build:flight`. Run `pnpm check` for exhaustive configs and
mutants. See [round 3 evidence](../docs/support/flight-wire-round-3.md)
and the [scope replay](../docs/support/flight-wire-scope.md). The bounded
checks remain valid. Full-grammar round-trip and general decoded-model
convergence remain open independently of Q55. R-088 refutes unrestricted
final DOM convergence. Only the render domain and final-tree correspondence
await Q55. The public final-tree clause is unchanged.
