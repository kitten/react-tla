# Flight wire composition and Suspense

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node transport and React DOM
**Date:** 2026-12-05

## Intent and status

Plan 9 round 3 composes the [server](0091-flight-server.explainer.md) and
[client](0092-flight-client.explainer.md) leaves for successful strong
thenable delivery over Q18. No bundler lookup or server actions. The
unbundled registry package is a security placeholder, not a second binding.

## Behaviour

### B1: Successful encode and decode preserve the value

The model grammar is a root record with a string label and an ordered,
nonempty vector of independent strong thenables, each eventually fulfilled
with a string. Equality compares the label and the vector's length and
the string at each position after settlement. It ignores object and
thenable identity, wire IDs, presentation timing, and debug metadata.
The observed DOM equality compares the host tags and ordered text/children
of the fixture, including the root heading and one span per position
at completion. Matching HTML alone is not the value oracle.

TLA tree/l4/flight-wire/FlightWireContract.tla#RoundTrip

### B2: Admissible complete deliveries agree

For a given response, the data consists of one root frame and one terminal
value row for each distinct referenced ID. A schedule delivers each complete
logical row once, after server publication, then ends the client stream.
Neither an unresolved forward reference nor a child arriving before first
root read forbids the schedule. A byte transport delivers each row's bytes
in order, with no interleaved prefixes or gaps. Permuting rows before
framing a stream is not reordering TCP bytes in flight. The concrete
fixture retains leading connection metadata and carries any supported
same-ID development attachment immediately before its row. No claim is
made about reordering arbitrary Flight rows with ordering constraints.

The second client starts fresh, on the same immutable server output.
The checker compares two independently reached final trees, not a tree
to a sort or copy of itself.

TLA tree/l4/flight-wire/FlightWireContract.tla#OrderIndependent

### B3: The bridge respects both leaves

A server publication combines settlement and append in one abstract step.
Root receipt projects one root-reference row per branch and decodes the
label in the adapter. Each projection renames its own child to local
slot 1. The root schema reserves global ID 0 and maps the i-th position
to logical ID i. Concrete IDs are normalized by the position of the
strong reference in the actual root row, never by arrival order.
Each child feed updates only its projection. A root read demands all
root projections. Each branch may be demanded only after the root makes
the handle visible. End closes all projections. Each adapter step
at a reachable state must be accepted by the corresponding leaf
relation. Duplicate rows, missing rows, errors and abort are outside
this successful wire slice, not forbidden by earlier leaf contracts.

TLA tree/l4/flight-wire/FlightWireContract.tla#LeafRefinement

### B4: The explorer cannot hide completion behind its bound

An unfinished session has an enabled move. The shipped explorer configs
have enough steps to finish two sessions even on their longest path.
The zero-budget caller explores the same relation for its own fixture
without invoking the explorer counter. Enabledness is not fairness.
Actual completion assumes settlement, delivery, end and demand, and for
the DOM fixture a renderer that gets to run.

TLA tree/l4/flight-wire/FlightWireContract.tla#Progress
TLA tree/l4/flight-wire/FlightWireContract.tla#Exhaustive
TLA tree/l4/flight-wire/FlightWireCaller.tla#Caller

### B5: Incomplete fragments do not settle a pending reference

The fixture commits fallback before either referenced value is available,
then observes one branch reveal while the other remains in fallback.
Both branches resume in their authored positions. The other schedules
reverse the two deliveries and place one child before the root. The
captured model rows are sliced in-order inside the ID/header or payload,
before the terminating newline, and inside the root's UTF-8 code point.
The harness compares listener observations, DOM snapshots and pinned
chunk stages across incomplete fragments. Replay treats fragments as
stuttering and requires both matching projected observations and a
complete end. DOM scheduling and stage probes are independently asserted
in the harness, not inferred from the abstract client results.

TLA tree/l4/flight-wire/TraceFlightWire.tla#Replay

## Boundary contract

| Owner | Input / observation | Relation or guarantee |
|---|---|---|
| Caller | `Initial(v)` with `v \in Inputs` | A fresh server and client response. |
| Server | `Reserve(i)`, `Publish(i)` | Single assignment. The adapter checks reserve, settle and emit against Server Offer. These are observations/choices, not public React API calls. |
| Transport | `Feed(i)`, `Finish` | Published terminal rows only, exactly once, end only after the full row set. In the model server close is collapsed into first client end. A concrete server may close earlier. |
| Client | `ReadRoot`, `Demand(i)`, `View(s)`, `Tree(s)` | Visible handles may be demanded once. Waiting is observable. `Tree` is meaningful as a successful result only when `Complete` and `Ready`. |
| Comparison driver | `Again` | Retain the first observation and the server's rows, reset all client state, explore a second schedule. |
| Composition | `Offer(s,e,t)` | Pure caller-facing relation on these events. `Enabled` and `Apply` expose the executable adapter. Only the config driver counts events. |

This is a safety decomposition. No leaf assumes wire equivalence.
The server supplies unique IDs and stable payloads. The adapter assumes
a correctly framed byte stream and the supported payload grammar.
The client guarantees the meaning of a retained row on demand or a
later row for an already-demanded handle. Framing, UTF-8, JSON, actual
thenable callbacks and renderer commits are executable observations for
the fixture, not a claimed implementation-wide simulation proof.

## Sources

- COMMENTED strong thenable outline and wire decoding.
  `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`.
- COMMENTED Node input dispatch, byte framing and model resolution.
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:71@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`.
- OBSERVED real fallback, reveal and final value in [round 3 evidence](../docs/support/flight-wire-round-3.md).

## Invariants

- INV-WIRE TLA tree/l4/flight-wire/FlightWireContract.tla#RoundTrip
- INV-WIRE TLA tree/l4/flight-wire/FlightWireContract.tla#OrderIndependent

## Model

For any finite width and any string alphabet with its dollar-leading
subset, the modeled encoder forms a single-token word for an ordinary
atom and a marker followed by the original atom for an escaped one.
The decoder's length cases return the payload in either representation.
This abstraction preserves the distinction between an escaped string
and a reference. The schema fixes distinct IDs independently of string
values. In any admissible completed schedule, row i has the immutable
server payload for i. If read before its row, the listener is initially
waiting and delivery sets the result. If read after its row, the same
decoder reads the retained payload. End cannot remove a complete row.
Independence follows componentwise, not from assuming the final tree
in the client transition. This argument does not depend on the small
config alphabets or widths.

For a larger serialisable grammar an analogous proof needs a local
left inverse per constructor (including an explicit equivalence for
identity, aliases and special values), stable reference resolution, and
commutation of each class of reorderable operation or another
confluence argument. The general React claim in Plan 9 remains an
obligation outside this slice. Cyclic/outlined graphs, streamed
iterables and streams, binary/length-prefixed records, numeric special
values, other constructors, module dependencies and debug-channel
semantics were not proved by the argument or tested by these schedules.

## Rulings

R-081 records the debug-sideband boundary under Q4. No previously
resolved question is reopened.

## Verification and completion

Run `pnpm check:flight-wire` after `pnpm build:react` and
`pnpm build:flight`. Run `pnpm check` for exhaustive configs and
mutants. See [round 3 evidence](../docs/support/flight-wire-round-3.md).
