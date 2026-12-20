# Ordinary multipart reply completion

**Type:** Explainer
**Status:** Draft
**Systems:** React 19.3.1 webpack Node production reply encoder and decoder

## Intent and status

Record one bounded round trip of ordinary authored data through the
stock React multipart reply APIs on base `98af47d1`.

## Behaviour

### B1: Round trip the encoder's FormData

Prose-only. Public `client.node.encodeReply` accepts a record with the
label `sample` and a `text/plain` Blob containing the five UTF-8 bytes
of `hello`. It resolves to FormData with one text part and one positive
Blob part. Pass that FormData directly to public `server.node.decodeReply`
with an empty manifest. The decoder fulfills with both fields, the
original label, and a Blob with the authored media type, size and bytes.

### B2: Complete after handoff with the authored value

TLA tree/l4/flight-ordinary-multipart/FlightOrdinaryMultipart.tla#CompletionOrder
and TLA tree/l4/flight-ordinary-multipart/FlightOrdinaryMultipart.tla#PreservedValue
check that any result different from the pending sentinel has both
flags set, and that the result is either pending or exactly the
authored label, media type and bytes.

### B3: Reach normal completion

TLA tree/l4/flight-ordinary-multipart/FlightOrdinaryMultipart.tla#NormalCompletion
checks eventual fulfillment with the authored value under weak fairness
of the three modeled steps.

## Boundary contract

The decoder receives the same FormData object returned by the encoder.
The runner observes the two part types and the fulfilled value. Its
input is already FormData at the decoder API boundary.

## Sources

The workspace lockfile ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `pnpm-lock.yaml`) pins the webpack package and
its React peers to 19.3.1. The runner ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/replies/ordinary-multipart.mjs`)
checks the two public entry files and their production bundle digests
before exercising those entry points.

## Invariants

- INV-MULTIPARTORDER TLA tree/l4/flight-ordinary-multipart/FlightOrdinaryMultipart.tla#CompletionOrder
- INV-MULTIPARTVALUE TLA tree/l4/flight-ordinary-multipart/FlightOrdinaryMultipart.tla#PreservedValue

## Model

The [model](../tree/l4/flight-ordinary-multipart/FlightOrdinaryMultipart.tla)
projects the public observation onto encoder fulfillment, handoff and
decoder fulfillment. The completed record carries the label, media type
and byte sequence, whose length supplies the Blob size. Each step is
atomic in this projection. The initial pending state enables encoding,
which enables handoff, which enables completion while the result is
pending. The baseline completion assigns the authored record directly.
The replay supplies evidence at the public APIs for the fulfilled
value. Streamed multipart ingestion and partial arrival have separate
correspondence obligations.

## Rulings

The evidence covers this authored record, the direct FormData API
boundary and one normal completion on the recorded React 19.3.1
production artifacts.
The named controls exercise the abstract contract only.

## Verification and completion

Set `artifacts` to an existing checkout with a byte-identical lockfile
and the installed pnpm artifacts. The runner verifies the webpack entrypoints
and loaded production bundles, including the React and React DOM server
peers, against the release artifact record ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-date-roundtrip/release.json`).

```sh
react-tla check --only FlightOrdinaryMultipart --workers 1
```

Source checkout only.

```sh
pnpm flight ordinary-multipart --mode production -- "$artifacts"
```

Node 24.22.3 on Darwin arm64 completed the round trip. Everystate 0.4.7
exhausted four distinct states at depth four and passed both invariants
and the temporal property.

The focused model command also runs each registered substitution in
[ordinary-multipart.mutants.mjs](../tree/l4/flight-ordinary-multipart/ordinary-multipart.mutants.mjs)
against its designated property. Early completion violated
`CompletionOrder` and a changed final byte violated `PreservedValue`
(both exit 12). Omitted completion violated `NormalCompletion`
(exit 13). LLP reference and pairing checks passed.
