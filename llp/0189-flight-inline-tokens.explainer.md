# Ordinary inline tokens on pinned production Flight

**Type:** Explainer
**Status:** Active
**Systems:** Experimental webpack Node Flight, production

## Intent and status

Bound the [inline-token matrix row](../docs/support/flight-wire-coverage-matrix.md#coverage-by-producer-and-observed-role)
for fixed authors and successful normal Node transport. This supplements
[LLP 0099 B3](0099-flight-wire-value-eof.explainer.md#b3-inline-scalars-and-valid-dates-retain-their-values)
and the ordinary producer, framing and observation certificates in LLPs
0107, 0100 and 0112. It does not certify their other roles.

## Behaviour

### B1: Preserve the inline leaf at its own destination

Prose-only. The root task or the one successful native Promise task owns
its model. Walking the inline record and dense array slots needs no writer
for any leaf. The root uses row ID 0. The Promise profile reserves ID 1,
puts its strong handle in row 0, and writes its fixed fulfillment in row 1.
A Promise reaction cannot run during the synchronous root walk, even if
the Promise was already settled. The root model is queued before the
result, and the regular queue drains in that order. For these exact small
words, normal accepting service exhausts the queued rows before producer
close, including when pipe follows publication. No other task, writer,
outline, sideband or authored ledger is present.

Null, Booleans and ordinary finite numbers pass through JSON. Separate
markers preserve negative zero, NaN and both infinities, and decimal
BigInt never crosses Number. Short strings escape a leading dollar before
JSON encoding. Revival inverts the dollar escape before treating it as a
marker, preserving code units including the escaped lone surrogate. An
undefined leaf still generates the marker, but revival deletes an own
plain-record field containing it. It writes back an own undefined array
index and fulfills a top-level result with undefined. This is R-087,
applied only from author to decoded value. The completed pair observation
compares actual ordered own keys, indices and scalar values, including
the designated fulfillment through the root's handle. It drops nothing
from either completed decode and disregards callback timing.

### B2: Retain and observe only dispatched model rows

TLA tree/l4/flight-wire/FlightInlineTokens.tla#FIFO
TLA tree/l4/flight-wire/FlightInlineTokens.tla#Ready
TLA tree/l4/flight-wire/FlightInlineTokens.tla#Completes

Each nonempty delivery slice advances the byte cursor by its actual
length. The scanner fact from LLP 0100 applies to each of these words:
an unterminated row retains its prefix, including when a UTF-8 code point
straddles a cut. The first literal LF after the colon terminates exactly
the model payload, since embedded newlines are JSON escapes. The scanner
then continues at the next byte, so one slice may dispatch both rows.
Stable ordered bytes give the same reconstructed payload at each LF.
B1 supplies the payload inverse. The strong lookup can create a pending
slot or find a retained recipe. Receipt does not need demand, and demand
does not supply missing bytes. EOF after full receipt does not discard
either recipe or change a fulfilled value.

The model retains row roles, not JSON or JavaScript values. It splits
synchronous dispatch and callback work into receipt and grant, with the
grant enabled only after receipt and demand. A root callback that
immediately subscribes to the result projects to consecutive root-grant
and result-demand steps. Multiple callbacks in one delivery can be
projected after its receipt by first installing the rows in order.
The fixed strong lookup makes earlier and later installation of the result
equivalent for that grant. No callback here writes into Flight or alters
the author. The abstraction allows more interleavings than Node does and
does not use all model paths as concrete reachability evidence. Weak
fairness is a service premise. Progress is finite, and a progress action
remains enabled until all rows are observed and input EOF is served.

## Sources

At the pin, scalar encoding and the root/result retry follow
`Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4095@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4576@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
and `Source packages/react-server/src/ReactFlightServer.js:7813@f732f2ad70f3`.
The result reaction is at
`Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`.
The drain and close use the ordinary accepting service path in
`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
and `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`.

The scanner and revival use
`Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`
and `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`.
LLP 0108 supplies the ready-recipe retention premise for normal EOF.

## Invariants

- INV-INLINE-TOKEN-FIFO TLA tree/l4/flight-wire/FlightInlineTokens.tla#FIFO
- INV-INLINE-TOKEN-READY TLA tree/l4/flight-wire/FlightInlineTokens.tla#Ready

## Model

The checked configs use the exact LF-inclusive row byte counts in
[the fixtures](../scripts/flight/text/fixtures/inline-token-profiles.mjs). Each receive
chooses any strictly later cursor no farther than already published bytes.
There is no partition symmetry or sampling. Root and result availability,
pipe, producer close, input EOF, demands and grants are separate steps.
The initial state has no publication, delivery or demand. The model
covers full bytewise fragmentation and cuts crossing row boundaries.

## Rulings

The [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) scope is one matrix row eligible for **bounded** credit only:
13 exact scalar roots (including both Booleans, both zero signs and both
infinities), one 417-byte array containing a fresh plain record and
dense array with those same leaves, and one record with an escaped text
field, an own undefined field, and one native Promise fulfilling to
undefined (79-byte root plus 15-byte result). The scalar words are
4–32 bytes. Fixed output content is checked independently of the byte
schedule. No general cutoff, arbitrary nesting or Promise combinations,
other configurations, pressure, abnormal end, additional or repeated
demands, native/binary rows, or renderer conclusion is claimed here.
No change to R-087 or any shared ruling.

## Verification and completion

```sh
pnpm flight inline-tokens -- "$new_report_dir"
```

For the source replay, use the pre-refresh repository archive
(`d5a96215^`) and lock-matched dependencies. Set `pinned_artifacts`
to the `.react` directory containing the historical bundles, matching
build stamps and React source checkout. From the archive root run:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-inline-tokens-source.mjs "$pinned_artifacts"
```

Everystate 0.4.7 exhausted safety and fair service for all 15 profiles.
The largest single-row check generated 350,304 states with 1,683
distinct. The two-row check generated 25,409 states with 621 distinct.
All queues drained. Four reachability controls witness publication before
pipe, root demand after EOF, result demand before its receipt, and
result demand after EOF with root already observed. Five independent
model mutations are rejected for prefix dispatch, producer close before
the result, grant without receipt, lost result service and unfair service.

The public production Node APIs agreed with the exact expected bytes
and the separate authored projection in 1,372 actual client replays.
These include all single cuts, bytewise and whole-word service, early and
post-EOF demand, and the result held until the root was written, settled
before pipe, or settled before render. Replays before EOF check grant
readiness at each cut. Six negative controls exercise the observation
oracle independently of the model. Runtime replays are representative
schedules, not exhaustive execution of React. Bundles were stamped
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, with server SHA-256
`4efafce0e79b820c42df284119c95118f525ee57735ddfdcdd34d0b8fd2cf5dc`
and client SHA-256
`a0293199f0e02edb1d37e621518cfdad1a90bf83a6521d3c9a4b54ebb5c5b076`.
