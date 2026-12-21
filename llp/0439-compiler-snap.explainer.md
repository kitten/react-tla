# Compiler fixture snapshots and expected errors

**Type:** Explainer
**Status:** Active
**Systems:** Snap fixture worker and reporter

## Intent and status

Check when the JavaScript compiler fixture runner accepts a snapshot
under the static-tool boundary in [R-148](0000-boundaries.explainer.md#r-148).

## Behaviour

<a id="b1"></a>
### B1: Compare generated Markdown

A successful App input yields an Input section and a Code section
containing a compiler-runtime import. The reporter rejects a missing
snapshot, accepts an identical repeat and rejects a changed input
section. The generated App and original both render a span containing
7 at x equal to 7.

TLA tree/l3/compiler-snap/CompilerSnap.tla#SnapshotMatch

<a id="b2"></a>
### B2: Honor the error prefix and stale inputs

Giving the valid component an error. filename prefix fails even
with identical output text. Removing the input while retaining the
snapshot leaves a null actual output and fails. An incomplete function
with the prefix produces an Error section and passes on an exact replay.

TLA tree/l3/compiler-snap/CompilerSnap.tla#FixtureStatus

## Sources

- OBSERVED B1, `Source compiler/packages/snap/src/runner-worker.ts:177@bd1b10d8245d`,
  `Source compiler/packages/snap/src/reporter.ts:63@bd1b10d8245d`,
  `Source compiler/packages/snap/src/reporter.ts:199@bd1b10d8245d`.
- OBSERVED B2, `Source compiler/packages/snap/src/fixture-utils.ts:39@bd1b10d8245d`,
  `Source compiler/packages/snap/src/runner-worker.ts:190@bd1b10d8245d`,
  `Source compiler/packages/snap/src/runner-worker.ts:207@bd1b10d8245d`,
  `Source compiler/packages/snap/src/reporter.ts:248@bd1b10d8245d`.

## Invariants

From `start`, `Next` must offer `snapshot` and `controls`. Each check
pairs the availability of its cases with their result assertions. The fixture starts with an empty result and chooses
one of these cases once. A completed result admits no further case
selection, even when rerunning would revisit an existing state.

Compare reporter results, emitted section kinds and the rendered output.
The adapter checks the reporter's pass and fail totals and the worker's
unexpected error marker.

## Model

CompilerSnap chooses ordinary snapshots or filename and error controls.
The adapter supplies fixture records directly to the worker and calls
the reporter without updating snapshots.

## Rulings

The driver records [R-339](#r-339) through [R-340](#r-340) under
Evidence review.

## Verification and completion

The checkout replays require the pinned compiler build.

Run `react-tla check --only CompilerSnap` and
`pnpm exec vitest run tree/l3/compiler-snap/compiler-snap.test.mjs`.
Mutants accept an edited snapshot and an unexpectedly successful fixture.
Each violates its named property. Each source and mode accepts two traces
and rejects two altered traces.

## R-339

Checked bound. CompilerSnap visits three states for one valid App,
one syntax error and one absent input. The fixture worker and JavaScript
plugin at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` agree across
modes. React and React DOM from the source build and release 19.3.1
execute the generated module. This does not cover Sprout evaluation,
watch mode or Rust snapshot normalization.

## R-340

INTENDED. The reporter requires equality and no unexpected error.
An error-prefixed success violates the latter check, a missing or
altered snapshot violates equality, and a stale input has no matching
actual output. The expected parser failure is recorded in the snapshot
instead of marking an unexpected error.
