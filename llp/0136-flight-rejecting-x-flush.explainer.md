# Ordinary Rejecting X over a healthy Node writable

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

At React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, compose the flush
cut of [LLP 0135](0135-flight-flush-cut.explainer.md) and the complete
FIFO framing of [LLP 0100](0100-flight-row-completion.explainer.md)
with the client observations of
[LLP 0130](0130-flight-repeatable-iterator.explainer.md) B6–B9. The
family is Ordinary Rejecting X with fixed finite scalar yields. The
writable is healthy, not accepting.

This is a source-only and abstract classification. No build, run,
wire probe, malformed input, stress or boundary case is part of it.
It has two cases:

- **No owed item at E.** The proposed transfer of LLP 0130 B6–B9
  replaces the accepting premise with a zero owed count.
- **An owed item at E.** The source gives a different client
  observation when the flush that submits E samples its first `false`
  before its last item. [LLP 0137](0137-flight-sampled-capacity.explainer.md)
  restricts that sample to write-bearing entries and shows, for one
  flush, that a Node writable can return it there.
  [LLP 0138](0138-flight-late-pipe-owed-item.explainer.md) shows one
  whole run that reaches such a flush, for one author and a fixed
  high-water mark of at most 4094. B6 states which conclusions hold and
  which still lack correspondence. It records no runnable reproduction.

Healthy write results are not a new scope. They are already among the
admitted schedules (B6). This LLP does not extend surplus-read failure, it makes no late-pipe failure
ruling, it claims no new disagreement and it does not advance all-order coverage.

## Behaviour

### B1: Fix the family

Prose-only. Use LLP 0130 B6 Ordinary Rejecting X: one fresh root with
one repeatable async iterable, one native async generator, two client
factory calls and the nonprofiling production main response with
ledgers off. The generator has a fixed finite list of `n` successful
yields, then one ordinary application throw with a fixed reason and
digest. Each yield is a scalar: a string, a number, a boolean or null.
Keep LLP 0130 B6's other authoring, reporter, representability and
service premises.

Replace the accepting writable of LLP 0130 B6 with the healthy writable
of LLP 0135: host premises 1–4 of its boundary contract. Every write
result is a free input. There is no debug destination, tee, abort,
halt, hint, ledger row or Blob leaf. The caller can call `pipe` before
or after the first pass.

### B2: The producer queues

Prose-only. The serializer queues the X start row
(`Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`).
The root model follows it in the same walk (LLP 0130 B2). So X is the
first regular row of the request. Each yield reaction emits its item,
schedules a flush and asks for the next result
(`Source packages/react-server/src/ReactFlightServer.js:2072@f732f2ad70f3`).
A string item is a text header and content queued as one atomic pair.
Any other scalar is one model row
(`Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`).
So each item is exactly one regular entry at the handle ID.

The rejection takes the error branch
(`Source packages/react-server/src/ReactFlightServer.js:2088@f732f2ad70f3`).
`erroredTask` queues one E row in the error queue
(`Source packages/react-server/src/ReactFlightServer.js:7691@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5629@f732f2ad70f3`).
E is queued after the entry of the last item. The import, hint, ledger
and debug queues stay empty. The regular queue receives X, the root and
`y1..yn` in this order. E is the only error entry. Every item row and E
are counted in the pending chunk debt, so close follows them all
(LLP 0135 B3).

### B3: The accepted word and the owed count

TLA tree/l4/flight-wire/FlightRejectingXFlush.tla#WireShape
TLA tree/l4/flight-wire/FlightRejectingXFlush.tla#OwedMatchesClient

Let `r` be the number of item entries that stay in the regular queue
after the flush that submits E. Call them the **owed item rows**. Let
`w = n - r`.

The four queues before the regular loop are empty. By LLP 0135 B2, the
flush that submits E has one of two forms:

1. No false sample before its regular loop ends. The regular loop
   submits its whole snapshot, then the error loop submits E. So
   `r = 0`.
2. The first false sample falls on regular entry `k`. The regular loop
   submits entries `1..k` and keeps the rest. The error loop still
   submits its first entry, E, with the captured destination. Owed
   items are the items after entry `k`.

