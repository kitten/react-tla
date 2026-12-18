# Blob-bearing yields of finite single-shot Flight iterators

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

Extend [LLP 0126](0126-flight-iterator-producer.explainer.md) and
[LLP 0127](0127-flight-iterator-blob-return.explainer.md) at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Certify finite ordinary
single-shot iterators with independent Blob inputs in yielded models.
Compose their concrete writer graph with
[LLP 0110](0110-flight-iterator-service.explainer.md), without identifying
its abstract schedule space with the native producer's.

## Behaviour

### B1: Fix the values and the host premises

Prose-only. Keep LLP 0126 B1's single generator, finite fixed successful
outcomes, fresh disjoint ordinary trees, stable data, main-only
production profile and no other producer. Extend each yielded model
tree with any finite number of fresh unshared native Blob leaves,
including a Blob as the entire yield. Keep the ordinary direct cases
and ordinary return, or use LLP 0127's single-Blob return. No Blob or
authored reference identity occurs twice. Fix each Blob's position,
bytes and native normalized type before scheduling. Result equality
uses the ordinary projection plus native Blob bytes and type, with
distinct visible allocations at distinct reference nodes, not the
reader partition, intermediate views, or result wrapper identity.

For each Blob independently use LLP 0127 B1's successful native
default-reader premise. Its finite list of fresh, ordinary Uint8Array
windows has disjoint view identities across all lists and authored
objects, stable byte windows through output, and ordered concatenation
equal to the fixed bytes. Native client construction must preserve the
bytes and normalized type. No hooks or subclasses and no synchronous
reentry across native Promise reactions. Keep both LLP 0110 storage
premises, for the designated prefix and each pre-C reservation.
B3 adds independent reader storage and producer field conditions.

### B2: Derive a partial order of complete producer blocks

Prose-only. Keep LLP 0126 B2's start and root order, then its chain of
yield reactions, followed by the done reaction. Each yield is emitted
before requesting the next result. A Blob is not one of the emitter's
direct length-row cases. It goes through the wire model walk, either
as the root or at a fresh data position. The ordinary Blob branch
allocates an independent unkeyed task at a fresh ID `b` with its own
array starting at `[blob.type]`. It starts the reader and immediately
substitutes the marker `$B<b>` (hex ID) without suspending the yield.
Normal model serialization writes the JSON marker or containing
tree at the handle ID. Ordinary definitions still precede this row.
For a Blob in the return, the same operation occurs in the synchronous
outline at `u` and the done reaction appends C with a reference to
`u`, as in LLP 0127 B2.

For each Blob, the initiating reaction finishes its yield row (or its
outline and C) before any of that reader's Promise reactions run.
Each non-done step stores its window then requests the next. Only done
pings `b` on the successful read path. Ping adds the task to the
request work queue. The work loop takes a batch and retries it in batch
order. A successful retry serializes the final list, not a partial
one: the array root is rendered at its own address, the type uses
the ordinary string path, and each fresh window produces an `o`
definition and an ordinary marker. The input block is the optional
type definition, part definitions in reader order, and model `b`.
No generator progress or other reader reaction reenters this
synchronous retry. In particular there is no insertion between its
definitions and the input model by a different Blob retry.

Thus at append granularity the skeleton is start, root, the authored
yield blocks in order, then the return block ending in C. Each
independent input block follows the complete skeleton block that
created its reader. In particular an optional return input follows C.
A yield's input block can be serviced before a later yield or C when
the later generator result is still pending. If the reader or its
retry is still outstanding when that later reaction appends, the input
block instead follows that reaction, including when it is C. The same
distinction applies to two readers from one or different yields,
subject to actual ping and batch order. Reader done and input append
are different events: done before a later yield or C need not put its
input before that append. These are conditional placements under
admitted host service, not a claim that every linear extension is
realizable. Native Promise queues, read completion and the scheduled
work loop further constrain any actual trace. The source explanation uses only
the derived edges and describes the proposed relation across completing traces.

### B3: Charge the complete word and preserve its framing

