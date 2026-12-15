# Flight Blob and FormData constructors

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node client and server (Q18)
**Date:** 2026-12-06

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open under Q67–Q69.

This supplements [LLP 0093](0093-flight-wire.explainer.md) and uses
[LLP 0097](0097-flight-wire-binary.explainer.md) for the Uint8Array
parts. It checks finite constructor-content profiles at the Q18 pin
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, not an unrestricted
FormData round-trip. React 19.3.1 development and production are
black-box observations.

## Behaviour

### B1: Blob construction preserves normalized type and ordered bytes

TLA tree/l4/flight-wire/FlightWireConstructors.tla#BytePrefix

For ordinary native Blobs, the type is the already normalized authored
`type` property. The result contains the exact concatenation of the
authored bytes, including an empty word. Neither the native Blob stream's
part boundaries nor transport slice boundaries are part of this value
observation.

### B2: FormData appends every entry in order

TLA tree/l4/flight-wire/FlightWireConstructors.tla#ConstructorContent
TLA tree/l4/flight-wire/FlightWireConstructors.tla#Completes

The ordered entry list retains repeated names, the exact string values
(including empty strings), and the distinction between strings and
files. The file-valued entries retain normalized MIME type, length and
bytes. This is a content result. It does not establish equality of
authored file metadata, which is separately observable.

### B3: A byte-stream row is not a successful stream terminal

Prose-only. A complete nonempty byte operation can reach a waiting
reader even when input ends with no stream close operation. A partial
byte operation can likewise deliver the available prefix to a waiting
reader. Ordinary Node EOF without a stream terminal errors the open
stream, which can discard bytes still queued for a late reader.
This is about an interrupted transport, not permission to drop rows
from a successful delivery or to treat other binary tags as byte
operations.

### B4: Successful reads publish parts before the Blob input model

TLA tree/l4/flight-wire/FlightNativeConstructors.tla#ReadDelivery
TLA tree/l4/flight-wire/FlightNativeConstructors.tla#Complete

In the bounded ordinary root, two Blob slots and one file-valued
FormData entry each start a reader for a separate authored allocation.
The FormData list is outlined synchronously before the root row.
Each successful read extends its own Blob input model. Only done pings
that task. Its retry publishes the Uint8Array definitions followed by
the model that names them. A zero-byte Blob publishes just its type
model. The root and entry list refer to those models, not to part
definition IDs or to each other's constructor destinations.

This is the ordinary read/service instance of LLP 0159 B2, B5 and B8.
The Blob task's pending unit prevents an early server end and normal
FIFO service drains the complete regular queue before end. Client EOF
neither fulfills the demanded root nor invalidates a complete received
recipe. Early demand waits for dependencies and late demand initializes
from retained rows.

### B5: Construct the root slots from their own completed inputs

TLA tree/l4/flight-wire/FlightNativeConstructors.tla#Payload
TLA tree/l4/flight-wire/FlightNativeConstructors.tla#Identity

For the two dense roots below, resolve the direct Blob fields and
the FormData recipe before granting the root. Each Blob is a fresh
allocation even when another slot has equal content. The FormData
constructor creates its own destination and appends the ordered entries.
The intermediate Blob for the file is not the File inserted by append.
This explains the allocation distinction between separately authored
direct Blobs, not a shared-constructor identity theorem.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`
  reads a Blob's type and accumulates stream parts until done.
  `Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`
  also selects this path for File values.
- `Source packages/react-server/src/ReactFlightServer.js:4355@f732f2ad70f3`
  outlines the ordered FormData entries.
  `Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`
  maps the two outline tags to the respective constructors.
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  handles realized and deferred outline references.
- `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`
  constructs a Blob from those parts and type.
  `Source packages/react-client/src/ReactFlightClient.js:2906@f732f2ad70f3`
  appends each decoded entry with two arguments, without supplying
  a filename.
- `Source packages/react-server/src/ReactFlightServer.js:1926@f732f2ad70f3`
  distinguishes byte-stream payloads from the separate close operation.
  `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
  parses the complete operation, and
  `Source packages/react-client/src/ReactFlightClient.js:6324@f732f2ad70f3`
  dispatches a partial `b` payload immediately, unlike other binary tags.
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:76@f732f2ad70f3`
  wires up transport end. `Source packages/react-client/src/ReactFlightClient.js:6570@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4057@f732f2ad70f3`
  take the global close path and error still-open streams.

- `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`
  creates and synchronously retries the FormData outline.
  `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  queues the binary definition before its reference is written.
  `Source packages/react-server/src/ReactFlightServer.js:8001@f732f2ad70f3`
  flushes the regular FIFO and ends the destination only when pending
  work and queued output are drained.

