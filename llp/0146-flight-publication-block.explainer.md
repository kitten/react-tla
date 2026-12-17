# Regular publication blocks of a Flight reaction

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Q18)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open under Q67–Q69.

[LLP 0145](0145-flight-iterator-scalar-return.explainer.md) B3 and B5
describe two regular rows that one reaction queues. This LLP
states those facts once, as a lemma about a finite **publication
block**, at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. It
separates three things that LLP 0145 handles together:

- the atomic synchronous enqueue of the block (B2);
- the flush cuts inside the block, which are pressure cuts (B3);
- the delivery of the block to the client, in FIFO order (B5, B6).

B1 states the premises that each use of the lemma must derive from
source. B2–B6 give the conclusions. B7 lists the uses that this
round derives, and B8 states the granularity of the source explanation. B9 lists
what the lemma does not give.

The lemma reuses [LLP 0126](0126-flight-iterator-producer.explainer.md),
[LLP 0135](0135-flight-flush-cut.explainer.md),
[LLP 0143](0143-flight-iterator-hints.explainer.md) and LLP 0145.
It is a lemma for finite blocks with premises. It is not a reduction
of every Flight reaction to a block, and the model does not check it
for every block length.

## Behaviour

### B1: The block and its premises

Prose-only. A **publication block** is a finite sequence
`B = e1, …, ek`, with `k >= 1`, of regular entries of one request
that satisfies these premises. A use of the lemma derives each premise
from source for its family.

1. **One job.** One synchronous JavaScript job pushes `e1` to `ek` on
   `completedRegularChunks`, in this order. The job pushes no other
   regular entry between `e1` and `ek`.
2. **No flush between the pushes.** Between the push of `e1` and the
   push of `ek`, the job calls no flush entry point. The pinned server
   calls `flushCompletedChunks` only from these places: the end of
   `performWorkWithRequest`, `performScheduledFlush`, `startFlowing`,
   `startFlowingDebug`, `finishHalt`, `finishAbort` and `abort`
   (`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`,
   line 7910,
   `Source packages/react-server/src/ReactFlightServer.js:8343@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`,
   lines 8372, 8397, 8414, 8431 and 8517). `enqueueFlush` only
   schedules `performScheduledFlush` with `setImmediate`
   (`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`,
   `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`).
3. **No user code between the pushes.** Between the two pushes the job
   runs no user code: no getter, no `toJSON`, no `then`, no callback
   option such as `onAllReady`, and no other code that could call into
   the request or the host.
4. **Whole entries.** Each `ei` is a whole newline row or an atomic
   pair (LLP 0135 B4). Each `ei` adds one pending unit for a newline
   row or two for a pair, and the unit stays owed until the entry is
   submitted (LLP 0126 B3).
5. **Definitions and owner.** Where the use says so, `e1..e(k-1)` are
   the **definitions** and `ek` is the **owner**. Each definition is
   the only row at a fresh ID. No row before it in the regular word
   refers to that ID, and a later entry of `B`, `ek` or a later
   definition, refers to it. A block of one entry has no definition.
   A definition can refer to an earlier definition of `B`, as the
   writer row of [LLP 0148](0148-flight-iterator-long-text-return.explainer.md)
   refers to its text definition.

Premises 2 and 3 are about the code that runs between the pushes.
JavaScript runs one job to completion. So no `setImmediate` callback,
stream event handler or Promise reaction runs between two statements
of the job. Premise 2 excludes a direct call from the job itself.

The lemma also uses the transport premises of LLP 0135: the healthy
Node writable, the configuration of LLP 0126 B1, no throw in the
flush, and service of work, flush and `drain`.

### B2: Atomic enqueue

TLA tree/l4/flight-wire/FlightPublicationBlock.tla#BlockWhole

Every flush starts before the push of `e1` or after the push of `ek`.
A flush is a call of `flushCompletedChunks`. By premise 2 the job
makes no such call between the pushes. Every other call starts in
another job, and by run-to-completion no other job starts while the
job runs.

