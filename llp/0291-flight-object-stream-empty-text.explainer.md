# Empty direct text in a successful Flight object stream

**Type:** Explainer
**Status:** Active
**Systems:** [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) row 65, pinned webpack Node main Flight
**Date:** 2026-12-12

## Intent and status

This is bounded evidence for the direct empty TEXT dimension at
base `2f19a1ec`. The author is an ordinary object ReadableStream with a
record holding one fresh native one-part Blob, then an empty string, and
optionally one nonempty string before normal close. The root has one
stream field. At head dispatch the Blob input is outstanding.

## Behaviour

### B1: The next input dispatches one empty value in stream order

TLA tree/l4/flight-wire/FlightObjectStreamEmptyText.tla#Ordered and
TLA tree/l4/flight-wire/FlightObjectStreamEmptyText.tla#Completes.

The successful producer installs the R handle, exposes it from the
root, and emits the head model with a reference to the Blob input.
The direct strings reuse the handle ID. The empty string's row is
`T0,` with no payload bytes, and successful producer done supplies
the handle's C. The Blob has its own input and part IDs. Derive the
following words before delivering any captured bytes to the client:

| Placement | Word after any development N |
| --- | --- |
| Blob before empty | R root head [D] part Blob empty [text] C |
| Blob after C | R root head empty [text] C [D] part Blob |

Here [text] is present for the nonfinal author and [D] is present in
timing-on development. For the early Blob placement, gate the
producer pull for the empty string on capture of the Blob input.
The other placement uses immediate pulls and requires the captured
word to match the table. Both placements begin with a waiting head.

At the comma the byte parser has consumed the header and entered
length-delimited payload state with length zero. When the comma
ends the input chunk, the loop exits before handling that state.
The first byte of the following row lets the loop dispatch T with
an empty payload. The zero-length step leaves the input index at
that byte and resets the parser to row-ID state. It therefore
dispatches the empty string once before the following nonempty T or
C can act. The reader sees a value with `done: false`.

If Blob input already arrived, the next input permits the live empty
read to settle while the successor row is still incomplete. If Blob
input follows C, the empty dispatch owes a controller effect behind
the head. The producer head, empty, optional text and done remain
FIFO on wake, including when demand starts after normal transport EOF.

## Sources

[LLP 0163](0163-flight-stream-ready-successors.explainer.md) supplies the
producer ordering and the production and development direct successor
service correspondence. At the same pin, server `tryStreamTaskWithRequest`
passes each item to `emitChunk`. The direct string path calls
`emitTextChunk`, which queues the length header with the encoded
payload as an atomic pair. The webpack Node client forwards Buffer
input to the byte parser. The parser edge is
`Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
in the [source index](../conformance/source-index.md). In that function,
the length-state branch computes the end index as the current index
plus the remaining length. A complete row calls the T decoder, which
passes the decoded string to the installed controller's
`enqueueValue` path. The production controller serves the waiting
callbacks synchronously at wake. Development schedules the wrapped
callbacks as native reactions in registration order, as modeled at
the larger [LLP 0263](0263-flight-object-stream-development-bound.explainer.md)
boundary. For close and post-EOF drain, see also the
[LLP 0252](0252-flight-object-stream-ready-model-bound.explainer.md) model.

## Invariants

- INV-OBJECT-STREAM-EMPTY-TEXT TLA tree/l4/flight-wire/FlightObjectStreamEmptyText.tla#Ordered

## Model

Each row has two receipt steps. The first denotes a nonempty proper
prefix, and the second finishes the row bytes. When arriving together
these steps are consecutive. For the empty row, finishing its bytes
only completes the header. The following row's first receipt
registers the empty ordinal. The expected sequence independently
tests whether the cursor has advanced past the empty header and
whether other item rows have finished. In the early word, receipt
through Blob input enables the head effect before the empty header.
In the late word, receipt through C registers all ordinals while the
head still waits. The registered sequence equals the concatenation
of served effects, queued jobs and callbacks
waiting on the Blob. The read sequence is a prefix of served effects.

The model selects production or development and the Blob placement.
Production serves callbacks during receipt. Development moves them
into a FIFO job queue and services jobs separately. N, R, D, the root
and the Blob part have no controller effect in this projection. D
leaves the head waiting. The model erases debug attachment and pending
counts covered by LLP 0263. Weak fairness of the finite progress
relation gives demand through done and normal transport end. The
probe compares row receipt and reader settlement with the model,
allowing hidden job service between observations.

## Rulings

This adds partial row 65 evidence for a single empty direct TEXT item
with an initially waiting head and the two stated Blob placements.
The only byte definition is the nonempty part of the required Blob.
The claim is limited to a direct item at the handle ID with the two
authored suffixes above.

## Verification and completion

The recorded captures use React `f732f2ad70f3`. The implementation
tree `5595bb02` used `pnpm exec node scripts/check-flight-object-stream-empty-text.mjs`
with `NODE_ENV` selecting the mode and the same positional arguments
shown below. The timing-on capture uses the LLP 0263 artifact for
that revision. For the current commands, use artifacts matching the
checkout's React revision and the lock-matched checker:

```sh
pnpm --config.verify-deps-before-run=false --offline run check --only FlightObjectStream --only FlightObjectStreamModels --only FlightObjectStreamDevelopment --only FlightObjectStreamEmptyText --jobs 4 --workers 1
pnpm --config.verify-deps-before-run=false --offline run check pairing
pnpm --config.verify-deps-before-run=false --offline run check llp-refs
pnpm flight object-stream-empty-text --mode production -- "$artifacts" "$everystate"
pnpm flight object-stream-empty-text --mode development -- "$artifacts" "$everystate"
pnpm flight object-stream-empty-text --mode development -- "$timing_artifacts" "$everystate" --timing
```

Everystate 0.4.7 accepted 24 captures and 96 replays across production,
patched development and unpatched timing-on development. Each build
contributed eight captures and 32 replays. The timing-on artifacts
matched both LLP 0263 webpack Node development bundle digests. The
selected checker run passed four configurations and all 18 declared
controls. Reference and pairing checks passed.

The [public probe](../scripts/flight/object-streams/object-stream-empty-text.mjs)
crosses the two authored suffixes, two Blob placements and Writable
high-water marks 1 and 65,536. Each word is replayed with default
demand from root exposure or first demand after EOF, using whole
rows or first-byte cuts. Both partitions pause after the complete
empty header and after the first successor byte. Live demand checks
settlement at these cuts and after head wake. Each run compares every
read with its expected value and checks that a read after done stays
done. The registered controls detect dispatch at the header, duplicate
empty registration, reversed wake, and withheld terminal read service.
