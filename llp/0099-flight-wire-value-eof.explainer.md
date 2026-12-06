# Ordinary Flight values at normal Node EOF

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node client and server (Q18)
**Date:** 2026-12-06

## Intent and status

This closes the normal-EOF step for a directly authored native Uint8Array
root or a single native Promise fulfilled with that value, in a root record
with one field. It extends [LLP 0097](0097-flight-wire-binary.explainer.md)
and sharpens the remaining EOF boundary in
[LLP 0098](0098-flight-wire-constructors.explainer.md). The source proof is
for `f732f2ad70f3334c7631b4cf7da413b0471521ea`. The React 19.3.1
development and production replays are black-box evidence.

## Behaviour

### B1: Successful EOF follows the referring model

TLA tree/l4/flight-wire/FlightWireValueEOF.tla#SuccessfulEnd
TLA tree/l4/flight-wire/FlightWireValueEOF.tla#Completes

Normal producer completion delivers the ordinary binary definition before
its referring model row, including for the empty word. The completed
Uint8Array has the authored native kind, byte length and ordered bytes
whether observed before or first demanded after Node EOF.

### B2: A framing boundary is not a successful producer terminal

TLA tree/l4/flight-wire/FlightWireValueEOF.tla#Framing

A positive-length ordinary binary payload is not published until its last
byte arrives. An empty payload whose comma ends an input chunk is not
published until the parser processes a further nonempty input chunk. At that
point it consumes zero bytes of the next row for the empty payload. In the
successful placements here the referring model supplies the needed input.

### B3: Inline scalars and valid Dates retain their values

Prose-only. Equality is SameValue for primitives, and native Date kind and
epoch milliseconds for valid Dates. A dense authored array of these leaves
retains its own indices, including a present undefined index. This does not
assert preservation of an own undefined record field or Date identity.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`
  puts the fulfilled value on the Promise task. The root and that task both
  take the destructive model pass at
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`.
- `Source packages/react-server/src/ReactFlightServer.js:5111@f732f2ad70f3`
  dispatches ordinary Uint8Array serialization before task output.
  `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  queues the definition and returns a fresh ID reference.
  `Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`
  writes the length header and byte window.
- `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`
  queues the model on the regular queue.
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  drains that queue, accounting for both pieces of the binary definition.
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  gates successful close on the pending count.
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:220@f732f2ad70f3`
  ends the destination.
