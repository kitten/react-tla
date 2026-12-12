# Flight multi-cycle row evidence

Run `pnpm check:flight-wire .react/flight-wire-scope/multicycle/replay`.
The harness uses Q18 webpack Node at the source pin and React 19.3.1 as
a release black box, both in development and production. The JSON records
bundle provenance, original rows, producer order and delivery observations.

The authored root contains one inline record with left and right Maps.
The entry record of each Map points back to the same inline root record.
A paired fixture adds one side Map to the left entry record. Forward and
reverse runs create fresh authored models with opposite field traversal
orders and assert opposite actual left/right publication orders.
Each capture is first decoded unmodified. Separately, fresh clients
receive permutations of whole logical rows from that same immutable
capture, with the connection prelude first. Each row's final byte is
withheld for a checkpoint. No raw row is authored or edited. This does
not test arbitrary server suspension or byte reordering.

Per runtime and traversal there are 30 closed-SCC schedules and 144
off-root schedules, including demand before delivery, at each prefix,
after delivery and after EOF. The closed SCC always has the full graph
in the first root Promise continuation. The off-root fixture can first
observe a missing side Map with the order root, left, right, side and
demand immediately after root. The same order with demand at full
delivery observes the Map immediately. All runs agree with the authored
graph at complete delivery and demand, including Map type and contents
and both closing aliases. This observes public values and Promise
continuations, not private listeners, cut order, or renderer output.

See LLP 0093 B16 for the separate source explanation and its premises.

The deferred-path control uses two strong thenables. The first defines
a Map at its own field and the other refers to that exact path. Replay
tests the original bytes and all 24 logical-row orders per run, keeping
any same-ID development attachment with its row. The Map writer and
anchor must finish before the reader's Promise continuation, which
checks contents and identity. This graph has no returning path from
the anchor to the reader. It is a positive writer-before-read control,
not evidence of a cut through a deferred field or a lazy transfer.

## Eligible deferred cut (R-092)

The same replay runs one cyclic counterpart to the acyclic deferred-path
control. The Map contains an inline record whose `alias` points back to
the Map, and the second promise resolves directly to the Map, exercising
root forwarding. `deferredCut` records the exact bytes in `wireBase64`,
the parsed rows, IDs, original observation and all 24 logical-row
orders. Timing rows stay with their model row. Each replay demands both promises, records their readiness before EOF,
and checks the completed values after EOF.
The forwarded result is the anchor Map in every run.

With root first and forward last, entries before anchor leaves a null
alias, while anchor before entries restores the authored cycle. Eight
of 24 orders preserve the alias, and 16 lose it. Original bytes lose
it as well. Both outcomes are fully drained, with no mutable slot
observation dependent on timing after the last model row. This is a
value discrepancy, not the early visibility control above.
