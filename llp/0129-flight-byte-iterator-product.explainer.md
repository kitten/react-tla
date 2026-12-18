# Flight byte stream and single-shot iterator on one response

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

At React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, combine
[LLP 0104](0104-flight-byte-object-product.explainer.md)'s byte-side
contract with the finite single-shot iterator of
[LLP 0126](0126-flight-iterator-producer.explainer.md) and
[LLP 0128](0128-flight-iterator-blob-yields.explainer.md).
This is a source correspondence for one response, not a new native
capture or a reduction of all Flight schedules.

## Behaviour

### B1: Fix the two owners independently

Prose-only. Use LLP 0126's profile and host premises but replace its
single-field root with a fresh ordinary record with own fields
`bytes` then `sequence`, in that enumeration order. The byte field is
one fresh native byte ReadableStream with the LLP 0104 B1 nonempty
stable windows, followed by successful done. There may be no windows.
Fix the list of successful default-reader outcomes, not just an
underlying source's enqueue calls. The sequence field is a fresh self
async iterator as in LLP 0126 B1 with fixed finite outcomes, optionally
including the fresh Blob leaves of LLP 0128 B1 and its allowed return.
Retain those Blob reader premises and both independent iterator array
bounds from LLP 0110. No extra handles, reentry into producer work
or parser dispatch, competing drivers or readers, cancellation,
application mutation, or shared authored reference or storage across
the two components. Sources may wait for independent host gates but
values do not depend on destination service or client demand.

Name the root, both handles, every byte payload by its server read
ordinal, each local C, each iterator item by its authored ordinal, and
every auxiliary definition or model by its role in the iterator's
writer closure. Assign the expected byte word `B` by concatenating
the specified windows, and the expected indexed results by the
ordinary and Blob value projections of LLPs 0126 and 0128. Name the
visible reference sites in those projections and both handle references
as in LLP 0104 B1. Compare identity relations among those sites,
not backing storage, byte-read views, result wrapper identities or
numeric wire IDs. These observations are fixed by the authored input,
not by a sampled decode.

### B2: Derive the append edges and exhibit two concrete orders

Prose-only. In the synchronous unkeyed root walk the ReadableStream
branch tests BYOB capability and uses a default reader. It reserves a
task and queues `r` before starting that reader and returning the
by-value marker. The async-fragment branch selects `x` on self
equality, likewise queues start and starts the generator before
returning its marker. Nothing in the walk looks up or reuses the
other handle's identity. The record supplies no ordinary definition.
Native Promise reactions cannot enter this walk, so the regular FIFO
starts with `r`, `x`, then the root model at 0. The handle IDs are
1 and 2 for this field order.

Each successful non-done byte reaction emits a `b` length pair
at the byte ID before requesting the next read. The done reaction
queues the empty newline C and stops that chain. The iterator runs
LLP 0126's item chain and return block, with the extensions of
LLP 0128. Each model-item block, return block and Blob input retry
appends synchronously without interleaving a byte reaction or a
different retry inside it. Within a batch, retries follow work-queue
order. In particular an input retry follows its initiating block,
and a return Blob input follows iterator C. There is no general edge
from iterator C to an earlier yield's input retry or from either
component's local C to the other. Byte progress cannot alter the
iterator's allocation counts or owned slots. Blob reads and pinged
retry service may alter the placement and ID assignment of iterator
auxiliary blocks, retaining the edges above.

For a concrete native source construction choose one byte window,
one direct nonempty text yield, and undefined return. Use a byte
source whose first pull waits for a gate, then enqueues its window
and closes. Use an async generator awaiting a different gate before
yielding its text, then returning. Open just one gate, service its
native reactions through the local C append, then open and service
the other. The two resulting append orders after the common root
prefix are exactly `b, byte C, T, iterator C` and
`T, iterator C, b, byte C`. Each gate leaves the other first
outcome pending and no later outcome of that chain can bypass it.
The other task's unspent stop keeps the request alive. The gates
do not depend on client demand or on transport receipt. Ordinary
successful flush service can submit either complete word. These
are source-derived orders for the same values and gate-controlled
producers, not captures or row replays. For general instances the
comparison below is a conditional refinement for every admitted
trace with the derived edges, not a construction of every
interleaving, every ordering of Blob blocks, or every linear
extension. Native Promise, read and retry scheduling still applies.

### B3: Account for and frame the one word

