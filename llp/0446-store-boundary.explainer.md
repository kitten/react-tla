# Store publication, Suspense payloads and handled rejection

**Type:** Explainer
**Status:** Active
**Systems:** Client library contracts and release trace replay

## Intent and status

[Q108](0003-sources-and-rulings.explainer.md#q108) authorizes a joint
observation for libraries that read a store and wait for a resource.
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
A changed snapshot seen during the cleanup gap must request work. The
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
[Q115](0458-joint-profiles.guide.md#b2).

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
Five fulfillments and one rejection exercise one suspended read. In
the joint check a separate store version selects the expected text.
The replay captures each real resource in a fresh root. Altered rows
are checked with the same relation as controls.

## Rulings

[R-371](#r-371) records the binding observations.
[R-372](#r-372) records the scope of the interface and corrections.

## Verification and completion

Run `pnpm check --only StoreBoundary` and
`pnpm exec vitest run tree/l0/suspense/outcome-replay.test.mjs scripts/q108.test.mjs`.
Run `pnpm exec node node_modules/react-tla/scripts/check-store-consumer.mjs`
in an installed consumer for a separately audited projection model with
a changed-version witness, stale-text counterexample and release replay.

## R-371

This external finding records which caller premises failed at one
revision. An external fix remains unverified. No current release was
assessed in the Q122 review.

**What the original check covered.** With react-tla at `f3ddff15`,
the consumer's `NoStaleAfterRead` compared two selected-value tokens
after a read. A write could leave the old text visible until then.
The eight-state, depth-five search passed, reached a changed token
and rejected a planted wrong read. Its grade was `model only`.
The consumer corrected an attempt to use private operators by
using the public `Reads` and `Request` relations. That boundary error
did not participate in the failing renders. The recorder then lacked
the hooks to host this binding. The later publication replay below
also covers only its own input word.

**Independent runtime evidence.** React DOM 19.3.1 with a simulated
document, `createRoot` and `act` produced the diagnostics and visible
text independently of grading. The initial selector example called
the hook in two branches. The follow-up kept one unconditional
`useSelector(asFn ? () => obs$.get() : obs$)` call on the same mounted
component. Only the argument kind changed. React reported a change
from `useSyncExternalStore` to `useContext`, then threw while comparing
memo inputs. This isolates the binding's conditional hook path.
See the binding revision below, `src/react/useSelector.ts` lines
133–156, `useObservable.ts` line 39, `useObserve.ts` line 67 and
`For.tsx` lines 30–34 in the same directory.

**Scope of the resource result.** In `src/react/useSelector.ts` lines
124–130 and 171–174, suspension delegates to `when(selector)`.
The scalar test in `src/when.ts` lines 41–47 waits for truthiness.
The library's own `tests/react.test.tsx` lines 524–588 exercise a
truthy string. Revealing every settled falsy value and reporting
rejection are the consumer's stronger requirements. Observing fallback
after the tested retries establishes a mismatch with those requirements,
without establishing an infinite hang or a promised error policy.

CALLER-CONTRACT-BREACH in the binding under the supplied hook and settled
resource obligations. A local check used the Legend-State React bundle
from revision `2b808d1a47abbf3a0c8f5cda61152207bf4f6ac8` with its
external React import bound to the recorder's instance. On both builds
the observable-to-function switch inside an observer changed hook order.
Adding dependencies to useObservable or useObserve produced the more-hooks
error. For gaining a list after a missing each produced the static-flag
diagnostic. The diagnostic does not imply the list failed to commit.

In production on both builds a batched selector changed from version 0
and text `one` to version 1 and text `two`. Under Suspense, `ready` revealed,
but the four falsy values were already in the store while the view still
showed fallback after the retry opportunity. A rejected source left
fallback with no caught report. In that revision the observer branch of
`src/react/useSelector.ts` bypasses hooks, the optional dependency paths
add a nested hook, and `src/react/For.tsx` returns before its selector.
The gate through `src/when.ts` requires truthiness. These observations
concern those inputs and the stated obligation. They make no claim
about every library API, a deadline on React, or upstream intent.
The package ships independent controls and fault schedules, without
the external library bundle.

In a fresh isolated install the same selector and a three-write batch
also passed the StorePublication consumer check. The caller encoded
versions 0 and 1 as `v0` and `v1` with labels `server` and `client`.
Both drained rows matched. The grade was model plus captured release
replay at one profile, with 645 generated and 181 distinct states,
a changed-version witness and a rejected stale-text fault. This
covers the two observed publications, without generalizing the grade
to the schedules that failed above.

## R-372

INTENDED under Q108. Consumers may use the named lifecycle and tree
relations in [LLP 0331](0331-contract-catalogue.guide.md) and the joint
observations above. The original development model compared an integer
version to the store's string exception marker and left Boolean initial
values unassigned. Both were modelling errors. Bind the initial flags
explicitly and encode the equality test as comparable old and new
tokens for the request predicate. The profile explores 12 distinct
states with 12 planted faults. The 24 runtime outcomes cover both modes
of both builds. Each rejects an altered view, report and payload.

Two further modelling errors in the verification material surfaced during
integration. The archived examples in [LLP 0002](0002-using-llp-in-react-tla.guide.md)
still tested the store module's pre-Q108 digest. Its added projection and
hydration predicates change that digest from `7a419fc245eb` to
`930141a5989e`. All three examples now check the updated file.
The input survey in [LLP 0000 B4](0000-boundaries.explainer.md#b4)
also needed the new interrupt premise, as the link check demonstrated.

The public Suspense event check also exposed a modelling mistake. An
`unknown` kind could publish unready content from an empty screen
because none of the four event implications applied. The Q108 caller
test failed on that event. `Allows` now checks the same five kinds as
the explorer and the test accepts the fallback control.
Restricting the check to those five kinds alone was also incorrect.
The Flight Suspense bridge checks the initial observation before any
event. Accept its exact empty idle record and reject an idle record
that changes the screen. The bridge and the caller check both cases.
