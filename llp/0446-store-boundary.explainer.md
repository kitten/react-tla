# Store publication, Suspense payloads and handled rejection

**Type:** Explainer
**Status:** Active
**Systems:** Client library contracts and release trace replay

## Intent and status

The profile checks a joint observation for libraries that read a store and wait for a resource.
Capture the result the source actually settled with separately from
the screen. An ordinary read-after-write invariant cannot detect a
selector that skips hooks or a gate that stays closed after fulfillment.

## Behaviour

<a id="b1"></a>
### B1: Preserve payloads and distinguish rejection

For a first pending request the observed view is fallback. After the
source settles and the controlled retry runs, fulfillment requires
content with that exact payload. A component's identity can be nonzero
while its content is zero. Boolean false, an empty string and null
also count as fulfilled. A rejected resource read by `use` must reach
the nearest handling ancestor in this fixture. Require both the error
view with the observed reason and the boundary report. A fallback alone
fails either settled case. An exception in a detached asynchronous
callback is outside this rule.

TLA tree/l0/suspense/StoreBoundary.tla#OutcomeAgrees

<a id="b2"></a>
### B2: Couple the observations at the same publication

`StoreBoundaryEnvironment!Publication` checks one finished transition
with no remaining participants. Fulfilled content has to be the text
projected from the current snapshot the hook returned. With a rejected
read there is no successful hook projection to assert. `Replay` checks
the same reader at a development Strict Mode mount and the next update.
Both mode flags must stay set. An update with a single render under a
different mode can pass the individual trace check and still fail this
pair. A changed snapshot seen during the cleanup gap must request work. The
next publication must use that version and its projected text.

TLA tree/l0/suspense/StoreBoundary.tla#Drained
TLA tree/l0/suspense/StoreBoundary.tla#RefreshAgrees

## Boundary contract

The caller supplies one retained boundary, a handling parent, stable
snapshot tokens, a pure projection and the independently known source
outcome. `replaySuspenseOutcomes` accepts a nonempty array of records.
Each has `outcome` (fulfilled or rejected), `expected`, observed `view`,
observed `payload` and a boolean `boundary`. Use `error` for a handled
rejection. The checker applies [codec v1](0457-trace-capture.guide.md#b2)
to both values. Supply strings, booleans, null or any JavaScript number,
including negative zero, non-integers, infinities and NaN. For example,
`boolean:false` differs from `string:false`, and `number:-0` differs from
`number:0`. The fixture renders JSON text explicitly. Ordinary JSX can produce indistinguishable empty output
for several of those values.

A pending host sample after source settlement can refute a specified
retry schedule. It cannot count as a drain or establish permanent
starvation. [LLP 0445](0445-transition-schedule.explainer.md) gives
separate progress premises. Both StoreBoundaryEnvironment and
TransitionSchedule retain the composition notice under
[exact-group audit](0458-joint-profiles.guide.md#b2).

## Sources

OBSERVED B1 and B2 in the controlled captures at React
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and 19.3.1.
[LLP 0020](0020-suspense.explainer.md#b5) governs reveal.
[LLP 0023](0023-error-boundaries.explainer.md#b1) selects the handler.
[LLP 0443](0443-release-capture.guide.md) records the hook schedules.
[LLP 0444](0444-external-store-environment.explainer.md) supplies
the projection and store premise.

## Invariants

The named controls independently change readiness, the selected value,
the handler report, the pending bit, the snapshot, the refresh request
or the text after a replay write. Each must fail its named property.

## Model

The six cases use two steps each, a fallback and a settled screen.
Each fallback must admit the settlement step for that same case,
including the rejected read.
Five fulfillments and one rejection exercise one suspended read. In
the joint check a separate store version selects the expected text.
The replay captures each real resource in a fresh root. Altered rows
are checked with the same relation as controls.

## Rulings

[R-372](#r-372) records the scope of the interface and corrections.

## Verification and completion

Run `react-tla check --only StoreBoundary`.
In a source checkout run `pnpm exec vitest run tree/l0/suspense/outcome-replay.test.mjs test/consumer/consumer-extensions.test.mjs`.
Run `node node_modules/@0no-co/react-tla/examples/check-store-consumer.mjs`
in an installed consumer for a separately audited projection model with
a changed-version witness, stale-text counterexample and release replay.

## R-372

INTENDED within the public observation boundary. Consumers may use the named lifecycle and tree
relations in [LLP 0331](0331-contract-catalogue.guide.md) and the joint
observations above. The original development model compared an integer
version to the store's string exception marker and left Boolean initial
values unassigned. Both were modelling errors. Bind the initial flags
explicitly and encode the equality test as comparable old and new
tokens for the request predicate. The profile explores 12 distinct
states with 13 planted faults. The 24 runtime outcomes cover both modes
of both builds. Each rejects an altered view, report and payload.

All three archived examples in the [library guide](0483-library-verification.guide.md)
check the store module with the added projection and hydration predicates,
which change its digest from `7a419fc245eb` to `930141a5989e`. The link
check showed that the input survey in [LLP 0000 B4](0000-boundaries.explainer.md#b4)
needs the interrupt premise.

The public Suspense event check also exposed a modelling mistake. An
`unknown` kind could publish unready content from an empty screen
because none of the four event implications applied. The consumer observation caller
test failed on that event. `Allows` now checks the same five kinds as
the explorer and the test accepts the fallback control.
Restricting the check to those five kinds alone was also incorrect.
The Flight Suspense bridge checks the initial observation before any
event. Accept its exact empty idle record and reject an idle record
that changes the screen. The bridge and the caller check both cases.
