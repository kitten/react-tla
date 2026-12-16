# Flight client consumption

**Type:** Explainer
**Status:** Active
**Systems:** React Flight webpack Node client
**Date:** 2026-12-05

## Intent and status

The client leaf models one live response, the root thenable and individual
model and error rows. It follows ordinary close without a debug channel
or partial-stream mode. It does not compose the server and client models.

## Behaviour

### B1: A row is not a read

The Node adapter creates a response and returns the thenable for slot zero.
Getting the handle does not subscribe to it.
A complete row can be retained before the caller subscribes. A read
subscribes once in the model and observes a decoded payload, a server
error digest or rejection for a missing row after close. End preserves
received rows, including models not yet initialized. Absent strong
references accessed after end reject too. Missing is not a server error.

TLA tree/l4/flight-client/FlightClientContract.tla#ReadResults
TLA tree/l4/flight-client/FlightClientContract.tla#OfferAvailability
TLA tree/l4/flight-client/FlightClientContract.tla#RetainedRows

### B2: Binary fragments are not rows

A newline-terminated model or error row can cross binary input boundaries.
No prefix delivers a row. At the terminator the parser dispatches the
row and resets for the next ID. The string entry is modelled only on
intact textual rows, with no outstanding binary fragment. String input
is not an arbitrary decoding of independently split byte buffers.
While a binary row is buffered, the complete-row table cannot change,
including at slots other than the buffered row's slot.

TLA tree/l4/flight-client/FlightClient.tla#FramingSafety

### B3: Initialization follows demand

The root exists before input is read. A pending model with a listener
initializes at delivery. A model without a listener retains its raw
token until read. A model can unescape a string or expose a strong
promise reference as a thenable. Exposing the reference does not read
or wait for the separate result. An error row needs no model
initialization. In non-partial mode, close rejects pending chunks
without overwriting received models.

TLA tree/l4/flight-client/FlightClient.tla#Lifecycle

### B4: Compose at complete-row delivery

The internal model refines the client relation after erasing binary
prefixes and private chunk stages. With explorer budget remaining,
reads and end are enabled exactly when the public relation accepts
them, including during binary buffering. Intact string rows require
an empty buffer. A binary delimiter can deliver the buffered row
when its complete-row offer is enabled. The zero-budget example composes
the relation with an independent inbox. It explores both arrival
orders and reads before or after the inbox closes. Its progress check
requires some next action until both rows have been read and the inbox
has closed.

TLA tree/l4/flight-client/FlightClient.tla#PublicRefinement
TLA tree/l4/flight-client/FlightClient.tla#WorkAvailability
TLA tree/l4/flight-client/FlightClientCaller.tla#CallerProgress

### B5: Replay checks outcomes along the way

The replay checks projected public callbacks after each input checkpoint.
The pin also checks parser entry, full-row dispatch, model resolution,
initialization and string revival at the applicable checkpoint. The grey-box
replay compares observed private chunk statuses to model stages before
the first modeled input and after every step. It projects the fixture's
data chunks. The harness observes the Node stream's readable end
before recording the end checkpoint. Replay requires each checkpoint's
event to match its label and to be enabled. The final state must be closed,
and the word can include reads after end.

TLA tree/l4/flight-client/TraceFlightClient.tla#Replay

### B6: Flight client bridge to Suspense, transitions, and error boundaries

`FlightSuspenseBridge.tla` bridges `FlightClientContract` (L4) to
`SuspenseContract` (L0, [LLP 0020](0020-suspense.explainer.md)),
`SuspenseTransitionsContract` (L1, [LLP 0044](0044-suspense-transitions.explainer.md)),
and `ErrorBoundariesContract` (L0, [LLP 0023](0023-error-boundaries.explainer.md))
without changing any existing model. Reading a waiting Flight slot suspends the
boundary; an urgent mount or urgent child update may publish a fallback while a
background transition over an already-revealed root shell keeps showing revealed
content (`pending = TRUE`) instead of regressing to fallback; content reveals
only when the active Flight slot is fulfilled, including after transport `End`
for an already-delivered row; and an explicit server error row (`"rejected"`) or
an absent slot at EOF (`"missing"`, R-080) routes to `ErrorBoundariesContract`
as distinct fault causes (`"server-error"` vs `"missing-at-eof"`) without
revealing content.

Checked profiles:
- `FlightSuspenseBridge.cfg` (`MaxSlots = 2`, `ModelValues = {"ok1"}`, `ErrorValue = "err1"`, `MaxSteps = 6`): 322 generated, 195 distinct states.
- `FlightSuspenseBridge.alt.cfg` (`MaxSlots = 3`, `ModelValues = {"ok1", "ok2"}`, `ErrorValue = "err1"`, `MaxSteps = 6`): 2,979 generated, 1,365 distinct states.

