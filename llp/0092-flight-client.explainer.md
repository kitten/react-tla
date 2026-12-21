# Flight client consumption

**Type:** Explainer
**Status:** Active
**Systems:** React Flight webpack Node client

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
The explorer must admit each legal row, read and end through its own
`Next` while budget remains. The public offer itself stays independent
of the event count. The checks derive child visibility directly
from the read root's reference row. Expected results come from the
raw slot row, demand and end state independently of the helpers that
construct the returned value. Every event must spend one turn and
change the response. A delivery installs its row even without a reader,
a read registers its slot, and end sets the closed flag. The temporal
check rejects an extra successor that consumes a turn without doing so.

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
including at slots other than the buffered row's slot. Each fragment
advances the piece count by one. The delimiter must deliver the buffered
row, and close may discard the remaining fragment.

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
when its complete-row offer is enabled. Each required step must also
satisfy WorkNext and perform its expected change. Prefix and continuation
steps spend no event budget. The caller checks that each step registers the
supplied row, requested read or closure.
They remain available for an admissible row and up to the piece limit,
respectively. The zero-budget example composes the relation with an
independent inbox. Its driver must admit each outstanding row, each
visible unread slot and end after both arrivals. This checks both
arrival orders and reads before or after the inbox closes.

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
and the word can include reads after end. Before removing binary
fragments for public replay, the launcher checks all seven fixture
programs, including row identities, rejection and missing-child cases,
each binary split, each read before or after end, and both observation
slots. A late read cannot disappear consistently across all builds.
Before removing binary fragments the launcher requires both results
to stay unchanged at each prefix and continuation, including on release.
It checks numeric references and raw result strings before encoding so
the literal text `ESCAPED` cannot impersonate the escaped Unicode value.

TLA tree/l4/flight-client/TraceFlightClient.tla#Replay

<a id="b6"></a>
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
revealing content. Each reveal must retain the fulfilled slot's payload
(or the reference shell) and the corresponding frame code. A waiting read sets suspension.
Until a fault, the pending marker tracks background suspension, including
the interval between delivery and the reveal step.
The bridge checks Suspense acceptance at every observation,
including later fallback and content events. A fault step must report the
caught fallback at handler 1 and preserve the cause.

While step budget remains, each eligible delivery, read mode, close,
fallback, reveal and fault must have a successor in the bridge driver.
That successor must deliver the requested slot, row and payload, apply
the read mode, and pair suspension, fallback or reveal with the
corresponding public event and visible frame. The temporal check
checks every successor against one delivery, read, close, fallback,
reveal or fault. Each consumes one turn and preserves unrelated state.
A valid branch cannot conceal an ignored close or a lost root fault.
A newly fulfilled child can reveal even if its payload spells the same
string as the root shell. The bridge distinguishes slots independently
of their values. These checks establish availability. A scheduler may
still stop before the fault step or recovery.

Checked profiles:
- `FlightSuspenseBridge.cfg` (`MaxSlots = 2`, `ModelValues = {"ok1"}`, `ErrorValue = "err1"`, `MaxSteps = 6`): 322 generated, 195 distinct states.
- `FlightSuspenseBridge.alt.cfg` (`MaxSlots = 3`, `ModelValues = {"ok1", "shell"}`, `ErrorValue = "err1"`, `MaxSteps = 6`): 2,979 generated, 1,365 distinct states.

TLA tree/l4/flight-client/FlightSuspenseBridge.tla#NoRevealWithoutFulfilledRow
TLA tree/l4/flight-client/FlightSuspenseBridge.tla#TransitionPreservesContentWhileWaiting
TLA tree/l4/flight-client/FlightSuspenseBridge.tla#RejectionRoutesToErrorBoundary
TLA tree/l4/flight-client/FlightSuspenseBridge.tla#ClosePreservesDeliveredContent
TLA tree/l4/flight-client/FlightSuspenseBridge.tla#BridgeAvailability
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
constants configured with explicit bounds. Neither the public relation nor its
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

