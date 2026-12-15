# Direct render evidence for the three bounded Composition and Q61 cells

The [bounded composition ruling](../../../llp/0254-flight-demand-render.explainer.md)
supersedes the LLP 0126 and LLP 0143–0144 dispositions below.

Base `b583540`. Follow-up to the transfer gap recorded in `c10d424`.
Proposed ruling: retain the existing LLP 0162 source lifts and keep each
bounded **Composition and Q61** cell open. The direct replays establish
successful composition for the paired schedules below. They also show
which observations a transfer that moves first demand would change.

## Checked schedules

[replay.mjs](replay.mjs) uses the pinned production webpack Node Flight
server and client with the pinned production React DOM client in jsdom.
It gets the bytes from the existing authored fixture capture paths and
replays the received bytes unchanged. Each pair uses the same author,
verified dispatch trace and renderer. The root grant precedes EOF in
both runs. Both policies issue the entire fixed owed list of no-argument
calls to the single-shot iterator, including every surplus ordinal.

- **Root demand.** The root callback issues the calls and submits the
  render, using the B11 `ΠS` capture pattern. The input pauses after
  the root row until every position commits its fallback. Calls and
  witness attachments are in place before the first item or close.
- **Post-EOF demand.** The root callback captures the root only.
  Normal EOF occurs with zero calls and an empty container. An
  independent host continuation issues the owed calls, captures those
  sites and submits the render. This policy is exercised directly
  with B2 component code and the same positional inputs by ordinal.
  Its submission point differs from B1 `RS` item 1 and it needs a
  proof at that new point.

Each render uses a default `createRoot` on an empty container. Each
ordinal has its own Suspense boundary, supplied with the chunk returned
at that call. A successful primary uses `done` and the declared value
read for the profile, including a dense-array index or the record's
`leaf` where applicable. Undefined positions use literal text. The
renderer makes no optional Q61 reads. The supplied chunk array is
populated before submission and kept stable. Sampling precedes
unmount.

The three partitions are the root prefix plus suffix, frame ends, and
row-end landmarks (the byte before the end, the end, and the extra
successor byte needed by an empty text row). Checks compare the actual
regular and hint dispatch sequence and offsets with the frame recipe.
The landmark cuts expose empty-text lookahead and, in the long-return
word, definition 3 before writer 2 before the stream close. The three
hint-site configurations emit the same hint-first word in these
captures. Coverage of the wider flush and receipt schedule space still
depends on the existing transport bounds and a renderer-aware transfer.

## Results by row

