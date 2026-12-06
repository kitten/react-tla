# Flight Blob and FormData constructors

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node client and server (Q18)
**Date:** 2026-12-06

## Intent and status

This supplements [LLP 0093](0093-flight-wire.explainer.md) and uses
[LLP 0097](0097-flight-wire-binary.explainer.md) for the Uint8Array
parts. It proves constructor content at the Q18 pin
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

## Invariants

- INV-WIRE TLA tree/l4/flight-wire/FlightWireConstructors.tla#BytePrefix
- INV-WIRE TLA tree/l4/flight-wire/FlightWireConstructors.tla#ConstructorContent
- INV-WIRE TLA tree/l4/flight-wire/FlightWireConstructors.tla#Completes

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
the parts concatenate to the full native Blob byte word. LLP 0097
preserves each part under transport partitioning. The constructor passes
those decoded parts in the same sequence to the native Blob constructor
with the already normalized type. A zero-byte word needs no nonempty
part and follows the same concatenation argument.

For a FormData outline of length *n*, induction on the loop index shows
that after *i* appends the result contains the first *i* entries in
order. Append extends the list even when the name already occurs.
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
fairness. The profiles check 3, 6 and 0 bytes. Dropping a byte,
reordering duplicates, changing the file MIME type and reconstructing
a file entry as a string are separate faults. This checks the abstract
constructor step and does not implement the wire parser.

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
[LLP 0099](0099-flight-wire-value-eof.explainer.md) proves the normal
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
rulings are unchanged. Q61 governs the separate final-tree implication.

## Verification and completion

```sh
pnpm exec sh scripts/check-flight-wire-constructors.sh "$tlc_jar" "$report_dir"
NODE_ENV=development pnpm exec node harness/flight-wire-constructors.mjs pin
NODE_ENV=production pnpm exec node harness/flight-wire-constructors.mjs pin
NODE_ENV=development pnpm exec node harness/flight-wire-constructors.mjs release
NODE_ENV=production pnpm exec node harness/flight-wire-constructors.mjs release
```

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

`pnpm check` runs main and alt and the mutant in
`tree/l4/flight-wire/wire-constructors.mutants.mjs`. It makes the byte
control unconditional in alt and violates `BytePrefix`.
