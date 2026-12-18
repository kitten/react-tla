# Writable cuts for the split Flight greeting

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development transport (Node webpack, explicit configuration)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

Extend [LLP 0119](0119-flight-split-greeting.explainer.md) without changing
its words. Main cannot drain with a debug suffix still owed by React.
It can drain and reach reader EOF while a debug suffix remains unread.
A false writable return alone establishes neither cut.

## Behaviour

### B1: Order producer acceptance

Prose-only. Use the same ordinary synchronous words and restrictions as
LLP 0119, with separate write-only Node debug output and both readers.
Take cuts between synchronous turns after the render builds its word.
Assume healthy nonthrowing, non-reentrant writes, flushes and end calls,
with no extra work induced by the sinks, cache cleanup or handlers.
Each submitted write is accepted once, even on false, and serviced in
FIFO order. Acceptance does not mean delivery to the reader.

The debug destination attaches before the task executes. An early timing
origin already flushed at attachment belongs to the accepted prefix.
The work flush visits the installed debug destination before main,
as does any later pipe or drain flush while debug is installed.
The loop uses writeChunk and ignores capacity. It counts and consumes
both entries after the atomic sentinel, including the empty B body
when present, though that body sends no bytes. It splices the written
prefix and completes and flushes the debug host buffer before main.
In this family all debug debt is represented by completed entries and
none can be produced later. While main has no accepted occurrence,
debug may still be queued at the start of the work flush. Once any main
regular occurrence is accepted, all debug producer debt is zero.
In particular main drained with producer debug debt is unreachable.
The converse, debug drained with all main still queued, is reachable
by deferring the first pipe until after work flushes. The neighboring
split producer close branch for nonzero debug debt has no witness here.

### B2: Retain only the unsubmitted suffix

Prose-only. Main decrements debt before writing each regular entry.
An observed false clears its request destination pointer, advances the
index past that entry and splices the consumed prefix. Even then the
finally block completes writing and flushes buffered output. Each word
at a cut partitions in order into the delivered prefix, accepted unread
transport and React's unsubmitted suffix. Each transfer changes ownership
once. Count logical occurrences rather than host writes, since batching
can split or merge them. Count B with its empty-body accounting, not an
empty reader callback.

The installed main drain listener calls startFlowing with that same
destination. This restores the pointer on the live request and flushes
any suffix. Initial pipe, not drain, attaches a previously unpiped
destination. Split debug has no matching drain listener and does not
detach due to capacity. Its sink services already accepted output.
Neither debug drain, a second pipe nor client EOF resumes main.

The Node host starts a batch with fresh capacity and a 4096-byte staging
view. Immediate writes accumulate false in a flag sampled by
writeChunkAndReturn. The residual submission by completeWriting
does not update that flag and its return is ignored. For a small
representative with each main string below the raw-string cutoff and
the whole encoded main word strictly smaller than the view, the only
main host write is that final submission. It may return false without
pausing the producer or leaving any suffix. If an immediate false is
sampled, a retained suffix exists only if the stopped entry was not
last. The sampled case is a source guard, not a byte-level witness that
this small greeting reaches it.

### B3: Separate end calls, buffered EOF and readiness

Prose-only. With zero debt on both words React calls debug end and
clears its pointer first. If main is still installed it sets CLOSED
and calls main end, then clears the pointer. A sampled last-entry false
would leave main empty but detached. Debug then ends while the request
stays live, and main drain reinstalls main to close without writing
another row. A sampled earlier false with remaining main debt allows
neither close. An unsampled final false defers neither close.

The nearest normal cut in the requested direction has both producer
end calls already made, with all main bytes delivered and main reader
EOF observed, but debug withheld at a prefix before S. Independent
healthy FIFO buffers permit this by taking both words and servicing
main first. This construction also works with a false return on the
small representative's final submission. The remaining finite debug
suffix belongs to the bridge, not the producer. Debug EOF and projection
readiness have not occurred. The named debug-EOF-first witness reverses the reader order. Each EOF
follows its own end call and full delivery. Main EOF resolves ledger
totals with no ledger debt. Only the second EOF synchronously closes
the response. Neither end call is a reader EOF and neither EOF pays a
decoder debt.

LLP 0119 derives readiness from parsed input and local handler service.
B needs the later debug alias header. The host needs M and S, and Te
when timing is on. The recipes are available without EOF or replay.
Normal close with retained response does not discard received complete
recipes. Readiness service and demand remain separate and can complete
before EOF or with both EOFs already recorded. When selected, replay
occurs at W dispatch before the host tail without waiting for either
end or the value read.

### B4: Complete under explicit service

Prose-only. Assume first pipe if not attached, main drain service for
sampled stalls including a close-only stall, ordered completion of
accepted writes, delivery and EOF service for both readers, successful
local handler service, retention and eventual demand. These are service
premises, not guarantees of arbitrary sinks or a time bound. In
particular the bridge must not forever withhold main drain or debug
delivery awaiting an observation that depends on them.