Use `react-tla explain build` for the pinned Flight artifacts. The
source checkout runs `pnpm flight client`. The replay template uses
two slots, five events, four pieces and
the tokens `"ESCAPED"` (normalized from `"$🍐"`), `"child"` and
`"fixture-error"`. It compares results in both builds and modes and
private chunk stages on the pin. Negative controls exercise missing end,
premature results and initialization, and mismatched event labels.
Run the four model profiles above individually with
`react-tla check --only <profile-name-without-.cfg>`.
See [conformance evidence](0092-flight-client.explainer.md#conformance) and
[audit regression evidence](0092-flight-client.explainer.md#corrective-client-runs).

<!-- Ruling records -->

## R-080

INTENDED. Normal Node Flight end does not discard a complete model
that has not yet initialized. An absent strong promise reference rejects
with a connection-closed error, whether subscribed before end or first
encountered during post-end root parsing. The fixtures
`string-lazy-child`, `binary-missing-pending-child` and
`string-missing-late-child` agree on the pin and React 19.3.1 in
development and production. The missing cases use only a complete
initial row from a real server render, then end the consumer transport
before the separately captured child row. The rules for existing and
later-allocated chunks are in
`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
and `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`.
No gate allowance.

## Conformance

The base is `8cd9c77ff807743952d07cfcb38dc8a090a337aa`.
The Flight build produced the webpack Node client and server in
development and production from
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The two instrumented
React sources were restored. The release runner verifies React,
React DOM and the webpack binding at 19.3.1, react-reconciler at 0.34.0
and scheduler at 0.28.0. Each run records hashes of its loaded bundles.

`pnpm flight client` ran the following seven fixtures on all four
target/mode combinations. In each process the real server produces the
rows before the Node client receives them. Both use stub manifests.
Binary fixtures split after the ID, inside the payload and before the final newline, including
inside a UTF-8 code point. String fixtures pass intact textual rows.
Development metadata is passed separately and omitted from the projection.
For client consumption the harness holds `setTimeout` callbacks while
leaving Node stream and promise turns live. This excludes the pinned
development profiler's 100ms idle callback, which can independently
initialize a retained model under load.

| Fixture | Checked observation |
| --- | --- |
| `binary-eager-escape` | No prefix settles the root. The complete row resolves the escaped Unicode string |
| `string-lazy-escape` | End retains the unread root model. The first read unescapes it |
| `binary-eager-child` | The root publishes a handle before the child settles. The child settles on its own final delimiter |
| `string-lazy-child` | Both models arrive before any read. Both remain available after end |
| `string-rejected-child` | Only the child rejects with the server digest |
| `binary-missing-pending-child` | End rejects an already subscribed child missing from the received prefix |
| `string-missing-late-child` | A late root read can still expose an absent child, which rejects when read |

All four public words match fixture by fixture. Both pinned runs
additionally check raw parser dispatch, resolution state and when revival
occurs. The same fixture checkpoints are replayed against the internal
model. Each of the four public replays visits 36 distinct states, and each
of the two internal replays visits 48. Both the repository checker and
TLC 1.7.4 passed the six replays and rejected the missing-end and
premature-result controls. The separate `pnpm flight server` run passed
the six server replays and rejected its truncated control.

The focused run of the repository model and mutant checker passed four
configurations and caught eight mutations. The alternate configuration
changes both capacity and the token alphabet. The zero-explorer-budget
caller can progress through either row order and read before or after
end. TLC 1.7.4 independently passed the four configurations and caught
all eight mutations.

| Configuration | Generated | Distinct | Left on queue |
| --- | ---: | ---: | ---: |
| Work model and public refinement | 3,325 | 1,087 | 0 |
| Public contract | 574 | 304 | 0 |
| Alternate public bounds | 16,083 | 6,776 | 0 |
| Caller at zero explorer budget | 21 | 13 | 0 |

The full `pnpm check` run passed 122 configurations and caught 405
mutants. Comparison with the exact server baseline retained all 515
previous checks and added exactly the 12 focused results above.
`pnpm test` passed 88 tests. LLP references and pairing checked 425
references and 378 properties across 42 LLPs. The checker self-test
passed 20 controls and the existing leaf-mutant suite passed 176 checks.

The read-only `pnpm check gate --source both --mode both --host both`
completed with 10,504 rows matching the exact server gate row for row
apart from wall time. It recorded 8,376 passes, eight expected failures
under R-002, 2,120 skips, zero unexpected failures, zero unused allowances
and zero snapshot drift. R-002 covered eight render-adjustment retention
witnesses, one per source, mode and host combination.

## Corrective client runs

The baseline is `3f6affbc94777a7f5873440808fc9ace9e2512dc`. These runs use
the caller contract, explorer bounds, React pin and webpack Node binding
of the [client evidence](0092-flight-client.explainer.md#conformance).

- The instrumented root lookup provides a read-only view of chunk status.
  The harness samples the mapped data IDs after metadata and after every
  modeled step, without creating chunks. A fixture with no child has no
  second mapped ID. The pinned replay compares these snapshots to
  `stages` alongside the public observations and still checks progression.
  The stage-only control claims `fulfilled` immediately after lazy root
  delivery, leaving the public result `waiting`. Replay rejects it at
  cursor 1, where the model retains `resolved_model`.
- Framing safety compares the complete-row table to its snapshot at the
  binary prefix. In the alternate-slot mutant witness, `Prefix` buffers
  slot 0, then `StringRow` fills slot 1 with slot 0 still empty and one
  piece buffered. The same-slot mutant remains a separate control.
  These check the model's input boundary, not React's behavior on mixed input.
- The four client TLA module headers cite the React source files
  listed in LLP 0092 and the exact pin.

The rebuilt pin passed four public and two private replays, and all
three replay controls were rejected by both the repository checker and
TLC 1.7.4. Each public replay reached 36 distinct states and each
private replay reached 48. Both checkers passed the four client
configurations and caught all nine client model mutants. The server
replay regression passed six replays and rejected its truncated
control.

### Source correspondence

The bounded checks and their controls are paired with
[LLP 0092](0092-flight-client.explainer.md).

| Guarantee | Checked property | Distinguishing controls |
| --- | --- | --- |
| Reads yield the decoded value, digest or missing result | `ReadResults` | Missing reads left pending at close, at both configured bounds |
| Each admissible public offer is enabled, and received rows persist | `OfferAvailability`, `RetainedRows` | Require a root read before accepting rows, omit end from the driver, drop unread rows at end |
| Binary prefixes leave all complete rows intact and the delimiter resets framing | `FramingSafety` | Leave the completed row buffered, accept a string row for either slot while buffering |
| Unread models stay raw and initialized models expose their public result | `Lifecycle`, `PublicRefinement` | Initialize without demand, expose the escape marker, drop retained models at work-model end |
| Each public offer has a corresponding enabled work action subject to framing and explorer budget | `WorkAvailability` | Forbid a read while a row is buffered or remove one action from WorkNext |
| The independent two-row caller can progress with a zero explorer budget | `CallerProgress` | Consult the explorer budget, forbid child-first supply or delay reads until end |
| Replay checks enabled events, observed results and stages, and end | `Replay` | `reject-missing-end`, `reject-premature-result`, `reject-premature-stage`, `reject-row-labeled-read`, `reject-row-labeled-continuation` |

The slot- and row-quantified availability and retention checks cover
the finite token alphabets without listing separate schedules for each
payload or arrival order. They add guarantees that forward refinement
and checking for some next action alone leave open.
The new replay controls alter only replay records. Both pass if event
validation is removed. The runtime continues to use the seven
server-generated fixtures and checks the Node stream's readable end.

Everystate and TLC 1.7.4 passed all four focused model configurations
and caught all twelve mutants. Both also passed the four public and
two private replays and rejected all five replay controls.
