# Flight binary windows and value identity

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node client and server (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

This supplement to [LLP 0093](0093-flight-wire.explainer.md) and
[LLP 0096](0096-flight-wire-collections.explainer.md) describes a binary leaf
constructor step and its composition with the latter's acyclic collection
fragment at `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The 19.3.1 checks are black-box evidence, not a release source explanation.

## Behaviour

### B1: Preserve the constructor, byte window and value identity

TLA tree/l4/flight-wire/FlightWireBinary.tla#BinaryRoundTrip

An explicit ArrayBuffer carries its entire byte word. A typed array or
DataView carries just its authored window, including an empty window.
An object repeated at a Map key, Set member and ordinary path remains
one object. Two distinct objects with the same kind and byte word stay
distinct even when authored over the same storage.

### B2: Partition does not change the byte word

TLA tree/l4/flight-wire/FlightWireBinary.tla#PayloadPrefix
TLA tree/l4/flight-wire/FlightWireBinary.tla#Completes

The decoder retains incomplete length-prefixed payloads and publishes the
whole row once. LF and comma bytes within that payload are not delimiters.
Copying for fragmentation or alignment does not change the observed window.

<a id="b3"></a>
### B3: Measure offsets independently of value identity

TLA tree/l4/flight-wire/TraceMixedWindows.tla#WindowPlacement

Use the 230-byte words of LLP 0242 B5. Present each whole word at
offset 0 or 3 of a 246-byte backing, then deliver the word in one-byte
slices at offset 0. Test every visible 16-byte window against the
sequence 1 through 16. No 238 sentinel from either side may appear.
Compare exact prototypes, sizes and the seven distinct identities,
including two equal-content root fields. Both repeated references
must point to the first root object.

For a view the payload starts at byte 6, 28, 49, 133, 154, 205 or
226 plus the delivery offset. Predict reuse of the transport storage
only when the start is aligned and the payload does not need merging.
One-byte slices split every positive payload. An empty payload can
still point into the successor's slice. Otherwise require offset zero
and an exact-size copy. ArrayBuffer uses exact storage throughout.
The backing and offset observations describe these partitions only.

## Sources

- OBSERVED B3, `Source packages/react-client/src/ReactFlightClient.js:5485@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`
  precedes binary dispatch with the ordinary identity lookup and registration.
- `Source packages/react-server/src/ReactFlightServer.js:5111@f732f2ad70f3`
  selects the wire tag. `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  reserves a fresh value row. `Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`
  selects the window and queues its header and payload.
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:244@f732f2ad70f3`
  retains the window when preparing the Node transport chunk.
- `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
  retains parser state across input chunks. The constructor dispatch at
  `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`
  uses the concatenation and alignment paths at
  `Source packages/react-client/src/ReactFlightClient.js:5461@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`.
- `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  installs the binary value. `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  reads the installed value or follows the completed ordinary path.

## Invariants

- INV-WIRE TLA tree/l4/flight-wire/FlightWireBinary.tla#BinaryRoundTrip
- INV-WIRE TLA tree/l4/flight-wire/FlightWireBinary.tla#PayloadPrefix
- INV-WIRE TLA tree/l4/flight-wire/FlightWireBinary.tla#Completes

## Model

### Leaf and partition correspondence

Use ordinary, exact same-realm built-ins with fixed, attached storage
and unmodified accessors and serialization behavior. Assume bytes stay
unchanged through the producer flush and transport consumption, and
nonnegative IDs and lengths that fit the parser’s signed 32-bit
accumulators, with no allocation failure. Do not detach or
modify the transport backing storage while the result is in use.
The observation is exact native kind, length and ordered bytes, not a
normalized list of numbers. Typed element interpretations agree on a
common-endian producer and consumer. There is no endian conversion in
the constructor step.

Let the authored view start at storage offset *s* and have byte length
*n*. The server's Uint8Array adapter covers storage bytes
`[s, s+n)`. For ArrayBuffer it covers the entire buffer. The Node
conversion makes a byte view of that same interval and its copy path
copies that interval unchanged. The resulting tag and hexadecimal length
frame this byte word. The dispatch correspondence is:

| Author and reader | Tag | Bytes per element or unit |
|---|---|---|
| ArrayBuffer | A | 1 |
| Int8Array, Uint8Array, Uint8ClampedArray | O, o, U | 1 |
| Int16Array, Uint16Array | S, s | 2 |
| Int32Array, Uint32Array, Float32Array | L, l, G | 4 |
| Float64Array, BigInt64Array, BigUint64Array | g, M, m | 8 |
| DataView | V | 1 |

For any ordered partition of the complete emitted stream, while
reading ID and length the saved accumulators are folds of the digits
consumed so far. At the payload start the remaining length is *n* and
the slice list is empty. After consuming a partial slice of length *k*,
the saved slices concatenate to the exact consumed prefix and the
remaining length falls by *k*. This maintains the invariant by
induction. On the final slice the lengths sum to *n*, including when
the final slice is empty. If the comma ended the previous input chunk
of an empty row, the next nonempty input lets the parser dispatch
without consuming any of the following row. Here a referring model
row follows, so this does not rely on EOF flushing a lone empty row.
Reset starts the next row at its first byte, whether that byte is in
the same transport chunk or another one.

ArrayBuffer always gets a new exact-size buffer. Uint8Array uses the
final slice directly when contiguous and concatenates otherwise.
For the remaining kinds, a contiguous aligned slice can be reused.
Otherwise concatenation copies each slice in order to fresh aligned
storage. The constructor's length argument is *n* divided by the
matching width (a byte count for DataView). The new view therefore
covers exactly those *n* bytes in either branch. Storage coordinates
such as the received byte offset describe that placement, not the
authored backing buffer. The comparison does not require equal
coordinates, a particular outside-window capacity, or particular
backing-buffer sharing. It does require the explicit ArrayBuffer's
own length and all of its bytes.

### Identity correspondence across constructors

Apply the two placement conditions of LLP 0096, with the additional
condition that each ordinary binary row is installed before any
model read of its ID. In the tested walks the producer queues each
binary definition during the visit, before the referring model or
outline is queued. The test independently confirms that order in
the captured bytes. No argument about a pending binary-row listener,
reordered emissions or repeated rows on a stream ID is needed.

At the first addressable visit, the producer registers the authored
object at the enclosing ordinary slot and writes one fresh binary ID
into that slot. Later visits return the registered path, not an
additional binary tag or constructor invocation. In particular the
Uint8Array adapter for an ArrayBuffer does not become its identity.
Distinct authored objects occupy distinct dedupe entries and get
distinct binary IDs. Each binary dispatch makes a separate object,
even if two views reuse the same transport storage. An ordinary path
read of a finalized slot returns that object's identity. These cases explain the proposed preservation of native equality
for binary keys and members. The proposed transfer through the
ordered-list constructors of LLP 0096 would preserve iteration,
identity and byte windows at Map keys, Set members and ordinary paths.
The general constructor transfer remains open. No comparison of
view-to-backing edges is used in that source explanation.

### Bounded sensitivity

The parameterized TLA check explores all ways to subdivide a single
symbolic payload and checks the accumulated prefix. Its publication
step uses the same byte word for two symbolic allocations, compares
the ordered allocation tokens across all three locations and requires
eventual publication under weak fairness. A merge fault makes the
second token equal to the first, which also violates the constructor's
unique-key/member premise. This model does not implement the byte
header parser, native equality or constructor iteration. The parser
induction, source mapping and LLP 0096 supply those steps.
The main profile uses four bytes and ArrayBuffer, Uint16Array and
DataView. The alternate uses eight bytes and replaces Uint16Array with
BigUint64Array. The standalone zero-byte profile uses the main kinds
and still has to publish both allocation tokens and the retained alias.
That profile takes no payload-consumption steps. The positive budgets
exercise nonempty prefixes, including LF as data. Mutants shift the window,
drop a slice byte, return the wrong kind, split an alias or merge
equal-byte objects.

## Rulings

The kind and byte window are already the binary observations in
[LLP 0093](0093-flight-wire.explainer.md). This supplement separates
those observations from backing representation under backing-buffer projection. It finds
no additional identity or content projection requiring ordinary-record projection or error and field projection.
Decoded convergence governs the separate final-tree implication.

## Verification and completion

At bd1b10d8245d, `pnpm flight binary-mixed` checks 26 captures and 78 deliveries under R-129. Five controls inject a sentinel, move the first offset, merge distinct objects, reuse a split payload or copy an aligned empty view.

```sh
pnpm flight wire-binary -- "$report_dir"
NODE_ENV=development pnpm exec node harness/flight/flight-wire-binary.mjs pin
NODE_ENV=production pnpm exec node harness/flight/flight-wire-binary.mjs pin
NODE_ENV=development pnpm exec node harness/flight/flight-wire-binary.mjs release
NODE_ENV=production pnpm exec node harness/flight/flight-wire-binary.mjs release
```

The harness checks 13 tags with empty and nonempty windows, paired
objects of each kind, and guard bytes outside each authored view.
The first visit is in the root, the Map outline or the Set outline.
Two independent Promise settlements supply the collection and path
reads. The changed-byte control changes the first in-window byte
without changing graph shape, length, kind or collection order. For
each capture the harness checks row tags, bytes, fresh IDs and
definition order, then replays the unchanged bytes with phase, byte,
offset-slice and retained delivery. It checks the early settlement
boundaries and the final constructors, ordered members and identity.
Reports include exact bytes, observed windows and loaded bundle digests.

This is not closure of INV-WIRE. It leaves subclass and cross-realm
behavior, kinds not covered by the tag dispatch (such as Float16Array),
resizable/detached storage, cross-endian element interpretation,
unaddressable and cyclic placements, binary dependencies before
binary-row installation, byte-stream transfer semantics, and general
full-grammar and final-tree composition outside the proved scope.

The `wire-binary` launcher runs main, alt and the manual zero-byte
profile, plus the five fault controls above.
`pnpm check` runs main and alt and the registered mutant in
`tree/l4/flight-wire/wire-binary.mutants.mjs`. It makes the drop
control unconditional in alt and violates `PayloadPrefix`.
