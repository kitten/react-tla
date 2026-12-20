# Flight demand and renderer composition at the checked bound

**Type:** Explainer
**Status:** Active
**Systems:** Flight Node client, React DOM positional renderer

## Intent and status

The two LLP 0126 B12 words and the three LLP 0143–0144 hint-site
profiles compose with the positional renderer of LLP 0162 B2. The ruling checks one selected registration at an arbitrary ordinal in
the finite model. LLP 0162 B3 describes the proposed correspondence to
actual registrations, and the pinned replay checks sampled renderer paths. It covers submission after the entire owed list has been
captured, including a submission in the root grant and one after EOF.

## Behaviour

### B1: Transfer at callback boundaries

TLA tree/l4/flight-wire/FlightDemandRender.tla#DispatchTransfer

For LLP 0126 the parser and ordinal checks in B12 supply the regular
dispatch prefix and the result of every request. Consecutive regular
rows dispatched within one Node data callback are one step here.
The model permits every advance to a greater regular prefix.
For the two literal words these groups are realizable by cutting at
the completion landmarks in `FlightSingleShot`. The landmarks are
strictly increasing, with the empty text landmark one byte past
the comma. A root callback can make calls inside that slice before
a later row in the same slice. Map this to demand after regular row
2 and before the later rows, with no intervening renderer job.
For the hinted word use the same convention for root-grant demand.

For LLPs 0143–0144, use the existing paired logs from LLP 0143 B11.
The allowed units, cut masks, and five placements are those of its
audited client profile. Each side computes its own regular dispatch
groups. Erasure can move the first ID byte of the following regular
row to complete an empty header at the original callback boundary.
Both logs agree even before dropping empty groups, by LLP 0143 B6
and B11. An empty group lets pending demand and renderer jobs take
their usual steps without changing regular readiness. It projects
to the same prefix, including any still-pending empty header.
After the last group, EOF takes a separate step. Trailing empty
groups can delay EOF without changing an ordinal or any grant.

A root-grant split requires special care for the hinted pair. Both
logs include the root at the same callback and the same position
among regular rows. Compare any calls inside that grant before the
remainder, then resume the callback with all external jobs excluded.
The outer model includes schedules at callback boundaries. The
interior root-grant case factors through the same prefix only for
calls and submission. For hint profiles the modeled groups include
the root-prefix cut as a legal alternative, with the remaining rows
still grouped together. Inserting that abstract cut preserves the
call, its returned site, and the first dispatch that can fill it.
Hints have no Flight or renderer effect under the boundary contract.

### B2: Carry the returned position and each React registration

TLA tree/l4/flight-wire/FlightDemandRender.tla#RegistrationTransfer
TLA tree/l4/flight-wire/FlightDemandRender.tla#StableDelivery

The root is available at row 2. Up to that point the program makes
no calls. Each successive call captures its exact returned chunk
in the corresponding ordinal slot. Adjacent requests may happen
in a single continuation. Submission uses the complete, stable
array of these chunks. It may run immediately after the last call
or in a later continuation. Those cases project to consecutive
steps or steps with intervening work. React render attempts and commits run outside synchronous Flight row
dispatches and calls. The proposed RJ correspondence of LLP 0162 B3 uses the same job
boundary for default root submission from a host continuation and
from the root grant. The replay checks this boundary at the sampled cuts.

A supplied result becomes readable at its item or close dispatch.
This includes reserved extras filled by the close loop and new
extras returned by the closed fast path. EOF after local close
preserves each result. For these words, LLP 0162 B12's site law
and parse forms are local to the controller and cell. They apply to a
request at any of these prefixes. The direct strings and fast
results are initialized. Inline array and undefined recipes can
parse during the fill with a resolve list or on a later `then`.
Their parse needs no waiting writer. The model's readable token
abstracts those forms, retaining the grant at the fill for a pending
registration and inside `then` for a readable recipe. An already
fulfilled `use` need only read status and value.

The model selects one registration and follows its ordinal. LLP 0162 B3
and LLP 0160 B3–B4 describe the source cases for giving a selected resolve
callback the chunk's result once.
The production `noop` and `onResolution` do not change Flight,
and the latter only schedules work. The ping and retry `settle`
callbacks resolve native promises whose listeners run in later jobs.
The model separates that later reaction from the synchronous grant.
The proposed source transfer would erase other returning entries only
if their registration and service preserve the selected entry and its
result. The write inventory motivates the stability premise. The finite
model checks the selected grant and the completed ordinal projection.
Transferring L1–L3 of LLP 0162 B9 to arbitrary registration lists remains
open.

