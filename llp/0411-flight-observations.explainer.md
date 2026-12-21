# Flight taint lifetimes and diagnostic adapters

**Type:** Explainer
**Status:** Active
**Systems:** React server exports and Flight on Node and Web Streams

## Intent and status

Compare serialization decisions and the receiving console on React
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1. The taint
operations in B1–B3 require the experimental server exports. B4–B5
extend [LLP 0095](0095-flight-debug-sideband.explainer.md) at the
Node and browser console and debug adapters.

## Behaviour

<a id="b1"></a>
### B1: Reject the marked reference across requests

An ordinary record serializes before `experimental_taintObjectReference`.
After marking, sending that object through another request reports the
supplied message and rejects the client root with the chosen digest.
A separate record with the same fields still decodes. Marking the same
reference again replaces the message. Later requests still reject it.

TLA tree/l4/flight-observations/FlightTaint.tla#ObjectIdentity

<a id="b2"></a>
### B2: Retain a value for live owners and pending requests

Register one string through `experimental_taintUniqueValue` with two
separate owners. The first message remains in effect after registration
and after collecting the first owner. Collect the second owner while a
Flight request waits on a Promise. An overlapping request and the
waiting request both reject the string. After those requests finish,
a new request accepts it.

TLA tree/l4/flight-observations/FlightTaint.tla#ValueLifetime

<a id="b3"></a>
### B3: Separate rejection from completion of the output

