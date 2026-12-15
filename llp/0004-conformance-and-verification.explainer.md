# Conformance and verification

**Type:** Explainer
**Status:** Active
**Systems:** Kit, harness and model checker
**Date:** 2026-12-01

## Intent and status

Check real traces against the set of allowed model behaviours. The setup kit
checks the handshake, empty root and observation paths.

## Behaviour

### B1: the kit controls adapter steps

Prose-only. The protocol uses one JSON object per line. The kit sends
`hello` with protocol 1 and receives `ready` with build identity and
host mode. It sends `mount` for the `empty` fixture and receives
`mounted`, then sends `flush` to drain host microtasks and the mock
scheduler and receives `idle`. The event stream travels separately via 2g
and every trace event has a monotonically increasing sequence number from
zero. The kit owns nondeterministic inputs as the protocol expands.
Generated words include the transition-counter position when they can
allocate a deferred class. See @ref LLP 0010#b5.

### B2: observe each build at its chosen boundary

Prose-only. Check the pinned main development and production builds
grey-box, using scheduling-profiler markers where compiled in, probes by
function name for gaps and production, and the DevTools hook for root fields
at commit. Probe transforms fail on required functions missing, ambiguous
function names or missing required parameters. Main build patches beyond
the flag patch are a last resort. Check exact published release bundles
black-box using only host-visible observations. Development is the default
and StrictMode checks apply to development builds only. Derive instrumented
bundles, raw traces and per-case modules per run. Generate trace record
definitions from the 2g event schema.

### B3: the gate enforces the strict report

