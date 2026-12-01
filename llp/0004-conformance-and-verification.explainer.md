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
allowed failures for review.

## Sources

[Decisions](../docs/decisions.md) Q1–Q2d, Q12–Q15 and Q25.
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
Run `pnpm check` on configured modules. Use `TLA_CHECKER`, for example
`java -cp /path/to/tla2tools.jar tlc2.TLC`, to substitute TLC.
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
Runtime measurements go to stdout. Only the per-change strict replay
can write the committed reports.
