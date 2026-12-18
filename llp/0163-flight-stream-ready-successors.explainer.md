# Flight object stream with one waiting head and ready successors

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node server, Writable output and production client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0101](0101-flight-ordered-completion.explainer.md) B2 describes the
object-stream prefix for one model item that can wait, followed by one
direct item and C. This LLP explains the proposed extension to any finite number of
successors after the waiting item. Each successor must be ready at its
own parse, and each string in it is well-formed (Unicode scalar values
only). The stream closes normally.

The source explanation addresses the tail proviso of
[LLP 0094](0094-flight-ordered-terminal.explainer.md) and the
tail-clearing premise of [LLP 0093](0093-flight-wire.explainer.md) B11
for this class only. It then applies the certificate of
[LLP 0102](0102-ordered-sequence-composition.explainer.md) through the
mapping of [LLP 0103](0103-flight-sequence-bridge.explainer.md) B2.

This is a source explanation at `f732f2ad70f3334c7631b4cf7da413b0471521ea`
for the `NODE_PROD` bundles of the webpack Node server and client
(`Source scripts/rollup/bundles.js:462@f732f2ad70f3`,
`Source scripts/rollup/bundles.js:504@f732f2ad70f3`). Those bundles set
`__DEV__` to false (`Source scripts/rollup/build.js:438@f732f2ad70f3`).
B7 adds a separate source explanation for the `NODE_DEV` bundles and the
subclass `OSR-D`. B8 adds finite production evidence for three exact
authors. It does not change the scope of either source explanation.

### The class `OSR`

Fix one authored ordinary object ReadableStream that is not a byte
stream. Its producer reads succeed and give the items `v1, ..., vn`
with `n >= 1`, then done. The class has these premises:

1. **One head.** Exactly one item `vh` is the head. The head is the
   LLP 0101 first item: a plain record with its own fresh Blob and a
   nested fresh Uint8Array. Its Blob is the only dependency in the
   stream that can make a parse wait.
2. **Ready items.** Each other item is ready. A ready item is one of:
   - a direct item: a well-formed Unicode string (empty included) or a
     Uint8Array, as in LLP 0101;
   - a ready model: a fresh tree of plain records and dense arrays
     that visits no object twice. Its leaves are null, Booleans,
     finite numbers, well-formed Unicode strings and fresh Uint8Arrays.

   A well-formed string holds only Unicode scalar values, so it has no
   lone surrogate. This holds for direct strings, for string leaves and
   for record keys.
3. **No other roles.** A ready model holds no Blob, Promise, stream,
   iterator, element, lazy value, Map, Set, Date, FormData, server or
   client reference or symbol. No authored value is shared between two
   items, or between an item and the head.
4. **Shared LLP 0101 premises.** Stable native inputs, no other reader,
   no mutation by callbacks, no import rows, no external arguments and
   no debug dependency. The Blob reads succeed.

Ready items can be before or after the head. The items after the head
are its successors. Their number is any finite `m >= 0`.

A second item that can wait is excluded by premise 1. This LLP does
not examine that case, failures, abort, cancellation or abnormal
input.

## Behaviour

### B1: The producer queues each item before the next read

Prose-only. The pump queues the start row `R` before it returns the
handle reference. For each successful read, it emits the item
synchronously and then asks for the next read. At done it queues `C`.
So in the regular queue the item rows are in read order, and `C`
follows the last item row.

A direct item is a `T` or `o` row at the handle ID. A ready model
queues each long-text pair and each nested binary pair before its own
model row. The head queues its nested binary pair before its row. Its
Blob is a separate task. That task queues its part definitions and
then its input model row after the reader is done. So the Blob input
row follows the head row. It can be before, between or after any
successor rows, and it can be after `C`.

These are the only order facts used. This LLP does not claim that each
position of the Blob input row among the successor rows and `C` is
reachable. B4 explains the proposed behavior at every position admitted by B1.
B8 supplies the checked bound. The every-position claim remains open.

