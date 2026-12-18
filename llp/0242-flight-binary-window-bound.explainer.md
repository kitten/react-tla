# Flight binary windows in bounded successful root, Promise and iterator placements

**Type:** Explainer
**Status:** Draft
**Systems:** Node webpack/finite verification, row 52, pinned webpack Node main production

## Intent and status

Check two successful webpack Node production profiles for native
ArrayBuffer and all twelve Node webpack view kinds at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. One profile combines
nonempty root definitions with direct empty iterator items. The other
places a nonempty window in the successful result of one native Promise.

## Behaviour

### B1: Receipt in two exact ordered words

For the root and iterator profile, author exactly `{ a, b, again: a, seq }` in
that field order. The distinct native values `a` and `b` expose the same
nonempty bytes. For a view, each is a one-element window (one byte for
DataView) at an offset of one element in its own fixed backing buffer.
Sentinels of decimal value 238 stand on both sides. An ArrayBuffer instead
owns exactly one byte. Use the first `w` bytes of
`[10, 44, 0, 58, 1, 2, 3, 4]`, with `w` the byte width below.
`seq` is an async iterable distinct from its iterator (`X`). Its sole
consumed iterator yields two separately allocated native values of
the same kind, each with a zero-length window, then returns undefined.
Empty views have the same nonzero aligned authored offset as the
nonempty views. Empty ArrayBuffers have zero bytes of storage.

| Kind | Length tag | Width in bytes |
| --- | --- | ---: |
| ArrayBuffer | A | 1 |
| DataView | V | 1 |
| Int8Array, Uint8Array, Uint8ClampedArray | O, o, U | 1 |
| Int16Array, Uint16Array | S, s | 2 |
| Int32Array, Uint32Array, Float32Array | L, l, G | 4 |
| Float64Array, BigInt64Array, BigUint64Array | g, M, m | 8 |

The seven rows, in order, are `1:Kw,<payload>`, `2:Kw,<payload>`,
`3:X\n`, `0:{"a":"$1","b":"$2","again":"$0:a","seq":"$3"}\n`,
two `3:K0,` rows, and `3:C\n`. Here `K` and `w` stand for the
tag and width digits, and the payload is raw. The word has
`76 + 2*w` bytes, at most 92, and no ID above 3. The first two rows
install separate definitions at their payload ends. The start installs
the iterator role before either empty row. The first byte of the next
empty header completes the first empty value at the latest, and the
first byte of `C` does the same for the second. The model sees dispatch
only at receive boundaries with at least one byte past the corresponding
comma. The last newline gives the done cell. EOF supplies no bytes or cells.

For the Promise profile, author exactly `{ late }`, where `late` is
one native Promise. Resolve it after the initial root output with a
fresh positive window of the same kind, bytes, width and aligned
authored offset as above. The three rows are `0:{"late":"$@1"}\n`,
`2:Kw,<payload>`, and `1:"$2"\n`, in that order. The word has
`29 + w` bytes, at most 37, and no ID above 2. The first row exposes
the handle. The last payload byte installs the definition, and the
last newline makes the referring Promise result available. Normal EOF
follows the full word. The Promise has its own task ID and the definition
has a separate ID.

TLA tree/l4/flight-wire/FlightBinaryWindowBound.tla#Receipt

### B2: Demand observes the window and object-identity partition

One root listener can be attached before the root recipe, after it, or
after EOF. It receives `a`, `b`, `again` and the iterable, with
`a === again` and `a !== b`. After root fulfillment, call `next()` on
one iterator up to three times, including having all three calls pending
at once. Calls receive the two empty windows in order and then
`{done: true, value: undefined}`. The empty values are distinct from
each other and from either nonempty definition. Both roles preserve
native type and exact visible window bytes. Identity is that of decoded
objects within one response.

For the Promise profile, one root listener observes the handle at the
first newline or upon later demand. One listener on that handle
observes the native kind and exact positive window at the referring
row's newline or upon later demand. A receipt ending at the payload
boundary leaves the demand pending. The initialized result is retained
through normal EOF.

TLA tree/l4/flight-wire/FlightBinaryWindowBound.tla#Observation

### B3: Completion under service

Weak fairness of row emission, nonempty FIFO receipt, root demand,
continuing result demand and normal EOF gives a fulfilled root, all
profile demands fulfilled (three iterator calls or one Promise
listener), and normal close eventually. The safety graph includes
stalled prefixes and partial demand. The final row and EOF are
independent of demand. A demand can still read a retained value after
EOF.

TLA tree/l4/flight-wire/FlightBinaryWindowBound.tla#Completes

### B4: Public-source evidence

Prose-only. The adapter authors each root through the stamped production
`renderToPipeableStream` and compares every byte of the resulting word
against B1 before replay. It uses `createFromNodeStream` on fresh owned
chunks, observes actual root, Promise and `next` callbacks, and reads each
native prototype and byte window. One WeakMap assigns IDs by observed
object identity across all values in each response. It re-observes
the held root on each boundary and checks its exact fields. It requires
zero hidden model steps. The real replays use joined receipt, every
single wire cut, one-byte receipt, and a cut pattern separating the
headers, payloads and both empty commas, or the root newline, Promise
definition comma and payload end. For each partition, root demand starts
before receipt, after full receipt before EOF, or after EOF. Once the
root is available the probe demands the Promise result or issues all
three iterator calls.

<a id="b5"></a>
### B5: Check mixed definition and installed iterator routes

TLA tree/l4/flight-wire/TraceMixedWindows.tla#BinaryOwner

