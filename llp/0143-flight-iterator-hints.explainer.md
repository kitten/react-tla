# Resource hints beside a successful Flight iterator

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

Describe a candidate source composition at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Take the synchronous hint
site of [LLP 0142](0142-flight-ordinary-hints.explainer.md) and put it
beside one successful single-shot async iterator of
[LLP 0126](0126-flight-iterator-producer.explainer.md), whose yields
are text. Each yield is a regular header and content pair. B2 describes
that the base input without hints is an LLP 0126 certificate. B3–B7
derive the hint path, framing of hint rows beside text pairs, queue
order and priority, word erasure and close from the flush cut of
[LLP 0135](0135-flight-flush-cut.explainer.md) and the sampled
capacity of [LLP 0137](0137-flight-sampled-capacity.explainer.md).
B8 refines the flush to the hint and regular loops with pairs at
bounded sizes.

The result has two parts. The decoded observation, including the
iterator observation of LLP 0126 B4, is the base input's observation
in the proposed correspondence. The second, certified observation
would match client hint dispatches to LLP 0142 B2’s list, once each
in order. The proposed priority correspondence puts hints before
stream start under the
accepting-writable or LLP 0142 byte premises. R-109 records the
checked configurations. The broader all-order coverage transfer remains open.

## Behaviour

### B1: Fix the family

Prose-only. Use the resource profile of LLP 0126 B1: production,
profiling off, no authored ledger use (the Flight ledger flag is on in
the pinned build, [LLP 0148](0148-flight-iterator-long-text-return.explainer.md) B2), no debug destination, no tee, no
temporary references, one writable passed to `pipe`, Node byte-mode
transport with UTF-8 string decoding, and the public Node client on
the same retained main response. Load one copy of the `react-dom`
package under the `react-server` condition and one Flight server
binding, as in LLP 0142 B1.

The authored root is a plain record `R = {h: E, sequence: g}` with
exactly these two own fields, in this order.

- `E` and its component `S` are as in LLP 0142 B1. `S` makes a finite
  program `c1..cm` of public hint calls with fixed arguments, and
  admission D of LLP 0142 B1 holds for the emitted models.
- `g` is a fresh native async generator as in LLP 0126 B1, with that
  LLP's freshness, stability, demand and service premises. Its yields
  are a finite list `t[1], …, t[n]` of Unicode scalar strings, with
  `n ≥ 0`. A string can be empty, and it can have any length. Its
  return value is `undefined`. Its body makes no `react-dom` call and
  calls no Flight API.

Call `R0 = {h: null, sequence: g}`, with the same yields and return,
the **base input**. Call `R1 = {sequence: g}` the **LLP 0126 input**.
LLP 0126 certifies `R1`. B2 relates `R0` to `R1`. `R` itself is
outside LLP 0126 B1, which excludes hints. B6 reduces it to `R0`.

The consumer program of the client is fixed before any schedule, as
in [LLP 0134](0134-flight-producer-word-certificate.explainer.md) B1.
In particular its demand does not depend on host hint effects (B9).

### B2: The base input is an LLP 0126 certificate

Prose-only. Compare the run of `R0` with the run of `R1` under the
same external outcomes. They differ only at field `h`:

1. Root task 0 walks the own fields of the root in order. The walk of
   key `h` adds 1 to the row-size counter
   (`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`)
   and sets the task model to `null`. The value `null` returns `null`
   at once (`Source packages/react-server/src/ReactFlightServer.js:4760@f732f2ad70f3`).
   It reserves no ID, queues no row, adds no dedupe entry and does not
   change the key path or the implicit slot.
2. The row-size counter is read only at element and lazy visits
   (`Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`,
   line 4894). The rest of the root walk visits `g`, which is neither.
   A yield is emitted inside a stream-task frame that saves the
   counter and restores it in a `finally` block
   (`Source packages/react-server/src/ReactFlightServer.js:7885@f732f2ad70f3`,
   line 7889).