Prose-only. Use LLP 0128 B3's `n,J,R,D,K,P` (with zero Blob
counts for LLP 0126), and let `q` count successful nonempty byte
reads. One additional task ID is allocated, for the byte handle.
All of its b rows reuse that ID. The joint maximum allocated ID
is `2 + R + D + K + P`. Charge one root, two starts, two
stops, two units per byte payload, one per iterator item plus one
per direct item header, one for the return outline if present,
one per Blob task and two per definition. Lifetime charges and
debits both total `5 + 2q + n + J + R + K + 2(D + P)`, as
mathematical counts. A start does not pay the stop, and a Blob
task reserves its input row before its reads or retry finish.
At work/write boundaries the live count comprises the unsubmitted
queue units and still-unemitted reservations. Before subtracting,
a flush takes only a complete queued row or pair. At most two
units per emission are charged before the corresponding row/pair
is queued, in addition to the task reservations. Live debt is
exact even without a bound on lifetime byte reads: queued units
are at most the length of the representable regular array
(the pair sentinel costs nothing), and unqueued task units are
bounded by the allocated ID count plus one. No reentrant work
uses a partly accounted emission. Successful queue, string, view
and other allocations are separate premises.

Require the joint ID maximum and every length field to fit
`0..2^31-1`. The byte lengths are exact view lengths, not backing
buffer sizes or the length of B. Text lengths count UTF-8 bytes
with the LLP 0126 text and decoder conditions. Retain the Blob
list bounds. No other output class occurs in this profile. A
newline row has one delimiter LF, with JSON LF escaped, and a
length pair has a hex length and comma followed by that exact
window. The regular FIFO submits both parts before testing
whether to detach and removes only the submitted prefix. Node
staging completes writes and does not reorder them. Successful
write and drain/resume service includes any necessary resume
after a false final sample. With service of all finite work the
debt drains and the active destination ends. This is not a proof
of downstream delivery.

For stable FIFO delivery with owned input buffers, the proposed
framing transfer uses LLP 0100 to compare dispatch order with append
order across partitions. Every empty definition has a later
referencing newline model and every empty direct item a later
iterator C. Later nonempty input completes a frame paused
exactly at its comma without consuming the next byte. A byte
payload is nonempty and b can instead publish strict fragments
before its frame is complete. Its length residue counts just
the row's remaining bytes and is reduced before transferring a
partial tail buffer. If a complete b payload fragment leaves
more input to parse, the client copies it before enqueue can
detach the backing buffer. Thus piecemeal b dispatch neither
changes ordinary framing nor publishes bytes of another row.
Neither empty callbacks nor EOF repair an incomplete frame.

### B4: Project dispatch and effects to disjoint local state

Prose-only. The two start rows install distinct controllers
before either marker can be revived at the root and before any
same-ID input. Early root demand waits for its ordinary model
chunk, late demand reads the retained recipe or initialized
value. Each root field reads the handle installed at its own
ID, not an iterator item or the byte queue. The root has no
writer edge to a payload. C routes by the initialized handle
ID. A b fragment goes through buffer resolution to the byte
controller's enqueueValue. There is no byte model enqueue, so
no blocked model tail. Iterator direct text and binary frames
go to its enqueueValue and same-ID models to its enqueueModel.
None of these allocate or replace the handle entry.

All ordinary definitions and Blob part/type definitions are at
fresh IDs and precede their first possible lookup as in LLP
0128 B4. The first part/type reader is the input model, not
the referring iterator item. Replacement-style installation at
definition IDs thus cannot strand a waiter. A late Blob input
model resolves its own pending chunk in place or remains a
recipe. Its continuation serves the designated field, index or
root of its own item or return, never the byte controller or a
different iterator owner. The return outline and every input
writer are distinct from the actual ordinal assignment. This
finite dependency graph is acyclic by value roles even when a
writer appends after its reader. The byte read projection needs
no writer from that graph.

Track the published offset in B and the consumed offset in its
prefix. The unconsumed published slice consists of the pending
BYOB descriptor's bytes (if any) followed by the native queue.
Each b fragment extends the published prefix by exactly its
next bytes. Each successful positive read takes the next slice of the
published but unconsumed bytes. Use a single reader with
successful default demand, or valid fresh byte-sized Uint8Array
BYOB views, at most one pending BYOB read, and minimums that
can be met in order. Require no pending BYOB read at byte C,
and terminal BYOB demand after close. These are the permitted
drains of LLP 0104 B3, not a claim about all native reads.
Byte C directly closes its controller after all b fragments.
Successful done after drain certifies all B, including empty B.
Individual read boundaries may vary with delivery and demand.

