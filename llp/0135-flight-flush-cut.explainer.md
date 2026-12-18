# Cuts of the main Node Flight flush

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main transport (Node webpack)

## Intent and status

Describe a proposed producer correspondence at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`: what one call of
`flushCompletedChunks` hands to a healthy Node writable, for any
queue contents and any sequence of write results. The source cases explain the submitted prefix of each main queue from
the snapshot and the first sampled `false`. General concrete transfer
remains open beyond the listed finite profiles. It then sorts the
order edges between queues into invariant edges and edges that need a
local role premise.

The lemma is about output that the producer already authored and
queued. It says nothing about how rows are produced, how the client
frames or decodes them, or whether a given write result is realizable
by a concrete writable. Producer certificates such as
[LLP 0134](0134-flight-producer-word-certificate.explainer.md) use it
for their order facts. It closes no producer family by itself. In
particular it does not cover Ordinary Rejecting X without an accepting
writable. [LLP 0136](0136-flight-rejecting-x-flush.explainer.md)
composes a capacity-stopped suffix with the client iterator for
scalar yields and classifies the result. It does not advance all-order coverage by
itself and gives no cutoff.

## Behaviour

### B1: Fix the flush and its inputs

Prose-only. Use the pinned Node binding, a successful normal request
and one writable passed to `pipe`. Hold the six main queues fixed
during one flush: no Flight code runs inside a host `write`, `flush`
or `end` call (host premise 1 below). One flush is one call of
`flushCompletedChunks` with the request destination set
(`Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`).
A call with the destination cleared writes nothing on the main
endpoint.

The flush runs six loops in this order: import
(`Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`),
hint
(`Source packages/react-server/src/ReactFlightServer.js:8065@f732f2ad70f3`),
ledger
(`Source packages/react-server/src/ReactFlightServer.js:8078@f732f2ad70f3`),
debug without a debug destination, development only
(`Source packages/react-server/src/ReactFlightServer.js:8105@f732f2ad70f3`),
regular
(`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`)
and error
(`Source packages/react-server/src/ReactFlightServer.js:8191@f732f2ad70f3`).
An entry is one loop iteration: one chunk, or in the debug and
regular loops one atomic pair. Each loop calls `writeChunkAndReturn`
once per entry and reads the result after the whole entry.

### B2: The submitted prefix of each queue

TLA tree/l4/flight-wire/FlightFlushCut.tla#FlushRefines

Let `S` be the queue snapshot when the flush starts. Let the first
sampled `false` fall on entry `k` of loop `L`, or let there be none.
Then the flush submits exactly this sequence, and every queue keeps
the rest of its snapshot as its new head:

1. Every entry of each loop before `L`, and entries `1..k` of `L`.
   The entry that sampled `false` is submitted, not retained: the loop
   increments its index before it breaks
   (`Source packages/react-server/src/ReactFlightServer.js:8180@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8186@f732f2ad70f3`).
2. In each later loop, at most its first entry. The capacity flag is
   sticky until `completeWriting`
   (`Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`),
   so the first entry of each later loop samples `false` again and
   that loop breaks after it.
3. **Ledger return.** If `L` is the ledger loop, or the ledger loop
   is nonempty and comes after `L`, then the ledger loop submits its
   entry and returns from the flush
   (`Source packages/react-server/src/ReactFlightServer.js:8092@f732f2ad70f3`).
   The debug, regular and error loops submit nothing, and the close
   test is skipped. This is the one exception to "a stop ends only
   its own loop".
4. With no `false` sample, every queue is submitted whole.

The first `false` clears the request destination, but the later
loops of the same flush still write to the local destination they
captured at line 8044. So a stop in the import loop still lets the
hint, debug, regular and error loops each submit one entry, unless
a ledger entry returns first.

The proposed forward refinement compares the source loop machine,
with host results as inputs, with the abstract cut function above. It
does not say which result sequences a real writable produces. A
`false` at an arbitrary entry is a free input of the lemma, not a
claim that some Node writable returns it there.
[LLP 0137](0137-flight-sampled-capacity.explainer.md) restricts the
first `false` to write-bearing entries and gives the Node converse for
one flush.

### B3: Staging, the final write and ordered acceptance

TLA tree/l4/flight-wire/FlightFlushCut.tla#QueueFifo
TLA tree/l4/flight-wire/FlightFlushCut.tla#CloseComplete

The Node stream config stages short rows in a 4096-byte view and
writes a long row directly after the staged prefix
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:67@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:85@f732f2ad70f3`).
Every host write hands over a prefix of the bytes submitted so far,
in submission order. Only in-loop host writes change the sampled
flag. A staged entry with no host write returns the current flag.
`completeWriting` writes the rest of the view in the `finally`
block on every exit, including the ledger return, and ignores the
result
(`Source packages/react-server/src/ReactFlightServer.js:8204@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:211@f732f2ad70f3`).

