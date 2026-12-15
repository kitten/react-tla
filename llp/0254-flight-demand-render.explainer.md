# Flight demand and renderer composition at the finite Q69 bound

**Type:** Explainer
**Status:** Active
**Systems:** Flight Node client, React DOM positional renderer
**Date:** 2026-12-11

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
[LLP 0126 bound](../docs/support/flight-single-shot-bound.md) and
[LLPs 0143–0144 bound](0143-flight-iterator-hints.explainer.md#q69-ruling-for-llps-01430144).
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

The bounded Composition and [Q61](0003-sources-and-rulings.explainer.md#q61) cells for LLP 0126 and LLPs
0143–0144 are satisfied for this renderer, program and observation.
Closure uses a direct bounded transfer with the existing renderer
boundary and needs no optional Q61 lift. Wider programs, read sets,
profiles, or renderer observations require separate evidence.

## Verification and completion

[demand-render implementation](../scripts/flight/demand-render.sh)
takes a lock-matched offline worktree with everystate 0.4.7 and a new
report directory. `pnpm flight demand-render` generates the `zero`,
`mixed` and `hint` profiles from the primary config, which itself runs
only `hint`. On the original `008ec584` model,
`pnpm exec sh scripts/check-flight-demand-render.sh` with those
arguments exhausted 747 / 396, 5838 / 2546 and 2132 / 1144 generated /
distinct states, with depths 13, 19 and 14. Later versions track
submission and reservations in the shared model and have different
state counts. The hinted graph is common to all three producer gaps
at the existing FIFO and client log seam.

For the recorded React pin, use the replay entry point in archive
`9637fccc` with that archive's lockfile and stamped React artifacts.
The model launcher in that archive is
`scripts/check-flight-demand-render.sh`.

The [pinned replay](../docs/support/flight-demand-render/README.md#bounded-composition-replay)
passed 69 positive runs. V8 coverage observes production `use` and
the actual renderer wake registration paths before fill, and ping
or retry afterward. The container tests check intermediate fallback,
the final declared reads, and no container mutation during a Flight
write. B2 explains the candidate transfer of per-registration arguments,
delivery and job boundaries beyond those sampled renderer paths.