- `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
  retains framing state across input slices.
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  installs the fresh value.
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  registers data and end without feeding input at end.
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6570@f732f2ad70f3`
  implement close. The retained model initialization is at
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`.
- `Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`
  encodes special numbers, undefined, Date and BigInt.
  `Source packages/react-server/src/ReactFlightServer.js:4576@f732f2ad70f3`
  escapes leading dollars. The nested Date path uses native toJSON at
  `Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`
  and adds the marker at
  `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`.
  `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`
  reverses the escaping and markers, and
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  revives array slots in place.

## Invariants

- INV-WIRE TLA tree/l4/flight-wire/FlightWireValueEOF.tla#SuccessfulEnd
- INV-WIRE TLA tree/l4/flight-wire/FlightWireValueEOF.tla#Completes
- INV-WIRE TLA tree/l4/flight-wire/FlightWireValueEOF.tla#Framing

## Model

### Successful producer and consumer states

Use LLP 0097's fixed same-realm Uint8Array and byte bounds. Assume ordinary
successful rendering with empty manifests, no other tasks beyond the
placement, no debug sideband, no cancellation or transport errors, and
complete delivery in order with no storage mutation. Development
diagnostics on the main channel may interleave without supplying model
values. A native Promise can settle before or after client demand. The
staged capture lets the initial handle row out before fulfillment.

In either placement the task model pass encounters the Uint8Array and
returns a **string reference**, not the object. Therefore the task's
terminal-value branch stringifies the reference and queues a model row,
rather than taking the direct binary branches of `emitChunk`. The binary
header and payload were queued first in the same regular queue and cost
two pending units. The referring model costs the task's own unit.
Backpressure can delay the drain but cannot skip the remaining model
or turn a definition into the last task row. Pending reaches zero for
normal producer close only after the required writes, including the
model. For the Promise placement the initial root row names the strong
handle and the fulfilled task supplies its result.

Apply the byte-prefix argument of LLP 0097. A positive word dispatches
on the slice containing the last payload byte, even when that byte is
also the end of the input slice. For zero length the comma sets the
payload state. If the current input ends there, the loop guard delays
dispatch. The next nonempty input necessarily exists because the model
follows the definition. It lets the decoder dispatch the empty word
before taking any following row byte. In either case the definition is
installed at a fresh ID before initialization of the referring model.
An early observer can resolve before EOF. A late observer initializes a
retained model and reads the already installed buffer. EOF neither
reinitializes either slot nor errors the ordinary initialized buffer,
which has no stream controller. It does not convert the retained model
into a pending chunk.

### Conditional framing and stream boundary

A framing state can be incomplete between deliveries, or can have zero
remaining length without having executed the empty dispatch. If delivery
were interrupted there, the end handler would not supply another parser
iteration or publish a partially buffered ordinary value. This follows
from the callback and parser loop, not from a replay of interrupted input.
Neither case is a reachable successful end for these placements. This
does not rule out direct binary emissions in other producer paths. Byte
stream `b` operations may enqueue partial slices to a stream controller
and have their own `C` close operation (LLP 0098 B3). Neither operation
occurs in the binary value delivery here.

### Bounded check

The abstraction projects out diagnostics and uses a token for each of
the initial handle row (when present), the binary header through its
comma, and the referring model row. It retains one token per payload byte
and explores all ordered partitions at this granularity. Installation
depends on the cursor crossing the dispatch point. For the empty word
the model token also supplies the next input. End, demand and observation
are separate steps. Normal End is only enabled after the full plan and
does not erase a value. Weak fairness suffices because nonstuttering
progress is finite and at least one progress step is enabled until
observation and EOF. This is a bounded order, readiness and retention
check, not a model of the raw header parser or native allocation.
Under Q48 the configs use four, eight and zero payload bytes. Sensitivity
checks reject positive-prefix publication, premature end, forgotten
installation at end, and missed empty dispatch.

### Scalar leaves

For short strings on the inline path the extra dollar is inverted before
marker dispatch. JSON escaping preserves their code units, including
escaped lone surrogates. Null, booleans and finite numbers except negative
zero use the JSON value round trip. Explicit markers separate negative
zero, both infinities, NaN and undefined. Decimal BigInt output and
BigInt parsing preserve sign and magnitude without a Number conversion.
A direct valid Date takes the Date branch and a nested valid Date yields
its ISO string via native toJSON before the original-value check marks it.
The decoder parses that ISO string and constructs a native Date for the
same epoch milliseconds. The array reviver writes each original index in
order, even when its decoded value is undefined. Restrict these claims
to built-ins without overrides and dense arrays without extra properties.
No claim is made about invalid Dates, the large-text path, or native
object identity.

## Rulings

No new projection or failure in this fragment. Byte windows use Q52,
and the scalar oracle does not hide a change in negative zero, NaN, or
array index presence. The existing source-documented own-undefined
record loss remains R-087. Q1–Q54 are unchanged, Q55 remains open, and
the public rendering scope is unchanged.

## Verification and completion

```sh
pnpm exec sh scripts/check-flight-wire-value-eof.sh "$tlc_jar" "$report_dir"
NODE_ENV=development pnpm exec node harness/flight-wire-value-eof.mjs pin
NODE_ENV=production pnpm exec node harness/flight-wire-value-eof.mjs pin
NODE_ENV=development pnpm exec node harness/flight-wire-value-eof.mjs release
NODE_ENV=production pnpm exec node harness/flight-wire-value-eof.mjs release
```

For both lengths on both builds, root value rows were `1:o` then
`0:model`; Promise value rows were `0:model`, fulfillment, `2:o`, then
`1:model`. Development prepended an unnumbered `N` row. Release
development also recorded a `1:D` timing row between the definition and
Promise result. The last model bytes preceded readable end, with writable
finish also recorded. There was no protocol terminal row. Both the
original write boundaries and single-byte chunks preserved the exact
wire. Each schedule checked early fulfillment by the last input phase
and unchanged at end, or first demand after end. Scalar results use an
independently instantiated authored oracle with SameValue checks,
index presence and epoch-millisecond Date checks. The reports carry
the write bytes, row order, Node events, observations and bundle hashes.

This does not close INV-WIRE. Remaining work includes other task and
direct-emission paths, mixed values and streams, wider constructor and
dependency composition, unrestricted legal delivery, and general
decoded-model convergence. Interrupted ordinary-binary delivery is
described only at the framing level. Final-tree correspondence is separate.
