# Flight stream and iterator terminals

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node client and server (Node webpack)

## Intent and status

This independent supplement to [LLP 0093 B11](0093-flight-wire.explainer.md#b11-committed-paths-and-object-stream-prefixes-refine-a-fixed-acyclic-graph)
separates wire receipt, value readiness, stream publication and consumer
observation. The proposed decoder correspondence covers successful item
models with either successful producer completion or one ordinary
application rejection of the producer. A rejected item *model* is a different
case, not a producer terminal. The byte-stream argument is separate and
does not depend on successful object model initialization.

Checked credit is limited to the cited
model configurations and rulings. Broader claims remain open.

## Behaviour

### B1: A stream publishes a prefix, then applies its own terminal

TLA tree/l4/flight-wire/FlightOrderedTerminal.tla#StreamPrefix

An object stream enqueues item ordinals in order. A stop or producer error
may be received before the last enqueue. The controller latches receipt
before the terminal effect. A successful close drains queued items before
returning done. Error preserves already fulfilled reads, rejects a pending
read, and discards still-queued items. The fulfilled reads form a prefix,
but its length at rejection can depend on the reader schedule.

### B2: Iterator promises belong to indexed calls

TLA tree/l4/flight-wire/FlightOrderedTerminal.tla#IteratorSlots

For a single-shot iterator, number calls to `next()` in invocation order.
Item slot `i` returns that item's value with `done: false`. The first success
terminal slot returns `done: true` and its decoded result, possibly
`undefined`. Later slots return done with an undefined value. A producer
error rejects the first terminal slot and all later slots already reserved
at error receipt. Calls beyond that frontier return done with undefined,
even though awaiting an earlier call can still reveal the error.

Slot assignment is not promise settlement order. A later independent item,
a terminal rejection, or an extra done result may settle before an earlier
blocked item. The successful return slot has its own value dependencies.
Serially awaiting each call projects the ordered prefix and terminal, while
concurrent callers must retain call indices. Observe `done` and the value
read, not result-wrapper identity or whether an undefined `value` is an own
property.

### B3: Complete transport end is not sequence close

TLA tree/l4/flight-wire/FlightOrderedTerminal.tla#OnlyLocalTerminal
TLA tree/l4/flight-wire/FlightOrderedTerminal.tla#EndIsSilent

A normal Node end follows delivery of all response bytes. A local terminal
can occur while the response is still live, and queued consumption or lazy
iterator initialization can continue after end. Under the complete-input
premise, end does not publish an item or create or replace a sequence
terminal. A missing dependency at EOF does not satisfy that premise.
`OnlyLocalTerminal` is an invariant on ended states and `EndIsSilent` is
a step-safety check. Neither asserts that end or any effect eventually occurs.

### B4: Local discard does not signal upstream cancellation

TLA tree/l4/flight-wire/FlightOrderedTerminal.tla#DiscardIsFinal

The object-stream reader may cancel after the successful close effect
with unread items still queued. Cancellation discards those items locally
and later reads give done. After a stream error there is likewise no further
item delivery, but reads reject. The client stream constructor supplies no
underlying cancel hook. The decoded iterator exposes neither `return` nor
`throw`; there is no corresponding modeled iterator cancellation. Server
request abort, cancellation while effects remain outstanding, and transport
failure are outside this claim.

### B5: A byte stream publishes a byte prefix, not a row prefix

TLA tree/l4/flight-wire/FlightByteStream.tla#BytePrefix

For a finite, unmodified byte-stream response, partitioning the wire
into owned Node buffers preserves the byte word per handle. The parser
can publish part of a payload before its length-delimited row completes.
Neither the producer's enqueue lengths nor the decoder's enqueue
lengths are part of the R-089 comparison. Success with a complete drain
returns the whole word in order. A producer error preserves only the
already fulfilled prefix and rejects reads rather than draining the
unread suffix. The length of that prefix is schedule-dependent.

### B6: BYOB reads from a byte queue, not a queue of records

TLA tree/l4/flight-wire/FlightByteStream.tla#QueueFill

A decoded byte stream accepts a BYOB reader. For a valid fresh
`Uint8Array` view, the native controller fills from the oldest available
bytes, subject to the view capacity and requested minimum. A read can
split one enqueue or combine several. A read made after successful
close and drain returns an empty view with `done: true`. A byte-valued
*object* stream instead keeps its item boundaries and does not accept a
BYOB reader. This is the distinction in [R-089](0094-flight-ordered-terminal.explainer.md#r-089).

<a id="b7"></a>
### B7: Compare byte prefixes, BYOB offsets and local discard

TLA tree/l4/flight-wire/TraceJointDrains.tla#ByteReads

Use the [LLP 0126 B16](0126-flight-iterator-producer.explainer.md#b16)
production captures. The two source windows omit sentinels and
supply 1, 2, 3 then 4, 5. Deliver b fragments of lengths 1, 2, 1, 1
on isolated transferable buffers. Read immediately after root or
after EOF, with a default reader or fresh two-byte views at offset
two. Issue the terminal BYOB read after the local terminal row.
Early readers receive all five bytes before done or digest
`byte-digest`. At EOF the success queue gives the same bytes, with
BYOB reads of lengths 2, 2, 1. The failed queue retains no unread
bytes. Also cancel after the first successful default fragment on
the post-EOF path. A subsequent read returns done.

These measurements exclude pooled backing stores and BYOB requests
already pending at close. For object and iterator terminals see
[LLP 0163 B9](0163-flight-stream-ready-successors.explainer.md#b9)
and [LLP 0110 B7](0110-flight-iterator-service.explainer.md#b7).

## Sources

- OBSERVED B7, `Source packages/react-client/src/ReactFlightClient.js:3980@bd1b10d8245d`.

At the Node webpack pin, `serializeReadableStream` writes the object-stream start and
queues a stop after the last producer read. Its read-error branch reports the
stream task as errored. `serializeAsyncIterable` (server lines 1993–2100)
selects the single-shot start tag when the iterable is its own iterator,
outlines a non-undefined final value and references it from the stop, and
reports a rejected producer step as a stream-task error. Regular rows flush
before error rows. These facts give the per-handle start, ordered item
occurrences and one terminal, not a general placement theorem for outlined
models.
`Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`
`Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`
`Source packages/react-server/src/ReactFlightServer.js:8001@f732f2ad70f3`

The client's `startReadableStream` registers an enqueue listener before
successor listeners on its blocked chunk. The wake loop calls registered
listeners in order. At client lines 4044–4071, the stop and error handlers
set the same closed latch and then act immediately or attach to the tail.
`stopStream` (4234–4255) hands the payload to that controller and supplies
undefined for an empty stop payload. An E dispatch resolves a mode-specific
Error with the server digest and calls `triggerErrorOnChunk`, which sends
it to the initialized stream controller (client lines 4371–4398 and
865–880).
`Source packages/react-client/src/ReactFlightClient.js:3980@f732f2ad70f3`
`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`
`Source packages/react-client/src/ReactFlightClient.js:4259@f732f2ad70f3`

In `startAsyncIterable` (client lines 4096–4231), the write index advances
once per item. Each call consumes its read index and returns the existing
chunk or reserves one. Stop fills the result slot and any reserved extras;
error rejects from the write index to the end of the buffer, first creating
the terminal slot if needed. A later call at the closed buffer boundary
returns initialized done. The iterator constructor at 4082–4094 exposes no
cancel method. The iterator-result helpers at 988–1011 wrap the payload with
the done flag using normal model initialization, not an extra await on all
preceding iterator results.
`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`

The webpack Node data callback dispatches byte fragments and the end callback
takes the separate response-close path. In the default non-partial mode it
reports a global end error for unresolved chunks. Already latched sequence
controllers ignore a second terminal, and the synthetic per-item and
per-result chunks are not independent wire IDs in that sweep.
`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`

The producer tests BYOB capability, then uses a default reader. It emits
`r` for a byte stream and writes each successful nonempty byte chunk as
a length-prefixed `b` payload, using the view's byte offset and length.
`r` initializes a native stream with `type: 'bytes'`. On a previously
initialized stream ID, `resolveBuffer` calls `enqueueValue`. This
grammar supplies no model chunks to the handle, so the blocked-model
tail is always absent. C and E therefore apply the local controller
effect directly. The object alternative uses `R` and model items.
`Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`
`Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`
`Source packages/react-client/src/ReactFlightClient.js:6069@f732f2ad70f3`
`Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`

The Node binding calls the byte parser. At each input boundary the
parser retains the ID, tag, remaining length and ordinary row buffer.
For `b`, it instead enqueues the nonempty payload suffix already
present and subtracts that length *before* enqueue can detach its
buffer. A completing slice with later input in the same buffer is
copied before enqueue so the rest of the callback can still parse.
`Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
The native BYOB queue-fill, close and error steps are specified by
`Docs Streams#readablebytestreamcontrollerfillpullintodescriptorfromqueue`,
`Docs Streams#readablebytestreamcontrollerclose`, and
`Docs Streams#readablebytestreamcontrollererror`.

## Invariants

- INV-TERMINALPREFIX TLA tree/l4/flight-wire/FlightOrderedTerminal.tla#StreamPrefix
- INV-ITERATORSLOTS TLA tree/l4/flight-wire/FlightOrderedTerminal.tla#IteratorSlots
- INV-BYTEPREFIX TLA tree/l4/flight-wire/FlightByteStream.tla#BytePrefix

## Model

Fix one finite, valid producer word on the default single-channel webpack
Node binding, with one designated handle. Begin after start and root demand.
Ignore inert diagnostics and unrelated rows except when they supply a
dependency or keep the transport open. Buffer input can be split or joined
without changing the order of dispatched occurrences. Item and return
models use B11's successful acyclic value slice, with fixed literals and
paths and no getters or consumer mutation. A readiness certificate means
that the local parse has all required target rows and successful values
available for initialization, not that the payload was already published.
Precompute each item's normal value and successful result by B11's DAG
induction, comparing retained sites, not cross-response pointers. Error
observations use the decoded producer error and digest, not equivalence of
dev and prod diagnostics.

An execution interleaves row receipt, dependency availability, controller
effects, calls and observed call settlements. Ordinary stream reads have
at most one pending call. The finite stream projection stops issuing read calls at the first
observed terminal (done or rejection). Subsequent done or rejection
is a source-level consequence of the native stream state, not another
bounded stream-model call. The model indexes settlements, not when
caller callbacks run. Iterator observations
are indexed by call, including two extra calls in the finite model. Compare
completing schedules on the same word with the same observation projection.
Success gives all item values and the terminal under a complete drain
without cancellation. Rejection does not imply identical consumed stream
length or identical iterator error frontier across different call schedules.
The proposed source correspondence would apply those rules to a given schedule.

### Inductive correspondence

| Concrete step | Abstract action and preserved fact |
| --- | --- |
| Partial byte input (object-stream and iterator rows only), metadata, allocation and private path work | Stutter on the designated handle. Complete item or terminal dispatch increments its occurrence count. Target arrival can establish `Ready`; the B11 value argument fixes what each certificate supplies. |
| Stream model immediate initialization or blocked wakeup | `Enqueue` applies the next effect, not necessarily at receipt. Behind a blocked chunk, previously registered enqueue callbacks run before later closes/errors and successor initialization. |
| C or E dispatch for object stream | `Receive` latches the terminal occurrence. `Stop` is the controller effect, immediate if there is no outstanding tail, otherwise after the prior enqueues. |
| Object-stream read and local cancellation | Enqueue delivers directly to a waiting read or extends the native queue. A call drains its earliest entry; if empty, the read waits unless the stream is effective-closed or errored. Error clears the native queue and preserves previous settlements. Cancellation is allowed here only after the close effect, so it cannot race a later Flight effect. |
| Iterator call and item dispatch | `Call` reserves the next ordinal. Dispatch claims its own index, never a later one. A retained or blocked result is not counted as observed until the call's model settles. A concrete call that settles right away can take both `Call` and `Settle`. |
| Iterator C or E dispatch | `Receive` fixes the terminal ordinal and, for E, the rejection frontier. `Settle` of the result still requires its own successful value readiness for C. Each extra done slot on C, or each rejection in the E range, settles without a value dependency. |
| Node end | `End` after complete receipt and all required target input. Closed latches have been set even when an effect or observation is still pending. Later initialization has all the input it needs. |

For the object stream, restrict the correspondence to schedules where a
last queued model that clears `previousBlockedChunk` before initializing
either completes without another wait or finishes before any further
same-handle item or terminal dispatch. One forward-blocked item followed
by already-ready successors suffices. This proviso is about that specific
tail-clearing transition (client lines 4034–4041), not a FIFO assumption
about dependency arrival. Acyclicity alone is insufficient: after the
last queued callback clears the pointer, its own acyclic dependencies
can still block initialization, and a later dispatch would see no
predecessor. The required completion is the model's successful
initialization and enqueue, not just its callback starting.
LLP 0093 B11 uses this same dispatch premise for the object-stream
source correspondence and the concrete enqueue/close induction.
The abstract effect-order proof and the acyclic value induction are
unchanged. The model overapproximates readiness independently
of receipt and does not certify the tail representation for arbitrary
multi-stage waits.

The empty prefix and unassigned iterator slots satisfy the relation at
start. For the stream step, earlier effects are either finished or
represented by listeners ahead of the new effect. Under the tail proviso,
no dispatch can bypass a pending effect. The listener order and fixed
payload extend the publication prefix by exactly one; the terminal leaves
it unchanged and changes only the queue's drain/error policy. The pending
read, when there is one, has no earlier queued item, so enqueue or stop
settles that read with exactly the next event. A native error or modeled
cancel cannot consume a later item. For an iterator step, the buffer prefix
below the write index contains exactly the assigned slots, and the reserved
suffix, if any, corresponds to outstanding calls. Inserting an item
or terminal never changes an earlier assigned slot. At E the boundary is
the larger of the terminal ordinal and the largest reserved index.
Each successful initialization or rejection therefore preserves the
indexed relation independently of earlier settlements. EOF preserves both
relations because the sweep neither supplies model input nor overrides a
latched controller. A synchronous callback can realize several transitions.

With finite acyclic input and all enabled demanded work serviced, the next
outstanding object-stream effect can finish after its finite value
predecessors. Each demanded iterator slot can similarly finish after its
own predecessors. This is a progress argument under servicing, not a
fairness guarantee or a bounded TLC liveness result.

### Byte partition and observation induction

Fix the ordinary authored producer's successful byte reads and its one
local terminal. The server's byte branch emits the bytes of those reads
in order. Consider one byte row with payload start `p` and length `n`.
When in its payload state after publishing `j` bytes, the remaining
length is `n - j`, and the published contribution is precisely
`[p, p + j)`. Header processing publishes nothing. The next fragment
publishes exactly the next nonempty range, ending at the earlier of
the input boundary and the payload end. It never takes a byte from the
next row. At a partial boundary the decreased length is persisted. At
completion it resets the row state before parsing the following bytes,
so embedded delimiters in the payload do not affect framing. Independent
input storage, and the copy when parsing must continue in the same
buffer, allow the controller to take ownership without affecting this
induction. These cases explain the proposed preservation of the concatenated publication word across partitions. The comparison excludes publication times and uses the grammar in which a terminal follows its bytes.

For one reader with at most one pending call, the fulfilled bytes
followed by the remaining queue form the published prefix, where a
pending BYOB descriptor's uncommitted bytes count as the head of that
queue. A default read removes the oldest queue entry. A BYOB read
copies from the head, advancing or removing each entry as needed. With
a byte-sized element the aligned-byte bound is just the capacity.
Below the minimum the descriptor remains pending. At a serviced fill
the returned view contains exactly the oldest available bytes up to
capacity. Thus transport and producer boundaries need not match read
boundaries. Even with the same view sizes, different arrival schedules
can give different lengths to individual live reads. At error the
native error path discards pending descriptor and queue contents
without changing any fulfilled bytes. At successful close, queued bytes
remain drainable. Compare completing drains with minimums that can be
met, issuing terminal BYOB reads after close, and take the first
terminal as the end of the finite projection. This does not show that
a BYOB read already pending at close will settle, nor does it cover
wider typed arrays, a close with an unmet minimum, buffer identity,
cancellation, or aliased transport storage.

Both successful close and producer error must be possible from the
empty byte prefix, with no request, terminal or result. The initial
state check rejects both omission of the error path and admission
of an extra starting state with a reader already waiting.

The byte configs erase headers, test all partitions within the
configured rows, and serialize fills when a pending request can meet its
minimum. Only a call can install a descriptor. Receipt of a fragment or
terminal cannot also issue or settle a read. A control makes a two-byte
fragment create demand on an idle reader. It preserves the state counts
in both profiles but removes the idle continuation for that cut.

The profiles project pending descriptor bytes into the queue, abstract
the native transfer mechanics, and model successful close without a
pending BYOB call. An error may discard an unsatisfied pending read.
The finite model checks value and fill safety, not EOF or read liveness.

The main byte profile uses payload `<<1, 2, 3, 4>>`, row ends 2 and 4,
and capacities 1 and 3. Alt uses `<<5, 4, 3, 2, 1, 0>>`, row ends 1,
4 and 6, and capacities 2 and 5. Both use minimums of 1 or the full
capacity. In alt, deliver the first two rows before calling with
capacity 5 and minimum 1. The ensuing fill crosses the row boundary
and consumes four bytes, exercising both the prefix and fill checks.

## Rulings

The two object profiles use constants for two versus three items and
immediate versus independently delayed iterator return readiness. Both
fully explore their finite states without an explorer budget. The
separate byte profiles change word length, byte values, row
boundaries and read capacities. The parser induction explains the proposed transfer beyond those instances. The byte configs establish only the recorded profiles.
Conformance does not reorder rows, fabricate bytes, or measure React
render/reveal history.

## Verification and completion

At bd1b10d8245d, `pnpm flight joint-drains` checks 180 schedules. A missing byte, reversed BYOB lengths and false done violate `ByteReads`. These are R-129 observations.

Run the standalone checker with a fresh ignored report directory. The
ordered terminal main profile uses two items with the successful
iterator return initially ready. Alt uses three items and requires a
separate readiness step for the return. Both allow a stream or iterator
and a successful or failed terminal. In alt, receive all rows and mark
every required slot ready before applying the stream terminal. This
enables `End` with no local close. Applying an error with published but
unread items then exercises the discard guard.

The standalone checker tests sensitivity to skipping a predecessor, premature stop,
premature return, EOF acting as close, item retention on stream error,
and rejection of future unreserved iterator calls.

The model checker runs main and alt and terminal controls in
`tree/l4/flight-wire/ordered-terminal.mutants.mjs`. Two make the EOF
close and error retention controls unconditional in alt. They violate
`EndIsSilent` and `DiscardIsFinal`. Another ends before every needed
terminal is ready and violates `OnlyLocalTerminal`.

The initial states must cover all four pairs of handle kind and
terminal. Each starts with no demand, receipt, publication or
settlement. Only a successful iterator in the immediate profile
starts with its return ready. The controls remove iterator error,
grant the delayed return at startup and admit a preexisting call.

The transport check admits the next occurrence, each outstanding
readiness certificate and end at exactly the complete input cut. EOF
can change only the end flag. Receipt, readiness, calls, cancellation,
publication, stop and each indexed settlement remain independently
schedulable. Enqueue and stop can still fulfill a waiting stream read.
Controls insert a call on receipt and settle a second iterator slot
with the first. Removing the terminal occurrence, the
delayed result certificate or the end action fails the check.

The stream check distinguishes a waiting read from a settled terminal
read. With a waiting read, an enqueue must deliver the next item and an
effective stop must settle the read with the selected terminal. A read
after a producer error must likewise reject. The available actions include
the terminal read after the last item, cancellation after close, each
ready enqueue in order and the stop after the final enqueue. The controls
remove those reads or cancellation and suppress immediate settlement.

The iterator check fixes the rejection frontier on the receiving step and
preserves it on later calls. Its result table is independent of the
settlement action. Rejecting every extra call used to keep the same
1,050 and 3,664 distinct states while changing the observed result.
Separate controls alter that result, omit reserved rejections, drop
extra calls and prevent an eligible extra slot from settling. At each
state every called, received and ready slot can settle separately. This
checks availability without requiring fairness.

Run the current standalone model checker from the current repository checkout:

```sh
pnpm flight ordered-terminal -- "$report_dir"
```

The historical run used `9e739783` with React `f732f2ad70f3`.
The current terminal and byte-stream harnesses read `react.sha` and
verify both build stamps and the React source checkout. Replays at
`bd1b10d8245d` and on 19.3.1 passed in development and production.
The source line references above retain their original revision.

```sh
NODE_ENV=development pnpm exec node harness/flight/flight-ordered-terminal.mjs pin
NODE_ENV=production pnpm exec node harness/flight/flight-ordered-terminal.mjs pin
```

Run the public release replay with the locked 19.3.1 packages:

```sh
NODE_ENV=development pnpm exec node harness/flight/flight-ordered-terminal.mjs release
NODE_ENV=production pnpm exec node harness/flight/flight-ordered-terminal.mjs release
```

The harness uses the public Node producer and decoder with empty manifests
and an unmodified byte stream. IPC only releases authored producer steps.
A separate root promise holds EOF until the client observes each tested
close or rejection in the before-EOF cases. The cases cover two distinct
items, successful draining after EOF, a non-undefined iterator return,
pending extra calls on both terminal kinds, an error before a terminal slot
is reserved, local cancellation of a queued item, and stream rejection with
both consumed and unread items. Each report records bundle hashes. The delayed readiness and
tail scheduling argument is source/model evidence, not claimed as runtime
coverage from these naturally ordered fixtures.

For byte-stream verification, run the separate model checker from the
current repository checkout:

```sh
pnpm flight byte-stream -- "$byte_report_dir"
```

```sh
NODE_ENV=development pnpm exec node harness/flight/flight-byte-stream.mjs pin
NODE_ENV=production pnpm exec node harness/flight/flight-byte-stream.mjs pin
```

Use the locked 19.3.1 packages for the public byte-stream replay:

```sh
NODE_ENV=development pnpm exec node harness/flight/flight-byte-stream.mjs release
NODE_ENV=production pnpm exec node harness/flight/flight-byte-stream.mjs release
```

The byte harness captures only ordinary server API output, then replays
it unchanged in joined, payload-split, or single-byte Node writes. The
pin-only staged case observes a two-byte BYOB result with the remaining
row bytes withheld, then a five-byte result spanning the rest of that
row and the next. Both targets check a full drain, BYOB reads crossing
authored enqueue boundaries, post-close done, rejection of a pending minimum-fill read before EOF,
and a byte-valued object-stream control. The release reports
are public contract checks, not evidence that it dispatches partial
rows. The standalone model driver rejects dropping a partial fragment
and artificially limiting a BYOB fill to the head enqueue.
The model checker runs main and alt and the controls in
`tree/l4/flight-wire/byte-stream.mutants.mjs`. In alt one control fills only
the requested minimum when more bytes are available and violates
`QueueFill`. The fill check derives the bound from the pending view
and the queue, independently of the decoder's available-byte calculation.
Returning the entire queue past capacity formerly passed with the same
212 and 436 distinct states. The controls also remove exact-minimum
service, omit full-view calls or drop terminal results.
At each offset the transport check compares the available fragment ends
with every later byte up to and including the next row end. It rejects
a decoder restricted to whole rows or one stepping across a row end.
It also checks that the terminal and end remain available at the
specified cuts. Neither availability test forces a reader to finish.
The head-enqueue control needs two source changes, so it
runs only in the standalone driver.

Remaining obligations include lifting the tail proviso or specifying its
exact legal producer schedules, source-to-wire placement beyond these
per-handle premises, rejected item/dependency models, active cancellation
and request abort, incomplete/partial transport, multi-shot readers,
BYOB cases outside the bounded byte-view scope above, and general Node webpack
decoded-graph convergence. This does not discharge
any public final-tree obligation.

<!-- Ruling records -->

## R-089

INTENDED byte-stream slicing. `ReactFlightServer.js:1878–1881`
explicitly distinguishes byte streams, which may split or merge chunks,
from object streams carrying Uint8Arrays. Observe concatenated bytes,
BYOB support and terminal outcome, not byte-stream enqueue boundaries.
The [error and field projection replay](0093-flight-wire.explainer.md#error-and-field-projection-replay) sends one four-byte
enqueue and receives two BYOB reads without losing or reordering bytes.
Object-stream item order and boundaries remain observable.
