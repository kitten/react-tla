# Flight joint production under positive backpressure

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node production, TLA+
**Date:** 2026-12-11

## Intent and status

Two root-field-home authors from
[LLP 0249](0249-flight-joint-production-row-bound.explainer.md) preserve
the root and result scalars, shared collections, DAG and two distinct
Promise handles. One author has no sequence. The other has a repeatable
`X` with two readers. Each appends a dense array of fresh registry
symbols to the first result after its existing fields.

## Behaviour

### B1: Match the accepting and backpressured producer words

Prose-only. The public webpack Node production API publishes the root,
first result and second result in separate turns before pipe attachment.
The sequence author then releases its item and explicit return in
separate turns, also before attachment. The ordinary Writable pattern
from [LLP 0133 B7](0133-flight-date-symbol.explainer.md#b7-close-the-bounded-producer-and-observed-role-row)
acknowledges writes with `setImmediate` and resumes on native drain.

The original shared symbol is the first import. The added array contains
five long keys and one short key without a sequence, and six long keys
and one short key with the repeatable sequence. Each long import is
1,524 bytes and triggers a direct host write at high-water mark 1024.
The import loop stops on false, and the regular loop writes one entry
before sampling the same false. Five long imports advance the ordinary
regular FIFO through Set, Map, root, first result and second result.
Six advance the sequence FIFO through Set, Map, start, root, first
result and second result. The next flush emits the short definition.
At high-water mark 16384 every write is accepted and all imports precede
the regular FIFO. Each capture matches a byte recipe and ends normally.

### B2: Grant the second result while the first still owes a symbol

TLA tree/l4/flight-wire/FlightJointProduction.tla#PressureReadiness.

With early demand, the complete first result has two pending
subscriptions. The final long import arrives next, leaving the short
import outstanding. The second result reads the root's retained Set
and grants at its own row while both first-result subscriptions remain
pending. They remain pending through the short definition's partial
row and grant the same allocation at its completed row. In the control,
each result grants at its own completed row. The replay also issues all
demand after EOF. Both programs check the full LLP 0249 observation
inventory and confirm every added registry symbol in order.

## Sources

- Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3
- Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3
- Source packages/react-server/src/ReactFlightServer.js:8173@f732f2ad70f3
- Source packages/react-server/src/ReactServerStreamConfigNode.js:67@f732f2ad70f3
- Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3
- Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:218@f732f2ad70f3

## Invariants

- INV-JOINT-PRESSURE-READINESS TLA tree/l4/flight-wire/FlightJointProduction.tla#PressureReadiness checks import placement, pending initialization and independent readiness at second-result receipt.

## Model

The [word table](../tree/l4/flight-wire/JointProductionWords.tla) adds
four byte-checked row projections. The two pressure words give the
first result forward dependencies on the last long definition and
the short definition. The second result's only direct dependency
is the root.
`PressureReadiness` is active only for the four extended words.
In the pressure case it checks the positions of the two forward
definitions, the first result's absence from `ready` at second-result
receipt and the second result's direct initialization dependency.
In the control it checks that all added definitions precede the root.
The guard at second-result receipt is reachable with both subscriptions
to the first result asked and the second result already granted.
The first result can initialize and serve both sites once the short
definition is dispatched. The predicate alone does not require the
second grant to happen at that exact receipt step. The source replay
checks its callback count at that cut after an event-loop turn.
Initialization and service may interleave with receipt. With full
receipt and weak fairness, the independent symbol definitions can
initialize and discharge the first result's outstanding dependencies.
The control and pressure replays agree on the completed observation
for each author. They differ in row order and in when the subscribed
results can first grant.

## Rulings

The matched evidence covers these two successful authors and their
control and pressure words, with late pipe attachment and early or
post-EOF demand. Other field homes, sequence roles, release orders
and pressure schedules remain open.

## Verification and completion

Use lock-matched offline artifacts for [react.sha](../react.sha) and
Everystate 0.4.7. Run the commands in
[LLP 0249](0249-flight-joint-production-row-bound.explainer.md#verification-and-completion).
The original pressure profile matches four captures
and eight replays. The no-sequence words have 12 rows and 8,010 bytes.
The sequence words have 17 rows and 9,597 bytes. The pressure captures
observed 10 false writes and five drain events, and 12 false writes and
six drain events, respectively. Both controls observed zero of each.
The pressure-only extension of the ordinary table had 312 initial
combinations and exhausted 632,051 distinct states. The current
configured union also includes the two LLP 0249 B5 words and their
16 initial combinations. It exhausts 721,345 distinct states.
`PressureReadiness` caught both abstract faults, which remove the short
dependency or add a first-result dependency to the second result.