So every flush that submits an entry of `B` started after `ek` was
pushed. At its start the regular queue holds the part of `B` that
earlier flushes did not submit, and that part is a suffix of `B`.
The first flush that submits an entry of `B` finds the whole of `B`
queued.

This is a statement about the regular queue. It is not a statement
about the wire. Rows of other queues can come between the entries of
`B` on the wire (B5).

### B3: A cut inside a block is a pressure cut

TLA tree/l4/flight-wire/FlightPublicationBlock.tla#InteriorPressure

Take a flush that submits `e1..ei`, or a part `ej..ei` of a suffix,
with `i < k`. The regular loop stops before the end of its queue only
when a sample is `false`, and it then clears the destination
(`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`,
lines 8180–8184). After a hint stop the loop submits one entry and
stops for the same reason (LLP 0143 B7). By B2, `e(i+1)` is in the
queue. So the loop did not stop because the queue was empty. The cut
is a **pressure cut**: the destination is cleared and `e(i+1)..ek`
wait for `drain` (LLP 0135 B6).

Without B2 a flush could find only `e1..ei` queued, submit them, and
end with an empty queue. That is an **empty-queue cut**. Its
continuation needs a later scheduled flush, not `drain`. The model
shows this when the job is not atomic (Model).

### B4: No close inside a block

TLA tree/l4/flight-wire/FlightPublicationBlock.tla#BlockNoClose