## Invariants

- INV-WIRE TLA tree/l4/flight-wire/FlightWireConstructors.tla#BytePrefix
- INV-WIRE TLA tree/l4/flight-wire/FlightWireConstructors.tla#ConstructorContent
- INV-WIRE TLA tree/l4/flight-wire/FlightWireConstructors.tla#Completes

- INV-WIRE TLA tree/l4/flight-wire/FlightNativeConstructors.tla#ReadDelivery
- INV-WIRE TLA tree/l4/flight-wire/FlightNativeConstructors.tla#Complete
- INV-WIRE TLA tree/l4/flight-wire/FlightNativeConstructors.tla#Payload
- INV-WIRE TLA tree/l4/flight-wire/FlightNativeConstructors.tla#Identity

## Model

Use unmodified, same-realm built-ins and fixed bytes, successful Blob
reads and allocations, and ordinary acyclic, separately authored
constructor values. Exclude shared-constructor identity, custom
accessors, abort and malformed input from the constructor claim.
Use ordinary byte-row bounds and the installation premise from LLP
0097. Producer settling and client demand may occur in either order.
The constructor is reached through a completed outline, not a partial
array of dependencies.

After *k* successful producer reads, the Blob model contains the type
followed by the first *k* ordered parts. When the producer sees done,
the parts concatenate to the full native Blob byte word. The proposed source transfer uses LLP 0097 to explain how
transport partitioning would preserve each part. The constructor passes
those decoded parts in the same sequence to the native Blob constructor
with the already normalized type. A zero-byte word needs no nonempty
part and follows the same concatenation argument.

For a FormData outline of length *n*, the proposed prefix relation
compares the first *i* authored entries with the result after *i*
appends. The loop cases explain this relation beyond the finite checks. Append extends the list even when the name already occurs.
String values are supplied unchanged. A native Blob passed without a
filename becomes a file-valued entry and retains content. The pin
serializes native Files via Blob, so the outline carries their type and
parts but not their name, modification timestamp or a File constructor.
Node gives the appended Blob the name `blob` and a new modification
timestamp. The pin's conversion path and the release observation are
separate evidence.

The bounded model projects content, not file metadata. It explores
partitions of a symbolic byte word and interleaves part availability with
the ordered append steps. The single symbolic word is used for both the
Blob and file content. It checks ordered duplicate entries, the
string/file distinction, MIME type and eventual publication under weak
fairness. The main, alternate and standalone zero-byte profiles
use 3, 6 and 0 bytes respectively. Each crosses first entry text
`first` or `other-first` with MIME type `text/plain` or
`application/octet-stream`. The zero-byte profile reaches publication
through all four appends with empty Blob and File content. Positive
budgets exercise part receipt and the wait for complete File bytes.
Dropping a byte,
reordering duplicates, changing the file MIME type and reconstructing
a file entry as a string are separate faults. This checks the abstract
constructor step and does not implement the wire parser.

### Bounded ordinary root correspondence

Use the pinned webpack Node production path and unmodified Node native
constructors. The exact public-API author is a dense root `[a, b, form]`.
The separately allocated Blobs `a` and `b` have type
`application/octet-stream`. Both have two ordered parts `[1,58]`
and `[2,44]` in main or no parts in alt. The FormData entries are
`dup → α, other → "", dup → file, dup → ω`. The file has type
`text/plain`, ordered parts `[4,10]` and `[5]`, authored name
`authored.txt` and authored lastModified 123. The model uses the
symbols `alpha` and `omega` for the two Unicode strings. The part
counts are the Node 24.22.3 profile observed by the wire check, not a
contract of the Blob API.

