# Q69 ruling for LLP 0149

At the profiles below, support **word, blocks and slicing at the explicit
whole-row boundary**, **calls through the terminal ordinal**, **one surplus
call**, and **completion of the fixed three-call program**. The slicing
part of the first cell does not extend to arbitrary byte partitions.
The [separate callback ruling](flight-long-fields-callback-evidence.md)
covers terminal ordinal two only. [LLP 0149 B14](../../llp/0149-flight-iterator-record-long-fields.explainer.md#b14-compose-the-exact-three-call-programs-with-the-positional-renderer) closes **Composition and Q61** for the three exact complete-row programs and their positional renderer.
No Q60 cutoff, full LLP 0149 coverage or producer row closure follows.

## Exact profile and seam

Use LLP 0149 B1's pinned experimental webpack Node production family with
one successful single-shot handle, root field `h` returning null and one
nonempty text yield `"item"`. The fixed return is a fresh plain record in
creation order `first`, `middle` (null), and optionally `last`. Take
the first string as a leading dollar followed by 1365 ASCII `a` units.
If present, the last string is either the same string or 1366 copies of
`é`. All are Unicode scalar strings and take the direct content path.
The model's two distinct text labels stand for these strings, and the
equal profile uses the same label in both slots. There is no claim about
testing UTF-8 byte lengths, arbitrary fields or cross-wire object identity.

Two admitted short hint calls use the same key and produce one actual hint
row. For one field both calls run at the root hint component. For two
fields the second call also repeats the first and runs in the generator before
its first suspension. Use the host, allocation, flag, inert hint
effects and service premises of LLP 0149. Use an ordinary non-reentering
consumer with no dependency on the hint. Demand is exactly three
zero-argument `next()` calls with readers, in order after acquiring the
root. Calls can straddle any completed row or EOF. The reader is part
of a demand step, not a separate `then` or application callback event.

The exact transport constants are in the runner. Common values are
`View=8`, `Accepting=FALSE`, `Prefix=0`, `Want=0`, `NItems=1`,
`Recs={}`, `RetText=FALSE`, `NCalls=2`, `Repeats={2}`, `NRoot=2`,
`HBytes={102,202}`, `HDirect={}`. Both profiles use the stream start,
root, text item, one or two text definitions, writer and done in that
order. The yield pair and the definition pairs are atomic. With one
field, the block is entries 4–6 and `Gap=0`. With two, it is entries
4–7 and `Gap=1`. The model uses normalized lengths, not actual encoded
lengths or the real 4096-byte view. Its direct definition entries can
take either host result. Extra modeled writes from a normalized
view fill do not establish concrete reachability of a pressure cut.

`FlightLongFieldsTransport` reuses `FlightRecordReturnDemand` and
`FlightRecordReturnCertificate`, checking ID and unit conservation,
definition order, publication, writer/owner references, flush and row
FIFO, erasure and close. `Want=0` disables this transport model's
demand, which is checked independently at the row boundary. Both parts
use `FlightSurplusEntryRows` with no record yields, one text item, the
same writer at ID 2 and the same return definitions. At the interface
one `Receive` is a complete nonempty regular row. The replay admits a
hint before, between or after the regular rows as an observer stutter,
even at placements not exercised by the transport. It preserves real
regular row order without claiming one model step per host callback
or any re-splitting of partial rows. The nonempty item excludes the
special empty-header lookahead.

## Source correspondence

- LLP 0149 B3 identifies the writer allocation, field-ordered text
  allocation and final owner. In the exact profiles the row at ID 2
  carries the ordered keys with references `"$3"` and, if present,
  `"$4"`, with null inline. The final row is `1:C"$2"\n`. A second
  equal string still allocates its own ID and consumes both pair units.
  The checked certificate tracks the reference *set* and the replay
  separately tracks the ordered recipe. It verifies substitution of
  strings at the right keys, not the JSON emitter.
- LLP 0149 B4 supplies the receipt interpretation. A completed text
  definition initializes its chunk without JSON interpretation and
  the writer row resolves a recipe. Only terminal demand initializes
  that writer for the observed return. Re-reading completion does not
  substitute the terminal object into the surplus ordinal.
- LLP 0149 B8 and LLP 0155 describe the controller path. Before close,
  demand may reserve a slot. The item resolves its slot and the close
  row supplies the terminal recipe and undefined to already reserved
  surplus slots. A surplus call made after close uses the undefined
  fast path. At this interface these outcomes coincide for an atomic
  demand with a reader and no reentry. Transport completion checks
  accepted rows, close and hint dispatch tokens, not host effects.
  Replay EOF must follow the full word and may precede any demand.

## Run and interpret

Use the checkout's installed native everystate 0.4.7. An existing local
native binary can be passed as the second argument. No installation,
network or build is required for the model checks.

```sh
pnpm --offline --config.verify-deps-before-run=false exec node \
  scripts/check-flight-long-fields-return.mjs <new-report-dir> [native-everystate]
pnpm --offline --config.verify-deps-before-run=false check:llp-refs
pnpm --offline --config.verify-deps-before-run=false check:pairing
```

The checker SHA-256 for the verified run was
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
Safety runs have no fairness. Transport liveness adds the existing
weak service fairness and checks all dispatch and close at
`TransportDone`. Replay liveness adds weak fairness of `Receive`,
`Hint`, `EOF` and `Request`, and checks all three observations and EOF
at `OwedProgram`.

| Profile | Safety and liveness | Generated / distinct | Depth |
| --- | --- | ---: | ---: |
| One-field transport | PASS | 590 / 315 | 32 |
| Two-field transport | PASS | 827 / 430 | 35 |
| One-field replay | PASS | 96 / 48 | 12 |
| Two-field replay, distinct | PASS | 114 / 56 | 13 |
| Two-field replay, equal | PASS | 114 / 56 | 13 |

All positive queues exhausted. All 13 lifted transport actions have
nonzero distinct coverage in both profiles. Replay distinct/generated
coverage for `Receive`, `Hint`, `Request`, `EOF` is 6/36, 7/22,
30/33, 4/4 with one field, and 7/44, 8/26, 36/39, 4/4 with two fields
in either equality profile. The controls reject swapped writer slots
at `FieldValues`, replaying the return on surplus at `OrdinalResults`
and removing owed request fairness at `OwedProgram`. No pressure-cut
check or reachability witness is part of this batch.

## Pinned source replay

With an existing stamped pinned `build:flight` artifact, run:

```sh
NODE_ENV=production pnpm --offline --config.verify-deps-before-run=false exec node \
  scripts/check-flight-long-fields-return-source.mjs <local-.react-dir> \
  <new-report-dir> <native-everystate>
```

Nine native `everystate conform` traces passed. For each of the three
records, capture the exact production server bytes with the repeated
`prefetchDNS` call and check the literal word, including the single
hint row, both field ID and UTF-8 length where applicable, the ordered
writer JSON and the done reference. Replay that word to the production
client in complete rows. Check actual row dispatch and close probes,
root value and all three observed results. Conform the projections with
all demand early, mixed (terminal requested between the first definition
and the writer, surplus after done), and all demand after EOF.

These traces compare actual payloads before abstracting them to their
labels. They corroborate the row-boundary safety seam, not arbitrary
partitions, backpressure reachability, liveness or callback equivalence.