Prose-only. Let `R`, `D` and `J` be LLP 0126 B3's return-outline,
ordinary definition and direct item counts, excluding all Blob
inputs, their definitions and the Blob leaves themselves from `D`.
For `K` Blob leaves let `m_j` be the number of windows in input
list `j`, and `h_j` be one if its type takes the long-text branch
(at least 1024 UTF-16 units), zero otherwise. For every admitted
list require `1 + m_j <= 2^32 - 1` independently. Put
`P = sum_j(m_j + h_j)`. The largest allocated ID is
`1 + R + D + K + P`: root is zero, start/items/C share the handle
ID, and each outline, Blob task and definition allocates exactly
once. The order of allocation may change the numeric IDs, not those
roles. Require this maximum and each length field to be at most
`2^31 - 1`. A part length measures its byte window and a text
length its UTF-8 bytes, not the total Blob or wire size.

Lifetime charges and debits each total
`3 + n + J + R + K + 2(D + P)`. In addition to the ordinary
units, every Blob task reserves one immediately on creation.
Reading and storing parts does not reserve any more until serialization
allocates their definitions. Pending debt counts unsubmitted reserved
units, whether or not yet queued. Stop debt covers the idle generator
between yields, and each Blob task's unit covers its reads and wait for
retry even if C and all other queued output have flushed. A successful
retry turns that unit into the input model row and adds two units per
definition. Each flush debits one for a newline row and two for an
atomic length pair, never for the pair sentinel. This accounting is at
work/write boundaries, not a claim of simultaneous debit and downstream
receipt. The field, count and array bounds keep these arithmetic
prefixes exact JS integers. Successful allocation and representable
intermediate storage (including queues and serialized strings) remain
separate premises.

All main output belongs to the one regular FIFO. A flush submits both
pair parts before testing whether to detach, removes the submitted
prefix and completes staged writes. Under LLP 0126 B3's successful
write, drain/resume and normal end service, the finite debt drains and
the server ends an active destination. A false last sampled write
can still require resume. None of these facts establishes client
receipt. Assume stable full byte delivery in FIFO order, without
reentrant parser dispatch. Client input end is not required for
framing the complete word.
The proposed framing transfer uses LLP 0100 to compare the partitions
of that word.
Each empty part (or other empty definition) has its referencing
newline model later, and each empty direct item has C later. If a
slice stops exactly at the comma, the next nonempty bytes dispatch
the empty frame without consuming the successor's first byte.
Length rows consume exact windows even across slices. Model JSON
escapes literal LF, and neither an empty callback nor EOF supplies a
missing delimiter or finishes a pending frame.

### B4: Identify the owner and first installation of every dependency

Prose-only. Only an item occurrence assigns its authored ordinal,
and only C assigns `t = n+1`. Start already installed the controller
before the root lookup or any same-ID dispatch. Direct items use
`enqueueValue`; models use `enqueueModel`. A Blob input model is
neither another same-ID occurrence nor another slot's prerequisite
merely because of append order. Its sole reader is the marker in its
own yield or return outline. In the value graph a model item reads
its ordinary definitions and its own Blob models; the return reads
its own outline (if any), and that outline reads its definitions
and optional Blob model. Each Blob model reads only its own part and
optional type definitions. These edges have finite depth and no
cycle, even when a model reads a later append. Derive owners and
expected values from the authored trees and roles, not from a run's
values or numeric ID equality between schedules.

Part IDs are fresh, distinct from every other wire ID, and no one
can look them up through the outer marker: the marker names only
`b`. The first possible part lookup is while initializing the input
model, after every part dispatch. The binary tag dispatch uses the
completed byte view or merges the slices, then `resolveBuffer`
installs an initialized entry at the unused ID. The optional type
and all ordinary definitions have the same definition-before-first-
lookup proof. Replacement-style installation therefore strands no
waiter. The input model, by contrast, may already have a pending
chunk at `b`. Its dispatch resolves that very chunk with its
listeners, or retains a recipe if not yet needed.

A subscription may initialize a yielded result before some inputs
arrive. Reviving each Blob marker invokes the outlined lookup with
`createBlob`. An installed input can initialize from its definitions
immediately. A missing input attaches a continuation at `b` for the
particular field, index or model-root value. When `b` arrives, its
own initialization needs no missing ID. The continuation constructs
the native Blob from type and ordered windows, fills its destination
and releases that dependency. A model with several missing inputs
cannot finish on just one of them: the handler must discharge every
required continuation. For the return the same release propagates
through the outline to the C recipe. This preserves the one fixed
value at each owner, regardless of which continuation runs first.
Without prior subscription the retained recipes use the same
dependencies on first demand. This source explanation does not need object-stream
effect ordering.