The close test runs after the loops. It closes only if
`pendingChunks` is 0 and the destination is still set
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`,
line 8261). Two independent facts exclude a close while an entry of
`B` is owed:

1. **Count.** By premise 4 an entry of `B` that is not yet submitted
   holds at least one pending unit. So `pendingChunks` is not 0.
2. **Destination.** By B3 a flush that ends with an entry of `B`
   still queued took a `false` sample, so the destination is cleared.

While the job runs, no flush runs at all (B2). So no close falls
between the push of `e1` and the submission of `ek`. The close after
a hint stop of LLP 0143 B7 is not a close inside a block: it needs the
destination, which the hint stop cleared.

### B5: Internal FIFO and definitions before the owner

TLA tree/l4/flight-wire/FlightPublicationBlock.tla#OwnerAfterDefs

**FIFO.** The regular loop submits the queue in push order, each entry
once, and the writable accepts the submitted sequences of all flushes
in order (LLP 0135 B3). By premise 1 no other regular entry is pushed
between `e1` and `ek`. So with the rows of the other queues erased,
the accepted word holds `e1..ek` as one contiguous segment, in push
order. This is the regular FIFO that the source supplies. The lemma
claims no order between `B` and the rows of other queues: after a hint
stop, hint rows can fall between two entries of `B` on the wire, and
the owner can be submitted while a hint row is still queued (Model).

**Client completion.** Each entry of `B` is a row with a hex ID and a
colon before its tag, so its first byte is never its last byte. A newline row completes at its LF. A nonempty length row completes
at its last body byte, and an empty length row uses the successor-byte
condition below. The open byte-to-row correspondence of LLP 0143 B6
would transfer push order to client completions across partitions,
including completion of each definition before its owner.

**Definitions before the owner.** Under premise 5 no row before a
definition refers to its ID. So when a definition row completes, its
chunk is new, with no listener. Every row that refers to it is a later
entry of `B` and completes later. So at a read through such a row the
chunk is resolved or already initialized. It is never pending. This
claim is for the order of completions. Whether a read of the
definition then initializes without a further dependency is a fact
about its payload. Each use derives it (LLP 0145 B4,
[LLP 0147](0147-flight-iterator-record-return.explainer.md) B4,
LLP 0148 B7).

**Empty predecessor and empty successor.** If an empty text row `E`
comes directly before `e1` in the regular word, the client completes
`E` at the first byte after its header (LLP 0143 B6). In the
re-split of LLP 0143 B6 that byte is the first byte of `e1`, and it is
never the last byte of `e1`. In this prefix case, `e1` supplies the successor required by the proposed LLP 0143 B6 item 1 transfer. If `ek` is the
last regular entry of the request, nothing follows `B` in the regular
word. A flush that submits `ek` with no `false` sample finds every
queue empty. It closes once no debt remains (LLP 0126 B3, LLP 0135 B3),
and EOF is the successor of `ek`. A newline row needs no successor to complete.

### B6: The erased regular projection

Prose-only. Take a family that satisfies the synchronous hint
premises admitted by LLP 0143 B1 and LLP 0144 B1, and the four
premises of LLP 0143 B6. Let `B` be a block of its base word `W0`.
Then the projection of LLP 0143 B6 holds with `B` in place:

1. **Counters.** The hint path does not read or write `nextChunkId`
   or `pendingChunks` (LLP 0143 B3, LLP 0144 B4). So the IDs and
   payloads of `B` are those of the run without hints.
2. **Scheduler.** The hints add at most one scheduled flush and no
   task. The push order of `B` does not depend on flushes (B2).
3. **Close.** B4.
4. **Transport.** B5.

So the accepted word with the hint rows erased is `W0`, and `B` is a
contiguous segment of it in push order. The re-split of LLP 0143 B6
applies, with B5 for the row after the last empty text row. The
projection is of regular rows only. It does not preserve host write
results, slice boundaries or the timing of hint dispatches.

### B7: Uses

Prose-only. These blocks are derived from source in this round:

| Block | `k` | Definitions | Owner | Derivation |
|-------|-----|-------------|-------|------------|
| Direct text yield of LLP 0143 | 1 | none | the text pair | LLP 0126 B2 |
| Undefined return of LLP 0143 | 1 | none | `s:C` | LLP 0143 B2 |
| Scalar return of LLP 0145 | 2 | the writer row `2:<json>` | `s:C"$2"` | LLP 0145 B3 |
| Record return of LLP 0147 | 2 | the writer row `2:{…}` | `s:C"$2"` | LLP 0147 B3 |
| Long text return of LLP 0148 | 3 | the text pair `3:T<len>,` and the writer row `2:"$3"` | `s:C"$2"` | LLP 0148 B4 |
| Record return with `p` long text fields of [LLP 0149](0149-flight-iterator-record-long-fields.explainer.md) | `p + 2` | the text pairs at IDs `3, …, p + 2` in field order and the writer row `2:{…}` | `s:C"$2"` | LLP 0149 B3 |
| Record yield with `p` long text fields of [LLP 0150](0150-flight-iterator-record-yield.explainer.md) | `p + 1` | the text pairs at IDs `2, …, p + 1` in field order | the yield row `s:{…}` | LLP 0150 B3 |
| Record yield `i` of `N` distinct records of [LLP 0151](0151-flight-iterator-record-yields.explainer.md) | `pi + 1` | the text pairs at the next `pi` IDs after the fields of the earlier records, in field order | the yield row `s:{…}` | LLP 0151 B3 |

For the two returns of `k = 2`, premise 2 holds because the done
reaction runs only the rest of the outline retry,
`serializeByValueID`, `stringify` on a string and `queueRegularRow`
between the pushes. The retry tail calls `callOnAllReadyIfReady`, which runs `onAllReady` only
when the abortable set is empty
(`Source packages/react-server/src/ReactFlightServer.js:8348@f732f2ad70f3`).
The stream task leaves that set only after the push of `s:C`
(`Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`,
line 2062). So premise 3 holds too.

For the return of `k = 3`, LLP 0148 B5 derives premises 2 and 3 in
the same way, with the rest of `serializeLargeTextString` before the
writer row. For `k = p + 2`, LLP 0149 B5 does the same, with the rest
of the field walk between the pairs. For the yield block of `k = p + 1`,
LLP 0150 B5 derives them for the direct route of `tryStreamTask`: the
job calls no flush entry point between the pushes, and its first user
code is the `next` call after the yield row.

The return blocks are the last block of the regular word. The yield
blocks of LLP 0150 and LLP 0151 are the derived blocks of `k ≥ 2` that
later regular entries follow: later text pairs, later yield blocks and
`s:C`, each pushed by its own later reaction. LLP 0151 B5 adds FIFO
across several blocks of one word. Other nonterminal shapes of the model, such as a
block of single rows that a later entry follows, have no admitted
producer in this round and are regressions of the lemma only
(LLP 0148 B10).

### B8: Granularity of the source explanation

<a id="b8-granularity-of-the-proof"></a>

Prose-only. The following facts describe the intended granularity.
The broader source claim remains open. [R-109](0090-flight.explainer.md#r-109)
records the checked block properties and profiles.

- the order of pushes, flushes, pressure cuts and close, at the level
  of whole regular entries (B2–B4);
- the order in which the client completes the rows of `B` (B5).

It does not prove that a read of a definition initializes without a
dependency, that a listener exists, or that a consumer is served. A
use derives these for its payload. LLP 0145 B4, LLP 0147 B4 and
LLP 0148 B7 derive the done cell initialization (premise S3 of
[LLP 0141](0141-flight-observation-service.explainer.md)) for their
writer rows. The service premises of LLP 0126 B4 and LLP 0141 B11
stay premises. The lemma adds no listener: under premise 5 no
definition chunk has a listener before a later entry of the block
reads it.

### B9: Open branches

Prose-only. The lemma does not cover:

- a job that calls user code, `performWork` or a flush between two of
  its pushes, and blocks whose entries are pushed by two jobs;
- definitions that an earlier row refers to, and a definition that
  suspends, errors or is pending at the read;
- the import, hint, ledger, debug and error queues as members of a
  block;
- abort, halt, rejection, cancellation and stopped paths, the debug
  destination and the tee;
- every family whose block shape is not derived from source, and every
  block length as a model-checked claim.

<a id="b10"></a>
### B10: Publish two record blocks under interior pressure

TLA tree/l4/flight-wire/TracePublicationSource.tla#Publication

Use production Node at bd1b10d8245d. A single-shot generator calls
prefetchDNS once and yields two fresh records. Each has a kind
ordinal, two equal strings of 4,100 copies of x and a suffix of
1,024 copies of y. Complete with 42, a one-field record, a third
long record or one of the four text returns of LLP 0148 B14.
Capture each at high water marks 65536 and 1024 with deferred
callbacks. Require identical words across water marks. Compare
the hint, start, root, ordered definition IDs, both owner rows,
writer ID 8, the C reference, physical lengths, write returns and
drain positions. Large payloads have their own physical writes.
The pair may span writes. The check rejects an intervening row in
the wire pair and leaves internal atomic queue operations separate.

Deliver every row up to its last byte and then that byte. Sample
after each part. Demand before root and register five listeners at
root, or demand only after normal EOF. Check both record values,
the terminal and two surplus answers. Terminal values are compared
to the author at the corresponding call index. These are fixed
producer and service words. They give no guarantee of arbitrary
progress, sizes, string encodings or schedules.

## Boundary contract

**Producer.** A use derives premises 1–5 of B1 from source for its
family.

**Transport.** The healthy writable, configuration, no-throw and
service premises of LLP 0135.

**Client.** The framing of LLP 0143 B4 and LLP 0126 B3.

**Not covered.** B9.

## Sources

- OBSERVED B10, `Source packages/react-server/src/ReactFlightServer.js:6617@bd1b10d8245d`.
- OBSERVED B10, `Source packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8343@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`
  are the flush entry points.
- `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`
  schedule a flush in a later job.
- `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  stop the regular loop and test for close.
- `Source packages/react-server/src/ReactFlightServer.js:8348@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`
  keep `onAllReady` out of the return block.

