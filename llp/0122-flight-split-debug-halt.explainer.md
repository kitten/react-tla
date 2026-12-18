# Explicit halt of a split Flight debug Promise

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development transport (Node webpack, explicit configuration)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

Extend [LLP 0121](0121-flight-split-late-debug.explainer.md) to a
console-only Promise whose halt job wins. The debug endpoint transmits an
explicit empty-payload row for its reserved ID. Closing both readers
does not turn that halt into a rejection. This is a source explanation and an
abstract occurrence check in B1–B5. B6 adds a current Node replay.

## Behaviour

### B1: Reach the halt job with an ordinary log argument

Prose-only. Use the same synchronous owned greeting, small unsampled
writes, early main pipe, and healthy write-only split debug setup as
LLP 0121. In the component, create a fresh native Promise with a captured
resolver, log the Promise, then queue a microtask that invokes the
resolver with the same short scalar `'settled'`. Return the same host
element synchronously. Use no custom Promise methods, React status,
other server consumer or alias for the argument.

Capture serializes the argument during the console call. The fresh
within-budget thenable reaches `serializeDebugThenable`. It reserves one
debug unit and one ID P, returns the strong reference `$@<P in hex>`,
and subscribes with null deferred storage. The Promise is still pending
so subscription queues no reaction. The halt job is already queued by
the time the component queues the resolver microtask. First-pass work
and flush run before either job. Halt wins before the resolver runs, and
even a resolver already queued ahead of halt would not put a newly
queued reaction ahead of halt. This does not require abort or a deferred
debug request.

### B2: Spend the reservation on a marker, not on a definition

Prose-only. The first-pass flush drains the same prefixes as LLP 0121.
The W reference does not yet have a completed row for P. Main debt is
zero, and the lone outstanding debug unit keeps debug installed while
main enters CLOSED and ends, after normal successful cache cleanup.
The halt job sets cancellation, queues exactly one debug row
`<P in hex>:\n`, calls `completeWork` and enqueues a flush. This is
an explicit untagged row with an empty payload, not the absence of a row,
a JSON value, an error row, or an H hint. There is no additional ID,
counter increment or main occurrence. The job clears its captured
request and counter. Late native fulfillment still runs its registered
reaction, but the cancellation check returns before it can touch those
captures or emit or schedule anything.

The debug destination alone qualifies for the scheduled flush at
CLOSED. The immediate runs the flush directly, consumes the original
unit on submission of the marker, and ends debug with no second main
end. The no-P control ends debug before main in the first pass.

### B3: Keep the explicit halt through either normal EOF order

Prose-only. With replay on, the W prerequisites C and O already precede
W on debug and there is no blocked earlier console entry. W initializes
synchronously and attempts replay with the strong handle in PENDING
state, not with a scalar. The console host need not subscribe. With
replay off, W does not look up P.

Both normal row readers deliver the empty payload to development
dispatch, which calls `resolveDebugHalt`. If W allocated P, this
transitions the same chunk. If not, dispatch installs a chunk in the map
and halts it. `haltChunk` releases the strong pending accounting and
sets HALTED with null value and reason, clearing listeners without
calling them. Chunk-map retention is not itself a strong lifetime
guarantee for the response. The claim assumes the response is retained.

If main EOF arrives first, it resolves ledger totals (zero debt here)
and leaves the response open. It may arrive before marker dispatch while
P is still pending. If debug EOF arrives first, the marker has already
been dispatched, and the response remains open. The second EOF closes
the non-partial response. Its sweep leaves the mapped HALTED entry
unchanged in either order. By contrast, if a strong P had no row at all,
an existing PENDING entry would error on close and a first lookup of an
absent ID after close would create an errored entry. Neither describes
the explicit marker.

### B4: Separate pending and late demand from authored completion

Prose-only. For benign demand of the W handle via `.then` before the
marker, the listeners register on PENDING and are subsequently dropped.
If the first demand is after the marker, including after both EOFs, the
same handle is HALTED and its `.then` branch neither registers listeners
nor calls either callback. This is intentional non-settlement, not
successful resolution to null or undefined, and not rejection by EOF.
With replay off, there is no log handle exposed by W to demand, though
P's HALTED entry is retained. There is no replay retry at the marker.

P is not an ordinary recipe or an attachment to the authored host. The
greeting has the same M/S (and Te when timed) readiness proof as before,
and can be observed before P dispatch or after both EOFs. When replay
is selected, debug FIFO puts the W attempt earlier than the stack S,
but the attempt's Promise settlement is not an authored prerequisite.

This pair of constructions fixes the authored greeting and can fix the
eventual local scalar, but does not fix diagnostic producer outcomes.
The local Promise is already settled at subscription in LLP 0121 and
pending here. The producer emits a scalar model there and a halt marker
here. Comparing the two is not varying only arrival order for fixed
producer outcomes, and cannot show either equality or failure of
full decoded convergence under that premise. B5 compares the authored observation and diagnostic non-settlement
across the two EOF orders in the bounded occurrence profiles.
Their broader concrete correspondence remains open.

### B5: Check bounded service and discriminating controls