The row-level quotient permits any order of independent reader
progress, done and task retries. It appends each task's regular rows
as a block but delivers them individually in FIFO order. It does not
claim that all quotient schedules (for example the file batch first
in main) occur on Node. The root and FormData list occupy the
fixed prefix, since synchronous outline work runs in the root retry
before a successful read's asynchronous done. IDs may vary with
the batch order. The module names each binary definition by reader
and part ordinal and checks the constructor reads those definitions
in the sequence named by the input model. The native driver checks
the concrete reference chain and the ordered role-word against the
same recipe, rather than assuming a fixed set of binary IDs.

LLP 0100 supplies framing for complete legal rows under byte cuts.
All binary definitions here are small and nonempty, their payloads
stay stable until construction, and each has a later reader. There
is no direct length-result or disputed terminal empty binary frame.
Under those premises collapse byte steps within a row to its receipt
event. Collapse synchronous constructor work to writes and a root
grant enabled after all slots are available. For demand before
delivery the granted root can be delayed by unresolved outline
dependencies. For demand after EOF all these rows are retained.
The quotient permits deferred construction and grant but does not
model callback ordering against other work.

Every non-stuttering action advances a finite stage: append read
parts, mark done, enqueue a batch, close, deliver a row, record EOF,
demand, construct or grant. Until EOF and grant, a productive
successor exists under successful service. Weak fairness of Next
therefore suffices here, without designating which independent reader
runs first.

### EOF boundary

The terminal replay takes a successful capture containing a byte-stream
start, a nonempty `b` operation and its separate close row. The clean
control delivers all of it. Two simulated connection drops forward
exactly the genuine prefix through the last binary payload byte or
through one byte less, then end the Node readable. With early demand,
the reader gets the whole word or the proper prefix, respectively, then
a connection error. With late demand it gets the connection error in
both cases. The byte-stream enqueue path is why a partial row may be
visible here without constituting a full binary value.

Successful output in this byte-stream fixture necessarily includes the
close row. Ordinary Uint8Array root and Promise resolution captures
instead have a typed-array definition followed by its model reference.
No successful output ending in a lone ordinary binary row, including
an empty one, is established by these replays. Separately, at the pin,
if the final comma of a hypothetical zero-length ordinary row is the
last byte of an input chunk, the parser sets the payload state and
continues the loop. Its input-length guard prevents dispatch at that
boundary. Node end does not feed more input to the parser. This source
obligation is not a runtime witness about naturally terminal empty rows
or a general claim about reachable final producer states.
[LLP 0099](0099-flight-wire-value-eof.explainer.md) describes the normal
EOF step for the direct ordinary Uint8Array root and Promise result.

## Rulings