## Invariants

No flush submits an entry of a block before the whole block is
queued. A flush that ends inside a block took a `false` sample and
cleared the destination. No close falls inside a block. The client
completes the entries of a block in push order, so the definitions
before the owner.

## Model

`FlightPublicationBlock` extends `FlightIteratorHintsFlush`
(LLP 0143 B8). Its regular entries `BlockStart..BlockEnd` are the
block, and `BlockEnd` is the owner. With `BlockEnd < NReg` later
entries follow the block, each pushed in its own job. `BlockSpec`
allows only a push or a client read while the job is between its
pushes. The tree configuration has a block of three after an empty
text yield: a text pair, a model row and the owner, which is the long
text return of LLP 0148. It checks `BlockWhole`, `InteriorPressure`,
`BlockNoClose` and `OwnerAfterDefs`. Four named mutants break one property each:
`block-split-job`, `block-interior-stop` (a flush that stops with
`true`), `block-close-without-destination` and `block-early-owner`.

The tree and alternate both set `BlockStart = 4` and `BlockEnd = 6`.
The tree ends at the owner. The alternate has two more regular entries.
`InteriorPressure` applies specifically at flush end when some block
entry was submitted and another is still queued. The cut witnesses
exercise that state after each of the two interior boundaries.
`BlockNoClose` also applies during the enqueue job, while
`OwnerAfterDefs` applies on the owner's decoded position. The split-job
and named mutants test the modeled guards. Source admission of a block
shape needs the separate producer derivation in B1–B6.

