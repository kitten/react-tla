# Ledger aggregation across Flight tasks

**Type:** Explainer
**Status:** Active
**Systems:** React server exports and Flight on Node

## Intent and status

Determine which writes a consumer receives when two captures share one
Promise. This extends the bit-ledger schedules of [LLP 0112](0112-flight-ordinary-end-to-end.explainer.md#b15)
at React `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. B1–B7 apply to the
experimental server entry. [R-210](#r-210) records the React 19.3.1 boundary.

## Behaviour

<a id="b1"></a>
### B1: Validate entries and accumulate the current task's writes

Each writing task calls `addToLedger` three times per type. An empty
task makes no calls. Valid writes before the request have no effect.
Even outside a request, a NaN entry for a maximum or minimum throws,
as does an object, function or unregistered symbol for a set. Each
task's valid writes contribute only to captures that reach that task.

TLA tree/l0/ledger-aggregation/LedgerAggregation.tla#LedgerWrites

<a id="b2"></a>
### B2: Read captured totals on the client at stream close

Call `captureLedgers` twice before rendering, once on the pair of Promises
and once on the first Promise. Both use the same five ledger types.
Each server total throws on a direct then call. Render the totals before
the data. The client sees ten separate handles in declaration order and
one shared Promise for the first task. Both sets of totals remain pending
through both task settlements. Closing the client stream delivers both.
The pair includes both tasks, the second capture includes just the first,
and neither includes a sibling's writes.

TLA tree/l0/ledger-aggregation/LedgerAggregation.tla#CaptureLifetime

<a id="b3"></a>
### B3: Detect any write to a fresh ledger

`createBitLedger` and each constructor in B4–B7 return fresh objects,
frozen in development. A bit total starts false and becomes true on
any included write. Repeating the write keeps it true.

TLA tree/l0/ledger-aggregation/LedgerAggregation.tla#BitTotal

<a id="b4"></a>
### B4: Combine unsigned masks

`createMaskLedger` starts at zero. The result is the unsigned 32-bit OR
of included entries. Adding 4294967297 contributes the low bit and
adding −2147483648 contributes the high bit. Repeated bits count once.

TLA tree/l0/ledger-aggregation/LedgerAggregation.tla#MaskTotal

<a id="b5"></a>
### B5: Retain the largest entry

`createMaxLedger` gives undefined without a write. Otherwise it keeps
the greatest included number, including a negative maximum with only
negative inputs. A zero result is positive zero.

TLA tree/l0/ledger-aggregation/LedgerAggregation.tla#MaximumTotal

<a id="b6"></a>
### B6: Retain the smallest entry

`createMinLedger` gives undefined without a write. Otherwise it keeps
the least included number, including a positive minimum with only
positive inputs. A zero result is positive zero.

TLA tree/l0/ledger-aggregation/LedgerAggregation.tla#MinimumTotal

<a id="b7"></a>
### B7: Union primitive entries

`createSetLedger` gives an empty Set without a write. Included entries
combine by membership. Repeated strings, repeated NaN and the two signs
of zero each occupy one slot per distinct value. Iteration order is
outside this observation.

TLA tree/l0/ledger-aggregation/LedgerAggregation.tla#SetTotal

## Sources

- TESTED B1, `Test packages/react/src/__tests__/ReactLedgers-test.js "is a silent no-op outside a Flight request"`.
- OBSERVED B1, `Source packages/react/src/ReactLedgers.js:64@bd1b10d8245d` and `Source packages/react-server/src/ReactFlightServer.js:1207@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react/src/ReactLedgers.js:121@bd1b10d8245d` and `Source packages/react-server/src/ReactFlightServer.js:1361@bd1b10d8245d`.
- COMMENTED B2, `Source packages/react-server/src/ReactFlightLedgers.js:271@bd1b10d8245d` and `Source packages/react-client/src/ReactFlightClient.js:4467@bd1b10d8245d`.
- TESTED B2, `Test packages/react-server-dom-turbopack/src/__tests__/ReactFlightTurbopackLedgers-test.js "stays pending until the response closes and includes writes decoded after it"`.
- TESTED B3, `Test packages/react/src/__tests__/ReactLedgers-test.js "creates opaque, frozen ledger types"`.
- TESTED B3–B7, `Test packages/react-server-dom-turbopack/src/__tests__/ReactFlightTurbopackLedgers-test.js "round-trips every kind"`.
- OBSERVED B3–B7, `Source packages/react/src/ReactLedgers.js:31@bd1b10d8245d` and `Source packages/react-server/src/ReactFlightLedgers.js:228@bd1b10d8245d`.
- OBSERVED B1–B7, `Source packages/react/src/ReactServer.experimental.js:85@bd1b10d8245d` and `Source packages/shared/ReactFeatureFlags.js:99@bd1b10d8245d`.

## Invariants

The pending count stays at ten until client close. Final totals depend
on the selected tasks and their inputs, independent of settlement order.

## Model

Each task chooses one row. Each nonempty row also writes the bit three
times. The same numbers go to both extrema.

| Batch | Numbers | Masks | Set entries |
| --- | --- | --- | --- |
| empty | none | none | none |
| pos | 2, 7, 4 | 4294967297, −2147483648, 1 | a, NaN, a |
| neg | −2, −5, −3 | 2, 1, 2 | b, NaN, b |
| zero | −0, 0, −0 | 0, 0, 0 | −0, 0, −0 |

Two tasks suffice to distinguish shared from exclusive work and reverse
completion order. Three entries expose a middle extremum and a repeated
entry after a different one. `Task` folds all three into each reachable
capture. The invariants derive the expected result directly from the
authored rows. The alternate keeps just pos and neg.

The trace checks the full unsigned mask before projecting positions 0, 1
and 31. It checks Set cardinality alongside membership, and distinguishes
positive zero from negative zero before using 10 for undefined extrema.
The client stream remains open separately from the finished server pipe.
The replay uses the webpack Node binding with an empty manifest under
[Q18](0003-sources-and-rulings.explainer.md#q18). The cited React tests
describe common operations. No bundler integration is inferred.

## Rulings

R-209 limits the aggregation evidence and R-210 records availability.

## Verification and completion

Run `pnpm check --only LedgerAggregation --only LedgerAggregation.alt`.
After `pnpm build react` and `pnpm build flight`, run
`pnpm exec vitest run tree/l0/ledger-aggregation/ledger-aggregation.test.mjs`. The pin tests require
the current Flight build stamp.

<!-- Ruling records -->

## R-209

Q69 checked bound under Q4. The primary exhausted 264 distinct states
and the alternate 72. Eight mutants exposed accepting NaN, premature
resolution, an ignored bit, mask replacement, a last-write maximum,
reversed minimum, loss of earlier set entries and inclusion of the
second task in the smaller capture. Each failed its named property.

The pin accepted all 32 traces per mode and rejected seven altered
traces per mode, one per rule. This covers successful completion of
two tasks and the table above. Nested captures, aborts, forwarding and
larger task graphs receive no credit here.

## R-210

INTENDED under Q4, driver ruling. Load the unmodified React 19.3.1
server entry in development and production and inspect the seven names
in B1–B7. All seven are absent in both modes. The pinned experimental
entry exposes all seven, consistent with the experimental feature flag.
`LedgerWrites` checks this export difference. Each release mode accepted
its export trace and rejected an invented `addToLedger` export. No
aggregation call can run on that release.