By LLP 0135 B3 and B4, the writable accepts the regular rows in FIFO
order, each pair whole, with E inserted once. X precedes E: X is queued
before E, and every flush that holds X submits it as regular entry 1
before the error loop. So the accepted word is `P · E · S`, where
`P · S` is X, the root, `y1..yn`, and `P` contains X and the root. `S`
contains the `r` owed items and nothing else.

No flush stops on X or on the root. The first walk queues both before
any flush runs. The X row is the handle ID in hex, `:X` and a newline.
The root row is the model row of a record whose one field holds the
by-value handle marker (LLP 0130 B2,
`Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`).
IDs are at most `2^31 - 1`, so at most eight hex digits, by the
representability condition of LLP 0126 B3 that LLP 0130 B6 keeps. So
the two rows are ASCII and have fewer than 64 bytes together. The import, hint, ledger
and debug queues stay empty. So in every flush that holds X, X and the
root are regular entries 1 and 2 with a staged count of zero before
them. By [LLP 0137 B4](0137-flight-sampled-capacity.explainer.md#b4-short-head-entries-never-stop)
both sample `true` for every write result. So a residue never starts
with the root, and `S` never holds it.

With an established LLP 0100 FIFO correspondence for the word, the
projected dispatch of E follows exactly `w` item rows. The broader
byte-to-word transfer is open.

### B4: The client storage and call law

TLA tree/l4/flight-wire/FlightRejectingXFlush.tla#Storage
TLA tree/l4/flight-wire/FlightRejectingXFlush.tla#ObservationLaw

X dispatch installs the indexed controller of LLP 0130 B3
(`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
E dispatch finds the initialized X chunk and calls the controller's
error method (LLP 0130 B7,
`Source packages/react-client/src/ReactFlightClient.js:4371@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:865@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`).
A model item reaches the controller through
`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`
and `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`.
A text item reaches it through
`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`.
Neither enqueue method tests the closed latch
(`Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`).

Number the cells from 1. Let `dA` and `dB` be the call counts of the
two readers when E is dispatched. Then:

1. **Before E.** Cells `1..w` hold `y1..yw`. Other cells are pending
   reservations (LLP 0130 B3).
2. **At E.** The error method sets the latch and adds a pending cell
   if the write index is at the end. It rejects every cell from `w + 1`
   to `F = max(w + 1, dA, dB)` with the one reason. The write index is
   then `F` (LLP 0130 B7).
3. **After E.** A closed controller never grows on a read. So each late
   item `y(w+j)`, for `j` in `1..r`, finds the write index at the end
   of the buffer and appends a new item cell at `F + j`.

So after E, cell `i` holds `yi` for `i ≤ w`, the reason for
`w < i ≤ F`, and `y(w + i - F)` for `F < i ≤ F + r`.

A call reads the cell after its cursor if that cell exists. If not,
on a closed controller it returns a new done/undefined result and
keeps its cursor. Otherwise it reserves a new cell
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
So the non-fast calls of each reader bind to cells `1, 2, 3, ...` in
order. A fast-path call can come before a late item cell, and a later
call of the same reader can then read that cell.

### B5: Classify by the owed count

TLA tree/l4/flight-wire/FlightRejectingXFlush.tla#PreservedWithoutOwed
TLA tree/l4/flight-wire/FlightRejectingXFlush.tla#NoEarlyRejection
TLA tree/l4/flight-wire/FlightRejectingXFlush.tla#NoItemAfterRejection

**Case `r = 0`.** Then `w = n`. B4's cell law is the LLP 0130 B7 law:
`n` items, the frontier `F = max(t, dA, dB)` with `t = n + 1`, then
done/undefined. Every empty direct item has E as a later nonempty
successor, as in LLP 0130 B6. This is the proposed transfer of the general
cell law. The exact B8 extra-call disagreement and surplus-read failure status retain
their existing scope. The LLP 0130 B6 premise
"no capacity stop during regular submission in the flush that sees E"
weakens to `r = 0`. Each of these is sufficient for `r = 0`:

- The writable accepts every in-loop write of the flush that submits E.
- The first false sample of that flush is on its last regular entry
  or in its error loop.
- That flush starts with no item in its regular queue.
- In that flush, no regular entry before the last item is write-bearing
  ([LLP 0137 B3](0137-flight-sampled-capacity.explainer.md#b3-only-write-bearing-entries-can-take-the-first-false)).
  By the byte bound of LLP 0137 B3 this holds when those entries hold
  no string chunk of 1366 or more UTF-16 units and at most 4095 UTF-8
  bytes together.

**Short authors.** If the flush that submits E holds an item, its
regular entries are a residue and the entries queued since, in FIFO
order, and the last one is `yn`. So the entries before `yn` are a
contiguous part of X, the root and `y1..y(n-1)`. Suppose X, the root
and the rows of `y1..y(n-1)`, text headers included, hold at most 4095
UTF-8 bytes together, and no
string among `y1..y(n-1)` has 1366 or more UTF-16 units. The proposed
pressure classification gives `r = 0` under those premises, allowing
the zero-owed transfer to be tested there. This includes the case `n ≤ 1`,
because X and the root are short.

The successful terminal C is a regular row, so it stays in FIFO order
behind the items. The successful family of LLP 0130 B1–B5 therefore
gets no owed rows from a stop. Only the error terminal crosses queues.

**Case `r ≥ 1`.** Then `w < n`. By LLP 0137 B3 the first `false` of
the flush that submits E falls on a write-bearing item entry `k`
before its last item, and `r` is the number of items after `k`. Given
that, the source gives this result, which is not the `r = 0` result:

- For a reader that makes at least `w + 1` calls, ordinal `w + 1`
  rejects. With `r = 0` it reads `y(w+1)`. A `for await` loop on either
  reader gets `y1..yw` and then the reason, not `y1..yn`.
- A call after the frontier reads a late item as a done-false result,
  after a rejection on the same reader. If the late item row has not
  been dispatched yet, the call gets done/undefined instead, and a
  later call reads the item.
- The reason object and the items `y1..yw` are the same as with
  `r = 0`. The outcomes of calls after `F` depend on dispatch timing.

If `r ≥ 1` and `yn` is the empty string, the last row of the word is
an empty direct item with no later nonempty input. LLP 0100 B1 gives no
EOF dispatch theorem for it. So its dispatch stays open.

### B6: What holds and what still lacks correspondence

Prose-only. Healthy write results are already within the admitted
schedules. [LLP 0112 B13](0112-flight-ordinary-end-to-end.explainer.md#b13-the-capture-family-over-full-words-and-node-backpressure)
and its row in the
[coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix)
describe the proposed comparison across write outcomes, drain times
and pipe times of a healthy writable. LLP 0130 B6 states that its accepting
writable is a certificate premise, not a restriction on schedule
legality. This LLP applies that existing scope. It makes no new scope
ruling.

For the flush that submits E, let `e1..em` be its regular entries and
`H` its write-bearing entries (LLP 0137 B3). The earlier loops are
empty, so the staged count is zero at `e1`.

| Conclusion | Status | Basis |
|---|---|---|
| Queue contents and order (B2) | Proposed correspondence | Source explanation |
| Accepted word for a given sequence of write results (B3) | Proposed correspondence | LLP 0135 B2–B4 under its host premises |
| No flush stops on X or the root, so `S` holds only items (B3) | Proposed for arbitrary write results | LLP 0137 B4 and the row bounds |
| Cell law and call law for a given word and call timing (B4) | Proposed beyond the recorded model profiles | Source explanation |
| `r` is 0 or `m − k` for some `k` in `H` with `k < m` | Proposed for arbitrary write results | LLP 0137 B3 and LLP 0135 B2 |
| `r = 0` when no entry before `em` is write-bearing, and for short authors (B5) | Proposed for arbitrary write results | LLP 0137 B3 |
| Case `r = 0` gives LLP 0130 B6–B9 (B5) | Proposed beyond the recorded profiles | LLP 0130 source explanation |
| Case `r ≥ 1` gives the earlier rejection and late items (B5) | Conditional on the flush and first `false` | Source explanation beyond the recorded profiles |
| For a given flush and outstanding length, a Node writable can put the first `false` on any entry of `H` | Source explanation for one flush | LLP 0137 B5, sealed Node v24.12.0 source |
| One writable and one admitted producer schedule reach a flush that submits E with an entry of `H` before `em` and the outstanding length that LLP 0137 B5 needs | Source-derived for one `n = 2` author, late pipe, and fixed high-water mark at most 4094 | LLP 0138 B1–B4 |
| The same for other authors, or for a fixed high-water mark above the first written view | Lacks correspondence | Not shown |

The rows can share a snapshot. The yield and rejection reactions are
promise jobs. `enqueueFlush` defers the flush to an immediate
(`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`).
A stopped destination keeps rows queued until `drain`. Which snapshots
an admitted run reaches depends on the order of these jobs and events
in the Node event loop. This LLP does not derive that order.

One proof obligation stays open. LLP 0138 discusses it for one
author with `n = 2` and a fixed high-water mark of at most 4094:

1. **Whole-run composition.** Show one writable that meets host
   premises 1–4, with one high-water mark and one sink schedule, and one
   admitted producer schedule, that reach a flush that submits E with a
   write-bearing entry before its last item and an outstanding length
   for which LLP 0137 B5 puts the first `false` there. This needs the
   event-loop order of the yield reactions, the rejection, the flush
   immediates and the drain events, and the results of the earlier
   flushes under the same high-water mark (LLP 0137 B6).

Outside the LLP 0138 case the `r ≥ 1` observation is a conditional
source consequence. LLP 0138 records the source-derived pair for its
case. This LLP claims no concrete run, no new disagreement and no
ruling.

### B7: Open branches

Prose-only. These branches stay open:

- The whole-run composition of B6, except the LLP 0138 author.
- A final empty string item with `r ≥ 1` (B5).
- Development: debug rows, a stop in the debug loop and deferred debug
  debt (LLP 0135 Boundary contract).
- Ledgers on: a ledger stop returns before the regular and error loops
  (LLP 0135 B2).
- Yields that are not scalars: outlined definitions, Blob leaves and
  binary items can be owed rows of other kinds.
- The single-shot lowercase x handle, which uses the same controller
  with one reader.
- Abort, halt, fatal, tee, a debug destination and writables that fail
  the host premises.

<a id="b8"></a>
### B8: Measure rejecting writer stops on ten production captures

TLA tree/l4/flight-wire/TraceRejectionCuts.tla#Submission

At bd1b10d8245d use a repeatable async iterable with fixed digest
`fixed-digest`. Capture one prompt accepting single-item word
yielding 1. Also capture 1360 euros followed by null or empty text,
both prompt and late, at high water marks 1024 and 65536 with
deferred write callbacks. The tenth word is the delayed Promise
variant of LLP 0140 B8. Compare the order of pipe and the error
callback, every write length, return, actual drain position and
the complete wire against the author. Late pipe waits one immediate
and must follow the error callback.

For the two-item late pressured words, write one returns false.
E overtakes the second item and one drain follows write two.
The second item appears in write three. With prompt pressure write
one accepts and two stops. Both items precede E. One drain follows
write three. These are physical observations. They do not establish
the reachability of every abstract queue cut.

## Boundary contract

The producer side is LLP 0135 for this family's queues, with the write
results restricted by LLP 0137. The client
side is LLP 0130 B6–B9 with the accepted word of B3 in place of the
accepting word. The interface is the word `P · E · S` and the count
`w = n - r`. There is no client-to-producer edge.

## Sources

- OBSERVED B8, `Source packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2072@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2088@f732f2ad70f3`
  queue the start row, the items and the error.
- `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`
  emit one regular entry per scalar item.
- `Source packages/react-server/src/ReactFlightServer.js:7691@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5629@f732f2ad70f3`
  queue E.
- `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`
  queues the root model row.
- `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`
  defer the flush.
- LLP 0137 gives the write-bearing entries and the Node write results.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  give the controller, its enqueue and error methods and the read.

## Invariants

The configured checks require regular FIFO order and at most one E,
with X preceding E whenever E is present. They also check the projected
owed item count and the cell and call observations of B4. They compare each bound call with its LLP 0130 B9 outcome when
`r = 0`. The abstract model can stop on X or root, so excluding
non-item suffix entries in the concrete source requires a separate
correspondence.

## Model

`FlightRejectingXFlush` starts after the first pass with X and the root
queued. A producer step queues the next item, then E. A flush takes the
LLP 0135 B2 cut of the regular and error queues: with a free host
result, it can stop on any regular entry. With `Accepting` it cannot.
Flush timing is free. The model records `owed`, the number of items
left when E is submitted. The client dispatches accepted rows in order.
Two readers call after root dispatch, up to `DA` and `DB` times. The
controller follows B4.

`WireShape` checks the regular FIFO prefix and permits at most one E.
If E is present, X must precede it.
`OwedMatchesClient` checks `w = n - owed`. `Storage` checks the cell
law before and after the latch. `ObservationLaw` checks the call law.
`PreservedWithoutOwed` checks the LLP 0130 B9 outcome when `owed = 0`.
`NoEarlyRejection` and `NoItemAfterRejection` hold when no item is
owed.

The main profile has three items, four calls on A and three on B, and
a free host result. The alt profile has three items, two and four calls
and an accepting writable, and also checks both witness properties.
The zero profile has no item and a free host result, and checks both
witness properties too. The main and alt profiles both reach the
E latch and the zero-owed branch. In alt every latch has zero owed.
The zero profile exercises rejection with no authored items, so its
no-item-after-rejection check has no later item to test. Standalone
witness runs on main violate both witness properties. Their
traces show an item owed at E. Each holds X, the root, the items and E
in one flush and stops on X or on the root, so E comes before the root
or before every item. LLP 0137 B4 excludes both stops. So these traces
only show that the abstract rules admit an owed item. They are not
concrete witnesses. The model lets the host stop on any regular entry
and has no bytes, so it over-approximates LLP 0137. Each property has a
fault control: a dropped
residue, E before the regular prefix, a closed test on enqueue, a fast
path that moves the cursor and a stale write index at the latch.

The model omits bytes, framing, row content, the reason and digest,
listener reentrancy (LLP 0130 B9 covers nested calls), `drain` and
detachment, close and EOF. Payloads are tokens. A model trace is not
claimed concretely reachable.

## Rulings

Surplus-read failure remains one counted FAIL with its
exact allowance. Late-pipe failure rules only the LLP 0138
pair a React bug and allows only that case as one counted FAIL. All-order coverage
remains open with no qualified pass. B6 records
conditional conclusions and one proof obligation, not a ruling.

## Verification and completion

At bd1b10d8245d, `pnpm flight rejection-cuts` checks ten production schedules. Changing the first return, dropping a drain or replacing the extra-root write length violates `Submission`. These are R-129 observations.

1. **Checked abstract rules.**

   ```sh
   pnpm flight rejecting-x-flush -- <new report dir>
   ```

   In the archive at `7af62e67`, invoke the shell launcher directly with
   `pnpm exec sh scripts/check-flight-rejecting-x-flush.sh <new report dir>`.

   The script runs main, alt and zero, two witnesses and five fault
   controls. `pnpm check` runs the repository mutants. A pass shows only
   that the finite profiles satisfy the rules.
   [LLP 0139](0139-flight-rejecting-x-induction.explainer.md) describes
   `OwedMatchesClient`, `Storage` and `ObservationLaw` as proposed
   extensions to larger finite sizes. [LLP 0140](0140-flight-rejecting-x-receipt.explainer.md) describes
   complete receipt under fairness premises.
2. **Source correspondence.** B2–B6 with the cited lines and LLP 0137.
   No model run checks it. Run `pnpm check llp-refs` and `pnpm check pairing` in
   this checkout.
3. **Gate grading.** Unchanged. The classification adds no pass or
   fail.
