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

Keep work local during cleanup rounds. Make small local commits. Push completed
work only during a separately authorized landing under
[Q71](../docs/decisions.md#q71-push-completed-work-in-the-private-repository).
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