At bd1b10d8245d, cycle through ArrayBuffer, DataView, Int8Array,
Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array,
Uint32Array, Float32Array, Float64Array, BigInt64Array and BigUint64Array.
Use the current kind for the root and repeatable iterator and the
next kind for the Promise. Each fixed production author has these
routes, with decimal IDs below.

| Owner | Bytes and references | Client entry before installation |
| --- | --- | --- |
| Root 0 | Two distinct 16-byte windows 1 and 2, an alias through `$0:a`, empty 3, Promise 4 and iterator 5 | IDs 1–3 absent. The opening 5:X supplies a successor for 3. |
| Promise 4 | A second alias through `$0:a`, fresh 16-byte window 6 and empty 7 | IDs 6–7 absent. Model 4 follows 7. |
| Iterator 5 | Positive then empty item under the controller ID | Fulfilled entry on both dispatches. Close 5:C follows the empty item. |

Check the current allocation counter and debt before each fresh
reservation and the ID, next counter and debt at each emission.
The five definitions each advance the counter once. The two item
emissions keep the counter at 8. Their destination is the existing
controller. The literal model rows name the definitions after their
bytes. No prefix in these words names an uninstalled definition.
The client probe checks the entry status at every installation and
the object returned to each reader. This excludes a pending lookup
on these replays. It cannot establish non-reachability on other
paths, such as explicit returns, or under other client demand.

Wait for the root write before fulfilling the Promise and for its
write before yielding. Compare the exact three writes and the normal
close at high water marks 65536 and 1. The pressured writer drains
twice. Each capture is replayed with the three partitions of LLP 0097
B3. Read the root, Promise and iterator and compare the stock and
probed observations. R-106's route inventory remains open.

## Boundary contract

Capture fixes the successful producer word. Model Emit releases one more
row of that word, not a real Node write or measured publication timestamp.
Receive accepts every possible nonempty FIFO extension within the emitted
prefix. Close occurs only at the full word. The replay validates selected
public boundary schedules and the actual word, not all host schedules or
private parser state. Owned input and authored bytes are unmutated.

## Sources

- OBSERVED B5, `Source packages/react-server/src/ReactFlightServer.js:4433@bd1b10d8245d`.
- OBSERVED B5, `Source packages/react-server/src/ReactFlightServer.js:6559@bd1b10d8245d`.
- OBSERVED B5, `Source packages/react-client/src/ReactFlightClient.js:3789@bd1b10d8245d`.

- [LLP 0097](0097-flight-wire-binary.explainer.md) supplies the Node webpack dispatch
  inventory and binary framing argument.
- LLP 0180 B1 and B5 distinguish definitions from stream items and
  explain why the following input, not EOF, dispatches the empty row.
- LLP 0181 B1–B4 supplies the distinct-definition and retained-reference
  seam for same-root aliases.
- [LLP 0099](0099-flight-wire-value-eof.explainer.md) supplies the
  directly authored single-Promise placement for Uint8Array and the role
  of its final referring model.

## Invariants

- INV-BINARY-WINDOW-RECEIPT — TLA tree/l4/flight-wire/FlightBinaryWindowBound.tla#Receipt
- INV-BINARY-WINDOW-OBSERVATION — TLA tree/l4/flight-wire/FlightBinaryWindowBound.tla#Observation

## Model

Each profile and kind select a fixed layout. Receipt carries a partial
payload stash and installs a definition at its payload end. Result cells
append at the Promise recipe newline or at the two past-comma boundaries
and the iterator terminal newline. Demand and receipt expose the
requested prefix of available cells. The graph exhausts all byte cuts,
row releases and demand/EOF interleavings of the fixed words.

### Fault controls

The shared checker registers each mutation against a single property.

| Control | Property |
| --- | --- |
| `drop-definition-byte` truncates an installed window | Receipt |
| `dispatch-at-empty-comma` releases the first item without a successor byte | Receipt |
| `retarget-root-alias` changes the identity of `again` | Observation |
| `omit-promise-wake` leaves a pending listener unfulfilled after the result recipe | Observation |
| `omit-demand-service` removes fairness of the result demand | Completes |
| `omit-close-service` removes fairness of normal close | Completes |

## Rulings

**Proposed checked-bound ruling for row 52's producer and observed roles
at the 26 exact profiles in B1–B4.** Across all 13 kinds this supports
the positive root definition and same-root alias, the direct positive
one-Promise fulfillment via a fresh definition, and the supported empty
iterator item role with successor input. Eligibility is for those
placements within the pinned production main response and stated FIFO
seam. Row 52 as a whole remains open. All-order coverage remains open.

The open residual includes other ID naming and reservation routes,
mixed kinds, other widths and counts, other Promise and item shapes,
other stream roles, and host progress under backpressure. Ordinary empty
definitions and provider-stopped paths are outside this work. This is a
checked bound with no cutoff argument reduction.

## Verification and completion

At bd1b10d8245d, `pnpm flight binary-mixed` checks 26 captures and 78 deliveries under R-129. Four controls remove a reservation, create a pending lookup, lose the installed controller or change the allocation counter.

Use native everystate 0.4.7 and the lock-matched, stamped React build.

```sh
pnpm --config.verify-deps-before-run=false --offline check \
  --only FlightBinaryWindowBound --only l4/flight-wire/FlightBinaryWindowBound.alt.cfg \
  --timings --workers 1
pnpm --config.verify-deps-before-run=false --offline flight binary-window-bound --mode production -- <stamped-.react-dir> <native-everystate>
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

The focused shared check passed both configurations, each with 373,359
generated and 13,127 distinct states, and caught all six faults by their
registered properties.

The pinned public adapter conformed with zero hidden steps on 3,312
root/iterator replays and 1,344 direct one-Promise replays. LLP reference
and pairing checks passed.