UNDOCUMENTED in this fragment (implementation review, 2026-12-06).
Authored File name and lastModified are not preserved by the FormData
constructor path. Blob serialization and two-argument append explain the
projection, but the cited source does not document an intentional File
metadata loss. Q54 therefore supplies no equivalence waiver here.
The content invariant does not close the stronger observation that
includes these fields. The metadata-only control varies authored name
and lastModified without changing bytes, type or entry order. Both
inputs reconstruct with the same default name and a receive-time
timestamp rather than their authored metadata. Q1–Q54 and standing
rulings are unchanged. [Q61](0003-sources-and-rulings.explainer.md#q61) governs the separate final-tree implication.

For the two exact authors and normal successful service above,
B4–B5 give the bounded Q69 constructor-content and distinct-allocation
slice of the ordinary matrix row. The abstract check covers the fixed FIFO role words. The native
replays sample concrete chunkings of those words. A general byte
partition transfer remains open. It
does not close shared aliases, native File metadata equivalence,
other entry lists and placements, pressure, aborted reads,
development builds or iterator outcome profiles. A separate shared-Blob
control `[a, a, b, form, form]` at the same pin produced a
`$0:0` reference whose alias slot was null when demand preceded
whole-word delivery. With post-EOF demand, both slots held the same
Blob. The fresh-author bound does not waive that discrepancy.

## Verification and completion

```sh
pnpm flight wire-constructors -- "$report_dir"
NODE_ENV=development pnpm exec node harness/flight-wire-constructors.mjs pin
NODE_ENV=production pnpm exec node harness/flight-wire-constructors.mjs pin
NODE_ENV=development pnpm exec node harness/flight-wire-constructors.mjs release
NODE_ENV=production pnpm exec node harness/flight-wire-constructors.mjs release
```

For the bounded ordinary root, use [`native-constructors` and `native-constructors-source` in LLP 0245](0245-flight-native-constructor-row.explainer.md#verification-and-completion).

Everystate 0.4.7 exhausts 2,378 distinct states in the two-part
profile and 1,102 in the empty-Blob profile with safety, weak fairness
and coverage of all productive actions. Named witnesses reach early
blocked demand, delivery between file parts, file-first publication,
a grant before EOF and EOF before demand. Alt mutants reject early
close, reversed file parts, a wrong duplicate entry, merged equal
Blobs and lost retained demand. The native check replays 229-byte
and 181-byte words (11 and 7 rows) in one chunk, at every row boundary
and byte by byte, with early and post-EOF demand each time.

Each target and mode checks both producer settlement orders, live and
fragmented transport, and retained demand. It compares native values
against an independently built input fixture, including exact bytes.
Independent controls change bytes, duplicate order, MIME type and
authored file metadata. It records the captured bytes, resolved bundle
hashes, receive-time bounds and the six terminal schedules.

Remaining INV-WIRE work includes the full constructor grammar and
composition (including shared and cyclic paths, other handle and
reference kinds, and mixed streams), unrestricted legal delivery and
general decoded-model convergence, and a general proof for reachable final
binary states beyond the LLP 0099 placements. EOF of partial ordinary
binary values with early and late demand is not covered by the
byte-stream runtime result. Final-tree correspondence remains separate.

The `wire-constructors` launcher runs main, alt and the manual
zero-byte profile, plus the four fault controls above.
`pnpm check` runs main and alt and the registered mutant in
`tree/l4/flight-wire/wire-constructors.mutants.mjs`. It makes the byte
control unconditional in alt and violates `BytePrefix`.

<!-- Ruling records -->

## R-094

Plan 9 round 3, Q61–Q63. COMPLETED OBSERVATION. Compare runs of the same
designated consumer program when both complete, retaining every
serviced outcome. A partial consumed cut enters that comparison only
when the program ends there. EOF cannot supply a missing certified
producer outcome. For object streams retain the consumed items in order
and the serviced terminal. For byte streams retain the concatenated
consumed bytes and the serviced terminal. Compare completed observations
even when the consumed cuts differ. A disagreement needs its own ruling.
The [archived EOF observations](0098-flight-wire-constructors.explainer.md)
show why an identical receipt cut or rejection alone cannot establish
equality. The [lifecycle contract](0108-flight-lifecycle.explainer.md)
separates receipt, effects and owed service.

## R-106

Plan 9 round 3 coordinator, Q69. NATIVE DEFINITIONS, CONSTRUCTORS
AND JOINT PRODUCTION. Adopt the exact finite credit and named
obstructions in the [four producer dispositions](../docs/support/flight-q69-producer-dispositions.md).
This ruling leaves all four rows open.

- Row 52 credits the checked root, Promise, explicit return and
  nested retained-path profiles. The **pre-install owner inventory**
  still needs evidence beyond those words, including ordinary empty
  definitions and any direct reservation of a fresh definition ID.
- Row 54 credits the moving registered-home and first-discovery
  family. **Unregistered bare constructors under written admission**
  remain the two retained R-093 failures.
- Row 55 credits the checked fresh constructors and literal metadata
  projection. **Shared slot disagreement and authored metadata loss**
  remain under R-096 and R-097.
- Row 81 credits the checked registered-home success, pressure,
  and first-visitor definition families. **Joint rejecting publication
  and retained registration** remain unproved for the original roles.

The disposition checks passed nine selected offline configurations
and all 34 selected faults. No cutoff, full-suite grade or Q62 pass
follows. Exact report allowances retain their existing scope.
