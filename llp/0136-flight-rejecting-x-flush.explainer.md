# Ordinary Rejecting X over a healthy Node writable

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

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

- **No owed item at E.** The LLP 0130 B6–B9 result holds without the
  accepting premise.
- **An owed item at E.** The source gives a different client
  observation. This case needs a host write result that LLP 0135
  admits as a free input. This LLP does not show that a concrete
  Node writable returns it. B6 records the observation and the proof
  obligation, not a runnable reproduction.

It does not extend Q64, it makes no Q65 ruling and it does not advance
Q62.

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
`P · S` is X, the root, `y1..yn`, and `P` contains X. `S` contains the
`r` owed items. It contains the root only if one flush holds X, the
root and E and stops on X. The first pass flushes in the same job as
its walk when the destination is set
(`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`),
and E is queued only in a later promise job. So this needs a `pipe`
after the first pass.

LLP 0100 complete FIFO framing dispatches the rows in this order. So
when the client dispatches E, it has dispatched exactly `w` item rows.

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
successor, as in LLP 0130 B6. So LLP 0130 B6–B9 hold, including the
B8 extra-call disagreement and the Q64 status. The LLP 0130 B6 premise
"no capacity stop during regular submission in the flush that sees E"
weakens to `r = 0`. Each of these is sufficient for `r = 0`:

- The writable accepts every in-loop write of the flush that submits E.
- The first false sample of that flush is on its last regular entry
  or in its error loop.
- That flush starts with no item in its regular queue.

The successful terminal C is a regular row, so it stays in FIFO order
behind the items. The successful family of LLP 0130 B1–B5 therefore
gets no owed rows from a stop. Only the error terminal crosses queues.

**Case `r ≥ 1`.** Then `w < n`. The result is not preserved:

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

### B6: Abstract permissions and source-established facts

Prose-only. The two cases have different bases:

| Fact | Basis |
|---|---|
| Queue contents and order (B2) | Source |
| Accepted word for a given sequence of write results (B3) | Source, through LLP 0135 B2–B4 under its host premises |
| Cell law and call law for a given word and call timing (B4) | Source |
| `r = 0` with an accepting writable | Source with the LLP 0130 B6 premise |
| A flush that holds E and an item samples false before that item | Free input of LLP 0135. Admitted by host premises 1–4. Not shown for a concrete Node writable |

The queues can hold E and an item in one flush. The yield and
rejection reactions are promise jobs. `enqueueFlush` defers the flush
to an immediate
(`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`).
A stopped destination also keeps rows queued until `drain`. These
facts only put the rows in one snapshot. They do not supply the false
sample.

So the `r ≥ 1` observation follows from source when the false sample
is given. It is an ordinary semantic counterexample to the `r = 0`
observation only if a healthy Node writable can return that false.
Two proof obligations stay open:

1. From the Node writable contract at a pinned Node version, show a
   writable that meets host premises 1–4 and returns false from a host
   write on regular entry `k` of the flush that submits E, with an item
   after entry `k`.
2. Decide whether host write results are among the schedules that
   INV-WIRE and Q62 compare. This is a decision, not a source fact.

This LLP does neither. It records no runnable reproduction.

### B7: Open branches

Prose-only. These branches stay open:

- The two proof obligations of B6.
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

## Boundary contract

The producer side is LLP 0135 for this family's queues. The client
side is LLP 0130 B6–B9 with the accepted word of B3 in place of the
accepting word. The interface is the word `P · E · S` and the count
`w = n - r`. There is no client-to-producer edge.

## Sources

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
- `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`
  defer the flush.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  give the controller, its enqueue and error methods and the read.

## Invariants

The accepted word keeps regular FIFO order and places E once, after X.
The client's write index at E equals `n - r`. Every cell holds the
item, reason or late item that B4 gives. The non-fast calls of each
reader bind to consecutive cells. With `r = 0`, every bound call has
its LLP 0130 B9 outcome.

## Model

`FlightRejectingXFlush` starts after the first pass with X and the root
queued. A producer step queues the next item, then E. A flush takes the
LLP 0135 B2 cut of the regular and error queues: with a free host
result, it can stop on any regular entry. With `Accepting` it cannot.
Flush timing is free. The model records `owed`, the number of items
left when E is submitted. The client dispatches accepted rows in order.
Two readers call after root dispatch, up to `DA` and `DB` times. The
controller follows B4.

`WireShape` checks the regular FIFO prefix, one E and X before E.
`OwedMatchesClient` checks `w = n - owed`. `Storage` checks the cell
law before and after the latch. `ObservationLaw` checks the call law.
`PreservedWithoutOwed` checks the LLP 0130 B9 outcome when `owed = 0`.
`NoEarlyRejection` and `NoItemAfterRejection` hold when no item is
owed.

The main profile has three items, four calls on A and three on B, and
a free host result. The alt profile has three items, two and four calls
and an accepting writable, and also checks both witness properties.
The zero profile has no item and a free host result, and checks both
witness properties too. In main, both witness properties fail. Their
traces show an item owed at E. One trace uses a late `pipe`, so E
comes before the root. Each property has a fault control: a dropped
residue, E before the regular prefix, a closed test on enqueue, a fast
path that moves the cursor and a stale write index at the latch.

The model omits bytes, framing, row content, the reason and digest,
listener reentrancy (LLP 0130 B9 covers nested calls), `drain` and
detachment, close and EOF. Payloads are tokens. A model trace is not
claimed concretely reachable.

## Rulings

Q1–Q64 and R-088 are unchanged. Q64 remains one counted FAIL with its
exact allowance. Q62 remains open with no qualified pass. Q65 is next.
B6 records an observation and its proof obligations, not a ruling.

## Verification and completion

1. **Checked abstract rules.**

   ```sh
   sh scripts/check-flight-rejecting-x-flush.sh <new report dir>
   ```

   The script runs main, alt and zero, two witnesses and five fault
   controls. `pnpm check` runs the repository mutants. A pass shows only
   that the finite profiles satisfy the rules.
2. **Source correspondence.** B2–B6 with the cited lines. No model run
   checks it. Run `pnpm check:llp-refs` and `pnpm check:pairing` on the
   exact committed archive.
3. **Gate grading.** Unchanged. The classification adds no pass or
   fail.
