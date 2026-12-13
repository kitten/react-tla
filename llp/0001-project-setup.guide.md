# Project setup

**Type:** Guide
**Status:** Active
**Systems:** react-tla workspace
**Date:** 2026-12-01

## Intent and status

Plan 1 establishes the checker, build and adapter entry points. Plan 2
starts the update-queue model.

## Workspace

Use Node 22 or newer, pnpm and the default isolated linker. Each package
declares its imports. Run tools via pnpm scripts, `pnpm exec` or `pnpm dlx`.
The pnpm store and cache live under the ignored `.react/` directory.
Use Vitest for tests. If lint is needed, use oxlint and oxfmt.

Keep work local. Make small local commits. Never push, open or update a pull
request, merge, publish, tag, deploy, bump versions, file upstream, or handle
secrets. Keep credentials and machine-local paths out of tracked files. Keep
side effects in this workspace, the React checkout or temporary directories.

## Build React

Run `pnpm build:react` with Corepack and Java available. The script fetches
the commit in [react.sha](../react.sha) under `.react/source`, applies the
[profiling flag patch](../patches/0001-enable-scheduling-profiler.patch),
and builds the targeted Node bundles for React, the reconciler and
constants, and the scheduler and its mock. It also builds the pinned test
renderer and DOM client with host-call probes for LLPs 0072 and 0073. It prints the Rollup time.
Corepack runs React's own Yarn 1 only inside that checkout.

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
from the caller. The manifest identifies cases that still use their
original launchers.

- `record-return` uses its original launcher. Full legacy record and text sweeps take about 1 h 47 min and 22 min per run. Native and Java-selected parity does not establish full legacy parity.

## Verify

Run from a fresh local clone:

```sh
pnpm install --frozen-lockfile
pnpm build:react
pnpm generate:trace-types
pnpm check:llp-refs
pnpm check:pairing
pnpm check
pnpm check:proofs
pnpm check:gate --mode both --host both
pnpm test
pnpm conformance --strict --mode both --host both
pnpm check:self-test
pnpm check:leaf-mutants
```

Read the gate report for failures even when its exit status is zero. The
conformance command fails if a handshake, mount or required observation fails.
