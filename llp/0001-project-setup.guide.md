# Project setup

**Type:** Guide
**Status:** Active
**Systems:** react-tla workspace
**Date:** 2026-12-01

## Intent and status

Set up the checker, React builds and adapter entry points.

## Workspace

Use Node 22 or newer, pnpm and the default isolated linker. Each package
declares its imports. Run tools via pnpm scripts, `pnpm exec` or `pnpm dlx`.
The pnpm store and cache live under the ignored `.react/` directory.
Use Vitest for tests. If lint is needed, use oxlint and oxfmt.

Make small local commits.
[Q71](../docs/decisions.md#q71-push-completed-work-in-the-private-repository)
permits pushing completed work in this private repository.
Never open or update a pull request, merge, publish, tag, deploy, bump versions,
file upstream, or handle secrets. Keep credentials and machine-local paths out
of tracked files. Keep side effects in this workspace, the React checkout or
temporary directories.

## Build React

Run `pnpm build react` with Corepack and Java available. The script fetches
the commit in [react.sha](../react.sha) under `.react/source`, applies the
[profiling flag patch](../patches/0001-enable-scheduling-profiler.patch),
and builds the targeted Node bundles for React, the reconciler and
constants, and the scheduler and its mock. It also builds the pinned test
renderer, DOM client, and Fizz with probes. A full React build clears
the Flight and Fabric stamps because Rollup removes their old output.
Corepack runs React's own Yarn 1 only inside that checkout.

Use `pnpm build <target>` to rebuild `test-renderer`, `dom`, `fizz`,
`flight`, or `fabric` against an existing pinned React build.
`pnpm flight build` selects the same Flight target.

React's Closure plugin treats any Java stderr as a failure. On macOS the
script filters the preference-plist sandbox diagnostics emitted by the JVM
launcher and preserves Java's exit code and other stderr.

The harness resolves the exact release pins from
[its manifest](../harness/package.json).

## Run a Flight case

`pnpm flight --list` lists stable case IDs. Use
`pnpm flight --describe <case>` to see the launcher, build, modes, inputs,
and expected checks. Pass case arguments in order after `--`.
For example, `pnpm flight late-pipe-witness -- <new-report-dir>`.
Use `--mode` before the separator for cases that take a Node build mode
from the caller.

## Verify

This guide owns the workspace-wide reference and pairing commands. Use
the owning LLP for model selectors and commands specific to an archive.

Run from a fresh local clone:

```sh
pnpm install --frozen-lockfile
pnpm build react
pnpm build flight
pnpm --filter react-tla-harness run generate:trace-types
pnpm check llp-refs
pnpm check pairing
pnpm check
pnpm check gate --mode both --host both
pnpm test
pnpm check conformance --strict --mode both --host both
pnpm check self-test
pnpm check leaf-mutants
```

Run `pnpm check --help` to list suites and model options. The unqualified
`pnpm check` runs the exhaustive model and mutant checks. Use
`pnpm check quick` for the partial preset, or pass selectors such as
`pnpm check --only UpdateQueue`.

The gate checks API coverage, strict conformance, and report drift.
Inspect the `checks` entries for allowed `FAIL` rows even when the gate
exits successfully. The `unexpected`, `unused` and `drift` fields explain
gate failures. [LLP 0004 B3](0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)
defines the report policy.
Use `pnpm check conformance` to run the replay with raw reports and its
own source, mode, and host selection. Unexpected failures, including
failed required handshakes, mounts, and observations, return a nonzero
exit status. Report regeneration also checks for unused allowances
across the complete report set.

## Check a local change

Start in a [pinned source workspace](../README.md#pin-the-proofs).
For example, run `pnpm check explain '0329#b1'` and follow
[the selection rule](0329-library-selector-store.explainer.md#b1-each-published-selection-comes-from-the-store-read)
to `FreshSelection`. Run the [alternate profile](../README.md#run-the-selector-check-without-building-react).
Check both the 24-state result and the named rejection of a cached
unequal value. Keep the partial-coverage line with the result.

For your change, identify the caller, observation, assumptions and bound.
Show an input that reaches the relevant branch and a fault that the named
property catches. Follow [the pairing instructions](0002-using-llp-in-react-tla.guide.md#pairing)
when editing the rule and property. Run `pnpm check llp-refs` and
`pnpm check pairing` before the more expensive checks.

Record the proof revision, subject revision or release, profile or fixture,
checker and command, mode and host where relevant, expected result and
actual exit and diagnostic. Preserve the original run alongside a rerun.
Use the [evidence index](../docs/llp-index.md#proof-evidence) to find the
matching record. A newer run can have the same configuration name.

## Plan a serial run

This is a local automation plan. There is no tracked CI workflow.
The publishing run mentioned in the [checker evaluation](../docs/support/runner-evaluation-everystate.md)
describes an upstream tool. The [workspace limits](#workspace) apply here.

1. In a clean extraction, install from the frozen lockfile. Use the offline
   option only with a populated cache. Run the focused checks above.
2. For integration use a separate prepared checkout. Check the React pin,
   patch, lockfile and build stamps before reusing artifacts. A cold
   [build](#build-react) can fetch sources and dependencies. The React
   build clears Flight, so build Flight afterwards. The gate reads its
   stamp in the [API inventory](../tree/l5/api-coverage/inventory.mjs).
   Build Fabric separately for runs that require it.
3. For a dry run on the prepared checkout, regenerate the trace types as
   in [Verify](#verify), then run `pnpm test`, `pnpm check leaf-mutants`,
   `pnpm check self-test`, the reference and pairing checks and finally
   `pnpm check gate --mode both --host both`. Stop on a failed command.
   Run one job at a time. A mutant build can temporarily replace a bundle.
   Give the gate exclusive use of the checkout and let it manage its workers.
4. Keep stdout, stderr and exit status separately in local scratch space.
   Check the [gate rows](0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)
   and compare ordered identities and outcomes with the same workload.
   Exclude elapsed time only. Investigate drift before any report update.
   Keep skips, allowed failures, deep omissions and partial results visible.

For sizing, one prepared run at `4c37739a` took about 3 minutes for
tests, controls, references, pairing and inventory, then 7 minutes 43
seconds for the gate. Allow roughly 11 minutes of serial execution and
27 MiB for gate JSON alone on a similar machine. Two such runs cost
about 22 minutes and 54 MiB if both reports are kept. Budget separately
for installs, builds, trace generation, logs, replay suites and the
exhaustive model run. The dry run covers only part of [Verify](#verify).
