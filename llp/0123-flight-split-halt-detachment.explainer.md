# Sampled main detachment with a split Flight debug halt

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development transport (Node webpack, explicit configuration)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

Compose [LLP 0120](0120-flight-split-writable.explainer.md)'s sampled
main capacity guard with [LLP 0122](0122-flight-split-debug-halt.explainer.md)'s
fixed explicit halt. A main drain can submit the halt marker itself.
If the scheduled callback submits it first, that callback cannot
reattach main. Debug can then end while main is detached **only** if
main has no residual producer debt.

## Behaviour

### B1: Consume the sampled entry, not the suffix

Prose-only. Keep the early main pipe, separate installed write-only
debug, both readers, successful synchronous owned greeting and one
fresh pending console-only native Promise of LLP 0122. No new work
from the destinations or normal cache cleanup. The first pass reserves
one debug ID P and one debug accounting unit; W carries the strong
`$@<P in hex>` reference. The debug prefix is submitted first, including
any early origin already accepted at attachment. At the end of that
debug flush the remaining debug unit is a reservation, not a queued
row or unread bytes.

Condition the main cut on the regular loop observing false from
`writeChunkAndReturn`. It has already debited and written the entry,
nulls the main pointer, advances the index and splices through that
entry. Its finally block clears `flushScheduled`, completes staging
and flushes the writable. Under accepting FIFO service the stopped
entry is submitted exactly once. If it was not last, `pendingChunks`
still counts the unsubmitted suffix. If it was last, main has zero
debt but still needs reattachment to issue its end call.

Capacity is reset at batch start, accumulated on immediate writes
and sampled in the regular loop. The trailing write in
`completeWriting` does not update the sampled flag. A false only
there, with no immediate false, does not detach. In the small greeting
where all strings have length times three at most 4096 and the total
encoded main word is strictly smaller than 4096 bytes, only that
trailing submission occurs. The sampled branch is a conditional source
proof, not evidence of a sampled false for those exact bytes.

### B2: Schedule once and let either flush submit the marker

Prose-only. A fresh pending native Promise does not queue its
fulfillment reaction on subscription. After first-pass work and its
flush, the already queued halt job cancels, enqueues the single
`<P in hex>:\n` row, calls `completeWork` and requests a flush.
No new reservation is taken and no debt is paid just by enqueueing.
The component's queued resolver runs after halt and the resulting
reaction returns at the cancellation test before touching the cleared
captures. Use turns after this checkpoint for the competing services,
not an injected drain from inside a write or another microtask
interleaving before halt.

With no pinged tasks and the first-pass finally having cleared the
flag, the installed debug pointer suffices for `enqueueFlush` even
with main null (and even for the unsampled case where main is CLOSED).
It sets the flag and schedules one Node immediate in request context.
The callback clears the flag and calls `flushCompletedChunks` directly,
without testing the flag, status or main pointer. The main writable's
installed drain handler instead calls `startFlowing` with the original
destination. On this live detached request it restores main and flushes
synchronously. CLOSED or already flowing returns without restoration,
and the CLOSING fatal-error branch is outside this source explanation. There is no
matching debug drain resume and no second pipe.

If drain runs before reservation discharge, halt has already queued
the marker under the stated checkpoint. Drain submits it in the debug
loop before visiting main, debits the unit, removes the entry and
completes the debug buffer. Its main finally clears the scheduling
flag, but does not cancel the queued immediate. That callback still
runs. With no new tasks, it cannot resubmit the marker, reattach main,
or repeat either end. A further sampled main stall leaves only its
new unsubmitted suffix or close duty.

If the callback runs first while main is detached, it submits and
debits the marker on debug alone. A later drain sees no marker left to
write. Submission is neither dispatch at the reader nor debug end.

### B3: Apply the end guards after flushing

Prose-only. The outer gate is `pendingChunks === 0`. Under that gate,
normal cache cleanup runs while status is below ABORTING. If
`pendingDebugChunks === 0`, end and clear any installed debug
destination first. End main and mark CLOSED only if its pointer is
installed. With positive debug debt and the debug pointer installed,
end only installed main (setting CLOSED and clearing that pointer),
then return. With positive debug debt and no debug pointer there is
an early return, not a case of this construction. On a last-entry
detach before halt, the positive-debug-debt branch returns without
ending either destination. The TODO at that branch does not change the
pointer test when `startFlowing` reinstalls main and reruns the gate.

