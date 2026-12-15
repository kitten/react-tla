# Plan 14c pin refresh and release re-check

- [x] Read the pin procedure and record the landed baseline.
- [x] Build the refreshed React pin and check source, inventory, and probe drift.
- [x] Re-run pinned and release conformance and record the report differences.
- [x] Rule discrepancies and exercise affected model and runtime mutants.
- [x] Strict gate: 10,629 rows, zero unexpected failures, unused allowances, or report drift.

## Inputs

Plan 14b landed at `9637fcccd3b7f5898644af5338f4bc4d245b8778`.
Its strict gate graded 10,629 rows, with zero unexpected failures,
unused allowances, or report drift. The old React pin was
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.

Q1a requires an isolated pin change with a report diff. The build scripts
consume `react.sha` and stamp each built surface. The API coverage,
package inventory, and [bound table](plan-12-bound-table.tsv) provide the
comparison baseline. Historical source anchors name the revision at which
their observations were made. The [Flight review](../../llp/0090-flight.explainer.md#plan-14b-review-of-flight-checked-bounds)
retains Row 70 for Q70 end review.

The refresh selects the `facebook/react` main ref returned on December 12,
2026, `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. Its tip is
"[suspense] add an unstable_suspenseThrottle root option (#38688)".
The registry `latest` tags resolve to React 19.3.1, react-reconciler
0.34.0, and scheduler 0.28.0. The reconciler declares a React
`^19.3.0` peer and scheduler `^0.28.0` dependency. One unmodified
release matrix therefore covers both the latest and previous release.

## Refreshed pin

`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. The package inventory adds
`packages/shared/ReactSuspenseThrottle.js`. The enrolled Flight findings
in R-156 replay on this pin and on React 19.3.1. R-157 records the lone
surrogate that 19.3.1 replaces with U+FFFD and that this pin preserves.

## Queue discrepancy

The generated queue, 54,241 words and 475,981 runs in each mode and host
configuration, matches the refreshed main build. React 19.3.1 differs in
382 runs in each of the four release configurations. Every difference is
the same shape: the release publication list is the pinned list plus one
trailing copy of its last value. The words interleave a deferred identity
with an adjustment, yield, and a later update. R-158. The model removes an
applied identity no-op from the current base queue during the render, as
`ReactFiberHooks.js` does at this pin, so a discarded attempt does not
restore it. The release keeps that update and publishes the final value
again.

The noop source loader supplies the experimental channel constants
`__EXPERIMENTAL__` and `__PROFILE__`, because the suspense-throttle module
imports the shared feature flags. The React build also emits `react/jsx-runtime`, `react/jsx-dev-runtime`,
and `react/compiler-runtime`, which the element-record and compiler-cache
checks load. The DOM build emits the server entry the API inventory reads.