### B5: Separate readiness, indexed settlement and normal end

Prose-only. Apply LLP 0110's in-range assignment induction and
LLP 0126 B4's synchronous-listener argument to the unchanged buffer.
Open calls select the next slot or reserve it. Reservation alone
does not subscribe or settle. Receipt assigns that slot regardless
of which path the call took. Local C latches closed, assigns only
the terminal value at `t`, and fills reserved extras with
done/undefined without awaiting any Blob. After C, unread slots
are still selected first; the boundary fast path serves extra
invocations without physical read-index advance. A returning wake
listener's synchronous next call is a later invocation. It selects
or reserves a later slot when applicable, or uses the closed-boundary
fast path without selecting a slot. It cannot take the filling slot,
change the write index or reenter dispatch under the stated premises.

Readiness of a designated slot requires its occurrence and the
certified closure needed to evaluate its value. This is distinct
from public initialization and settlement after subscribed demand.
An earlier Blob-bearing item can remain unready while a later
ordinary item, C with its own inputs, or an extra is serviceable.
C cannot supply a missing Blob. The ready prefix stops at the first
ungranted owner. The observed prefix is invocation-indexed, not
callback order: it contains consecutive designated settled
invocations whose observations are serviced, stopping at the first
hole. A later settlement, including done, cannot skip a hole.

If normal client readable end is serviced after full input delivery,
it invokes response close. This is not the server's destination.end().
All required wire IDs have arrived. The normal close sweep neither
supplies bytes nor rejects the retained resolved recipes or assigns
per-invocation slots. Its error route to the installed handle sees
the already closed controller. Late first root demand, first
iterator demand and further demand therefore still use their
retained dependencies. End itself grants, settles and observes
nothing.

For full completion assume eventual successful service of every
generator outcome, reader step, pinged retry, write and drain/resume,
full stable ordered input delivery with the response retained,
successful native allocation and revival, and returning wake
listeners. Finite producer chains then supply every writer and C.
For each issued subscribed call, finite induction over its local
writer closure discharges every dependency and allows result service.
With demand and eventual subscription, settlement and indexed
observation service through `t`, the observed prefix reaches the
complete authored sequence and return. Extra demand and EOF are not
required for that conclusion. Neither producer order nor even full
delivery supplies demand or observation.

<a id="b6"></a>
### B6: Read a ready successor while a Blob item waits

TLA tree/l4/flight-wire/TraceMixedBlobs.tla#YieldLeaves

Issue four reads together on [LLP 0159 B40](0159-flight-blob-root-fields.explainer.md#b40).
With early demand and repeated leaves the second item is ready at
row 7 or 8 while the first waits to row 15 or 12 respectively.
With fresh pairs those cut pairs are 9 or 10 and 19 or 14. Check the second record
and both first-item leaves, each with bytes 65 and 65. This is
independent cell readiness. It does not give a sequential consumer
the second item before its first await.

## Sources

- OBSERVED B6, `Source packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`.

- Yield emission, outline and Blob work:
  `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`,
  and `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`.
  The Blob branch, ordinary JSON fallback and batch retry are at
  lines 5162–5165, 7666–7688 and 7901–7910 in the same source.
- Definition allocation, framing and output service use LLPs 0100,
  0126 B3 and 0127 B3, including
  `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`.
- Client installation and revival:
  `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`.
- LLPs 0110, 0126 B4 and 0127 B5 supply the indexed and close paths,
  including `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`
  and `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`.

## Invariants

Each designated slot has exactly one occurrence. Every Blob input
belongs to one authored leaf and every binary definition installs
before lookup. The input model can discharge only its own value
dependencies, never assign a result slot. Full indexed observation
has the authored values and done flags under the stated premises.

## Model

Prose-only composition. No new finite model or reachability claim.
Sharing, multiple Blob leaves in the return, other producer shapes,
out-of-range storage, other profiles or transports, abnormal
execution, full-grammar convergence and general renderer observations
remain outside this source explanation.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight mixed-blobs` checks sixteen deliveries. Early grant and wrong bytes violate `YieldLeaves`. These are R-129 observations.

Seal the exact commit archive, scoped pinned React source and static LLP
reference and pairing logs with the verified predecessor manifest
(SHA256SUMS digest
`a873073f7bad6bedc205cf3b2d845cc722615e9d6db8236f4387901770120cab`).
No runtime, wire, boundary or model probes.
