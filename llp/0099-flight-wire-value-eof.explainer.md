# Ordinary Flight values at normal Node EOF

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node client and server (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

This closes the normal-EOF step for a directly authored native Uint8Array
root or a single native Promise fulfilled with that value, in a root record
with one field. It extends [LLP 0097](0097-flight-wire-binary.explainer.md)
and sharpens the remaining EOF boundary in
[LLP 0098](0098-flight-wire-constructors.explainer.md). The source explanation is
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

<a id="b4"></a>
### B4: Distinguish value delivery, authored error and transport failure

TLA tree/l4/flight-wire/TraceValueArrival.tla#TerminalOutcome

On the current production pin, capture roots with [1, 2] or an empty
Uint8Array, 1,024 copies of `é`, a Map sharing its value with a second
field, and a component throwing an error with a known digest. Check
each exact wire word. Stop at each selected cut and demand either
before writing or for the first time after EOF. The cuts include the
last byte before each row ends, row end and the first successor byte
when present, the binary comma, and a split inside the first `é`.
The empty definition waits for a successor. Check the final bytes,
text or Map alias, not just the root status.

A complete error row rejects with the authored digest. Missing its
newline leads to connection failure instead. An incomplete ordinary
capture also fails on demand. A retained, uninitialized model can
remain in `resolved_model` through EOF until late demand discovers
a missing writer. For the two constructed orders, apply the separate
[dependency conditions](0100-flight-row-completion.explainer.md#b4).
No inference about normal producer termination follows from a truncation.

## Sources

- OBSERVED B4, `Source packages/react-client/src/ReactFlightClient.js:6570@bd1b10d8245d`
  and `Source packages/react-client/src/ReactFlightClient.js:3789@bd1b10d8245d`.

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
  `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:218@f732f2ad70f3`
  resumes the destination on drain.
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

The abstraction projects out diagnostics. It uses one token for the
initial handle row (when present), one for the binary header through its
comma, and one per payload byte. It splits the referring model into a
first-byte token and a remainder token through its newline. It explores
all ordered partitions at this granularity. For the empty word a delivery ending at
the model's first byte installs the value while the model is still not
ready. A delivery spanning both parts can do both in one step. End,
demand and observation are separate steps. Normal End is only enabled
after the full plan and does not erase a value. Weak fairness suffices because nonstuttering
progress is finite and at least one progress step is enabled until
observation and EOF. This is a bounded order, readiness and retention
check, not a model of the raw header parser or native allocation.
With explicit bounds main and alt use four and eight payload bytes respectively.
The standalone zero profile uses an empty payload. In every profile,
receiving through the model newline, then taking `End`, `Demand` and
`Observe` in order exercises a result first observed after EOF.
Sensitivity checks reject positive-prefix publication, premature end, forgotten
installation at end, missed empty dispatch, empty dispatch delayed until
model completion, and readiness at the first model byte.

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

No new projection or failure in this fragment. Byte windows use backing-buffer projection,
and the scalar oracle does not hide a change in negative zero, NaN, or
array index presence. The existing source-documented own-undefined
record loss remains R-087. Earlier assumptions are unchanged. Decoded convergence governs the separate final-tree implication.

## Verification and completion

Run `pnpm flight value-arrival` at `bd1b10d8245d`. Each of 82 combinations
of word, stopping point and demand time runs on the stock and instrumented
clients. Both must agree on root status, demand count and outcome.
The runner ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/cases/values/value-arrival.mjs`) checks 431 samples
and compares 89 distinct loop passes to [Iter](0175-flight-length-row-framing.explainer.md#b6).
Early publication, duplicate notification, dispatch at the empty comma
and early fulfillment of the blocked read violate RowDependency. Mistaking
either failure cause for the other violates TerminalOutcome. R-129 covers
these observations only.

### Earlier checks

```sh
pnpm flight wire-value-eof -- "$report_dir"
NODE_ENV=development pnpm exec node harness/flight/flight-wire-value-eof.mjs pin
NODE_ENV=production pnpm exec node harness/flight/flight-wire-value-eof.mjs pin
NODE_ENV=development pnpm exec node harness/flight/flight-wire-value-eof.mjs release
NODE_ENV=production pnpm exec node harness/flight/flight-wire-value-eof.mjs release
```

For empty, six-byte and 8192-byte values on both builds, root value rows
were `1:o` then `0:model`. Promise value rows were `0:model`, fulfillment,
`2:o`, then
`1:model`. Development prepended an unnumbered `N` row. Release
development also recorded a `1:D` timing row between the definition and
Promise result. The last model bytes preceded readable end, with writable
finish also recorded. There was no protocol terminal row. The 8192-byte
fixture uses a Node transform with a 1024-byte high-water mark and
deferred pass-through writes. The trace
requires an actual false write return and subsequent drain, with no
referring-model bytes written before that drain.

Replay uses the original writes, single-byte delivery and, for binary
values, explicit cuts at the end of the definition and at the first byte
of the complete referring model. Any intervening diagnostics are delivered
in order. The cut schedule checks pending public readiness, not internal
installation, which is established by the pinned parser and represented
in the model. All schedules preserve the exact wire and end normally.
Each early replay records and compares native kind, byte length and
ordered bytes before and after EOF, against a separately instantiated
authored value. Late controls first demand after EOF. The scalar oracle
uses SameValue, index presence and epoch-millisecond Date checks.

`pnpm check` runs main and alt and the mutant in
`tree/l4/flight-wire/wire-value-eof.mutants.mjs`. It makes the forget
control unconditional in alt and violates `Framing`.

### Remaining proof inventory

- **Ordinary text and binary, including direct emissions.** Build one
  framing and completion argument for outlined and direct length rows,
  covering large text, ArrayBuffer, typed arrays and DataView. For an
  outlined row prove definition before dependent readiness. For a direct
  row prove that the complete payload itself installs the task result,
  without assuming a follow-up model. Include UTF-8 across slices and
  alignment, copy and byte-window distinctions.
  `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`
  `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`
  `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`
- **Outlined constructors and dependencies.** Lift the local collection
  and constructor checks to mixed recursive records and arrays, Maps,
  Sets, FormData, Blob and iterators. Prove readiness and identity when
  ordered entries, Blob parts and shared references depend on other tasks,
  including strong Promise settlement and blocked cycles.
  `Source packages/react-client/src/ReactFlightClient.js:3175@f732f2ad70f3`
  `Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`
  `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`
  `Source packages/react-client/src/ReactFlightClient.js:758@f732f2ad70f3`
- **Object streams, byte streams and async iteration.** Compose item
  delivery with each channel's own terminal and pending dependency tail.
  Object items can wait for outlined values, whereas byte-stream readers
  can observe delivered slices. Include iterator return models and
  queued reads. Do not identify controller close with Node EOF.
  `Source packages/react-client/src/ReactFlightClient.js:3980@f732f2ad70f3`
  `Source packages/react-client/src/ReactFlightClient.js:6324@f732f2ad70f3`
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
- **Modules, references and debug sideband.** Separate completed main-wire
  delivery from module preload, server-reference binding and attached
  debug dependencies. Prove readiness with those independent channels
  and distinguish errors from a successfully delivered model that still
  has pending work.
  `Source packages/react-client/src/ReactFlightClient.js:3815@f732f2ad70f3`
  `Source packages/react-client/src/ReactFlightClient.js:2399@f732f2ad70f3`
  `Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3`

A useful next unit is the first two groups together, with a shared
ordinary-value readiness contract across direct and outlined emissions
and mixed dependent consumers. INV-WIRE still needs a composition
argument for general decoded-model convergence under legal delivery.
Interrupted ordinary-binary delivery remains source-only. Final-tree
correspondence is separate.