3. At key `sequence` the walk sets the task model to `g`
   (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`)
   and takes the async-iterable branch
   (`Source packages/react-server/src/ReactFlightServer.js:5185@f732f2ad70f3`).
   The key path is still `null`, so `renderAsyncFragment` calls the
   iterator method and `serializeAsyncIterable`
   (`Source packages/react-server/src/ReactFlightServer.js:2735@f732f2ad70f3`).
   The stream task copies the model, key path and implicit slot of the
   root task
   (`Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`),
   which are the same as in the run of `R1`.

So both runs reserve the same IDs, run the same generator steps and
queue the same regular rows in the same order. The only difference is
the root model row, which has the extra first member `"h":null`. The
LLP 0126 B3 framing and accounting count no field of the root model,
so they are unchanged. On the client the root model is parsed by
`reviveModel`, which returns `null` unchanged and reads no chunk
(`Source packages/react-client/src/ReactFlightClient.js:6527@f732f2ad70f3`).

In this family the LLP 0126 B2 word has a simple form. Let `s` be the
stream ID, here 1. The start row `s:x` is queued inside the root walk
(`Source packages/react-server/src/ReactFlightServer.js:2030@f732f2ad70f3`).
The root model row follows when the walk completes. Each yield
reaction emits the yield directly
(`Source packages/react-server/src/ReactFlightServer.js:7574@f732f2ad70f3`)
as one text pair: the header `s:T<len>,` and the text as the content
(`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`).
`<len>` is the UTF-8 byte count in hex. The pair is pushed in one
call behind the atomic sentinel
(`Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`).
The done reaction queues `s:C`. Call this list of `n + 3` regular
entries the **base word** `W0`. Its push order is fixed by the author
(LLP 0126 B2). It does not depend on flushes, delivery or demand.

So the decoded observation of `R0` is the LLP 0126 B4 observation of
`R1`, with the root record extended by a first own field `h` that is
`null`. The iterator observation, its slots and its demand rules are
unchanged.

### B3: The hint site does not change the walk

Prose-only. Compare the run of `R` with the run of `R0` under the same
external outcomes. LLP 0142 B3 items 1–4 apply without change, because
they read only the root walk up to the end of field `h` and the hint
path. `S` runs inline at field `h`, before the walk reaches field
`sequence`. It reserves no ID and queues no regular row. After `E`
the key path and the implicit slot are restored (LLP 0142 B3 item 3).
So the walk of `sequence` starts in the same state as in the run of
`R0`, and the generator method and its first `next` call run after
`S` has returned.

The hint path touches neither `nextChunkId` nor `pendingChunks`
(LLP 0142 B3 item 4). `emitHint` calls `enqueueFlush`, which first
calls `closeTeeIfComplete`. That returns at once without a tee
(`Source packages/react-server/src/ReactFlightServer.js:1014@f732f2ad70f3`,
line 1020). `enqueueFlush` schedules at most one flush and pings no
task (`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`,
lines 8327–8339).
The generator outcomes do not depend on flushes (LLP 0126 B1). The
scheduled flush shares the `flushScheduled` flag with the later yield
reactions. A reaction that finds the flag set schedules nothing, and
the scheduled flush, which clears the flag before it writes, then
writes that reaction's rows too. So the only effect of the hints on
the regular rows is on flush boundaries and host write results.

**Pending task.** `emitHint` queues a row only while
`hasPendingTask` holds
(`Source packages/react-server/src/ReactFlightServer.js:2145@f732f2ad70f3`),
that is while the abortable set is not empty
(`Source packages/react-server/src/ReactFlightServer.js:1125@f732f2ad70f3`).
That is a test of the set, not of the root task. During the root
render the root task is in the set (LLP 0142 B2). So every fresh call
queues exactly one hint row, and the hint queue receives exactly
`Hcert` of LLP 0142 B2. In this family the stream task stays in the
set until the done reaction. So a call after the root task, while the
stream is open, would also queue a row. No such call is in the family.
[LLP 0144](0144-flight-generator-hints.explainer.md) adds the calls
that the generator makes before it first suspends, and B10 lists the
rest.

### B4: Framing beside text pairs

TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#PairAtomic

A hint row is a single chunk in the hint queue. A text pair is one
entry of the regular loop. The loop writes the header and then the
content and samples once, after the content
(`Source packages/react-server/src/ReactFlightServer.js:8154@f732f2ad70f3`,
lines 8164–8172, LLP 0135 B4). The hint loop runs only before the regular loop of a
flush. So no hint byte is ever submitted between a header and its
content. The submitted bytes are a sequence of whole rows. This is the
case that the comment of `queueAtomicPair` names: without the pair, a
hint row could fall between header and content, and the client would
frame its bytes as text.

The client reads a `T` header and then exactly `<len>` bytes as the
row (`Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`,
line 6259,
`Source packages/react-client/src/ReactFlightClient.js:6272@f732f2ad70f3`).
Text bytes, which can hold `0x0A` or `:H`, are never read as row
boundaries. At the end of a text row the string decoder is flushed
(`Source packages/react-client/src/ReactFlightClient.js:5997@f732f2ad70f3`)
and the row state is reset
(`Source packages/react-client/src/ReactFlightClient.js:6311@f732f2ad70f3`).
So every hint row starts with an empty row state and an empty decoder.
The hint row then has the framing of LLP 0142 B4: its ID is 0, its tag
ends at its only newline, it is dispatched and, under admission D, it
reads and writes no chunk.

An empty yield has a header and an empty content chunk. The empty
chunk writes nothing (LLP 0137 B1). The client completes the empty row
at the next byte that it parses, in the same slice or in the next
nonempty slice, without consuming that byte (LLP 0126 B3, LLP 0100,
B6). That byte can be the first byte of a hint row. The empty row then
completes before the hint row is parsed. The done row `s:C` comes
later, so a next byte always exists. B6 shows how this moves the
completion point when the hint bytes are erased.

### B5: Queue order and priority

TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#HintsFirst

The hint site runs at field `h`, before the walk reaches `sequence`.
No flush runs inside the root render (B8). So when the start row, the
first regular row, is queued, all of `Hcert` is in the hint queue and
no flush has submitted any of it. The hint queue is one FIFO. By
LLP 0135 B2 and B3 each hint row is submitted once, in push order.

The edge from the hint queue to the regular queue is not invariant
(LLP 0135 B5). Each of the two premises of LLP 0142 B5 removes the cut:

- **Accepting writable.** No in-loop write returns `false`.
- **Byte bound.** No row of `Hcert` is direct, and its rows hold at
  most 4095 UTF-8 bytes together. The import loop is empty in the
  family. So the hint rows are the first entries of the first flush
  that has any of them, and by the LLP 0137 B3 corollary each samples
  `true` for every sequence of host results. Pairs are only in the
  regular loop, so they do not change this.

Under either premise, the client dispatches every hint before it
reads the start row. So every dispatch precedes the installation of
the stream handle, every iterator slot and every value that a reader
can observe. With neither premise a hint row can follow a regular
row, including an empty text row (B4). It is still dispatched before
EOF (B7).

### B6: Word erasure and the decoded observation

TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#Erasure
TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#RegularFifo
TLA tree/l4/flight-wire/FlightHintResplit.tla#ResplitPartition
TLA tree/l4/flight-wire/FlightHintResplit.tla#ResplitSameLog
TLA tree/l4/flight-wire/FlightHintResplit.tla#ResplitMinimal
TLA tree/l4/flight-wire/FlightHintResplit.tla#RowsOnce

Take a completed run of `R`. Its accepted bytes are the submitted
entries of all its flushes, in order (LLP 0135 B3). By B4 they are a
sequence of whole rows, and each hint row is a whole row with no ID.
Remove the hint rows. The rest is `w0`. The projection uses the four
premises of LLP 0142 B6:

1. **Counters.** The hint path does not read or write `nextChunkId`
   or `pendingChunks` (B3). So the regular rows have the IDs and
   length fields of the run of `R0`.
2. **Scheduler.** The hints add at most one scheduled flush and no
   task (B3). The regular push order is the base word `W0`, which does
   not depend on flushes (B2).
3. **Close.** The close test counts no hint row and closes only with
   every queue empty (LLP 0135 B3). So EOF follows every row (B7).
4. **Transport.** Under the healthy writable premises of LLP 0135,
   the regular queue reaches the reader in its push order, each row
   once, and each pair adjacent (LLP 0135 B3 and B4).

The proposed erasure compares `w0` with `W0` of the base run `R0`,
including one dispatch per row in order before normal EOF. LLP 0126
B3 describes the base framing cases used by the proposed comparison.

**Client re-split.** The client parses byte slices, and a slice
boundary can change when a row completes. So deleting the hint bytes
from each slice of the run of `R` is not enough. The client loop runs
while bytes are left in the slice
(`Source packages/react-client/src/ReactFlightClient.js:6206@f732f2ad70f3`).
A newline row completes at its newline, and a length row at its last
body byte (`Source packages/react-client/src/ReactFlightClient.js:6272@f732f2ad70f3`).
A text row with an empty body is the exception. After its comma the
parser waits for a body of 0 bytes, but it tests for it only at the
start of the next loop pass. That pass needs a next byte, in the same
slice or in the next nonempty slice. The row then completes before
that byte is parsed, and the byte stays for the next row
(`Source packages/react-client/src/ReactFlightClient.js:6274@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6312@f732f2ad70f3`).
An empty slice parses nothing. So the completion point of every row
is fixed by the byte sequence, and the slice that holds it is fixed by
the partition:

- a row with a nonempty body or a newline completes at its last byte;
- an empty text row completes at the first byte after its header.

In the run of `R` that next byte can be a hint byte. Take a slice that
ends with an empty text header and a next slice that holds only hint
bytes. The client completes the empty row in the second slice. Delete
the hint bytes, and the second slice is empty. The empty row then
completes only in the next slice that holds a regular byte, possibly
together with the next regular row. A consumer step between the two
slices can see the yield in the run of `R` and not in the slice-wise
deletion. The same happens when the hint bytes follow the header in
the same slice and no regular byte follows them in that slice. The
model shows such a run (B8).

So take the **re-split** of the run of `R`. Number its slices
`1..m`. Start from the slices with the hint bytes deleted. Then, for
each empty text row `E` whose header is followed by a hint byte `x`:
if the slice `k` of `x` has no regular byte after `x`, move the first
byte `b` of the regular row after `E` to the end of slice `k`. Change
nothing else. In this family:

1. **Successor existence.** `E` is a yield, so the done row `s:C`
   follows it in the base word (B2). So the regular row after `E`
   exists. In a completed run every row is accepted and delivered
   (B7), so `b` is in some slice `k2` of the run of `R`. By the choice
   of `k`, every byte between `x` and `b` is a hint byte and `k2 > k`.
2. **Partition.** The bytes between the header of `E` and `b` are hint
   bytes. So moving `b` to the end of slice `k` keeps the order of the
   regular bytes. The re-split slices, in order, concatenate to `w0`.
   Some of them can be empty.
3. **One byte, never a last byte.** `b` is the first byte of a regular
   row. Every regular row has a hex ID and a colon before its tag, so
   `b` is never its last byte. The row after `E` is a different row
   for each `E`, so each move is of a different byte, and each slice
   gets at most one moved byte.
4. **Same completions in each slice.** By B4 every hint row starts
   and ends in the start row state, so the framing of the regular rows
   does not depend on the hint bytes. Take a regular row other than an
   empty text row. Its last byte is never moved, so it completes in
   the same slice in both splits. Take an empty text row `E` with next
   byte `x`. If `x` is regular, it is also the next byte in `w0`, in
   the same slice. If `x` is a hint byte and slice `k` has a regular
   byte after `x`, the first such byte is the next byte in `w0`, in
   slice `k`. Otherwise the moved byte `b` is the next byte in `w0`,
   at the end of slice `k`. In each case `E` completes in slice `k` in
   both. Within slice `k` the regular rows that complete before `x`
   are the same, and after `x` only hint rows complete in the run of
   `R`. So in every slice the client completes the same regular rows,
   in the same order, in both splits. The run of `R` adds only the
   hint rows, each a call of the host dispatcher (LLP 0142 B6).

The source explanation does not assume equal parser states. Between slices the row
state of the client can differ: in the run of `R` it can be inside a
hint row, and in the re-split it can hold the ID digit `b`. Neither
state is visible to the response or the consumer, and item 4 is a
statement about completions only.

**Preserved observations.** The proposed slice relation matches the response chunk table, chunk and slot states, and listener calls and settlements in occurrence order. If established, the fixed consumer program (B1) would read the same state, make the same `next` calls and place demand at the same slice boundaries. The service comparison would then use the initialization, settlement and observation premises of LLP 0126 B4 and LLP 0141 in both runs. The re-split partitions `w0`, the candidate full FIFO word of `R0`. LLP 0126 B3 supplies the occurrence-sequence argument, and B4 supplies the observation target. With demand through `n + 1` and the stated service premises, the target for both runs is a root record with `h = null` and an iterator that yields `t[1], …, t[n]` then returns done with `undefined`.
[LLP 0141](0141-flight-observation-service.explainer.md) derives the
listener step of that service from source. The proposed comparison would preserve inputs for a renderer that reads only the decoded model.

**Not preserved.** The re-split is not the slice-wise deletion of the
hint bytes when a byte moves. It is not a byte slicing that any
writable produced, and no run of `R0` is claimed to deliver it. The
parser row state between slices is not preserved. The decoded
observation is preserved. The host dispatcher calls and their timing
relative to the regular completions are not part of this projection.
They are the second observation (B5, B7, B9).

**Erasure is not replay.** `w0` is a word, not a host write sequence.
This LLP does not claim that a run of `R0` with the same host write
results, or on the same writable, gives the same flushes. In general
no such run exists. The hint rows of the first flush are staged, so
the staged count of every later entry of that flush changes. That
changes which regular entries are write-bearing (LLP 0137 B3), how
many host results the flush takes and where its first `false` can
fall. So it changes which regular rows each flush submits. A text
pair is one entry, so that applies to the whole pair. LLP 0126 B3
certifies its observation for every partition of the full FIFO word,
so the source explanation needs only that `w0` is that word. The model shows a run
in which some regular entry is write-bearing in the flush of `R` and
not in the same flush with the hint rows erased, or the reverse (B8).

### B7: Service and close

TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#SafeClose
TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#Completes

Every hint row is queued during the root render, before the start
row. The stream task keeps one pending unit for its stop until the
done reaction (LLP 0126 B3). So `pendingChunks` is not 0 before `s:C`
is submitted. After the loops of a flush the close test reads
`pendingChunks`, which counts no hint row
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
The close itself also needs the destination
(`Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`).
A `false` sample in any loop clears the destination, so a flush closes
only if no entry sampled `false`. Then every loop ran to the end of
its queue, and every queue is empty.

**Close after a hint stop.** A hint stop clears the destination
(`Source packages/react-server/src/ReactFlightServer.js:8071@f732f2ad70f3`)
and ends only the hint loop. The regular loop still runs and submits
one entry, because the sticky flag is already `false` (LLP 0142 B10).
That entry can be `s:C`. Then `pendingChunks` is 0 at the close test
while hint rows are still queued. The test passes, and the cache
signal of the request is aborted in that flush
(`Source packages/react-server/src/ReactFlightServer.js:8229@f732f2ad70f3`).
But the destination is cleared, so nothing closes. The rest of the
hint rows wait for `drain`. The next flush submits them and then
closes. The model reaches this state (B8). So close follows every hint
row and every regular row. The cache signal abort is not an
observation of this family.

Under the healthy writable premises and the service premises of
LLP 0135 B6, every flush with a nonempty queue submits at least one
entry, and a later `drain` resumes on the same writable. LLP 0126 B3
gives service of the stream. The proposed service transfer requires close, receipt of the accepted
bytes before EOF, and dispatch of the `Hcert` rows. With B5, the proposed correspondence requires dispatch of exactly `Hcert`, once each, in order.

### B8: Loop-level refinement with regular pairs

TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#Refines
TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#RenderAtomic
TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#NoHintStop
TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#StagedBytes
TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#CutShape

This section checks finite regular-pair profiles related to LLP 0142
B10. Transfer to the full B1 family remains open.

**Atomic render.** The first pass is scheduled as a microtask
(`Source packages/react-server/src/ReactFlightServer.js:8286@f732f2ad70f3`).
It runs `performFirstPass`, then `performWork`, then
`performWorkWithRequest`, which retries the root task and then flushes
once (`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7896@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`).
The root task runs `S`, queues the start row and then the root model
row in one synchronous call. No flush, `pipe` or `drain` runs inside
it. The generator reactions are later Promise jobs. Each pushes one
entry outside any flush.

**The flush loop.** As in LLP 0142 B10: each flush starts with staged
count 0, the import loop is empty, and the hint loop and then the
regular loop submit one entry at a time. A single row is one chunk. A
text pair is two chunks with one sample after the content. The header
is a staged chunk of at most 12 bytes. The content is staged, direct
or empty (LLP 0137 B1). Each chunk updates the staged count as in
LLP 0137 B3. The pair is write-bearing if either chunk makes an
in-loop write. Its sample is the conjunction of the flag and the
results of its writes (LLP 0137 B2).

**No hint stop under the byte bound.** The argument of LLP 0142 B10
holds without change. The hint entries come first in their flush, and
the regular entries, pairs included, come after them.

**Projection.** Map the loop machine to `FlightOrdinaryHints` as in
LLP 0142 B10, with a pair as one abstract regular row. The abstract
word is the rows of the finished flushes, with the content chunk of a
pair folded into its header. The abstract read count is the number of
rows read. A stop on a pair is a regular stop on that row. When the
regular queue is not empty, a stop on the last hint gives the same
abstract cut as a regular stop on the first regular entry. So the
hint claim is a separate property.

**Model limits and assumptions.** The limits of LLP 0142 B10 apply.
Also:

- The model fixes the shape of each entry, single or pair, and its
  byte lengths as constants. It does not compute the header from the
  text.
- A pair with two in-loop writes takes one host result, which stands
  for the conjunction of the two results.
- The ghost staged count of the erased flush keeps the flush
  boundaries of the run of `R`. It shows only that the write-bearing
  entries differ. It is not a run of `R0`.
- The flush model has no byte slices. It shows only the server side
  of the B6 case: a flush can end on an empty text pair while a hint
  row is still queued, so the next bytes can be hint bytes only. It
  also reaches the B7 state in which `s:C` is submitted after a hint
  stop while a hint row is still queued. `FlightHintResplit` checks the
  B6 re-split over every slicing at small sizes.

### B9: Host effects and the designated observations

Prose-only. LLP 0142 B8 applies. The decoded observation, the
iterator included, is the proposed observation to preserve (B6). The hint dispatch list is
a certified observation, compared with `Hcert` in the proposed correspondence.
Its order relative to the start row is fixed only under a B5 premise.
The consumer program must not depend on host hint effects. A program
that reads a host effect of a hint, for example a DOM node, to decide
its demand is outside the family. This LLP makes no claim about what a
host does with a dispatch. It does not decide whether INV-WIRE
includes the dispatch list or its timing.

### B10: Open branches

Prose-only. Each of these is outside the family and stays open:

- Every open branch of LLP 0142 B9, including hint strings that begin
  with `$`.
- **Hints while the stream is open.** LLP 0144 covers calls that the
  generator makes before it first suspends. A call after a later
  suspension, from a reaction or from another continuation while the
  stream task is pending stays open. LLP 0144 B6 gives the missing
  premise and what does not depend on it.
- **Other yields and returns.** Model yields, binary yields, Blob
  leaves, a non-undefined return outside the scalars of
  [LLP 0145](0145-flight-iterator-scalar-return.explainer.md),
  repeatable iterables (LLP 0130),
  synchronous iterators (LLPs 0131 and 0132) and byte streams.
- **Unsuccessful outcomes.** Ordinary Rejecting X (LLPs 0136–0140),
  other rejections, abort and cancellation.
- **Other configurations.** Development, profiling, authored ledger
  use, a debug destination and the tee.
- **A consumer that depends on hints.** See B9.

### B11: Check demand at the hint erasure boundary

TLA tree/l4/flight-wire/FlightHintDemand.tla#FrameAgreement
TLA tree/l4/flight-wire/FlightHintDemand.tla#OrdinalResults
TLA tree/l4/flight-wire/FlightHintDemand.tla#OwedProgram

At the bounded profile in the [checked-bound ruling](0143-flight-iterator-hints.explainer.md#checked-bound-ruling-for-llps-01430144),
replay the hinted slices and re-split slices side by side. The two
client projections get the same call at each demand step but compute
its readiness from their own parsed regular rows. An early call waits
for its row. An empty yield becomes ready at its text completion,
and the terminal call and an already requested surplus call become
readable at the payload-free `C`. A late surplus call reads done with
`undefined` without waiting for another row. Normal EOF changes
none of those results. With slice, EOF and next-call service, the
three-call owed program finishes on both sides. The comparison is
of readiness and `{done, value}`, not the raw chunk status, object
identity or listener delivery.

The safety profile checks `FrameAgreement` and `OrdinalResults` with
four 2-unit regular rows (row 3 empty), one 1-unit hint and up to
three ordered calls. Every placement and all 256 cut masks per placement
feed the paired logs. `OwedProgram` additionally owes all three
requests, all slices and EOF under weak fairness. The standalone
`hint-demand` check witnesses terminal and surplus reservations before
`C`, terminal demand still possible after `C`, and first demand still
possible after EOF. The frame check compares completion logs and
re-split bytes within the abstract unit bound. The flush refinement
checks the mapped safety steps, with completion checked separately.

The one-empty-yield profile of B11 also has an independent callback
check in [LLP 0126 B13](0126-flight-iterator-producer.explainer.md#b13-register-and-deliver-callbacks-independently-of-demand).
The model operates on dispatched regular rows. Native conformance
checks the tested hint-first word, not other placements.

<a id="b12"></a>
### B12: Re-split around the hint and empty item

TLA tree/l4/flight-wire/TraceHintOwners.tla#IteratorGrants

Change the [LLP 0142 B11](0142-flight-ordinary-hints.explainer.md#b11)
value to an async generator that yields empty text, yields a
record and returns 42. Use the additional calls of LLP 0144 B8.
Reserve four reads at root. Check the order of the two item
listeners, terminal and surplus listener. The surplus result has
no own value field. Split at each hint newline and at the empty
row's comma. Only the root has answered at the comma. Offer just
the ID digit of the next item. The empty item must answer there.
The URL dispatch order is checked separately from iterator order.

## Boundary contract

**Producer.** The LLP 0126 B1 profile and premises for `g`, the
LLP 0142 B1 premises for `E` and `S`, admission D, and B1 here.

**Transport.** The healthy writable host premises 1–4, the
configuration, no-throw and service premises of the LLP 0135 Boundary
contract. The B5 priority claim also needs the accepting writable or
the byte bound. The B6 projection uses the counter, scheduler, close
and transport premises listed there. It does not use equal host
writes in the runs of `R` and `R0`.

**Client.** Full FIFO delivery to the public Node client, normal EOF,
and the demand and service premises of LLP 0126 B4. The consumer
program is fixed and does not depend on host hint effects. Each
dispatcher method returns normally, does not throw and runs no code of
this response.

**Not covered.** B10.

## Sources

- OBSERVED B12, `Source packages/react-client/src/ReactFlightClient.js:6189@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4760@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`
  walk a root field and read the row size.
- `Source packages/react-server/src/ReactFlightServer.js:5185@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2735@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2030@f732f2ad70f3`
  select and serialize the async iterator.
- `Source packages/react-server/src/ReactFlightServer.js:7885@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7574@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`
  emit a text yield as a pair.
- `Source packages/react-server/src/ReactFlightServer.js:1014@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2145@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1125@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  give the tee check, the pending test and flush scheduling.
- `Source packages/react-server/src/ReactFlightServer.js:8286@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7896@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`
  run the first pass.
- `Source packages/react-server/src/ReactFlightServer.js:8154@f732f2ad70f3`
  writes a pair in the regular loop.
- `Source packages/react-server/src/ReactFlightServer.js:8071@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8229@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`
  give a hint stop, the close test, the cache signal abort and close.
- `Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6272@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5997@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6311@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6527@f732f2ad70f3`
  frame a text row, flush the decoder, reset the row state and revive
  the root model.
- `Source packages/react-client/src/ReactFlightClient.js:6206@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6274@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6312@f732f2ad70f3`
  complete an empty text row at the next parsed byte.

## Invariants

The base input is an LLP 0126 certificate with one extra `null` field.
The proposed correspondence requires completed runs to queue and dispatch exactly `Hcert`, once each
and in order. No hint byte falls inside a text pair. The erasure and re-split obligations are the base word after hint erasure and the same regular completions in each paired slice. The resulting comparison target is the base input’s decoded observation, including the iterator. With
the accepting writable or the byte bound, every hint is dispatched
before the start row. Close follows every row. At the loop level a
pair is never cut, every submitted byte is handed over or staged, and
each flush projects to an abstract flush.

## Model

`FlightIteratorHintsFlush` extends the loop machine of
`FlightOrdinaryHintsFlush` (LLP 0142 B10). The regular queue holds
chunks. A single row is one chunk, and a pair is a header chunk and a
content chunk, pushed in one step. The regular loop takes a pair as one
entry and samples once after it. `NRoot` entries come from the root
render, and the later entries are pushed one at a time outside a
flush. The client reads a header and frames the next chunk as its
content. It records row 0 if that chunk is not the content of the
same pair. The model instantiates `FlightOrdinaryHints` with a pair
as one row and with `Short` replaced by the byte bound. A ghost staged
count follows the same flush with its hint rows erased. All bounds are
constants with their values in the `.cfg` files. This follows the explicit configuration
convention. Explicit configuration binds public contracts, and this model is not one.

The main profile has four calls with one repeat, so three certified
hint rows of 7 bytes together and `View` 8. It has five regular
entries: the start row, the root model row, a text pair with 6 content
bytes, a text pair with empty content and the done row. Host results
are free. The alt profile has an accepting writable, a direct
certified hint row, so no byte bound, and a pair with a direct
content. The zero profile has no calls and no yields. The free profile
has certified hint rows of 5, 4 and 2 bytes, so no byte bound, and
checks every property.

Nine witnesses show a false sample on a pair, a regular entry whose
write-bearing state differs with the hint rows erased, a staged tail,
close, a hint stop, a regular row before a hint row, a hint row right
after an empty text row, a flush that ends on an empty text pair with
a hint row still queued, and `s:C` submitted while a hint row is still
queued. Three controls show that `HintsFirst`
fails without both premises, that a staged prefix of 1 byte breaks
`NoHintStop`, and that `Completes` fails without fairness. Eleven
mutants, one on the alt profile, break one property each. A split
pair breaks `PairAtomic`, a duplicated start row breaks `Erasure`, and
a misframed content breaks `RegularFifo`.

The model omits the content of rows, the generator, the decoder and
the iterator slots, and the dispatcher. The constant `Gap` is 0 in
these profiles. LLP 0144 uses it.

`FlightHintResplit` is the B6 re-split. It places hint rows of `HLen`
bytes between regular rows of `RLen` bytes in every FIFO order, splits
the bytes at every set of cuts, and parses each slice with the client
rule of B6. It checks that the re-split concatenates to the erased
word (`ResplitPartition`), that each slice completes the same regular
rows in the same order (`ResplitSameLog`), that only the first byte of
the row after an empty header moves and only to an earlier slice
(`ResplitMinimal`), and that every regular row completes once
(`RowsOnce`). The tree profile has three regular rows, the first two
empty text rows, and two hint rows, all of 2 bytes. The check script
adds four regular rows with rows 2 and 3 empty, and three 1-byte hint
rows beside 3-byte regular rows with row 1 empty. A witness shows a
moved byte, and the control `NaiveSameLog` shows that deleting the
hint bytes alone changes the completions of some slice. Four mutants
break one property each.

B2–B8 explain the source behavior. Checked credit is limited to
[R-109](0090-flight.explainer.md#r-109), for the hint flush and re-split configurations. The every-size extension remains open. A pass shows only that the finite profiles satisfy
the rules.

## Rulings

the surplus-read and late-pipe failures each remain one exact counted FAIL. All-order coverage remains open with no
qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the
applicable decisions.

## Verification and completion

At bd1b10d8245d, `pnpm flight hint-owners` checks sixteen iterator deliveries. Early empty dispatch, a missed successor and callback reversal violate `IteratorGrants`. These are R-129 observations.

This section owns the shared `iterator-hints` model recipe for the
component and generator hint cases.

1. **Source explanation.** B2–B8 with the cited lines and LLPs 0100, 0126, 0135,
   0137, 0141 and 0142.
2. **Regressions.**

   ```sh
   pnpm flight iterator-hints -- <new report dir>
   ```

   For the `9637fccc` archive, use
   `pnpm exec sh scripts/check-flight-iterator-hints.sh <new report dir>`
   and `pnpm exec sh scripts/check-flight-hint-demand.sh <new report dir>`
   with separate report directories and the archive's locked dependencies.
   In the current tree the latter is `pnpm flight hint-demand -- <new report dir>`.

   For this LLP the iterator-hints script runs main, alt, zero and free, nine
   witnesses and three controls, then the three re-split profiles, a
   witness and a control. `pnpm check` runs main and alt with the
   eleven mutants, and the re-split tree profile with its four
   mutants.
   Run the LLP reference and pairing checks listed in LLP 0142.
   The separate native evidence linked in B11 uses the tested hint-first word.
3. **Gate grading.** Unchanged.

<!-- Ruling records -->

## Checked-bound ruling for LLPs 0143–0144

The evidence below closes four iterator ledger cells at the audited bound only.
There is no cutoff. More rows, hints, byte categories or call sites
can introduce new cuts, completions or outstanding obligations.

### Exact scope

One pinned production webpack Node response, one successful single-shot
handle, with one empty text yield and a payload-free `C`. Exactly two
admitted calls with the second repeating the first key, one actual hint
row, and no other hint execution. Check `Gap = 0, 1, 2` separately
(hint component only, split sites, generator only before first suspension).
Use the healthy writable, FIFO/no-reentry and service premises of
LLP 0143, including a dispatcher that changes no Flight state.
Consumer demand is one fixed, straight-line program of three zero-argument
`next()` calls in order after root acquisition, independent of hint
effects. Any number of calls can be made before or after the yield, `C`
or EOF, subject to that root gate. Fairness owes all three calls, not
just the calls that already happened.

- Flush profile: `NCalls=2, Repeats={2}, NReg=4, NRoot=2, RPair={3},
  Accepting=FALSE, View=8, HBytes={101,201}, HDirect={1}, PBytes={302},
  RBytes={102,202,300,402}, RDirect={}, Prefix=0`. These are normalized
  lengths, not the byte lengths of literal React rows or the Node view.
- Frame profile: `NReg=4, EmptyRows={3}, NHint=1, RLen=2, HLen=1`.
  Check every placement of the hint between regular rows, including
  before the first and after the last, and all 256 cut masks on the
  nine abstract units for each placement. Keeping even the placements
  not produced by the flush profile avoids assuming priority when
  testing the client re-split. The aggregate of identical paired
  frame logs is exact for the demand model because its successors
  read only those logs, not the cut mask. Empty projected frames
  stay in the log.
- Demand profile: same frame constants plus `Want=3, Fault="none"`.
  Ordinals 1, 2 and 3 are the empty item, explicit terminal, and one
  surplus call respectively.

A concrete source interpretation of the bound has a single direct
hint, short staged regular strings with total bytes below the real
4096-byte view, and FIFO partitions cutting only between the following
units. Each regular row has a first ID byte and an indivisible
remainder ending at its last byte. The hint is one indivisible unit.
For a text header with no body, its last byte is the comma.
No claim about other byte partitions or exact byte counts follows
from this check. The finite check does not cover nonempty yields, extra
calls, writers, imports, multiple handles, failures, other hint sites,
relationship of JS object identities, listener scheduling and delivery,
reentrant callbacks or any renderer or decoded convergence claim.

### Pinned-source correspondence

All source below is at `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

- In `ReactFlightServer.js`, registration and the initial producer
  visit run in the root walk. The stream start is pushed at 2030, the
  done branch builds the payloadless `C` at 2044–2063, and the yield
  queues an atomic pair via 6576 and 5602. The admitted hint path
  (2140 and 5848, with LLP 0142 dedupe) does not allocate a regular
  row or count a close unit. The hint loop precedes the regular loop
  in 8001–8210, and the regular loop samples only after submitting
  both chunks of the pair. The model preserves the sticky false
  sample and drain path. Under the stated concrete interpretation,
  the direct hint takes either host result and regular strings make
  no in-loop host write. Use a true result for any extra modeled
  regular write on a normalized view fill. With a false hint sample,
  the regular loop still tries its first available entry and stops
  with sticky false. The final staged tail's result is ignored
  (`ReactServerStreamConfigNode.js` 62–104 and 203–218).
- In `ReactFlightClient.js` 6206–6312 the final byte completes a regular
  row except for an empty text header. The following byte completes that
  row without being consumed. Compressing the permitted units preserves
  those endpoints. If deletion removes a hint-only successor frame,
  the re-split moves a real single ID byte, not the remainder of a
  row. This can complete the empty text without completing the next
  row or changing the byte word. The re-split can be used for the
  hint-free input independently of its own flush boundaries.
- The logical root gate is row 2 (`ReactFlightClient.js` `getRoot` at
  546 and the B2 root parse). A later host turn taking a ready root can
  be represented by delaying the first call. The item at 4106 is
  installed or fills a previously reserved read slot. The close at
  4152 installs or fills the terminal slot and resolves every reserved
  surplus with the undefined recipe. Reads at 4207 either use or
  reserve the indexed slot, or take the closed fast path. The
  payloadless `stopStream` at 4234 supplies the undefined recipe.
  The model treats that recipe as readable on demand once supplied,
  not as eagerly initialized by receipt. Its slice is atomic only
  relative to external demand, under no reentry. Normal EOF has no
  remaining iterator work to reject after `C` (1563 and LLP 0126 B4).

### Verdict and ledger disposition

Run `pnpm flight hint-demand -- <new-report-dir>`. Reproduced
with native everystate 0.4.7 (SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`).
All positive queues exhausted. Counts are generated / distinct, then
maximum search depth.

| Check | Result |
| --- | --- |
| All existing invariants, `Refines`, `Completes` on each transport gap | PASS, each 611 / 349, depth 30 |
| `ResplitPartition`, `ResplitSameLog`, `ResplitMinimal`, `RowsOnce` | PASS, 2560 / 1280, depth 1 |
| `FrameAgreement`, `OrdinalResults` | PASS, 6704 / 3706, depth 14 |
| `OwedProgram` under weak fairness of Slice, Request and EOF | PASS, 6704 / 3706, depth 14 |

Coverage for demand safety and liveness is Slice 956/2330, Request
1890/2406, EOF 688/688 (action distinct/generated as printed).
All transport actions had nonzero distinct coverage in each profile.
The static frame `Next` intentionally only stutters. Search and final
liveness each finished in less than one reported second. Witnesses
reached an early terminal reservation, a terminal still callable after
`C`, an early surplus reservation and first demand still possible
after EOF. Controls detected a split pair at `PairAtomic`, naive hint
deletion at `FrameAgreement`, premature terminal readiness and
surplus replay of the item at `OrdinalResults`, and missing request service at
`OwedProgram`. These are exhaustive checks and counterexamples, not
simulation. The unchanged broader iterator-hint regression script
also passed, but its other profiles are not part of this ruling.

- **Word, blocks and slicing** is satisfied for this bounded word by
  atomic pair publication, FIFO erasure and the checked frame partition
  and log equality.
- **Calls through the terminal ordinal** is satisfied for ordinals 1–2
  by frame agreement and readiness/results at every demand point.
- **Surplus calls past it** is satisfied for ordinal 3, both reserved
  before `C` and read after it, by the same ordinal check.
- **Completion** is satisfied for the fixed three-call owed program
  by transport completion and demand liveness, including normal EOF.
- **Attachments and callbacks** and **Composition and decoded convergence** stay open.
  The model is paired at the slice seam, but does not check a delivery
  or renderer composition.


The audit does not count the profile's vacuous `NoHintStop` or
`HintsFirst` checks as priority evidence. The imported
`A!HintsFirst` is checked separately. The three gap profiles have
equal graph counts but need not have identical reachable states.
The transport and demand checks share the four-row word at the
slice seam, not a joint live flush-to-demand trace. The normalized
view size can admit an extra regular write not present at the
concrete 4096-byte view. None of these checks extends the ruling to
other hint lengths, cuts inside a longer remainder, or a second
surplus call.

See [finite verification finite ruling for iterator attachment and callback order](0126-flight-iterator-producer.explainer.md#finite-verification-finite-ruling-for-iterator-attachment-and-callback-order).
