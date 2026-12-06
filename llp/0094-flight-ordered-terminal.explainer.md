# Flight object-stream and iterator terminals

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node client and server (Q18)
**Date:** 2026-12-06

## Intent and status

An independent supplement to [LLP 0093 B11](0093-flight-wire.explainer.md#b11-committed-paths-and-object-stream-prefixes-refine-a-fixed-acyclic-graph).
It separates wire receipt, value readiness, stream publication, and consumer
observation. It proves a conditional decoder correspondence for successful
item models plus either successful producer completion or one ordinary
application rejection of the producer. A rejected item *model* is a different
case, not a producer terminal.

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

## Sources

At the Q18 pin, `serializeReadableStream` writes the object-stream start and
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

## Invariants

- INV-TERMINALPREFIX TLA tree/l4/flight-wire/FlightOrderedTerminal.tla#StreamPrefix
- INV-ITERATORSLOTS TLA tree/l4/flight-wire/FlightOrderedTerminal.tla#IteratorSlots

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
at most one pending call. The model checks the schedule indexed by settled
reads, not by when caller callbacks happen to run. Iterator observations
are indexed by call, including two extra calls in the finite model. Compare
completing schedules on the same word with the same observation projection.
Success gives all item values and the terminal under a complete drain
without cancellation. Rejection does not imply identical consumed stream
length or identical iterator error frontier across different call schedules.
For any given schedule the result follows the rules above.

### Inductive correspondence

| Concrete step | Abstract action and preserved fact |
| --- | --- |
| Partial byte, metadata, allocation and private path work | Stutter on the designated handle. Complete item or terminal dispatch increments its occurrence count. Target arrival can establish `Ready`; the B11 value argument fixes what each certificate supplies. |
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
about dependency arrival. The model overapproximates readiness independently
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

## Rulings

No changes to Q1–Q54, including Q48, or to open Q55 and the final-tree
clause. The two configs use constants for two versus three items and
immediate versus independently delayed iterator return readiness. Both
fully explore their finite states without an explorer budget.
Conformance does not reorder rows, fabricate bytes, or measure React
render/reveal history.

## Verification and completion

Run the standalone checker with an explicit TLC jar and a fresh ignored
report directory. The script uses only this module and its two configs.
It also checks sensitivity to skipping a predecessor, premature stop,
premature return, EOF acting as close, item retention on stream error,
and rejection of future unreserved iterator calls.

```sh
pnpm exec sh scripts/check-flight-ordered-terminal.sh "$tlc_jar" "$report_dir"
NODE_ENV=development pnpm exec node harness/flight-ordered-terminal.mjs pin
NODE_ENV=production pnpm exec node harness/flight-ordered-terminal.mjs pin
NODE_ENV=development pnpm exec node harness/flight-ordered-terminal.mjs release
NODE_ENV=production pnpm exec node harness/flight-ordered-terminal.mjs release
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

Remaining obligations include lifting the tail proviso or specifying its
exact legal producer schedules, source-to-wire placement beyond these
per-handle premises, rejected item/dependency models, active cancellation
and request abort, incomplete/partial transport, multi-shot readers,
BYOB, and general Q18 decoded-graph convergence. This does not discharge
any public final-tree obligation.
