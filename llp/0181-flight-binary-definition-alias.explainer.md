# Flight nonempty binary definitions and retained aliases

**Type:** Explainer
**Status:** Draft
**Systems:** row 52, pinned webpack Node main production

## Intent and status

This is an independently checkable bounded definition role. LLP 0097
checks isolated payload framing and a projected graph. LLP 0177
addresses publication order. Neither that framing graph nor LLP 0180 B8
checks demand for a root that uses completed binary definitions and a
separately delivered Promise recipe that aliases one of them. B8 concerns
controller cells at an already installed stream ID. This role has no
controller or empty length row.

## Behaviour

### B1: Install both definitions before either is read

Fix the React pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`. The root
is `{ a, b, again: a, late: Promise.resolve(a) }` in that field order.
`a` and `b` are distinct instances of one of ArrayBuffer, Uint8Array,
Uint16Array or DataView. Each exposes the same two bytes, LF and comma.
ArrayBuffers contain exactly those bytes. Each view starts at byte offset
two in separate storage bracketed by sentinels, so serializing the backing
buffer instead of the view would change the observed bytes.

The captured word has these four rows, with `K` equal to the kind tag
`A`, `o`, `s` or `V`:

1. `1:K2,` followed by the two payload bytes.
2. `2:K2,` followed by the two payload bytes.
3. `0:{"a":"$1","b":"$2","again":"$0:a","late":"$@3"}` and LF.
4. `3:"$0:a"` and LF.

The ordered word is a premise. Emit releases one whole row to delivery,
without requiring the receiver to see its header and payload together.
Receive takes any strictly longer prefix of emitted bytes. The model uses
fixed header ends and row ends for this word, not a general tag or ID
parser. It retains bytes of a partial payload, joins them to the next
slice, then installs the value in its own fresh slot at the last payload
byte. A newline inside a payload is data. One receive can finish both
definitions and both recipes. Close is available only after delivery of
the whole word and cannot supply bytes or erase the retained recipes.
Frame checks the exact installed slots, partial payload and recipe prefix
at every boundary, including stalled schedules.

TLA tree/l4/flight-wire/FlightBinaryDefinitionAlias.tla#Frame

### B2: Both paths read the same retained binary object

The caller may attach one listener to the root before or after its recipe
arrives. Only after root fulfillment can the caller attach one listener to
the exposed strong Promise handle. Either listener may be attached before
or after complete close when its handle is available. An attached
listener fulfills at the boundary that completes its recipe or at the
demand boundary if the recipe was already retained. Neither path rewalks
the server value.

The alias in the root reads the root's own `a` field. The Promise
recipe reads the retained root's `a` field, including if first demanded
after EOF. Aliases checks readiness and the exact visible constructor,
byte window and object-identity tuple of both results. The two original
values must stay distinct even though their windows match. The Promise
result must be the same object as both `a` and `again`. This is
identity of decoded objects within one replay, not identity of their
backing stores, nor identity across independent replays. Copying a split
payload or reusing an aligned transport slice can change backing storage
and offset without changing this observation.

TLA tree/l4/flight-wire/FlightBinaryDefinitionAlias.tla#Aliases

### B3: Conditional completion

Completes checks eventual complete close and fulfillment of both demands.
Its only service assumptions are weak fairness of Emit, Receive,
DemandRoot, DemandAlias and Close. Each action either makes monotone
progress or is disabled. The safety configuration makes none of these
fairness assumptions. The finite graph includes all interleavings of the
five actions and all nonempty FIFO slice choices within the emitted
prefix. These are legal boundary schedules, not a guarantee that the
Node host will reach each schedule.

TLA tree/l4/flight-wire/FlightBinaryDefinitionAlias.tla#Completes

### B4: Pinned source probes

Prose-only. The adapter captures the real production server output and
compares the complete raw bytes with the word in B1 before replay. On
the pinned production client, it records outcomes of actual `.then`
callbacks. It checks native prototypes and reads the bytes through the
actual decoded window. A fresh WeakMap assigns identity by observed
object reference, not by row or field. The held root is observed again at
each later boundary. Rejection is a probe failure. There are no hidden
steps in native everystate conformance. The trace observes public
results, not private chunk table contents or the internal framing cursor.

The probe captures before replay, so Emit actions represent the captured
row prefix, not publication timestamps. Each kind is replayed as one
slice, at every single split, as all one-byte slices, and with cuts at
both binary commas, both payload ends and the root newline. Each partition
uses demand before data where possible, after data but before close, and
only after close. All FIFO positions and demand interleavings are checked
in the model, not exhaustively re-executed in React. This is a finite
source correspondence check of the stated seam, not a source refinement
proof or an extraction from the ordinary empty Uint8Array path.

## Boundary contract

| Boundary | Scope |
| --- | --- |
| Publication | Two fresh definition IDs, then the root and one fulfilled strong Promise recipe, in the exact B1 word |
| Transport | Stable, unmutated bytes, nonempty FIFO prefixes of emitted data, normal EOF only after the full word |
| Observation | One non-reentrant listener per handle, native type and window bytes, equality and inequality of retained decoded objects |
| Service | Weak fairness at the five B3 boundaries for completion only |

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  allocates the definition and returns its reference.
  `Source packages/react-server/src/ReactFlightServer.js:6566@f732f2ad70f3`
  queues the header and payload together.
- `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`
  starts the existing-object reference path.
- `Source packages/react-client/src/ReactFlightClient.js:6274@f732f2ad70f3`
  frames by remaining length, and
  `Source packages/react-client/src/ReactFlightClient.js:6312@f732f2ad70f3`
  resumes at the next row.
- `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`
  constructs a typed view over aligned or merged bytes.
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  distinguishes a new definition from an item at an existing stream ID.
- `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  resolves a model recipe with optional listeners.
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  reads an initialized outline or registers a pending path.
  `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`
  delegates close to the per-slot handler, which does not discard a
  resolved recipe or ordinary initialized value.