After the tree profile, the check script runs every property of
LLP 0143 and the four block properties under `BlockFairSpec` on
fourteen profiles: blocks of one, two and three entries, a writer row
that fills the staged view, a direct writer row, no yields, an
accepting writable, `Gap = 2`, free hint sizes, a text definition that
overflows the staged view and one that is direct (LLP 0148), and a
block of three that a later single row or a later pair follows. Five
witnesses show a pressure cut after the first and after the second
entry of a block of three, a hint row inside a block on the wire, the
owner submitted with a hint row still queued, and hint rows between an
empty text row and the first entry of a block. Four more witnesses use
the block that a later row follows: a pressure cut after its first and
after its second entry, and, at the boundary after the owner, a flush
that ends with an empty queue and one that ends with a pressure cut.
The controls `splitjob` and `splitjob-later` show that `BlockWhole`
fails under `FairSpec`. The script then runs four main and two alternate
mutants, then checks `FlightHintResplit` with a block of two after two empty text rows,
and after one empty text row with three 1-byte hint rows. The
re-split model has abstract rows, so a block there is only the rows
after the empty rows.

[LLP 0149](0149-flight-iterator-record-long-fields.explainer.md) B9 and
[LLP 0150](0150-flight-iterator-record-yield.explainer.md) B9 list the
profiles, witnesses and controls that the script adds for their
blocks, and the alternate cfg that `pnpm check` runs. [LLP 0151](0151-flight-iterator-record-yields.explainer.md) B9
lists `FlightPublicationBlocks`, which checks several blocks in one
word, and its own script. Its blocks are derived from an authored item
sequence, and its B11 checks a refinement to its certificate model.

The model omits row content, IDs, the client cells and the
dispatcher. A pass shows only that the finite profiles satisfy the
rules. It is not a reduction for every block length or every queue
content.

## Rulings

[Q64](0003-sources-and-rulings.explainer.md#q64) and [Q65](0003-sources-and-rulings.explainer.md#q65) each remain one exact
counted FAIL. Q62 remains open with no qualified pass. No Q60 cutoff
and no Q66 claim.

## Verification and completion

At bd1b10d8245d, `pnpm flight publication-source` checks fourteen captures and 28 replays. Deleting a definition or removing a drain violates `Publication`. These are R-129 observations.

This section owns the shared `publication-block` model recipe for the
iterator return and yield LLPs.

1. **Source explanation.** B2–B6 with the cited lines and LLPs 0126, 0135, 0143
   and 0145.
2. **Regressions.**

   ```sh
   pnpm flight publication-block -- <new report dir>
   ```

   For the `9637fccc` archive, use
   `pnpm exec sh scripts/check-flight-publication-block.sh <new report dir>`.
   `pnpm check` runs the main and alternate profiles with six mutants.
   Run the LLP reference and pairing checks listed in LLP 0142.
3. **Gate grading.** Unchanged.