| Bounded row | Direct result | Proposed disposition of Composition and Q61 |
| --- | --- | --- |
| [LLP 0126 B12](../flight-single-shot-bound.md), zero and mixed | Six pairs. All 3 or 6 positions commit the expected primary tree in each policy, including both surplus positions. | Open. The `SU` carry does not cover independent demand after the root grant. The replay covers the two endpoint policies on three partitions and leaves intermediate demand and renderer-registration interleavings open. |
| [LLPs 0143–0144](../../../llp/0143-flight-iterator-hints.explainer.md#q69-ruling-for-llps-01430144), three hint placements | Nine pairs. Empty yield, terminal and one surplus render in both policies. The landmark replay grants the yield at the successor byte, before the close dispatch. | Open. In addition to the `SUH` program gap, the full cell needs a checked hint erasure and re-split that carries delivery through actual callback boundaries for all three gap profiles, including any successor-byte relocation. Comparison is of the container. |
| [LLPs 0145/0147/0148](../../../llp/0145-flight-iterator-scalar-return.explainer.md#q69-finite-ruling-for-llps-0145-0147-and-0148), scalar, inline record and long text | Nine pairs. Five positions render under each policy. The early terminal witness is granted by the owner C dispatch after the writer dispatch, with definition 3 also preceding writer 2 for the long text. Both surplus positions render in both policies. | Open. For `SWH` and its `SW` erasure, the full cell needs a checked link from definition/writer/owner readiness, reserved extras and the closed fast path to render registrations and submission for all admitted demand and receipt schedules. |

Across 48 runs there were 24 all-pending fallback commits and 48
matching primary container samples. The direct `then` witnesses had
99 synchronous grants during Flight writes in the root-demand runs
and 198 synchronous late grants across both policies. Each position's
late witness in a root-demand run got the same result object as its
earlier witness. Reserved surplus has no own `value` property in
these runs. The post-EOF fast path supplies an own `value` with
`undefined`. Both read as `undefined` under the B5 projection.
Moving first demand across EOF changes the grant boundary and the
reachable fallback history, even though the final primary text is
congruent. The callback counts are for independent witnesses.
React's own use/retry path is exercised by the fallback-to-primary
commits. The replay also checks for container mutations during
synchronous input writes. Per-registration delivery inside React
and absence of all React work on Flight's stack require the source
and scheduling argument, beyond these DOM observations.

## Conditions for a cell ruling

Retain [LLP 0162 B9](../../../llp/0162-flight-final-tree-lift.explainer.md#b9-the-reusable-rule)
L4–L6 and the fixed-input, declared-read, no-write and quiescent
render-service premises. A full bounded ruling needs either a total
checked transfer into the existing lift or a direct discharge of
L1–L3 on the producer/parser/reader/renderer composition:

1. Cover every admitted schedule of each fixed author and owed
   program in the cell. In particular, cover a root acquired with
   no calls yet, independently scheduled calls before or after
   dispatch or EOF, and every surplus slot. Show exactly which
   returned chunk supplies each positional read at submission.
   `ΠS` supplies those positions at the root grant. Under
   `ΠL`/`ΠN` a child node needs a site from an earlier call and
   its later sites cannot populate the already captured input.
2. Preserve the root, ordinal outcomes and post-fulfillment stability
   under the renderer and permitted extra registrations. Account for
   each actual React registration at its read site, including pending,
   late and deferred delivery as applicable, with the correct result
   and no React work inside a Flight step. A quotient may abstract
   internal transitions once it proves the required grant, capture and
   progress facts at the mapped boundaries.
3. Preserve actual regular dispatch and grant boundaries through the
   legal hinted re-split under the existing dispatcher, inert-host
   and stable-receipt premises. Carry the writer readiness dependencies
   in the return row. Prove fulfillment of every owed position and
   progress to a final commit under the corresponding Flight and React
   service premises, including any submission outside the root grant.

[LLP 0162 B12, B13 and B18](../../../llp/0162-flight-final-tree-lift.explainer.md#b12-standalone-roots-of-llp-0126-and-of-llps-01430144)
give the existing carries. The paired schedules do not generalize
those program classes or give a full bounded transfer. No tracker,
optional lift, Q60 cutoff or Q62 verdict changes.

## Reproduce

The offline worktree's lockfile matched byte-for-byte and its
`built.sha`, `flight.sha`, `dom.sha` and React checkout matched
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Everystate 0.4.7
was available in that worktree. This check uses the paired
runtime replay directly and adds no model or model verdict.

```sh
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec \
  node docs/support/flight-demand-render/replay.mjs <offline-worktree> <new-report-dir>
```

Expect 24 JSON reports and `24 paired pinned Flight/React DOM replays passed`.

## Bounded composition replay

[LLP 0254](../../../llp/0254-flight-demand-render.explainer.md) gives
the subsequent finite ruling for the LLP 0126 and LLP 0143–0144 rows.
Its companion replay uses no iterator witnesses. It issues demand in
the root grant, on both sides of the first yield where available,
after the close row, across EOF, and wholly after EOF. V8 precise
coverage observes actual renderer wake registration and ping or
retry in the pending render cases without modifying Flight chunks.

For each hint author it tests the captured hint-first word and its
erasure at the same callback boundaries. It also replays the same
legal rows with the hint immediately after the empty header, then
erases the hint and moves the close ID byte to the vacated callback.
That placement exercises the admitted client re-split, independently
of the author's captured flush placement.

```sh
pnpm flight demand-render -- <offline-worktree> <new-model-report-dir>
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec \
  node docs/support/flight-demand-render/replay.mjs <offline-worktree> <new-report-dir> --composition
```

Expect three exhausted graphs and 69 positive composition replays.

[LLP 0289](../../../llp/0289-flight-single-shot-render-callbacks.explainer.md)
adds the single-ordinal application observation to the two successful B12
words in the same production renderer. Use `--b12-callbacks` for its 36
positive replays.

## Record-yield composition replay

[LLP 0267](../../../llp/0267-flight-record-yield-render.explainer.md)
uses the exact three record-yield captures from the callback fixture.
Each hint-bearing capture is paired with its erasure at the same
regular-row landmarks. The six schedules submit in the root grant,
after the selected record's last definition, after its model,
after close, with demand split across EOF, or wholly after EOF.
The definition, model and close schedules reserve all four positions
at the root boundary. The pending schedules observe the selected
fallback and production React registration paths. Coverage around
individual dispatches checks that definition rows do not invoke
React's native wake resolver and the selected model does. The final
container checks every position, including both fields of the first
adjacent record.

```sh
pnpm flight demand-render -- <offline-worktree> <new-model-report-dir> --record-yields
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec \
  node docs/support/flight-demand-render/replay.mjs <offline-worktree> <new-report-dir> --record-yields
```

Expect three exhausted graphs and 36 positive composition replays.

## Long-field return composition

[LLP 0149 B14](../../../llp/0149-flight-iterator-record-long-fields.explainer.md#b14-compose-the-exact-three-call-programs-with-the-positional-renderer)
rules on the one-field, distinct two-field and equal two-field
programs at the complete-row boundary. Use the lock-matched pinned
offline worktree and everystate 0.4.7.

```sh
pnpm flight demand-render -- <offline-worktree> <new-model-report-dir> --long-fields
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec \
  node docs/support/flight-demand-render/replay.mjs <offline-worktree> <new-report-dir> --long-fields
```

The one-field graph exhausts 2362 generated and 1038 distinct states
at depth 16. Both two-field graphs exhaust 3211 generated and 1302
distinct states at depth 17. The model explores prefix advances and
independent demand, submission and renderer jobs. The selected
registration represents one actual entry at an arbitrary ordinal.

The 36 positive replays cover all three records and six call
schedules on the captured and hint-erased words. They include root
capture, demand split around the item, demand between the first
definition and writer, capture at C, calls straddling C and EOF, and
demand entirely after EOF. The pending runs check renderer
registration coverage and terminal and surplus fallback through
writer receipt. Each replay checks the ordered row payloads and
the final primary text. V8 coverage corroborates the renderer paths
and B14 supplies the per-registration argument.

## Outlined return composition

[LLP 0269](../../../llp/0269-flight-text-yield-return-render.explainer.md)
supersedes the open disposition above for the three fixed direct-text
profiles and gives the corresponding transfer for the four B18
record-yield profiles. The same positional renderer accepts the original
immutable list from a serviced host continuation after local close or
EOF. Each mode checks full and prefix captures, both surplus routes,
actual wake paths and stable primary commits.

```sh
pnpm flight demand-render -- <offline-worktree> <new-model-report-dir> --text-yield-returns
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec \
  node docs/support/flight-demand-render/replay.mjs <offline-worktree> <new-report-dir> --text-yield-returns
```

Expect three exhausted graphs, three mixed-submission witnesses, one
reorder control and 108 pinned replays. Repeat both commands with
`--record-yield-returns` for four exhausted graphs, four witnesses,
one reorder control and 72 pinned replays.