### B3: Transfer final primary reads to the container sample

TLA tree/l4/flight-wire/FlightDemandRender.tla#CommitTransfer
TLA tree/l4/flight-wire/FlightDemandRender.tla#OwedCommit

The renderer reads `done`, the declared string, or index 0 of the
dense array as appropriate, with literal text for an undefined
position. The B5 read table and B6 derivation of LLP 0162 apply.
B7 gives commit correspondence for one Suspense boundary per
position in the fixed host tree. The result token and ordinal
suffice to determine each primary's text. Interim visibility,
retry count and when each primary first commits are schedule facts.
The model collects all final reads in one step after every site
is readable. Reads and commits that happen piecemeal project to
that step and the final all-primary commit because the earlier
fulfilled values stay fixed. Deferred wake jobs can run even if
the tree has already committed through another scheduled attempt.

Transport and demand service owe the complete word, normal EOF and
all requests. The host also owes the one submission, native reactions,
and the React render and commit service in LLP 0162 B1. The model
checks eventual commit with those fairness premises. Its weak
fairness of final reads and commit represents React service after
the request list is captured and all values are available. L4–L6
continue to come from LLP 0162 B5–B7.

## Boundary contract

Use the exact pinned successful profiles and transport premises in the
[LLP 0126 bound](0126-flight-iterator-producer.explainer.md#single-shot-measurements) and
[LLPs 0143–0144 bound](0143-flight-iterator-hints.explainer.md#checked-bound-ruling-for-llps-01430144).
The hinted comparison uses the inert dispatcher, stable receipt and
legal re-split premises there and observes the React container.
Demand is independent of hint effects and prior settlements.
Use a default production `createRoot`, native promises, the host job
boundary, read and write restrictions, and quiescent sample of
LLP 0162 B1–B8. Compare completed samples under the same authored
profile and renderer.

## Sources

LLP 0126 B4 and B12, LLP 0143 B6 and B11, LLP 0144 B4–B5,
LLP 0155 B2–B7, LLP 0160 B2–B4, and LLP 0162 B2–B9 and B12 give
the parser, controller, registration, and renderer correspondence.

## Invariants

`DispatchTransfer` compares the nonempty regular dispatch groups and
their flattened prefix only when `Profile = "hint"`. The other words
use the framing argument of B1. `RegistrationTransfer` checks the
selected grant if it occurs, `StableDelivery` preserves it and each
ready token, and `OwedCommit` requires all owed calls, ordinary
EOF and final commit. It also owes a grant for a waiting
registration and a reaction for a granted native settle registration.
Neither registration nor a render attempt that suspends is a
prerequisite for those final reads.

## Model

[FlightDemandRender](../tree/l4/flight-wire/FlightDemandRender.tla)
explores independent demand, submission, dispatch, EOF, and renderer
jobs. The hinted transition uses the first log for dispatch and the
invariant requires the second log to agree. It gets the fixed authored
tokens from the existing demand modules and tracks readiness,
grant, read and commit as separate transitions. Fairness owes
neither a speculative registration nor a fallback. The model uses
one arbitrary ordinal for the registration transfer and all ordinals
for final reads. It does not model Fiber's scheduling algorithm.

## Rulings

The bounded Composition and decoded convergence cells for LLP 0126 and LLPs
0143–0144 are satisfied for this renderer, program and observation.
Closure uses a direct bounded transfer with the existing renderer
boundary and needs no optional decoded convergence lift. Wider programs, read sets,
profiles, or renderer observations require separate evidence.

## Verification and completion

demand-render implementation ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/iterators/demand-render.sh`)
takes a lock-matched offline worktree with everystate 0.4.7 and a new
report directory. `pnpm flight demand-render` generates the `zero`,
`mixed` and `hint` profiles from the primary config, which itself runs
only `hint`. On the original `008ec584` model,
`Flight case: demand-render` with those
arguments exhausted 747 / 396, 5838 / 2546 and 2132 / 1144 generated /
distinct states, with depths 13, 19 and 14. Later versions track
submission and reservations in the shared model and have different
state counts. The hinted graph is common to all three producer gaps
at the existing FIFO and client log seam.

The recorded build uses `9637fccc`.
`Flight case: demand-render`.

The [pinned replay](0254-flight-demand-render.explainer.md#bounded-composition-replay)
passed 69 positive runs. V8 coverage observes production `use` and
the actual renderer wake registration paths before fill, and ping
or retry afterward. The container tests check intermediate fallback,
the final declared reads, and no container mutation during a Flight
write. B2 explains the candidate transfer of per-registration arguments,
delivery and job boundaries beyond those sampled renderer paths.

<!-- Ruling records -->

## Renderer measurements

The renderer replay ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-demand-render/replay.mjs`)
and serviced-list replay ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-demand-render/serviced-list.mjs`)
retain distinct workloads. Commands here use current paths and require
matching stamps. Recorded observations below refer to the original pin.

### Results by row

| Bounded row | Direct result | Proposed disposition of Composition and decoded convergence |
| --- | --- | --- |
| [LLP 0126 B12](0126-flight-iterator-producer.explainer.md#single-shot-measurements), zero and mixed | Six pairs. All 3 or 6 positions commit the expected primary tree in each policy, including both surplus positions. | Open. The `SU` carry does not cover independent demand after the root grant. The replay covers the two endpoint policies on three partitions and leaves intermediate demand and renderer-registration interleavings open. |
| [LLPs 0143–0144](0143-flight-iterator-hints.explainer.md#checked-bound-ruling-for-llps-01430144), three hint placements | Nine pairs. Empty yield, terminal and one surplus render in both policies. The landmark replay grants the yield at the successor byte, before the close dispatch. | Open. In addition to the `SUH` program gap, the full cell needs a checked hint erasure and re-split that carries delivery through actual callback boundaries for all three gap profiles, including any successor-byte relocation. Comparison is of the container. |
| [LLPs 0145/0147/0148](0145-flight-iterator-scalar-return.explainer.md#finite-verification-finite-ruling-for-llps-0145-0147-and-0148), scalar, inline record and long text | Nine pairs. Five positions render under each policy. The early terminal witness is granted by the owner C dispatch after the writer dispatch, with definition 3 also preceding writer 2 for the long text. Both surplus positions render in both policies. | Open. For `SWH` and its `SW` erasure, the full cell needs a checked link from definition/writer/owner readiness, reserved extras and the closed fast path to render registrations and submission for all admitted demand and receipt schedules. |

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

### Reproduce

The offline worktree's lockfile matched byte-for-byte and its
`built.sha`, `flight.sha`, `dom.sha` and React checkout matched
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Everystate 0.4.7
was available in that worktree. This check uses the paired
runtime replay directly and adds no model or model verdict.

```sh
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec \
  node conformance/flight/flight-demand-render/replay.mjs <offline-worktree> <new-report-dir>
```

Expect 24 JSON reports and `24 paired pinned Flight/React DOM replays passed`.

### Bounded composition replay

[LLP 0254](0254-flight-demand-render.explainer.md) gives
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
  node conformance/flight/flight-demand-render/replay.mjs <offline-worktree> <new-report-dir> --composition
```

Expect three exhausted graphs and 69 positive composition replays.

[LLP 0289](0289-flight-single-shot-render-callbacks.explainer.md)
adds the single-ordinal application observation to the two successful B12
words in the same production renderer. Use `--b12-callbacks` for its 36
positive replays.

### Record-yield composition replay

[LLP 0267](0267-flight-record-yield-render.explainer.md)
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
  node conformance/flight/flight-demand-render/replay.mjs <offline-worktree> <new-report-dir> --record-yields
```

Expect three exhausted graphs and 36 positive composition replays.

### Long-field return composition

[LLP 0149 B14](0149-flight-iterator-record-long-fields.explainer.md#b14-compose-the-exact-three-call-programs-with-the-positional-renderer)
rules on the one-field, distinct two-field and equal two-field
programs at the complete-row boundary. Use the lock-matched pinned
offline worktree and everystate 0.4.7.

```sh
pnpm flight demand-render -- <offline-worktree> <new-model-report-dir> --long-fields
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec \
  node conformance/flight/flight-demand-render/replay.mjs <offline-worktree> <new-report-dir> --long-fields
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

### Outlined return composition

[LLP 0269](0269-flight-text-yield-return-render.explainer.md)
supersedes the open disposition above for the three fixed direct-text
profiles and gives the corresponding transfer for the four B18
record-yield profiles. The same positional renderer accepts the original
immutable list from a serviced host continuation after local close or
EOF. Each mode checks full and prefix captures, both surplus routes,
actual wake paths and stable primary commits.

```sh
pnpm flight demand-render -- <offline-worktree> <new-model-report-dir> --text-yield-returns
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec \
  node conformance/flight/flight-demand-render/replay.mjs <offline-worktree> <new-report-dir> --text-yield-returns
```

Expect three exhausted graphs, three mixed-submission witnesses, one
reorder control and 108 pinned replays. Repeat both commands with
`--record-yield-returns` for four exhausted graphs, four witnesses,
one reorder control and 72 pinned replays.
