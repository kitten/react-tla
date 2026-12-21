# Profiler commit observations

**Type:** Explainer
**Status:** Active
**Systems:** React Profiler with one committed subtree

## Intent and status

The profile follows one Profiler with a passive effect through a mount
and ordinary updates. It projects callback order, phase and a simple
render clock.

## Behaviour

### B1: Notify in commit order

`CallbackOrder` requires an empty log through the mutation and layout
windows before the layout action. After that action, the passive
window contains render and commit notifications if profiling is enabled.
After passive work returns to idle, the log also contains effect then
post-commit notifications. The disabled mode logs the passive effect
alone. The pin and release's ordinary production builds exercise that
disabled observation.

While the window is idle and budget remains, each configured profiling
mode and duration can open a matching commit.

Every sealed ticket admits a step that publishes that ticket and opens
layout. Layout can then finish. An owed passive step can return to idle.
The check establishes enabledness. Eventual service requires a
scheduling premise.

The cycle itself must record the single passive setup on node 1, slot 1.
It remains visible through the next preparation and clears at mutation.
A cleanup or an empty passive batch cannot justify the effect notification.

TLA tree/l1/profiler/ProfilerCommit.tla#CallbackOrder
TLA tree/l1/profiler/ProfilerCommit.tla#PublicationEnabled

### B2: Label the phase and relate the timing fields

The first publication uses the mount phase and subsequent publications
use update. `Prepare` saves the starting clock and advances it by a
natural-number duration. `PhaseAndTiming` derives the expected phase
from the publication number, checks that the clock equals start plus
nonnegative cost and compares all three timing fields with the log.
Each projected notification has exactly five fields.
The model uses that one render cost for every log entry. React passes
different duration fields to `onRender`, `onCommit` and
`onPostCommit`, including render, layout and passive timing respectively.

TLA tree/l1/profiler/ProfilerCommit.tla#PhaseAndTiming

### B3: Allow a caller to supply commit attempts

The zero-budget caller drives profiled commits of durations 1 and 5.
`CallerProgress` checks enabledness through position 7, and
`CallerPhases` checks the first log entry at positions 4 and 8 for
mount and update respectively.

Both phases must use the prescribed durations and timing, including the
second start at 1 and completion at 6. Each layout and passive prefix
checks the whole callback sequence. A pair of unit-cost commits would
keep the mount and update labels but would not supply these timings.
The cursor advances once per call and stops at the last position.

TLA tree/l1/profiler/ProfilerCommitCaller.tla#CallerProgress
TLA tree/l1/profiler/ProfilerCommitCaller.tla#CallerPhases

## Sources

- COMMENTED B1 and B2, `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:933@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:995@f732f2ad70f3`.
- DERIVED B3 from the imported commit cycle.

## Invariants

The imported `RenderCommitContract` fixes the mutation, layout and
passive windows. The checked log is scoped to a single commit because
each prepare clears it.

## Model

Both explorer profiles can execute `Prepare`, `Mutation`, `Layout`
and `Passive` with profiling enabled, then repeat to reach the update
phase. The primary additionally reaches disabled profiling and duration
zero. The specs admit stuttering without fairness, so the order applies
to completed actions and does not require callbacks eventually to run.

The order and phase projection can constrain a library that records
these notifications under the fixture's assumptions. Timing attribution,
observer callbacks that schedule nested work, or equivalence of
profiling rewrites need additional relations over the concrete payload
and effects.

## Rulings

[R-142](0321-profiler-commit.explainer.md#r-142) records 49 primary states (two
commits, both modes and durations 0 and 1), 13 alternate states (three
profiled commits of duration 2) and nine caller states. Nested profiler
timing, interruptions and nested-update labels remain outside the
bound. DevTools is optional within the optional DevTools scope.

## Verification and completion

The replay cursor advances once per action in every profiled commit,
including the final check of the callback order and timing.

```sh
react-tla check --only ProfilerCommit --only ProfilerCommit.alt --only ProfilerCommitCaller
NODE_ENV=development node kit/replay/core-api.mjs profiler main development mutation
```

The selectors include publication refusals and mutants for callback order, phase,
timing and caller failures. With the
[pinned build](0485-reading-evidence.guide.md#build-provenance), replay `main` and `release`,
`development` and `production` (matching `NODE_ENV`), and
`mutation` and `persistence`. The mock clock advances by one during
render. The development fixture checks the published host value at
each callback, phases, order and the full timing argument lists.
The render starts at the sampled mock clock and has actual and base
duration 1. Layout and passive work take zero ticks. All three callbacks
must report the same commit time, one tick after the start. Production
checks the passive-effect log without profiling notifications. The
replay rejects a control with an extra post-commit notification.

<!-- Ruling records -->

## R-142

correspondence, finite verification. PROFILER COMMIT. Everystate exhausted 49 primary,
13 alternate and 9 zero-budget caller states. The primary admits two
commits with profiling on or off and two bounded durations, the
alternate three profiled commits at another duration. The caller
supplies one mount and one update. The named mutants were
rejected. Two commits replay in each pin/release, mode and host
variant. Development reports render, commit, passive work and
post-commit order. Ordinary production only observes the passive
work. The finite model does not establish timer attribution across
nested profilers, interrupted work, or nested-update phase labels.