TLA tree/l4/flight-client/FlightSuspenseBridge.tla#NoRevealWithoutFulfilledRow
TLA tree/l4/flight-client/FlightSuspenseBridge.tla#TransitionPreservesContentWhileWaiting
TLA tree/l4/flight-client/FlightSuspenseBridge.tla#RejectionRoutesToErrorBoundary
TLA tree/l4/flight-client/FlightSuspenseBridge.tla#ClosePreservesDeliveredContent
TLA tree/l4/flight-client/FlightSuspenseBridge.tla#RefinesFlightAndSuspenseContracts

## Boundary contract

Instantiate `FlightClientContract` and use `Initial` and
`Offer(before, event, after)`. The transport supplies `Deliver(row)`
and `End`. A library supplies `Read(0)` for the root thenable and
`Read(i)` for a handle returned by the root. Observe `results` and
`closed`. A server row has a slot and a payload token or error digest.
A reference token names one nonzero slot and is inside an ordinary
root object, not the returned thenable itself. Each slot has at most
one row. Payload tokens represent validated fixture values, not JSON
strings supplied to the model for parsing.

The server contract's last output entry is the seam for a wire adapter.
[LLP 0093 B3](0093-flight-wire.explainer.md#b3-the-bridge-respects-both-leaves)
maps the successful root frame and child values into client row offers.
A wider adapter must also correlate error IDs and translate cancellation
records into client observations.

## Sources

- COMMENTED response creation, Node input dispatch and root lookup.
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:71@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3533@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`.
- COMMENTED buffering and original string boundaries.
  `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6353@f732f2ad70f3`.
- COMMENTED pending listeners, initialization, string escapes and handles.
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`.
- COMMENTED close and lookup distinguish unresolved from retained rows.
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`.

## Invariants

Read results, offer availability, row retention, framing, lifecycle and
work availability are bounded safety checks.
The leaf makes no eventual delivery or wire-equivalence claim.
[LLP 0093](0093-flight-wire.explainer.md) composes the successful slice.

## Model

`MaxSlots`, `Values`, `Escaped`, and explorer-only `MaxEvents` are
constants configured under Q48. Neither the public relation nor its
alphabet consults `MaxEvents`. The internal parser abstracts one
in-progress newline row as binary prefix, zero or more continuation
pieces and final delimiter. `MaxPieces` bounds this exploration
only. Batch dispatch projects to consecutive complete rows. Dispatch
and any synchronous model initialization are one step. Close discards
only the model's fragment bookkeeping, since there are no later inputs. The
finite raw token retains the escape marker or the reference ID, and
does not attempt to formalize JSON or UTF-8. The fixture checks the
real captured wire strings and splits a multi-byte code point.

| Profile | Slots including root | Event budget | Escaped tokens | Other tokens | Max pieces |
|---|---:|---:|---|---|---:|
| `FlightClientContract.cfg` | 2 | 5 | `"$escaped"` | `"plain"`, `"err"` | — |
| `FlightClientContract.alt.cfg` | 3 | 7 | `"$escaped"`, `"$other"` | `"plain"`, `"err"` | — |
| `FlightClient.cfg` | 2 | 5 | `"$escaped"` | `"plain"`, `"err"` | 4 |
| `FlightClientCaller.cfg` | 2 | 0 | — | `"child"` | — |

In either contract profile, deliver a root reference to slot 1, close
without the child row, then read the retained root and missing child.
In the work profile, buffer an escaped root row, read during buffering,
continue, and deliver the delimiter. Delivering the row before the read
instead exercises retention at `resolved_model`. The caller supplies both
rows and checks its completed results even when both reads follow end.

Length-prefixed rows, malformed input, aliases and blocking outlined
dependencies, repeated subscriptions, callback scheduling and reentrancy,
transport errors other than end, GC, weak references, modules, profiling and debug
semantics and server actions are outside the leaf. No conclusions are
drawn about those paths.

## Rulings

R-080 distinguishes a retained model from an absent strong reference on
normal end. No gate allowance.

## Verification and completion

Run `pnpm flight build` and `pnpm flight client` after the pinned React
build. The replay template uses two slots, five events, four pieces and
the tokens `"ESCAPED"` (normalized from `"$🍐"`), `"child"` and
`"fixture-error"`. It compares results in both builds and modes and
private chunk stages on the pin. Negative controls exercise missing end,
premature results and initialization, and mismatched event labels.
Run the four model profiles above individually with
`pnpm check --only <profile-name-without-.cfg>`.
See [round evidence](../docs/support/flight-client-round-2.md) and
[audit regression evidence](../docs/support/flight-client-round-2-audit-fixes.md).