Prose-only. Use external explicit configuration profiles with at most one console entry
and at most one fresh Promise. Primary selects timing, replay and
halt. Alternate varies timing and replay and chooses no log, one
scalar log or one Promise log. Zero keeps only the greeting and both
endpoints. Fold early origin acceptance into the first-pass prefix.
Reserve before halt, accept the marker only on the later flush, and
advance each reader independently over its accepted FIFO prefix.
The model allows a later local fulfillment event with no output,
including after both reader ends. The B1 witness is the particular
schedule whose reaction runs in the first-pass microtask checkpoint.
The other schedules correspond to withholding the local resolver
longer. Eventual local fulfillment is selected to check cancellation,
not needed for client, producer or authored completion.

Check pre-marker subscriptions and first demand after the marker, before
or after shared close,
in each EOF order. Require service of finite producer steps, accepted
rows, both EOFs, ordinary readiness and selected demand, without any
settlement service for HALTED. Every effective action decreases rank and
every maximal trace reaches the bounded terminal observation. Controls
remove the reservation or marker, skip debug-only flush, emit after
cancellation, close at first EOF, block W on its argument, ignore the
marker, retain listeners, reject at close or resolve on late demand.

<a id="b6"></a>
### B6: Check the explicit halt on both reader orders

TLA tree/l4/flight-wire/TraceSplitSource.tla#HaltRead

Change [LLP 0121 B6](0121-flight-split-late-debug.explainer.md#b6)
to enqueue the resolver as a microtask after logging. Require the
same eventual local answer but an empty ID 3 row on debug. Observe
the server halt entry. The replayed handle remains halted and
neither its prefix nor its late registration delivers a value or
error through the turn after late registration. This is a finite
silence check, with no claim about unbounded waiting.

An additional stock Node run connects the two streams to a live
client. It resolves the local Promise in the main reader's end
handler while the replayed handle is pending. Verify that the
producer log and client log carry distinct handles. The debug
stream ends with the empty ID 3 row. After debug EOF the client
handle is halted, the greeting is intact and neither registration
answers through the following turn. These are direct assertions
in `main-eof-resolver.mjs`, separate from the 120 trace histories.
The successful late delivery in LLP 0121 B6 requires fulfillment
before logging in that fixture.

## Boundary contract

B1–B5 use normal development webpack Node split transport with LLP 0121's
unsampled accepting main cut and one fresh console-only native Promise.
No sampled detachment, abnormal transport, partial stream, deferred or
bidirectional debug, arbitrary diagnostic graphs, GC claim, visible
console rendering or stopped investigations.

## Sources

- OBSERVED B6, `Source packages/react-server/src/ReactFlightServer.js:6261@bd1b10d8245d`.
- OBSERVED B6, `Source packages/react-client/src/ReactFlightClient.js:3721@bd1b10d8245d`.

- [LLP 0119](0119-flight-split-greeting.explainer.md) gives the ordinary
  recipe and W attempt. [LLP 0121](0121-flight-split-late-debug.explainer.md)
  gives the small main cut and request scheduling.
- `Source packages/react-server/src/ReactFlightServer.js:6881@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1533@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:1628@f732f2ad70f3`
  locate the argument path, reservation and cancel race.
- `Source packages/react-server/src/ReactFlightServer.js:6220@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5590@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8001@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  locate marker emission, debit and split flush.
- `Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`
  locate console demand and strong lookup.
- `Source packages/react-client/src/ReactFlightClient.js:6124@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3721@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:604@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:365@f732f2ad70f3`
  locate dispatch, allocation, transition and demand.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:130@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`
  distinguish explicit halt from missing input at ordinary close.

## Invariants

One reservation becomes one debug marker and is paid on submission.
FIFO dispatch precedes each reader's EOF. Only the second EOF closes
the response. A mapped explicit halt preserves non-settlement. Authored
readiness is independent of diagnostic demand. The B6 trace checks only its named observations.

## Model

See the [checker](../scripts/flight/split-stream/split-debug-halt.mjs) and
[external bounds](../scripts/flight/split-stream/bounds/split-debug-halt.bounds.json).

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures. This is neither round-wide convergence nor a cutoff.
Sampled main detachment with outstanding debug producer debt remains an
independent obligation.

## Verification and completion

At bd1b10d8245d, `pnpm flight split-source` checks 60 reader histories. A settlement or rejection violates `HaltRead`. These are R-129 observations.

This section owns the shared `split-debug-halt` model recipe. The runs at
`a81c36da` below and at `2b953bfb` in
[LLP 0123](0123-flight-split-halt-detachment.explainer.md#verification-and-completion)
are separate archive evidence.

In the current tree, with its locked dependencies:

```sh
pnpm flight split-debug-halt
```

Then run the current [`split-late-debug`](0121-flight-split-late-debug.explainer.md#verification-and-completion), [`split-writable`](0120-flight-split-writable.explainer.md#verification-and-completion) checks.
Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

In archive `a81c36da` at React pin `f732f2ad70f3`, run the original
abstract explorers and checks:

```sh
pnpm exec node scripts/check-flight-split-debug-halt.mjs
pnpm exec node scripts/check-flight-split-late-debug.mjs
pnpm exec node scripts/check-flight-split-writable.mjs
pnpm run check:llp-refs
pnpm run check:pairing
```


The predecessor LLP 0121 SHA256SUMS digest is
`f277272ee0186f43a4c63c5904bd5a405212366e8e78a5d8cd8ea4ae72ae91ff`.