Prose-only. The gate runs the kit with `--strict` and reads the resulting report.
Every failing check needs an allow-list entry with its ID, a reason, and a
citation to a recorded ruling or decided question. The report retains
allowed failures for review. A fixture may report SKIP only when its
declared prerequisite is missing on that build. The gate permits this
for the release root-schedule gesture fixtures and checks the missing
gesture entry in the selected mode. The skip row includes the capability
and reason. A skip cannot consume an allow-list entry. A full run reports malformed
fixture exception IDs even if no check used them. A fixture exception ID
names the leaf, fixture, build source, build mode, and host mode. A
fixture allowance with a specific finding requires both that finding
and its cited ruling on the failure row. A generated update-queue
allowance instead names its ruling and lists the exact minimized words
and counter positions for each build and host variant it covers.
The [Q64](0003-sources-and-rulings.explainer.md#q64), [Q65](0003-sources-and-rulings.explainer.md#q65), R-093 and R-096 Flight failure rows each need to appear
exactly once, in the unique main production grey-box report for a React
commit audited for that finding. These rows record source-backed
counterexamples as listed under [R-156](0090-flight.explainer.md#r-156).

The fixture report cites source-backed rules in the leaf LLPs using
COMMENTED, or records the pinned observation using OBSERVED. The
generated checks against the executable models are DERIVED. A failure
from a planted React variant counts only if the relevant observation or
model check rejects it. Adapter and checker errors are not mutant kills.

## Sources

[Decisions](0003-sources-and-rulings.explainer.md#decisions) Q1–Q2d, Q12–Q15 and Q25.
`Source scripts/jest/setupHostConfigs.js:250@f732f2ad70f3` substitutes the
mock scheduler. `Source packages/shared/ReactFeatureFlags.js:251@f732f2ad70f3`
defines the profiler build condition.
`Source packages/react-reconciler/src/ReactFiberDevToolsHook.js:111@f732f2ad70f3`
reports committed roots.

## Invariants

The empty-root smoke check ensures one empty host commit and verifies the
build-specific observation stream. Model invariants apply with later slices.

## Model

Keep generated tla-ts modules and configs beside their source in the tree.
Run `pnpm check` on configured modules. Model checking uses the pinned
everystate 0.4.7 by default. Set `REACT_TLA_ENGINE=legacy` to run the
former model checker instead. The TypeScript model compiler uses the
`tla-ts-legacy` dependency pinned to tla-ts 0.0.10 to preserve the generated
model text.
Use `TLA_CHECKER`, for example
`java -cp /path/to/tla2tools.jar tlc2.TLC`, to substitute TLC.
For a module imported from another tree directory, the check passes that
directory of the checked copy as a TLC library. It fails when an import
is unresolved or names distinct files.
Each model property stated from an LLP rule needs a plausible named mutant
that the property catches on its own. The backwards invariant catalogue
is exempt. Mutate checked model copies in a temporary directory. Generate
mutated React builds from the pin on demand for the kit's self-test.

## Rulings

@ref LLP 0003#rulings defines the process.

## Verification and completion

@ref LLP 0001#verify exercises the kit against both build sources and both
host modes. Each later slice commits reproducible reports per graded build.
The default strict gate runs every build and host mode, rejects unused
exceptions and checks the live result against the committed reports.
The four mode and host pairs run at the same time, each in its own
worker with its own trace checker. Inside one configuration the
batches are split across four more workers, on the same batch
boundaries: each batch is still a fresh adapter, and a case seeks to
its own counter position, so the split does not change a publication. The generator's words and
positions are unchanged. A release configuration is compared with the
pinned main run of the same mode and host.

Run the full gate and commands expected to take more than about two
minutes in the background. Log output to a file and check it every few
minutes while continuing work. Between full gates, `--per-change` uses
[the changed-path selectors](../kit/reporting/changed.mjs) to choose changed leaves
and their affected neighbours. It compares only the checks it regenerates.
A clean checkout gives an empty selection.
The full strict gate still runs in the background after the changes
and before the result is reported. When a gate, a generator, a build,
or a self-test gets slow, profile it and speed it up before waiting on
it again: reuse a process, cache a React build, run configurations and
workers together, or batch. A speed-up has to preserve the results.
Do not lower a bound, an alphabet, or the transition positions, and do
not drop a configuration. Equivalent replays may be deduplicated only
when that is shown to be sound.

`pnpm check` runs the model checker with four workers inside each module
and four modules at once. Q48 is decided: each public contract takes its bounds
as configuration values. Exploration caps must live in the checking
wrapper when they are not part of the imported promise. A Q48 alternate
profile pairs the alternate bound with a mutant that hard-codes the
primary bound. A state count records the explored search.

`pnpm check gate --write-reports` runs the full strict replay and writes
reports only if there are no unexpected failures or unused exceptions.
It does not measure drift against the files it writes. After committing
them, `pnpm check gate` reruns the same gate without writes and measures
drift against the existing reports. The gate reports unexpected, unused,
and drift separately, and prints queue totals per configuration.
`--per-change` never writes reports.

<!-- Ruling records -->

## R-127

Plan 12, Q69. RECONCILER, RENDERER AND FIZZ CONFIGURED PROFILES.
The [bound audit](../docs/support/plan-12-bound-audit.md) and
[property table](../docs/support/plan-12-bound-table.tsv) give the exact configurations
and [Everystate 0.4.7 search counts](../docs/support/plan-12-bound-evidence.ndjson).
Credit each listed operator for the positive profiles in its row, under
their configured assumptions. This includes fixed callers with zero
exploration budget and finite exploratory configurations. It gives no
cutoff across roots, events, schedules, tree sizes or host modes.

## R-128

Plan 12, Q69. FLIGHT CONFIGURED PROFILES. Credit each operator at its
exact passing profiles in the [property table](../docs/support/plan-12-bound-table.tsv).
The [search record](../docs/support/plan-12-bound-evidence.ndjson) records distinct
states for each exhausted profile. This evidence concerns the configured
messages, words, actions, fairness, value alphabets and dependent
assumptions. It establishes no wider Flight grammar, alternate
producer-to-client correspondence, or Q62 pass. The Plan 12
[ruling review](0090-flight.explainer.md#plan-12-review-of-earlier-rulings) keeps the temporary R-103–R-107
obstructions and distinguishes Row 70's unintegrated archive from
checks in the landed tree. R-108–R-110 retain their specific profiles.
The [bound audit](../docs/support/plan-12-bound-audit.md) gives the separate Q60 argument
for the injective-renaming predicate alone.

## R-129

Plan 12, Q69. CONCRETE TRACE PROFILES. Credit the trace-template
operators in the [property table](../docs/support/plan-12-bound-table.tsv) for the finite
words supplied by their [replay runners](../docs/support/plan-12-bound-audit.md#trace-profiles).
The template configuration fixes the model settings, and each runner
supplies the observed words or steps. Acceptance checks that those
observations admit a model path. A deliberately false end condition
can serve as a reachability oracle, so its expected violation in that
runner establishes a witness, not an invariant. Expected negative
controls and the existing strict report allowances retain their
respective verdicts. No cutoff is claimed for longer words, unseen host
schedules or other inputs.