## Invariants

- INV-BINARY-DEFINITION-FRAME — TLA tree/l4/flight-wire/FlightBinaryDefinitionAlias.tla#Frame
- INV-BINARY-DEFINITION-ALIASES — TLA tree/l4/flight-wire/FlightBinaryDefinitionAlias.tla#Aliases

## Model

The safety and liveness configurations use the same unconstrained graph.
Frame uses fixed expected byte and row boundaries. Aliases checks against
the authored identity partition, independently of the decoder's slot
contents. Seventeen controls exercise the live operators.

| Fault | Expected violation |
| --- | --- |
| Wrong view window or kind, dropped byte, merged definitions, premature definition, discarded recipe at close | Frame |
| Split same-row alias, retarget Promise alias, omit any of the two pending wakes or retained reads | Aliases |
| Omit any one of the five service assumptions | Completes |

## Rulings

### Q69 ruling for B1–B4

Accept only the four exact nonempty, two-definition, one-root and
one-strong-Promise profiles in B1 under the stated source and FIFO seam.
Require both safety invariants, conditional completion and all seventeen
controls at this bound. There is no [Q60](0003-sources-and-rulings.explainer.md#q60) cutoff argument. Exclude other
kinds, lengths, words, IDs, placements, inputs with mutations or effects,
streams, other counts or shapes of handles and aliases, extra demand,
abnormal close, host backpressure or reachability, and other builds or
channels. This ruling does not change B8, the stopped ordinary empty
Uint8Array extraction, row 52's overall status, or Q62.

## Verification and completion

```sh
pnpm --config.verify-deps-before-run=false --offline check \
  --only l4/flight-wire/FlightBinaryDefinitionAlias.cfg \
  --only l4/flight-wire/FlightBinaryDefinitionAlias.alt.cfg
pnpm flight binary-definition-source --mode production -- <local-.react-dir> <everystate>
```

On native everystate 0.4.7 both exhaustive searches finished in under a
second with 40,928 generated and 1,360 distinct states, depth 9 and an
empty queue. Final liveness completed within that time. All seventeen
mutants failed at their expected property. Coverage (distinct : generated)
was Init 4 : 4, Emit 16 : 716, Receive 632 : 39,492,
DemandRoot 652 : 656, DemandAlias 44 : 48, Close 12 : 12.
No action was unreachable.

Native conformance accepted 900 traces (four kinds, 75 partitions,
three demand schedules) with zero hidden steps. The focused standard
check also passed both existing FlightWireBinary and FlightEmptyItemDemand
configurations, FlightDefinitionPublication, and their 15 controls.
LLP references and pairing passed. This was not a full workspace check.