### B2: Delivery keeps the queue order

Prose-only. The regular queue drains prefixes in order. Each atomic
pair is written as a unit. A false write keeps the remaining suffix
for the drain. These are the admitted FIFO cuts of LLP 0101. LLP 0100
framing preserves the occurrence order under each in-order partition
of the word. So the client dispatches the occurrences of the handle in
ordinal order, followed by `C`. Each definition is installed before the
row that refers to it. An empty direct item completes at the next
nonempty input, as in LLP 0101. A zero-length view definition in a
model completes at the next nonempty input. B1 queues the nonempty own
model row after it in the same synchronous emit, so the definition
completes no later than that row.

### B3: A ready model initializes at once

Prose-only. Each reference in a ready model names a text or binary
definition. That definition was installed as an initialized chunk
before the model row was dispatched (B2), and it stays initialized.
So the parse of a ready model registers no wait, at dispatch or at any
later time. Its chunk becomes INITIALIZED in the same synchronous step.
A direct item has no parse.

### B4: The tail names the owed effects in order

Prose-only. Let `e` be the number of items enqueued and `d` the number
of items dispatched. Between controller steps one of these holds:

- **Nothing owed.** `e = d`. The tail is null, or it is the head chunk
  and that chunk is INITIALIZED. Close has run exactly when `C` has been
  dispatched.
- **Owed suffix.** `e = h - 1 < d`. The head chunk `c0` is BLOCKED. The
  chunks `c1, ..., ck` of the dispatched ready models after the head are
  PENDING. The listener list of `ci` is its own enqueue, then one enqueue
  for each direct item dispatched after `ci` and before `c(i+1)`, then
  the resolve callback of `c(i+1)` if `i < k`. If `C` was dispatched, the
  list of `ck` ends with close, the tail is null and `d = n`. If not,
  the tail is `ck`.

So with an owed suffix, a non-null tail names the last chunk of the
chain. A clear of the tail happens only in two places. One is close,
after which no item of this handle is dispatched. The other is the
resolve callback of the last chunk. That callback initializes the
chunk in the same synchronous step, and B3 makes the chunk
INITIALIZED. Its enqueue runs before control returns. So no dispatch
sees a null tail while an effect is owed.

### B5: Enqueues follow the item ordinals, then close

Prose-only. Each enqueue appends the next item, so the enqueued values
are `v1, ..., ve` in order. When the head wakes, the controller runs
the whole chain in ordinal order before control returns. Close runs
after the enqueue of `vn`. A full reader drain observes `v1, ..., vn`
and then done (LLP 0094 B1). This is the proposed drain observation for dispatch orders obeying B1 and B2. If in such an order the wake comes before the first
successor, between two successors or after `C`, the same argument
applies. This is not a claim that each of these orders is reachable
(B1).

### B6: The ordinal certificate and its service

Prose-only. Ordinals `1..n` own the items and `n + 1` owns `C`. A ready
model or a direct item gets its readiness grant when its row is
dispatched and decoded. The head gets its grant when its LLP 0100
writer closure commits, including its Blob input. `C` gets its grant at
dispatch. Each value comes from the LLP 0100 normal form, not from a
drained run. Fresh allocations stay distinct, and the class has no
aliases between items. The proposed correspondence would use LLP 0103 B2 to map each
enqueue to the next owner and close to `n + 1`, then apply the LLP
0102 certificate to compare prefixes and completed observations.

Drain needs the LLP 0103 B4 service premises: successful producer and
Blob reads, Writable drain service, full in-order delivery of the word,
and reader demand through done. Under those premises the word is
complete before EOF, so the head wakes and close runs. EOF is not
close and adds no effect (LLP 0094 B3).

### B7: Development `OSR-D` enqueues in ordinal order, then closes

Prose-only. `OSR-D` is the subclass of `OSR` in which each successor
is a direct item. Ready items before the head can be direct items or
ready models. The stream closes normally and the reader drains it
through done under the B6 service premises.