So the writable accepts the concatenation of the submitted sequences
of all flushes, in order. Each queue reaches the reader in its own
push order, each row once. An ignored final `false` leaves the
destination set. The later `drain` then finds it set and does
nothing, which loses no output because no flush waits on it.

The close test counts import, regular and error rows and task debt,
not hint or ledger rows
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
It closes only with the destination still set, which means that
no in-loop `false` occurred and every queue is empty. So close follows
every queued row, hint and ledger rows included.

### B4: Atomic pairs stay adjacent

TLA tree/l4/flight-wire/FlightFlushCut.tla#PairAdjacent

Where the source admits a pair, it is never cut. Text and typed-array
rows are queued as a header and content pair behind a sentinel
(`Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`).
The regular and debug loops write both chunks and sample only after
the second. So the content chunk is never stranded at a queue head,
and no other row can enter the byte stream between header and
content. Import, hint, ledger and error entries are single chunks.

### B5: Which order edges are invariant

TLA tree/l4/flight-wire/FlightFlushCut.tla#LedgerFirst
TLA tree/l4/flight-wire/FlightFlushCut.tla#ErrorAfterRegular

Call an edge `a → b` between queues invariant when every row of `b`
follows every row of `a` that was queued before the flush that
submits the `b` row. Over all result sequences:

| Edge | Holds | Reason |
|---|---|---|
| Within one queue | Always | B2 and B3 |
| Header to content of a pair | Always, adjacent | B4 |
| Earlier flush to later flush | Always | Ordered acceptance, B3 |
| Ledger to debug, regular and error | Always | Ledger return, B2 item 3 |
| Import to any later loop | No | A stopped import loop leaves a residue, and each later loop submits one entry |
| Hint to ledger, debug, regular, error | No | As for import |
| Debug to regular and error | No | As for import |
| Regular to error | No | A stopped regular loop leaves a residue, and the error loop submits one entry |

A certificate that needs a non-invariant edge must supply a local
premise for the flush concerned. Two premises suffice for the edges
used in this corpus:

- **Accepting writable.** No in-loop host write returns `false`.
  Then every flush submits every queue whole, and every edge in the
  table holds. LLP 0134 uses this for Ordinary Rejecting X.
- **Rank-0 writer.** The row of `a` has no outgoing client wait edge,
  and each reader of it waits for it and is woken when it arrives.
  Then a late `a` row delays its reader but changes no grant, so the
  edge is not needed. LLP 0134 uses this for registry symbol rows in
  the import queue.

The accepting premise on the regular to error edge yields only this:
E follows the regular rows queued before E's flush, in particular the
start row and the items of its own handle. Regular rows queued after
that flush can follow E.

### B6: Resumption on the same writable

TLA tree/l4/flight-wire/FlightFlushCut.tla#EventuallyClosed

`pipe` accepts one writable and installs the drain handler on it
after the first `startFlowing`
(`Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210@f732f2ad70f3`,
`Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@f732f2ad70f3`).
While the destination is cleared, no main flush writes and
`enqueueFlush` schedules none
(`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`).
`drain` calls `startFlowing` with the same writable, which sets the
destination and flushes from the import loop again
(`Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`).
If the destination is still set, it returns at once
(`Source packages/react-server/src/ReactFlightServer.js:8366@f732f2ad70f3`).

Every flush that starts with a nonempty queue submits at least one
entry. So under the host premises and service of work, flush and
drain, every queued row is accepted and the request closes. A `drain`
emitted inside the `write` that returned `false` finds the
destination still set, returns, and then the flush clears it. No
second drain follows, so output stalls. Host premise 2 excludes this.

### B7: How a certificate uses the lemma

Prose-only. A producer certificate fixes its rows and their queues.
It then takes from this lemma only the edges of B5 that hold for it:
the invariant edges, and each non-invariant edge with its stated
local premise. It must not take an edge from a single schedule or
from the abstract model. The lemma gives no decoder facts: framing
of rows over arbitrary byte cuts is LLP 0100, and grant and slot
service are the family LLPs. A family whose agreement needs a
capacity-stopped suffix to compose with the decoder stays open until
that composition is proved. LLP 0136 does this for Ordinary Rejecting X
with scalar yields and leaves its owed-item case conditional on a
whole run that LLP 0137 does not compose.

<a id="b8"></a>
### B8: Check real flush boundaries on the pinned Node writer

TLA tree/l4/flight-wire/TraceFlushCut.tla#ConcreteCut
TLA tree/l4/flight-wire/TraceFlushCut.tla#WriterState