| Cut | Residual main debt | Last-entry detach |
| --- | --- | --- |
| First sampled stop, P not queued yet | Neither end | Neither end, request live |
| Callback pays P while main stays detached | Neither end | Debug ends, main remains live but detached |
| Drain pays queued P before attempting main | No end if main still has debt. Debug ends once main exhausts, even on a new last-entry detach | Debug then main end in this empty main flush |
| Drain after callback paid P | Resume suffix; upon exhaustion end installed debug first, then main if installed | Empty main flush ends main without another write |

If a resumed suffix exhausts without a new sampled stop, both ends have
occurred when that drain returns. A new last-entry stop requires one
more drain for main end. In the no-P control debug has no reservation.
In the no-detach P control the original main end precedes marker
submission and debug end, as in LLP 0122. Under eventual real drain
service for each sampled stall, each productive main flush submits at
least one still-owed entry, with at most one additional close-only
flush. The one scheduled callback must also be serviced even if no
output remains.

### B4: Preserve authored readiness and explicit non-settlement

Prose-only. A producer end is a writable `end()` invocation, not
reader EOF. Each attached reader has its own framing state and reaches
EOF only after that endpoint's end and full FIFO delivery. Main EOF
resolves ledger totals with no debt here. Only the second EOF closes
the retained non-partial response; either reader order is permitted
by independent service even when producer ends are debug first.
Neither reader EOF resumes main or pays an unsubmitted row.

W's C and O recipes precede W. With replay selected, W attempts
replay with P pending and does not wait for its settlement. Debug FIFO
forces the marker before debug EOF; main EOF can precede marker
dispatch if debug delivery is withheld. Empty-payload dev dispatch
halts P in the response map, creating the pending entry first if
replay never looked it up. Listeners registered before the marker
are cleared without calls. Demand after the marker, before or after
shared close, neither subscribes nor invokes callbacks. The normal
close sweep does not change HALTED, unlike a missing pending strong
definition. There is no retry or visible console effect claimed.

Authored readiness still needs M and S, and Te when timed (with O
and any earlier recipes implied by the FIFO prefixes), plus local
handler service and demand. There is no dependency on P, end calls
or EOF. It can precede halt dispatch or a close-only main end, or be
observed after both EOFs with retention. The proposed transfer to the fixed authored projection assumes
healthy drain, callback, accepted FIFO input, EOF, handler and
selected demand service without service of P's settlement.

### B5: Check the finite composition

Prose-only. The [checker](../scripts/flight/split-stream/split-halt-detachment.mjs)
uses external [explicit configuration profiles](../scripts/flight/split-stream/bounds/split-halt-detachment.bounds.json).
Track FIFO prefixes by submission and dispatch indices into fixed
words, not as byte arrays. The first-pass boundary folds initial render
and prefix submission (including early N); the initial reservation field
represents the already chosen by-render reservation, not a pre-render
source state. Halt, resolver and cancelled reaction are separate
checkpoint steps. Atomic flushes include ordered end calls. Active
drain and callback are independent actions, including the callback
after a drain clears the flag. The sampled profile includes stops
after any regular entry on any productive flush, or no stop. These
are abstract guards, not reachable byte offsets. Alternate toggles
replay and the presence of the log/P and includes trailing unsampled
false. Zero keeps the greeting, both endpoints, readiness and demand
with no selected diagnostics, timing or pressure.

Check suffix and close-only drains before and after marker submission,
stale callback service, FIFO/end guards, both EOF orders, and all three
demand cuts. Each effective action decreases rank and all terminal
states complete the service skeleton. Controls retain an accepted
entry, sample the tail write, skip debug on drain, suppress a detached
callback or cancel it with the flag, end debug with main debt, emit
after cancellation, close at first EOF, reject HALTED, or notify
on post-marker demand.