With a live owner, the registered bigint and a fresh one-byte view
equal to the registered view both reject. Another view of the same
length with different bytes succeeds. The bigint rejection ends the
pipe. The equal view rejection leaves the Writable open at the
[R-242](#r-242) observation.

TLA tree/l4/flight-observations/FlightTaint.tla#BinaryEnd

<a id="b4"></a>
### B4: Replay the four calls with adapter-specific formatting

Enable console replay on the second of two responses. In development
the debug stream delivers log, info, assert and dir in order. The log
retains its format and substitution after the environment badge. The
numeric info receives a separate badge. Assert keeps its false condition
before the badge. Dir receives its plain argument. The browser badge uses CSS substitutions.
The Node badge also uses ANSI escapes. Replay disabled or
production yields no client console calls of these kinds.

TLA tree/l4/flight-observations/FlightDiagnosticAdapters.tla#ConsoleDelivery

<a id="b5"></a>
### B5: Attach the debug channel and warn once per process

Development attaches a listener and waits for the delayed debug input
after main end, even with replay off. Under Node's restriction on code
generation from strings, the first response warns that eval is unavailable.
The browser client names Content Security Policy and the Node client names
the process option. The second response does not repeat the warning. The ordinary process has no such
warning. Production emits no debug bytes, attaches no side listener and
delivers the value on main alone.

TLA tree/l4/flight-observations/FlightDiagnosticAdapters.tla#DebugAdapter

## Sources

- OBSERVED B1–B3, `Source packages/react/src/ReactServer.experimental.js:63@bd1b10d8245d` and `Source packages/shared/ReactFeatureFlags.js:101@bd1b10d8245d`.
- OBSERVED B1, `Source packages/react/src/ReactTaint.js:117@bd1b10d8245d` and `Source packages/react-server/src/ReactFlightServer.js:769@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react/src/ReactTaint.js:33@bd1b10d8245d`, `Source packages/react/src/ReactTaint.js:103@bd1b10d8245d` and `Source packages/react-server/src/ReactFlightServer.js:783@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react/src/ReactTaint.js:55@bd1b10d8245d`, `Source packages/react-server/src/ReactFlightServer.js:4433@bd1b10d8245d`, `Source packages/react-server/src/ReactFlightServer.js:6582@bd1b10d8245d` and `Source packages/react-server/src/ReactFlightServer.js:8261@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-client/src/ReactClientConsoleConfigServer.js:27@bd1b10d8245d` and `Source packages/react-client/src/ReactFlightClient.js:5287@bd1b10d8245d`.
- OBSERVED B5, `Source packages/react-client/src/ReactClientDebugConfigNode.js:11@bd1b10d8245d`, `Source packages/react-client/src/ReactFlightClient.js:3555@bd1b10d8245d` and `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:130@bd1b10d8245d`.
- OBSERVED B4 and B5, `Source packages/react-client/src/ReactClientConsoleConfigBrowser.js:26@bd1b10d8245d`, `Source packages/react-client/src/ReactClientDebugConfigBrowser.js:11@bd1b10d8245d` and `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientBrowser.js:189@bd1b10d8245d`.

## Invariants

Serialization reads retain the server message and Writable end bit.
The runner independently checks the client digest or complete ordinary
value. The debug model records methods, readiness and diagnostic count.
The host console separately checks argument placement, ANSI formatting,
style, environment label and receiver.

## Model

FlightTaint crosses two sources and two modes. Two registrations and
one pending request distinguish object replacement from counted ownership.
A second FinalizationRegistry witnesses each release. The runner uses
Node's exposed collector and allows up to 30 collection attempts with
event loop turns. Collection time is a service premise. The model makes
no timing guarantee. The live final owner of the bigint and bytes is
the record retained from B1.

FlightDiagnosticAdapters crosses the same sources and modes with ordinary and
restricted processes and two clients. Each process consumes the same two generated
channels twice with replay off and then on. Both times it ends main
before supplying the debug channel. The host fixture runs with an
empty manifest. The browser client runs headlessly using native Web
Streams in Node and a stub for the unused chunk filename lookup.
Both clients consume the Node producer output with Node webpack.

## Rulings

R-240 and R-243 bound these observations. R-241 records the release
surface. R-242 records the outstanding binary write.

## Verification and completion

Run `react-tla check --only FlightTaint --only FlightDiagnosticAdapters`. Choose the matching source checkout replay.

- B1, B2, B3 — `pnpm exec vitest run tree/l4/flight-observations/flight-observations.test.mjs -t 'taint node'`
- B4, B5 — `pnpm exec vitest run tree/l4/flight-observations/flight-observations.test.mjs -t 'debug'`

Pin runs require the current Flight build stamp. The pin browser
runs also need the DevTools build stamp.

<!-- Ruling records -->

## R-240

Checked bound. FlightTaint reached 28 distinct states.
Three mutants expose marking an equal copy, forgetting the pending
request and paying for an unwritten definition. Each source and mode
accepts one trace and rejects three altered traces. The runner also
rejects invalid registrations for a number as reference, a missing
owner and an ordinary number as unique value.

## R-241

INTENDED, evidence for B1–B3. React 19.3.1 omits both
experimental taint exports in both modes. The release control sends
the ordinary values at the same positions and observes successful
completion. It supplies no evidence of registration or collection.

## R-242

REACT-BUG, evidence for B3 and BinaryEnd. Keep a live
owner, register `Uint8Array.of(2)` and render a fresh equal view as
the root. In development and production on the pin, the error callback
reports the registration message and the client receives the rejection
digest. The Writable has not ended after eight immediate turns followed
by abort and one more turn. The fixture destroys it at that point.

The serializer reserves a pending definition before the taint check.
Rejection leaves that definition unwritten. The root error pays for
the root, leaving one outstanding unit at the normal close test. The
successful different-byte control ends normally. The release lacks
the operation under R-241.

With a live owner and a draining PassThrough, both pinned builds still
emitted the error and left the sink open after 100,000 immediate turns
without abort. The different-byte control finished in each mode. A
separate inspection at quiescence found one pending chunk, no abortable
or pinged tasks, no queued output and no scheduled flush.
ReactFlightServer.js:4438–4440 reserves the definition. The throw at
6593 precedes queueing at 6607. The error drain at 8241–8253 decrements
only the root obligation. Normal close at 8261 and 8311–8315 requires
zero pending chunks. With this single root and no further producer,
nothing can pay the remaining unit. Normal completion is unreachable
in this case. The turn count alone would establish only a finite stall.

## R-243

Checked bound. FlightDiagnosticAdapters reached 80 distinct states.
The adapter checks all 16 source, mode, client and restriction choices.
Each must permit four successive deliveries with the same inputs, then
stop. Omitting the second debug delivery previously left 64 states and
never reached the console replay. The availability check rejects that
edit and a separate control removes the browser choice.
Four mutants expose replay while disabled, a wrong browser badge, repeated warning
and early main delivery. Each source and mode accepts four traces
and rejects two controls per trace. The evidence covers the Node and
browser adapters in this two-response fixture. Browser policy enforcement,
custom adapters and bundler integration remain outside the profile.