The debug loop drains once, apart from any preaccepted origin. Each
effective main flush with work submits at least one remaining entry,
and there is at most one further empty flush to close main. There is
no producer replay. Remaining buffered input and EOF debt are finite,
and the inherited readiness graph is finite and acyclic. The B5 occurrence check compares the fixed authored projection and
selected console attempt across the configured reader schedules.
Transfer to concrete reader timing remains open.

### B5: Check the occurrence abstraction

Prose-only. Use externally supplied primary, alternate and zero
profiles. Normalize early accepted N into the front of the debug
transfer. A flush is atomic to external observers, with an ordered
list of producer end calls. Reader transitions summarize the parser
steps from LLP 0119. The W witness records a dispatch milestone when
replay is selected, not a separate replay transition or an observed
host effect. Demand, readiness service and EOF are separate.
In the finish-only profile the unsampled true and false have the same
transition. The observed profile overapproximates the positions of a
sampled false, so its pause witnesses are not byte-level reachability
claims.

Check ordered ownership, debug precedence, producer and reader end
guards, readiness and progress. Each nonterminal state has a service
successor. Each effective action decreases a rank counting queued
occurrences twice, buffered occurrences once, and outstanding close,
EOF, readiness and demand steps once. Faults stop debug early, keep
a false-returning main entry after acceptance, close at first EOF, or
grant readiness at main EOF.

<a id="b6"></a>
### B6: Separate a false staging write from a sampled stop

TLA tree/l4/flight-wire/TraceSplitSource.tla#WriterReturns

On [LLP 0095 B4](0095-flight-debug-sideband.explainer.md#b4)
use high water marks 65536 or 1. A small main has one write,
accepting or false without a drain. With 5000 padding characters
require the outlined T header and three writes. Press main or
debug separately. Every write on the pressed endpoint returns
false. The other endpoint accepts each write. Debug always has
three writes and its false returns do not detach main. Check drains
and exact debt separately in [LLP 0123 B6](0123-flight-split-halt-detachment.explainer.md#b6).

## Boundary contract

B6 uses the separate pinned Promise greeting and live writable cuts.
B1–B5 use prebuilt words and healthy buffered service. In those
profiles late debug production, partial or failed
transport, reentrancy, tees, ledgers, bidirectional debug, abort races
and general split close are excluded.

## Sources

- OBSERVED B6, `Source packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`.
- OBSERVED B6, `Source packages/react-server/src/ReactFlightServer.js:8407@bd1b10d8245d`.

- `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:204@f732f2ad70f3`
  and `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:218@f732f2ad70f3`
  install debug and the main drain listener.
- `Source packages/react-server/src/ReactFlightServer.js:8006@f732f2ad70f3`
  drains debug. `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  consumes main rows. `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  gates close. `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`
  restores main flow.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:220@f732f2ad70f3`
  distinguish staging, capacity and end calls.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  coordinates reader input and EOF.
  `Source packages/react-client/src/ReactFlightClient.js:6570@f732f2ad70f3`
  closes the response. LLP 0119 supplies the paired client dependency proof.

## Invariants

The model checks conserved occurrence order, close ownership and
readiness. The finite checker is not a new TLA contract.

## Model

See the [checker](../scripts/flight/split-stream/split-writable.mjs) and
[external bounds](../scripts/flight/split-stream/bounds/split-writable.bounds.json).
Zero removes timing, the optional argument, replay and sampled pressure,
while retaining the mandatory endpoint and demand skeleton. Alternate
varies all four dimensions.

## Rulings

This evidence supplies no a pass for all arrival orders, cutoff or round-wide
convergence claim. Flight scope records the
accepted the bounded delivery checks at the checked bounds with the counted surplus-read failure and
Late-pipe failure failures. The general arrival-order claim is outside the credited
scope. [R-153](0090-flight.explainer.md#r-153) records the final finite verification
disposition of R-103–R-107. Automatic safety review stopped the
R-104 Row 70 runtime check. Separately, the executable profile remains
outside landed ancestry, so the landed corpus has no executable Row 70
checker. Row 70 earns no positive runtime correspondence credit.
Repository workflow
allows pushing completed work and fast-forwarding main on this private
repository. LLP 0121 separately treats one late debug reservation at main
exhaustion.

## Verification and completion

At bd1b10d8245d, `pnpm flight split-source` checks five pressure schedules for each outcome. Changed final return and lost debug write violate `WriterReturns`. These are R-129 observations.

This section owns the shared `split-writable` model recipe. Keep each
split-debug evidence run tied to the archive recorded for that run.

In the current tree, with its locked dependencies:

```sh
pnpm flight split-writable
```

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

In archive `2d5290c5` at React pin `f732f2ad70f3`, run the original
abstract explorers and checks:

```sh
pnpm exec node scripts/check-flight-split-writable.mjs
pnpm run check:llp-refs
pnpm run check:pairing
```


Prior LLP 0119 SHA256SUMS digest:
`d21a79c35c6fce3e622ec825f8f3067f5c40e9e9f39e021d61aa8f0f5d3f5a7a`.