The profile is the `NODE_DEV` webpack Node server and client of the
unpatched pinned source. That build sets `__DEV__` and `__PROFILE__`
to true, so the profiler timer is on. The pinned source enables the
component performance track, and `enableFlightLedgers` follows
`__EXPERIMENTAL__`. The output is main only, with no debug channel.
The client keeps its default, console replay off.

The host and warning premises are those of
[LLP 0113](0113-flight-ordinary-development.explainer.md) B1, except
its profile. B7 does not inherit the LLP 0113 B1 premise that
profiling and ledgers are off. It replaces that premise with two
others. For profiling, any Promise of the enclosing request obeys the
null lookup premise of
[LLP 0114](0114-flight-ordinary-profiling.explainer.md) B1. `OSR-D`
itself has no Promise and reaches neither lookup. For ledgers, the
request has no authored ledger use, as defined in
[LLP 0148](0148-flight-iterator-long-text-return.explainer.md) B2. So
no admitted row carries an authored ledger tag. From LLP 0113 B4, B7
uses only the order rule and the reader with console replay off. It
does not use the LLP 0113 B4 statement that no `D` entry targets an
ordinary task. In `OSR-D`, a timing `D` row targets the Blob task.

The proposed development extension would transfer B1, B2 and B3 and
show the client enqueuing `v1, ..., vn` in ordinal order before close,
with a full drain observing those values followed by done. The Model
section lists the bounded properties.

This is a source explanation for the whole class. LLP 0101 B2 and its
development harness runs are a separate instance: the head first, one
direct successor, then C. The source explanation does not use that runtime
evidence, and that evidence does not prove the class. B7 does not
change the all-order coverage outcome. B7 does not cover a ready model after the
head, console replay, a debug channel or split output.

### B8: A bounded production reader preserves the delivery, readiness and completion roles

TLA tree/l4/flight-wire/FlightObjectStream.tla#Delivery
TLA tree/l4/flight-wire/FlightObjectStream.tla#Ready
TLA tree/l4/flight-wire/FlightObjectStream.tla#Ordered
TLA tree/l4/flight-wire/FlightObjectStream.tla#Completes

Use three fixed ordinary object ReadableStream authors. The first two
give a head record with one native Blob and one nested positive-length
Uint8Array, then either a nonempty direct text or a positive-length
direct Uint8Array, then normal C. The Blob has one positive-length
part. The control gives just the same nonempty direct text, then C.
The text includes a multibyte scalar and LF. The views and Blob part
include delimiter bytes. None of these items is an ordinary task
result. The fresh binary definitions supply the head view and Blob
part but do not own stream effects. The direct successors and C
obtain their own grants on dispatch even while the head waits. Those
grants cannot bypass the head in controller effects. In the control,
the text owns ordinal 1 and C owns ordinal 2.

The pinned production correspondence uses the public Node server and
client and the default native reader, with neither parser nor
controller instrumentation. A reader with a pending request observes
no item before the head is ready, then sees the item ordinals in order.
The final read yields done with undefined. Late demand drains retained
values and done after transport EOF. Live demand also demonstrates
that C closes before EOF when its predecessor obligations are met.

<a id="b9"></a>
### B9: Keep zero through twenty selected successors behind a waiting head

TLA tree/l4/flight-wire/TraceWaitingHead.tla#WaitOrder

At bd1b10d8245d capture a production object stream whose first
item contains a two-byte Blob and whose remaining items hold
successive one-based ordinals. Use 0, 1, 2, 3, 7 or 20 successors.
Match all bytes. The close row precedes the Blob bytes and outline.
Issue enough reads for all items and done, either at root grant or
after the chosen last prefix. With reads issued at grant, sample
before C, after C, after the binary and one byte short of the
outline. No read answers until that last newline. Check head bytes
and type, each value against its read index, terminal and reread.
The same first-successor corruption fails at counts 1 and 20.
Deleting successors generally could alter both publication and
future service. No arbitrary-count reduction follows.

