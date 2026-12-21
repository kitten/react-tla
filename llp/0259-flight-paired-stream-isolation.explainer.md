# Buffer isolation for successful paired Flight streams

**Type:** Explainer
**Status:** Active
**Systems:** webpack Node Flight, one main FIFO. Paired model and adapter on
the production pin. Detachment probe on both builds and in both modes.

## Intent and status

[R-100](#r-100) identifies a client bug. A decoded array can lose its
contents when a different stream takes ownership of the same allocation.
[Row 70](0090-flight.explainer.md#r-104) has a positive result under the
specific delivery contract below. Ordinary Node delivery can violate
isolation even if the sender never touches a buffer again.

## Behaviour

### B1: Each byte handoff has exclusive backing storage

TLA tree/l4/flight-wire/FlightPairedDelivery.tla#Exclusive,
TLA tree/l4/flight-wire/FlightPairedDelivery.tla#Delivered.

At each native byte enqueue, no parser suffix, buffered fragment,
installed definition, writer input, queued item or retained observation
may still need that backing allocation. Disjoint ranges can alias the
same allocation. Keep the producer windows stable, use transferable
storage, and assume successful allocation and no external mutation.

The fixed adapter ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/object-streams/paired-isolation.mjs`)
takes one of two captured 156-byte words. Split before **each** byte
frame header, plus one extra cut in 0 through 156 inclusive. Coalesce
duplicate cut points, ignore empty slices and deliver all slices in
order. Copy each slice into its own exact-size allocation. A separate instrumented replay
checks identity and extent at the actual parser callback, then checks
detachment at return. It knows the two frame locations from the authored
word. Searching arbitrary binary inputs for header-shaped bytes is unsafe.

The first frame starts at offset 38 or 138. Each frame occupies seven
bytes, five of header followed by two of payload. For an end offset
strictly inside the payload or exactly at its end the parser transfers
the callback allocation. If a suffix remains after a complete payload
it copies the offered byte window. `Exclusive` checks that each transferring
callback starts at or after the corresponding frame start. Such a callback
contains no earlier ordinary input. The header contributes only parsed
scalars, and a partial byte payload is forwarded immediately. Every
other callback uses different storage. Therefore the transfer cannot
invalidate a live view, even after the reader has finished. The allocation
and callback premises are checked by replay, not inferred from wire IDs.

### B2: Isolated delivery preserves both local prefixes

TLA tree/l4/flight-wire/FlightPairedStream.tla#FIFO,
TLA tree/l4/flight-wire/FlightPairedStream.tla#Handles,
TLA tree/l4/flight-wire/FlightPairedStream.tla#BytePrefix,
TLA tree/l4/flight-wire/FlightPairedStream.tla#ObjectPrefix,
TLA tree/l4/flight-wire/FlightPairedStream.tla#LocalService,
TLA tree/l4/flight-wire/FlightPairedStream.tla#Completes.

Project a callback onto successive ordered byte receipts in the paired
product. Each ordinary row dispatches only at its end. Each byte payload
extends the unread queue by its bytes in order. A concrete default read
removes a positive prefix, preserving the equality of read plus queued
bytes with the received payload prefix. Model steps inside one callback
allow extra interleavings. The projection inserts no public reads inside
an uninterrupted parser call.

The root exposes distinct byte and object handles. The head owes a
Blob/view record until the Blob writer resolves. The text and object
close queue behind it if necessary. An object read advances the prefix
of ordered effects. Byte close permits done after its queue empties.
The driver admits exposure once the root arrives and each eligible
object read, byte prefix length and terminal byte read before or after EOF.
EOF follows a sealed, completely received word and supplies neither a
writer input nor a terminal effect. B1 lets the model retain ordinary
values across byte receipts. The native check supplies Blob bytes,
retained view contents, handle distinction and both actual done results.
The model abstracts value identity by role and erases call timing and
default-read segmentation.

The checks compose at the consumed offset. In each schedule the
delivery cursor advances to 156. Expanding those intervals in order
consumes exactly the row lengths of the same product word. Publication
can precede receipt, and native demand is restricted to the two tested
schedules. Under accepting producer, delivery, writer and reader service,
every nonstuttering step advances a bounded prefix or a one-way flag.
Weak fairness of delivery and of the product's next step excludes an
infinite idle suffix before completion. Neither proves host service.

## Sources

- [LLP 0104](0104-flight-byte-object-product.explainer.md) defines the
  authored roles and local projection. [LLP 0163 B8](0163-flight-stream-ready-successors.explainer.md#b8-a-bounded-production-reader-preserves-the-delivery-readiness-and-completion-roles)
  covers a blocked head and ready successor.
- At React `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`,
  `packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:79–84`
  forwards each data callback to the binary parser.
  `packages/react-client/src/ReactFlightClient.js:6283–6301,6328–6336`
  constructs views and selects transfer or copy. Lines 5881–5889 retain a
  contiguous unsigned-byte view. Lines 3789–3803 and 3996–4003 route the
  stream value to native enqueue.
- Node 24.22.3, `internal/webstreams/readablestream:3255–3270`,
  transfers the entire backing store in `readableByteStreamControllerEnqueue`.
  The [minimal probe](../examples/flight/retained-view.mjs)
  checks that call boundary separately from the public replay.

## Invariants

- INV-PAIRED-DELIVERY-EXCLUSIVE TLA tree/l4/flight-wire/FlightPairedDelivery.tla#Exclusive
- INV-PAIRED-STREAM-FIFO TLA tree/l4/flight-wire/FlightPairedStream.tla#FIFO
- INV-PAIRED-STREAM-HANDLES TLA tree/l4/flight-wire/FlightPairedStream.tla#Handles
- INV-PAIRED-STREAM-BYTES TLA tree/l4/flight-wire/FlightPairedStream.tla#BytePrefix
- INV-PAIRED-STREAM-OBJECT TLA tree/l4/flight-wire/FlightPairedStream.tla#ObjectPrefix
- INV-PAIRED-STREAM-LOCAL-SERVICE TLA tree/l4/flight-wire/FlightPairedStream.tla#LocalService

## Model

[FlightPairedDelivery](../tree/l4/flight-wire/FlightPairedDelivery.tla)
checks the parser boundary for both frame locations and all 157 extra
cuts. [FlightPairedStream](../tree/l4/flight-wire/FlightPairedStream.tla)
restricts the earlier product to two producer orders. Both begin with
byte start, object start and root (4, 4 and 30 bytes). Handles 1 and 2
correspond to the root's byte and object fields respectively.

| First producer | Captured suffix in wire order |
| --- | --- |
| Byte | byte 1, byte 2, byte C, view, head, text, object C, Blob part, Blob model |
| Object | view, head, Blob part, Blob model, text, object C, byte 1, byte 2, byte C |

The byte windows are `[58,10]` and `[0,255]`. The head holds a Blob of
type `text/x-object-stream` containing `[255,0,10,58]` and a view
`[58,10,0,128,255]`. The successor is `ready:🍐` followed by LF. The
object rows occupy 10, 29, 16 and 4 bytes, and the writer rows 9 and
32. The byte close adds four bytes after the two seven-byte frames.

## Rulings

Credit this fixed program, both authored words, the B1 adapter and two
default demand schedules on the production pin. Before the first write, the harness schedules both
drains to start when the root resolves. It yields at the extra cut,
so a root completed later can delay the first read until EOF. The second waits for EOF before requesting either drain.
This is a finite result for the public Node reader behind the adapter.
Broader authors,
unrestricted transport, BYOB, other endpoints, shared writers, active
metadata, pressure, errors and cancellation remain outside it.
The [historical audit](0093-flight-wire.explainer.md#paired-stream-audit)
at `fa03a8e2` explored 105 abstract orders and 243,750 states under
assumed isolation. It contributes no extra coverage or cutoff.

## Verification and completion

Run `react-tla check --only FlightPairedDelivery --only FlightPairedStream --workers 1 --jobs 4 --timings`.
Everystate 0.4.13 exhausted 1,562 delivery states and 5,998 paired
states. All 20 controls reached their specified violations (13 faults
and seven reachability witnesses). In particular removing both frame
cuts for the object-first word at 145 violates `Exclusive`. Dropping
only the second mandatory cut tests the stronger frame contract.
Removing fairness permits an idle suffix.

Run `pnpm exec vitest run conformance/flight/cases/object-streams/paired-isolation.test.mjs`.
Both words × 157 extra cuts × two demand schedules passed all 628
paired drains on the unmodified public client. An instrumented client
repeated the same 628 schedules to verify the callback premise. The
shared-allocation controls deliver the first 144 or 145 bytes of the
object-first word together. Both the partial and exact payload end
detach the retained view on both clients. These are targeted checks with no
gate allowance.

<!-- Ruling records -->

## R-100

REACT-BUG, UPSTREAM-BUG. On Node 24.22.3 the public webpack Node client
loses a sibling Uint8Array when byte enqueue transfers their shared
allocation. Reproduced on the pin and 19.3.1, development and production.
The server runs in another process. It encodes
`[Uint8Array.of(65), byteStream]`, with a single stream byte 66 and close.
The 34-byte production body below uses escaped line feeds.

```text
1:o1,A2:r\n0:["$1","$2"]\n2:b1,B2:C\n
```

An installed package can inspect the fixed production capture without a
renderer. The offline grade checks the input, the failing cut and all three
controls. It gives no credit for a fresh runtime observation.

```js
import { gradeIncident, replayLadder, reproduceIncident } from '@0no-co/react-tla/models'

const row = replayLadder().find(item => item.id === 'R-100')
console.log(row.capture, gradeIncident(row.id, row.capture))
```

For fresh release evidence, install matching React, React DOM and
`react-server-dom-webpack` 19.3.1 peers in the consumer project. On the
tested Node 24.22.3 host, run from that project's root.

```sh
node --input-type=module -e "import { reproduceIncident } from '@0no-co/react-tla/models'; console.log(await reproduceIncident('R-100'))"
```

The default is release production. Use `{mode: 'development'}` to include
the timing prefix. The reported cuts exclude that prefix. For a separate
main run, pass `{source: 'main', artifacts: '/path/to/react-tla/.react'}`
with the matching source and build stamps. The first pass observes all
cuts publicly. A separate diagnostic pass at cut 30 copies just the offered
byte. A caller checking only the final stream byte can miss the detached
sibling. The adjacent cuts 29 and 31 and the copied byte must preserve 65.
The positive isolation check above has its own framing and allocation
premises. None of these results grants arbitrary buffer reuse.

Run `NODE_ENV=production node node_modules/@0no-co/react-tla/examples/flight/retained-view.mjs release`
and repeat with `NODE_ENV=development`. The `pin` target requires the built checkout. Each run tries every single
cut including endpoints, preserving the development timing prefix. Only
the cut after body byte 30 (plus that prefix) detaches the array. The
reader still returns 66 then done. At the completed root and drain
boundary the retained view has length zero instead of one. One byte
earlier splits before the payload and one byte later leaves a suffix
that forces copying. Both preserve 65. This is a minimal two-value
author with one nonempty byte per role, independent of Blob writers,
a second stream, adapter instrumentation or producer buffer reuse.

Each nonempty delivery uses a fresh allocation exactly once. A bare
PassThrough preserves that allocation. In a separate diagnostic replay,
the native byte controller receives a one-byte view whose buffer still
contains 65 in a disjoint range. It detaches during enqueue. Copying
just that offered byte preserves both values. React controls the unsafe
alias, while native transfer is expected. No sender reuse or caller
contract breach is needed. The positive Row 70 claim requires B1.
