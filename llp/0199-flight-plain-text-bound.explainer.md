# Bounded plain text at ordinary Flight task destinations

**Type:** Explainer
**Status:** Active
**Systems:** Experimental webpack Node Flight, production

## Intent and status

Check the successful nonempty plain-text row of the
[coverage matrix](../docs/support/flight-wire-coverage-matrix.md#coverage-by-producer-and-observed-role)
at four exact authors. This extends the source classification in
[LLP 0106 B1](0106-flight-text-result.explainer.md#b1-the-tasks-ordinary-model-owns-the-result)
and uses the ordinary composition of LLP 0107. The boundary here is
inline versus fresh ordinary text definition, not the inline-token
quotient in LLP 0189 or the direct text occurrence of a stream.

## Behaviour

### B1: The text definition supplies a scalar but never owns the result

Prose-only. At 1,023 code units the task queues its JSON model even
though the UTF-8 string is over 1,024 bytes. At 1,024 code units it
queues a fresh positive-length `T` definition before the referring
model. The header counts UTF-8 payload bytes, not code units. For
these strings JSON escaping and UTF-8 serialization preserve the
authored code units. In particular the newline is a JSON escape in the
inline model and payload data in the length-framed definition. A direct text row at the task ID would give the wrong owner even if
a read returned the same characters.

The root uses model ID 0. In the Promise placement, the root record
owns one field, `result`. Its model carries the strong handle for ID 1,
and the Promise fulfillment reaction schedules the model for that task.
The synchronous root walk queues the handle model before this reaction
even when the Promise is already fulfilled. A definition, when needed,
uses ID 1 for the scalar root or ID 2 for the Promise result. No earlier
row refers to this fresh ID. Both references are satisfied at model
initialization by a definition already installed, so no wake-up of a
pending definition reader is required.

### B2: Observe only the owning model, regardless of FIFO cuts and EOF

TLA tree/l4/flight-wire/FlightPlainText.tla#FIFO
TLA tree/l4/flight-wire/FlightPlainText.tla#Owned
TLA tree/l4/flight-wire/FlightPlainText.tla#Completes

The fixed regular-queue order is handle model (if present), text
definition (if present), then text-owning model. Publication makes
rows eligible for receiving bytes. Not all bytes need have reached
the client when the server closes. The fixed words fit the accepting
Node path with no blocked write. The reader's normal EOF follows the
last input byte and does not dispatch a row or erase retained values.

The scanner fact in LLP 0100 makes the cumulative last byte of each
frame sufficient to determine receipt on these words. It buffers
partial model and definition data. The comma is not a definition
completion and a newline within a positive-length payload is not a
row boundary. The frame ending in the last payload byte installs the
fresh definition, but only the task model's LF permits granting the
observed text. If a slice crosses several boundaries, dispatch
proceeds in wire order. Demand for the text result can be made early
or after EOF. In the Promise placement, the root must first expose the
handle. The abstraction separates receipt and grant even when the real
client invokes a callback in the same turn as receipt. The designated
callbacks do not alter the producer, decoder, or input service.

## Sources

The threshold and allocation use
`Source packages/react-server/src/ReactFlightServer.js:5265@f732f2ad70f3`
and `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`.
The text frame, ordinary task and accepting writer correspond to
`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
and `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`.

The read paths use
`Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6022@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`
and `Source packages/react-client/src/ReactFlightClient.js:6570@f732f2ad70f3`.

## Invariants

- INV-PLAIN-TEXT-FIFO TLA tree/l4/flight-wire/FlightPlainText.tla#FIFO
- INV-PLAIN-TEXT-OWNED TLA tree/l4/flight-wire/FlightPlainText.tla#Owned

## Model

The constants are the actual byte lengths of the nonempty wire rows,
using zero for an absent handle or definition. The standalone checker
derives each config from the exact expected frames. Each receive
chooses any strictly later byte cursor up to the end of published
output. This exhausts every partition of each complete fixed word
without factoring interior byte cuts. The model stores frame roles
rather than payloads. B1 and the independent production check provide
the value correspondence for those exact words.

Weak fairness of progress is a premise, including service of the one
designated demand per public role. Each action advances a finite
cursor, adds a retained role, or takes a one-shot service step. Before
completion at least one such step remains enabled. EOF and demand
are separate, so no callback depends on an EOF that supplies its
missing bytes. Schedules run by the finite model are not all required
to be reachable by the synchronous parts of Node and Flight.

## Rulings

This is [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) bounded eligibility for the named matrix row, at these exact
authors on the pinned experimental production webpack Node path. It
is not an all-size cutoff. The same text prefix is used in both
placements, with a supplementary code point, composed accented
letters, LF, a quote and a backslash. Appending one code unit places
the second text on the definition path. The fixed ordered frame
lengths (including headers and LF where applicable) are:

| Text code units | Root text | Single native Promise field |
| --- | --- | --- |
| 1,023 | 1,034 | 19 + 1,034 |
| 1,024 | 1,035 + 7 | 19 + 1,035 + 7 |

This does not cover lone surrogates through raw UTF-8, larger or other
strings, other placements or transports, pressure, cancellation,
malformed data, binary, repeated subscriptions, or rendering. The
shared matrix and rulings keep their existing scope.

## Verification and completion

```sh
pnpm flight plain-text -- "$new_report_dir"
```

For the source replay, use the pre-refresh repository archive
(`d5a96215^`) and lock-matched dependencies. Set `pinned_artifacts`
to the `.react` directory containing the historical bundles, matching
build stamps and React source checkout. From the archive root run:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-plain-text-source.mjs "$pinned_artifacts"
```

Everystate 0.4.7 checked all four profiles with empty queues. In table
order (root then Promise), there were 4,151, 8,413, 6,257 and 12,661
distinct states. The largest check generated 10,999,299 states. The
controls check premature definition receipt, reference before
definition, early close, granting the definition as the result, lost
text service and missing fairness. Witnesses reach publication before
pipe, early demand at definition receipt, full receipt before root
observation and an unrequested result after normal EOF.

The public producer and client agreed with exact owned bytes and the
authored code units in 8,392 replays. These include all single cuts,
bytewise and whole-word input, early and post-EOF demand, and a
Promise held until the root write, settled before pipe, or settled
before render. These are representative executions, not exhaustive
execution of React. Three oracle controls substitute direct task text,
reverse definition/model order and change the code units by Unicode
normalization. The built artifacts were stamped
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, with server SHA-256
`4efafce0e79b820c42df284119c95118f525ee57735ddfdcdd34d0b8fd2cf5dc`
and client SHA-256
`a0293199f0e02edb1d37e621518cfdad1a90bf83a6521d3c9a4b54ebb5c5b076`.