## Boundary contract

1. The producer premises are those of B1. The owner of an item is its
   ordinal on the handle, not a row ID, outline address or value.
2. Delivery is the admitted FIFO cuts of B2 on one complete word.
   Unrelated rows can interleave. They do not act on this controller.
3. Readiness of a successor is a property at its parse (B3). The
   head's readiness comes from LLP 0100 and LLP 0101.
4. The effects are the actual controller enqueue and close calls. Wire
   receipt, listener registration, the closed latch and EOF are not
   effects.
5. The observation is the completed decode: the enqueued values in
   order, then done. It is not the set of reachable dispatch orders and
   not the time of each effect.

## Sources

- OBSERVED B9, `Source packages/react-server/src/ReactFlightServer.js:4496@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-client/src/ReactFlightClient.js:3980@bd1b10d8245d`.

- The pump queues `R`, then each item before the next read, then `C`
  (lines 1912–1944 of
  `Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`).
  An item is emitted by
  `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`
  through
  `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`.
  A string or Uint8Array is a direct row there. Other values take
  `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`,
  which walks the value and then queues the model row
  (`Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`).
- Long text and nested binary values queue their pairs before the model
  row returns
  (`Source packages/react-server/src/ReactFlightServer.js:5265@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`).
  A Blob starts a separate task that pings after its reader is done
  (`Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`).
  The regular queue drains in order
  (`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
- A text or binary definition at a fresh ID is installed as an
  initialized chunk
  (`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`).
  A lookup of an initialized chunk returns its value at once
  (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
- A model row at the handle ID reaches `enqueueModel`
  (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`),
  and `C` reaches close
  (`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
  The controller is in
  `Source packages/react-client/src/ReactFlightClient.js:3980@f732f2ad70f3`.
  A direct item enqueues at once only with no tail
  (`Source packages/react-client/src/ReactFlightClient.js:3996@f732f2ad70f3`).
  A model with no tail is parsed at once
  (`Source packages/react-client/src/ReactFlightClient.js:4014@f732f2ad70f3`).
  A model behind a tail takes the tail and registers a clear-then-resolve
  callback on the old tail
  (`Source packages/react-client/src/ReactFlightClient.js:4026@f732f2ad70f3`).
  Close sets the latch and runs at once or behind the tail
  (`Source packages/react-client/src/ReactFlightClient.js:4044@f732f2ad70f3`).
- In production, `then` runs the callback at once on an initialized
  chunk and appends it on a pending or blocked chunk
  (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:366@f732f2ad70f3`).
  The development wrapper makes the callbacks asynchronous
  (`Source packages/react-client/src/ReactFlightClient.js:344@f732f2ad70f3`).
  That branch is not in the pinned production bundle.