LLP 0122 folds reservation with prefix acceptance, starts its reader
steps only after halt, and collapses resolver and reaction. Its
omit-marker injection tests enqueue-time conservation, not closed
missing-input semantics. Its settle-late-demand injection fires only
after shared close. Neither predecessor checker covers the drain and
callback ownership split by itself.

<a id="b6"></a>
### B6: Change drain order with an outlined main suffix

TLA tree/l4/flight-wire/TraceSplitSource.tla#DrainOrder

Compare the complete event suffix after the greeting flush in
[LLP 0120 B6](0120-flight-split-writable.explainer.md#b6).
Complete writes by microtask except in the delayed main case,
where each main callback waits two immediates. With an outlined
main stop, one main and one debug unit remain and main is detached.
In the fast case drain resumes both. In the delayed case a flush
first submits the debug unit with main still detached. Drain then
resumes only the last main unit. Debug end precedes main end in
both. With small main or debug-only pressure, main ends first.
Check the extra halt event only in the scheduled resolver case.
Other event-loop histories and a detached zero-debt main remain open.

## Boundary contract

B1–B5 assume healthy, nonthrowing, non-reentrant writable service.
Those sections fix the emitted producer outcome and use no runtime
or wire probes.

B6 observes the pinned Node server under both Promise outcomes.
Its sampled main stop requires the outlined suffix. Neither that
replay nor B1–B5 establish a sampled stop for the small greeting.
Arbitrary scheduling, wall-clock bounds, abnormal or partial
transport, abort races, tees, ledgers, garbage collection, deferred
or bidirectional debug, other diagnostic graphs and general decoded
convergence remain outside the claim.

## Sources

- OBSERVED B6, `Source packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`.
- OBSERVED B6, `Source packages/react-server/src/ReactFlightServer.js:8407@bd1b10d8245d`.

- [LLP 0119](0119-flight-split-greeting.explainer.md) gives the authored
  dependency and W explanation. LLPs 0120 and 0122 give the capacity and marker
  baselines respectively.
- `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@f732f2ad70f3`,
  `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:218@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`
  give main drain ownership.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:220@f732f2ad70f3`
  distinguish callback, sampled capacity, staging and end.
- `Source packages/react-server/src/ReactFlightServer.js:1533@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1628@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6220@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  locate the reservation, cancellation, marker and scheduled flush.
- `Source packages/react-server/src/ReactFlightServer.js:8006@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  give queue order, detachment and the end guards.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:130@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6124@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:604@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
  distinguish reader EOF, dispatch and halt retention.

## Invariants

Accepted occurrences remain in order and are not producer debt.
Debug submission of P is unique and cannot resume main. Reader EOF
follows full delivery and that producer's end. Shared close preserves
explicit halt. The B6 trace checks only its named observations.

## Model

B5 describes the abstract model. B6 checks observed event order with
`TraceSplitSource` on the current pin.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures. This source explanation is not a cutoff or round-wide
convergence claim. The B6 witness uses padding to reach sampled pressure.
The small greeting in B1–B5 still needs its own byte-level witness
and capacity argument.

## Verification and completion

At bd1b10d8245d, `pnpm flight split-source` checks both Promise outcomes. Lost drain, stale debug debt and invented drain violate `DrainOrder`. These are R-129 observations.

In the current tree, with its locked dependencies:

```sh
pnpm flight split-halt-detachment
```

Then run the current [`split-debug-halt`](0122-flight-split-debug-halt.explainer.md#verification-and-completion), [`split-late-debug`](0121-flight-split-late-debug.explainer.md#verification-and-completion), [`split-writable`](0120-flight-split-writable.explainer.md#verification-and-completion) checks.
Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

In archive `2b953bfb` at React pin `f732f2ad70f3`, run the original
abstract explorers and checks:

```sh
pnpm exec node scripts/check-flight-split-halt-detachment.mjs
pnpm exec node scripts/check-flight-split-debug-halt.mjs
pnpm exec node scripts/check-flight-split-late-debug.mjs
pnpm exec node scripts/check-flight-split-writable.mjs
pnpm run check:llp-refs
pnpm run check:pairing
```


Predecessor LLP 0122 SHA256SUMS digest:
`c1f33bc7bd8590ddc451a3bd1f5acafb2ebdc2b20bd3c99baf0d65c9f46e758d`.