In the iterator projection use LLP 0110's indexed induction.
Only item occurrences assign ordinals 1 through n and only
its local C latches closed and assigns the return at t = n+1.
Reserved extras get done/undefined without waiting for the
return writer. Later calls select unread designated slots before
the closed-boundary extra path. Returning wake listeners may
issue later invocations without changing the filling slot or the
write index. A designated slot needs its own receipt and writer
closure for readiness, and demand and initialization for public
settlement. Higher ordinals can settle before lower ones; the
observed prefix waits for holes and ends at t. Byte publication,
consumption and close neither assign nor grant an iterator
ordinal. Iterator effects neither publish nor consume bytes or
close the byte reader.

### B5: Complete under service, not by response close

Prose-only. Any callback touching both components decomposes in
parser order into the local steps above, including fragment
publication. A local step preserves the other component's value
and prefix invariants, even if shared delivery or a wake listener
schedules further demand. The resulting comparison is pairwise
over admitted completing traces, with no requirement of independent
scheduling. Compare the root and handle roles and designated
identity relation, all byte contents with successful byte done,
and each designated invocation's value and done flag including
the successful return. Byte segmentation, raw words, relative
terminal ordering and observation timing are not compared.

Assume eventual successful producer, Blob read and retry, write
and drain/resume service, full stable FIFO delivery with a
retained response, successful native and writer initialization
and returning listeners. With root observation, compliant byte
drain and terminal demand, and iterator demand, subscription,
settlement and indexed observation through t, the proposed service transfer requires completion of both projections.
Its finite writer closure explains why the comparison requires no
extra iterator demand. No such demand or
observation follows from mere complete delivery.

Server destination end follows output service. If normal client
end is serviced after full receipt, it separately invokes response
close. Both local C effects have already been accepted and no
required ID is missing. The installed closed controllers ignore
close-time error routing; retained models and slot recipes still
serve valid late demand. Response close does not deliver a b
fragment, consume bytes, close either local sequence again,
supply a writer or assign a slot. Neither end event substitutes
for the byte done observation or the indexed return, and client
end is unnecessary for either observation.

<a id="b6"></a>
### B6: Keep iterator service independent of the local byte drain

TLA tree/l4/flight-wire/TraceJointDrains.tla#SiblingService

Use [LLP 0126 B16](0126-flight-iterator-producer.explainer.md#b16)
and [LLP 0094 B7](0094-flight-ordered-terminal.explainer.md#b7).
For early calls sample settled iterator results after each batch.
The byte batch alone settles none. The iterator batch settles all
n+2 and the final count remains n+2. After successful EOF also
cancel a default byte reader after one fragment. Check that the
sibling still yields the entire sequence, return and surplus result.
The error and discard variants are additional observations outside
the original success premises. G157 remains separate.

## Boundary contract

The proposed product compares the one successful main response in
B1–B5 with the LLP 0104 byte projection and the LLP 0110
invocation-indexed projection. It requires whole-word framing before
the two local projections. This
does not import object-stream tail ordering into iterator results
or treat an iterator's direct binary item as a b fragment.

## Sources

- OBSERVED B6, `Source packages/react-server/src/ReactFlightServer.js:1872@bd1b10d8245d`.
- OBSERVED B6, `Source packages/react-client/src/ReactFlightClient.js:3906@bd1b10d8245d`.

- Root walk, start/progress, allocation and FIFO use LLPs 0104,
  0126 and 0128 and
  `Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`.
  The root field branches and task reservation are at lines
  5178–5190 and 3454–3504 in the same source.
- Framing and dispatch use LLPs 0094 and 0100 and
  `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6069@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3980@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`.
- End paths use LLPs 0126 and 0128 and
  `Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`,
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`.

## Invariants

The shared debt accounts for both stops and all writers. Each published
byte is the next byte of B and each consumed byte is the next published
unconsumed byte. The iterator's assigned slots and writer dependencies
are independent of those offsets. Neither local terminal belongs to
the other controller or to response close.

## Model

Prose-only. No new finite model, cutoff or general producer reachability
claim. Pending BYOB at close, out-of-range slots, aliasing between
components, different profiles or channels, abnormal ends, failure and
cancellation are outside this source explanation. General INV-WIRE and the renderer
boundary remain open.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight joint-drains` checks 180 schedules, including twenty local cancellations. Premature sibling advancement and missing iterator results on discard violate `SiblingService`. These are R-129 observations.

Seal the exact committed archive, scoped pinned React source and static
LLP reference and pairing logs with the verified predecessor manifest
(SHA256SUMS digest
`c9e9c691d041522aef08fed63e1027aeb44d8644e9b7ad6fa0682d1c2b8a7f0f`).
No runtime, wire, boundary or model probes.