- Resolving a pending chunk with listeners initializes it and wakes the
  listeners that it captured before the parse
  (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`).
  A blocked chunk wakes when its last dependency resolves
  (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
  The wake calls the listeners in list order
  (`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
- Development profile (B7). The `NODE_DEV` bundles
  (`Source scripts/rollup/bundles.js:462@f732f2ad70f3`,
  `Source scripts/rollup/bundles.js:504@f732f2ad70f3`) set `__DEV__`
  and `__PROFILE__` to true
  (`Source scripts/rollup/build.js:438@f732f2ad70f3`,
  `Source scripts/rollup/build.js:439@f732f2ad70f3`). The flags are at
  `Source packages/shared/ReactFeatureFlags.js:236@f732f2ad70f3`,
  `Source packages/shared/ReactFeatureFlags.js:242@f732f2ad70f3` and
  `Source packages/shared/ReactFeatureFlags.js:99@f732f2ad70f3`.
  Console replay is off by default
  (`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:118@f732f2ad70f3`).
  The two async-sequence lookups are reached only from the thenable
  paths
  (`Source packages/react-server/src/ReactFlightServer.js:1707@f732f2ad70f3`,
  the forwarder call at line 1848, not the value store at line 1849),
  the lazy wakeable wrapper, the component render and
  aborted or halted tasks. `OSR-D` has no thenable, lazy value or
  component, and its request does not abort.
- Development Blob timing (B7). A ping marks the Blob task timed
  (`Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`).
  The retry emits the end time before it emits the model
  (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7544@f732f2ad70f3`).
  With no debug destination, the time is one inline regular `D` row at
  the task ID, with no new ID
  (`Source packages/react-server/src/ReactFlightServer.js:7498@f732f2ad70f3`).
- Development client (B7). `then` wraps each callback in a native
  Promise reaction. It registers the reaction first, then calls or
  appends the wrapper
  (`Source packages/react-client/src/ReactFlightClient.js:344@f732f2ad70f3`).
  A `D` row on a pending chunk attaches a debug chunk and initializes it
  at once
  (`Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1117@f732f2ad70f3`).
  A model row at an ID first adds stream debug information
  (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3699@f732f2ad70f3`).
  A fulfilled reference copies debug information
  (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
  A blocked chunk initializes and wakes its listeners in the same step
  (`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
  The first `R` row at its ID makes a new initialized handle chunk and
  attaches debug information to it inline, with no listener
  (`Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`,
  lines 3915–3921).
  The `C` row decrements the development pending count before close
  (`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).

## Invariants

B1–B7 remain prose arguments. The B8 checks are:

- INV-OBJECT-STREAM-DELIVERY TLA tree/l4/flight-wire/FlightObjectStream.tla#Delivery
- INV-OBJECT-STREAM-READY TLA tree/l4/flight-wire/FlightObjectStream.tla#Ready
- INV-OBJECT-STREAM-PREFIX TLA tree/l4/flight-wire/FlightObjectStream.tla#Ordered

## Model

### Producer and delivery

B1 follows the LLP 0101 producer induction with more items. Each
successful read runs one synchronous emit, which queues all pairs of
that item and then its row. Only then does the pump ask for another
read. So item rows keep read order. The head's Blob task pings only
after its reader is done. It then queues its part pairs and its input
row. That is after the head row, because the head row was queued in
the same synchronous emit that started the Blob task. Nothing orders
the Blob task against later reads of the stream, so B1 states only
this one constraint. B2 then follows from LLP 0101 and LLP 0100.

### Controller induction

The state of the controller is the tail, the closed latch and the
listener lists of the chain. Take the state between dispatches and
between wakes. The client runs each dispatch and each wake to the end
before it dispatches the next row. No other code acts on these chunks.
The head chunk and each `ci` are internal: no ID names them, so no
other model registers on them. At start nothing is owed and the tail is
null.

| Step | Precondition | Effect | Result |
| --- | --- | --- | --- |
| Ready item, null tail | Nothing owed | Direct item enqueues. Ready model parses, is INITIALIZED (B3) and enqueues | Nothing owed |
| Head, null tail | Nothing owed, `d = h - 1` | Parse. The Blob input row follows the head row (B1, B2), so the parse is BLOCKED. Register its own enqueue and take the tail | Owed suffix with `k = 0` |
| Ready item, tail is INITIALIZED head | Nothing owed | Direct: `then` calls the enqueue at once. Model: new pending `c`, its own enqueue, tail `c`; `then` on the head runs the callback at once, which clears the tail and resolves `c`; `c` is INITIALIZED (B3) and wakes its enqueue | Nothing owed, null tail for a model |
| `C`, nothing owed | `d = n` | Latch. Close at once, or through `then` on the INITIALIZED head; tail null | Nothing owed, closed |
| Direct item, owed suffix, not closed | Tail `ck` | Append the enqueue to the list of `ck` | Owed suffix, same `k` |
| Ready model, owed suffix, not closed | Tail `ck` | New pending `c(k+1)` with its own enqueue, tail `c(k+1)`, resolve callback appended to `ck` | Owed suffix, `k + 1` |
| `C`, owed suffix | Tail `ck`, `d = n` | Latch, tail null, close appended to `ck` | Owed suffix, closed |
| Head wake | Owed suffix | Run the list of `c0`, see below | Nothing owed |
| Other rows and EOF | Any | No controller action | Same |

The head is the only item that is dispatched with a BLOCKED result,
and it is dispatched once, so the owed suffix always starts at `h`.

**Head wake.** The head chunk changes from BLOCKED to INITIALIZED when
its Blob dependency resolves. The wake runs the list of `c0` in order:
the enqueue of `vh`, the enqueues of its direct items, then the
resolve callback of `c1` if `k >= 1`. That callback clears the tail
only if the tail is still `c1`, which is true exactly when `k = 1` and
`C` has not been dispatched. It then resolves `c1`. The pending `c1`
has listeners, so it is initialized at once. B3 makes it INITIALIZED.
Its captured list then runs in the same way. The resolve callback is
the last entry of each list except the last one, because the tail moved
to the new chunk when that callback was appended. So the nested wake
runs after the enqueues that precede it, and the cascade enqueues
`vh, ..., vd` in ordinal order. The list of `ck` ends with close if
`C` was dispatched. After the cascade, nothing is owed. The tail is the
INITIALIZED head if `k = 0` and not closed, and null otherwise.

These cases motivate the B4 invariant. The every-word extension
remains open beyond the finite evidence in B8.
For the proposed B5 extension, the preservation obligations are that
each enqueue appends `v(e+1)` and close runs only with `e = d = n`.

### Relation to the committed provisos

LLP 0094 restricts its stream correspondence to schedules where a last
queued model that clears the tail before it initializes either
completes without another wait or finishes before the next dispatch on
the handle. In `OSR` the only such model is a ready successor. B3 makes
it complete without a wait inside the clearing step. This is the clearing case used to argue for the proviso under B1 and B2. The general transfer would use LLP 0094 B1 and the dependency-rank argument of LLP 0093 B11.

With two items that can wait, the second could clear the tail and then
stay BLOCKED. A later item or `C` would then take the fast path before
it. Premise 1 excludes that case.

### Reachability and completed decode

The proposed extension targets every dispatch order satisfying B1 and
B2, with the same decoded observation of `v1, ..., vn` in ordinal order
followed by done. The candidate reasoning allows more orders than the
producer may reach because the host controls the Blob ping relative to
later stream reads. B8 checks only its three fixed authors.

### Development source explanation for `OSR-D`

<a id="development-proof-for-osr-d"></a>

**Server rows.** The pump and the walks are the production ones. The
stream task is never pinged, so it emits no time. The development
checks of LLP 0113 B1 apply to each record of an item. The debug
outline branches need a component, or an element, lazy value or
array with a `_debugInfo` field. An `OSR` item has none of these. Any
warning of LLP 0113 B2 uses fresh IDs on main and is not an occurrence
of the handle. B7 uses LLP 0113 B4 only for order: debug priority
keeps the relative order of the regular rows. The items have no
Promise, so the two lookups of LLP 0114 B1 do not run for them. With
no authored ledger use, the ledger steps are those of LLP 0148 B2, and
no admitted row carries an authored ledger tag. Units and storage frames reserve no ID. Completion
returns before it queues a row, because only the ledger data and total
cases and the ledger APIs create declarations.

The Blob task adds one row. Its ping sets `timed`.
Its retry then queues one regular `D` row at the Blob ID, with a
scalar time, before it emits the Blob input. So the `D` row follows the
head row and precedes the Blob part pairs and the Blob input row. It
is not a handle occurrence, and neither is the time origin row of
LLP 0114 B2. The proposed development transfer treats these as
unrelated rows when applying B1 and B2.
This is the unpatched pinned source. The repository's local feature
patch turns the performance track off. With that patch,
`emitTimingChunk` returns early and the `D` row is absent. The source explanation
below holds with and without the `D` row. This LLP does not state
which existing pin build includes the patch, and it does not use that
build or a release build as evidence. A release build is a separate
profile.

**Handle rows.** The `R` row is the first row at its fresh ID, and it
precedes every reference to the handle (B1, B2). So its dispatch makes
the controller and a new INITIALIZED handle chunk. In development it
then attaches stream debug information to that chunk, inline and
synchronously. The chunk is neither PENDING nor BLOCKED, so this step
registers no `then` and adds no listener. No `D` row targets the handle, so the chunk has no debug chunk and gets no wait.
The `C` row dispatch first decrements the development pending-chunk
count, then calls close. Neither step enqueues, adds a listener or
changes the tail, so neither changes the controller order.

**Debug attachment.** The `D` row reaches a Blob chunk that the head
parse made PENDING. It attaches a fresh debug chunk and initializes it
at once to a scalar record. It does not resolve the Blob chunk or run
its listeners. When the Blob input row arrives, `resolveModel` first
adds stream debug information. If I/O has started, this registers a
`then` on the PENDING Blob chunk after the head's reference. Its
callback only adds debug information to the Blob value. The Blob
chunk's initialization then sees an INITIALIZED debug chunk and adds
no wait. Fulfilling the head's reference copies debug information to
the head chunk. Each of these steps is synchronous. None of them calls
the controller, adds a listener to the head chunk or changes the tail.
The head and the item chunks have no ID, so no `D` row and no stream
debug step reaches them. A model row at the handle ID can add debug
information to the stream value or its chunk, synchronously.

**Ready models.** A ready model before the head parses on the
null-tail fast path. Its references name INITIALIZED text and binary
definitions. Its chunk has no debug chunk, so its initialization adds
no wait. It is INITIALIZED in the same step and is enqueued at once,
as in production.

**Controller.** In development, `then` on a chunk makes a fresh native
Promise `W` and registers the real callback as a reaction on `W`. Only
then does it read the status. On an INITIALIZED chunk it calls the
wrapper at once. On a BLOCKED chunk it appends the wrapper to the
listener list. A call of the wrapper resolves `W` with the chunk value
and queues one reaction job. That job runs the real callback. The
value is the head record: a client-built plain record with no callable
`then`. So no extra thenable job precedes the reaction job.

Before the head, the tail is null, and each ready item is enqueued
synchronously. At the head row, the parse is BLOCKED (B1, B2). The
controller registers the head enqueue through `then` and makes the
head chunk the tail. Each later direct item sees the head as the tail
and calls `then` on the head. No later item is a model, so the tail
stays the head until `C`. Close clears the tail and calls `then` on
the head. `C` is the last occurrence of the handle, so no row sees the
null tail.

So each effect after the head is a wrapper on the head chunk, in
dispatch order, which is ordinal order (B2). The wake of the head is
synchronous. It calls the wrappers that were appended before it, in
list order, and so queues their jobs in that order. A wrapper
registered after the wake is called at once, and its job goes after
all earlier jobs. The native job queue is FIFO. So the jobs run as the
head enqueue, the enqueues of the direct successors in ordinal order,
then close. A dispatch between two jobs only adds a later job. Other
jobs that run in between, such as the Blob debug callback, do not call
the controller. With the ready items before the head, the enqueues are
`v1, ..., vn`, and close runs last.

This differs from the production cascade of B4. A ready model after
the head would add a resolve callback that runs as a job. That job can
clear the tail before the job of the model's own enqueue. A dispatch
between these two jobs would then take the null-tail fast path. `OSR-D`
excludes that case.

### Finite production correspondence for B8

The model publishes fixed row roles independently of receiving them.
The head view and referring model are published as a block. The Blob
part and input model are a second block, permitted before the
successor, between the successor and C, or after C. Receipt advances
one abstract piece at a time in FIFO order. The two pieces of a row
stand for the prefix before its final byte and the final byte itself,
not two actual bytes. Interior prefix cuts leave all modeled roles
unchanged. A delivery crossing several row boundaries projects to
successive receipt steps with no intervening reader actions. B2 is
the framing premise for that projection. The model does not prove the
parser's behavior on arbitrary byte words or model Writable capacity.

The owed list is the blocked head and its direct/close listeners.
There is no chained model successor in this scope. Its wake commits
the list in order in the same abstract dispatch step. The independent
readiness predicate compares each grant with the complete rows.
The prefix predicate compares controller effects with the consecutive
granted ordinals and reader results with the controller prefix. The
reader can demand at any cut after the root, with at most one
outstanding read. The completion property assumes fair progress of
publication, delivery, EOF and demand/service. EOF cannot satisfy a
grant or create a controller effect. `Completes` requires both EOF
and the done read, and allows either to occur first. The control
witness reaches done before EOF by reading after text and C and
before taking the enabled end step.

The public check classifies unmodified server bytes by their handle
and definition destinations and checks native read settlement at
each delivery cut. Whole-row and byte-by-byte replay are samples,
not the basis of the exhaustive claim. Values, constructors and
distinct object/view allocations are checked outside TLA. Backing
buffer identity and offset are not compared. Conformance projects
the captured word, receipt cursor, issued demand, settled read
ordinals and EOF into the TLA state. It does not observe the internal
grant or owed list. It checks a finite trace, not fairness.

## Rulings

Earlier assumptions, R-087 and R-088 are unchanged, and the pin and its fidelity
model are unchanged. the surplus-read and late-pipe failures each remain one exact counted FAIL.
All-order coverage is closed with no qualified pass, and its coverage requirement is
not met. No cutoff and no proof reuse. This LLP does not lift the class to
a final tree under decoded convergence.

## Verification and completion

At bd1b10d8245d, `pnpm flight waiting-head` checks 60 schedules. An early grant, wrong successor at either size and missing terminal violate `WaitOrder`. These are R-129 observations.

Run `pnpm check llp-refs` and `pnpm check pairing` on the exact
snapshot. B8 is registered in the shared model and mutant discovery
through its config and mutant list. With the lock-matched local tools
and matching artifacts for the checkout's React revision, run:

```sh
pnpm --config.verify-deps-before-run=false --offline run check --only FlightObjectStream --jobs 4 --workers 1
pnpm --config.verify-deps-before-run=false --offline exec everystate -workers 1 tree/l4/flight-wire/FlightObjectStream.tla
pnpm flight object-stream-witnesses -- <new-report-directory>
pnpm flight object-stream-delivery --mode production -- <pinned-.react-directory>
```

The recorded production captures use React `f732f2ad70f3`. To
reproduce the historical replay at `526f396d`, use that revision's
artifacts and its original entry point:
`NODE_ENV=production pnpm exec node scripts/check-flight-object-stream-delivery.mjs "$artifacts"`.

Everystate 0.4.7 exhausts the three profiles with 1,270 generated and
644 distinct states. Five mutants detect Blob publication before the
head, dispatch of partial rows, bypass of the waiting head, omission
of owed close, and loss of terminal reader service. The witness
checker reaches the three Blob placements, a partial view with live
demand, retention through EOF before demand, and control done before
EOF. These are model reachability checks. Separately, the production
probe captured each of the three Blob placements for each head
profile at both Writable capacities, plus the two control captures.
All 56 reader traces conformed, and the trace claiming first-read
settlement on a partial Blob input was rejected.

B8 adds no evidence for empty views or text, arbitrary payload sizes,
multiple Blob parts, ready models, a head at a later ordinal, more
successors, byte streams, BYOB, or other build profiles. It does not
establish a justified bound, qualify an all-order coverage pass or lift to decoded convergence.

Remaining obligations include a second item that can wait (a
retargeted tail), heads other than the LLP 0101 first item, successors
with other roles, shared values or strings that are not well-formed,
development profiles outside B7 (a ready model after the head, console
replay, a debug channel or split output), byte streams, async
iterators with the same items, and failing, aborted or cancelled
streams.