At bd1b10d8245d, fix two symbol imports, one regular binary pair
and the regular root of [LLP 0134 B10](0134-flight-producer-word-certificate.explainer.md#b10).
Hints, ledger, debug and errors contribute no entries. Take a queue
snapshot before submissions. Identify each chunk independently by the
authored bytes and its queue. Use the atomic marker to group the two
parts of the definition. Sample capacity after each complete entry,
including the payload of the pair. The first false fixes the cut.
Compare the submitted segment and remaining queues with `FlushRefines`.
Recover the cumulative word separately from the actual writable bytes
and require FIFO, pair adjacency, the pending count and complete close.

For each sample, offered bytes equal bytes passed down plus bytes staged.
Capacity is the conjunction of the physical write results so far in this
flush. Check the final staged byte count against the separate last write.
A false there alone can coincide with close. A sampled stop detaches
the destination in these profiles. Drain must resume on the same sink
with exactly the remaining suffix. The trace checks boundary states.
Unused internal variables have fixed values. It grants no refinement
of intermediate `Next` steps or schedules with other queue contents.

## Boundary contract

**Scope.** Normal, already authored output of the pinned webpack Node
binding: production, or development with no debug destination. The
queues hold well-formed rows that the producer already pushed. No
fatal error, abort, halt, tee or debug destination, and no malformed
input. The lemma takes the queue contents as given and makes no
claim about what the render pushes.

**Healthy writable.** These are host premises, not source facts, as
in [LLP 0112 B13](0112-flight-ordinary-end-to-end.explainer.md#b13-the-capture-family-over-full-words-and-node-backpressure):

1. Each `write` call accepts its chunk once, in call order, even when
   it returns `false`. It returns a boolean, does not throw and runs
   no Flight code.
2. After a `false` return the same writable emits `drain` later,
   never inside a `write`, `flush` or `end` call.
3. It emits no `error`, and no `close` before React calls `end`.
4. It delivers the accepted bytes to the reader in order, then EOF
   after `end`. A `flush` method, if present, returns normally.

**Configuration.** The ledger loop exists only with
`enableFlightLedgers`, which follows `__EXPERIMENTAL__`
(`Source packages/shared/ReactFeatureFlags.js:99@f732f2ad70f3`).
Without it the ledger queue acts as empty and B2 item 3 never applies.
The debug loop runs only in development with no debug destination
(`Source packages/react-server/src/ReactFlightServer.js:8107@f732f2ad70f3`).
`enableFlightTee`
(`Source packages/shared/ReactFeatureFlags.js:90@f732f2ad70f3`) changes
only pair counters inside the flush. The tee itself is not covered.

**Stable binary storage.** A binary chunk longer than the 4096-byte
view goes to `write` by reference
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:135@f732f2ad70f3`).
A shorter one is copied into the view when it is submitted. So from
queueing until the reader receives its bytes, a queued binary chunk's
buffer is not changed or detached. An empty view of a detached buffer
throws
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:111@f732f2ad70f3`).

**No throw.** No call inside the flush throws. Host `write` and
`flush` do not throw (premises 1 and 4). The pair check cannot throw,
because `queueAtomicPair` pushes the marker, header and content in one
call (B4). The binary premise excludes the detached-buffer throw. A
throw would leave the loops through the `finally` block, which is not
covered.

**Debug debt.** In development with no debug destination, close also
needs the debug debt to be zero. Otherwise the flush returns and the
main destination stays open
(`Source packages/react-server/src/ReactFlightServer.js:8231@f732f2ad70f3`).
Debug rows that are owed but not yet queued, such as deferred debug
objects, are excluded. B6 claims no close while such debt remains.

**Service.** Scheduled flushes run, and work completion flushes.
These are premises of B6 only.

**Not covered.** The split debug destination (LLPs 0119–0124), the
tee, abort and halt paths, a writable that fails the premises, and
the question of which write results a concrete writable can return.
LLP 0137 answers that question for one flush, not for a whole run.

## Sources

- OBSERVED B8, `Source packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`.
- OBSERVED B8, `Source packages/react-server/src/ReactFlightServer.js:8407@bd1b10d8245d`.
- OBSERVED B8, `Source packages/react-server/src/ReactServerStreamConfigNode.js:203@bd1b10d8245d`.
- OBSERVED B8, `Source packages/react-server/src/ReactServerStreamConfigNode.js:211@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:8001@f732f2ad70f3`
  flushes the queues. Lines 8044, 8050, 8065, 8078, 8105, 8148 and
  8191 capture the destination and run the six loops. Lines 8092,
  8180 and 8186 handle a stop. Lines 8204 and 8211 complete writing
  and test for close.
- `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`
  queues an atomic pair.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`
  samples sticky capacity, and lines 56, 67, 85 and 211 stage and
  finish writes.
- `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8366@f732f2ad70f3`
  schedule flushes and resume.
- `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210@f732f2ad70f3`
  and `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@f732f2ad70f3`
  bind one writable and its drain handler.

## Invariants

The proposed source transfer checks the B2 cut, FIFO with pair
adjacency, ledger precedence and close after queued rows. The Model
section records the finite abstract checks.

## Model

`FlightFlushCut` is an abstract model of the six main loops. A
producer pushes a bounded number of entries to each queue, with
single and paired debug and regular entries, between flushes. A
flush follows the source loops. Each entry enters a staged view, and the host may
take the view after any entry. Every host return is a free input,
except with `Accepting`. The flag is sticky until the final write,
whose result only sets the pending drain. A false sample clears the
destination and moves to the next loop, and in the ledger loop it
returns. A drain on a detached request starts a new flush.

`FlushRefines` compares each finished flush with the B2 cut function
over its snapshot. The edge properties record a submission of a row
of `b` while queue `a` still holds a row queued before that flush.
With `QueueFifo` the host accepts rows in submission order.

`ProdDone` is a producer premise. It is stronger than the source close
test, which counts no hint or ledger rows: it requires every queue,
hint and ledger included, to have had all its rows pushed. So the model
closes only after the last row of every queue is queued. It does not
explore a hint or ledger row pushed after the counted debt reaches
zero, or debug debt that is owed but not queued. `CloseComplete` holds
only for rows queued before the closing flush, as B3 states.

The main profile has one import, one hint and two ledger entries, one
regular single, one regular pair and one error entry, with free host
results. The alt profile has an accepting writable, two regular
singles, one regular pair and one single entry in each other queue.
Only alt and zero check `ErrorAfterRegular`. Alt exercises the edge
with both queues populated. In zero the edge and pair guards are
vacuous because there are no rows. The empty flush can still close.
The debug profile has one hint and one ledger entry, one debug single
and one debug pair,
one regular single, one regular pair and one error entry, with free
host results. Witnesses show that import, hint and debug rows can
follow a later loop's row. The standalone witnesses raise the import
or hint bound to two for the corresponding counterexample. One debug
witness uses a main-derived profile with two debug singles and no
ledger entries. The other uses the debug profile unchanged.
Premise controls show that `ErrorAfterRegular` fails without an
accepting writable, that a host that drops a `false` write breaks
`CloseComplete`, that a drain inside the write breaks
`EventuallyClosed`, and that a `ProdDone` with only the counted queues
breaks `CloseComplete`. Each property has a fault control. Two more
fault controls use the debug profile. A split debug pair breaks
`PairAdjacent` with no regular pair, and a ledger stop that breaks
instead of returning breaks `LedgerFirst` through the ledger to debug
edge alone.

The model omits bytes, row lengths, partial-row view splits, the
content of rows, task debt other than an end-of-production flag, the
debug destination, the tee and fatal paths. A model trace is not
claimed concretely reachable.

## Rulings

Surplus-read failure remains one counted FAIL with its exact allowance. All-order coverage remains open with no
qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the counted
failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight flush-source` checks B8 in production
against an unmodified server in a separate process (R-129). Bytes,
physical write lengths, return values and drain counts must match.
With a 1500-character first key and payloads of 1 and 5000 bytes,
the 65536-byte high water mark accepts everything. At 1024 the first
1507-byte import stops the import loop. The regular pair still goes
out before drain. The second import and root follow on resumption.
A five-character key, two-byte payload and high water mark of 1
produce a single 128-byte final write returning false, then close
without drain. Seven nonempty flushes result. Eight controls add a
stopped import, lose the resumed suffix, retain attachment, drop a
delivered part, miscount staging, reset capacity early, lose the final
write or change its result. Each violates its named invariant.

1. **Checked abstract rules.**

   ```sh
   pnpm flight flush-cut -- <new report dir>
   ```

   In the archive at `7af62e67`, invoke the shell launcher directly with
   `pnpm exec sh scripts/check-flight-flush-cut.sh <new report dir>`.

   The script runs main, alt, zero and debug, four witnesses, four
   premise controls and nine fault controls. `pnpm check` runs the repository
   mutants. A pass shows only that the finite profiles satisfy the
   rules.
2. **Source correspondence.** B1–B6 with the cited lines. No model
   run checks it. Run `pnpm check llp-refs` and `pnpm check pairing`
   in this checkout.
3. **Gate grading.** Unchanged. The lemma adds no pass or fail.
