# Project setup

**Type:** Guide
**Status:** Active
**Systems:** react-tla workspace

## Intent and status

Set up the checker, React builds and adapter entry points.

## Reading source evidence

A link labelled **source checkout** identifies a file relative to the
react-tla revision stamped in `react-tla.sha`. A citation to an earlier
revision belongs to that revision. Source tests, instrumented builds and
raw reports require that checkout. For installed results, start with the
[verification summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin)
and use `pnpm exec react-tla explain` with the rule or property key. The
reported bounds and premises limit what each result establishes.

## Workspace

Consumers need Node 22 or newer. For repository tests use Node 22.12+, 24 or 26+
within the supported Vitest lines. Use pnpm and the default isolated linker. Each package
declares its imports. Run tools via pnpm scripts, `pnpm exec` or `pnpm dlx`.
The pnpm store and cache live under the ignored `.react/` directory.
Use Vitest for tests and `pnpm check style` for lint and formatting.

## Workspace style checks

The workspace uses the standalone
CLIs from the exact development pins. Run `pnpm lint` for repository
JavaScript and TypeScript and `pnpm run format:check` to check formatting.
Use `pnpm format` to rewrite only the handwritten CLI and public API
modules and declarations. Both the command paths and the formatter
allow-list limit writes. This preserves model syntax, generated output,
quoted evidence, fixtures and prose. The installed CLI omits this suite.

The first lint pass checked 978 files against 96 rules. Of 54 diagnostics,
13 were redundant imports, bindings, escapes or copies. The remaining
41 have file-specific exceptions in the checkout’s `.oxlintrc.json`.

| Count | Reason for keeping the construct |
| ---: | --- |
| 14 | React and Flight fixtures implement wakeables, synchronous lazy resolution, or instrumentation of the then method itself. |
| 10 | Anchored regular expressions classify wire rows and diagnostics. A prefix method is a style preference and would assume a string receiver where the test coerces its input. |
| 5 | Snapshot iteration fixes membership before notification, dependency expansion, lane removal or DOM moves. Iterating a live collection can change the visited elements. |
| 5 | The model generator reads explicit self-transitions and emits state variables for finished work and the gesture walk. The lane bound alias carries the deadlock annotation. Exempt only the three named declarations and the self-assignments in the two affected model sources. |
| 2 | Return-only async iterators isolate the terminal value without emitting an item. |
| 2 | Awaiting a non-promise deliberately inserts a microtask boundary in Flight producers. |
| 2 | Worker pools allocate result slots by input count before workers complete out of order. |
| 1 | The trace codec must detect control characters to select the code-unit encoding. |

To check the generated indexes, receipts and installation examples use
`pnpm check style`. After verifying changed inputs, regenerate the tables
in the source checkout with `pnpm exec node scripts/check/acceptance/derive.mjs --write`.
A regenerated table records a result only when its evidence already exists.

## Report citations

Checkouts, source archives and installed packages use the same
[allowances](../conformance/allowed.public.json). The only Flight failures
identified by rule keys are the [serviced surplus read](0130-flight-repeatable-iterator.explainer.md#b8)
and the [late pipe](0138-flight-late-pipe-owed-item.explainer.md#b6).
Use `react-tla/allowed.json` to load the data. Each allowance requires
its exact witness, build and configuration. Neither failure covers a
different schedule. The committed snapshots use these same keys.

## Installed dependencies

The root [manifest](../package.json) controls a tarball install. The nested
[harness](../harness/package.json) and [kit](../kit/package.json) manifests
also serve as metadata. pnpm installs their separate dependency sets when
developing in the workspace. The [inventory](dependency-audit.tsv) gives
the section for each direct pin.

| Installed operation | Direct dependencies and reason |
| --- | --- |
| Check models and replay traces | `everystate` supplies native and WebAssembly execution. Both paths must be available on a clean install. |
| Verify generated inputs and compile changed TypeScript controls | `typescript` supplies the compiler API. `tla-ts` parses the generated module and configuration. Even a selected check verifies generated sources. The specs API also exports the generator directory. |
| Capture and replay events | The harness imports `2g`, the kit imports `2g/api`, and both resolve through the root in the tarball. |
| Capture the reference release | `react`, `react-reconciler` and `scheduler` supply a version-checked renderer with a mock scheduler. `react-dom` supplies DOM and server entry points. `jsdom` supplies the document. |

React and React DOM are required peers at exactly 19.3.1. This lets the
application and the reference renderer share a single React instance
while preserving the version checked by the conformance traces. Both
workspace manifests also pin those development dependencies. For another
application version, install the checker in a separate project.

TypeScript is a required peer at `^6.0.3`.
The floor is the compiler tested in this workspace, pinned at 6.0.3 for
development. The range allows compatible 6.x releases with the classic
compiler API. Model generation loads the peer on demand, including for
`check --only`. Proof lookup, `listRulings()` and trace replay work without it.

`tla-ts@0.0.22` depends on `@typescript/typescript6@6.0.2`. That shim
re-exports `@typescript/old`, an alias for `typescript@^6`. The two ranges
overlap throughout the peer range. The packed consumer test checks that
the shim, the generator and the application resolve the same compiler
object with a fresh pnpm lock. An existing lockfile can retain a separate
compatible version. The missing-peer case disables automatic installation,
hoisting and peer deduplication so the alias cannot mask a missing peer.

Vitest is a checkout tool. In the harness, TypeScript generates trace
types. The extra renderer, ART, Jest matcher, Flight, refresh, cache,
type predicate and subscription packages are development fixtures.
Keep their exact versions for the corresponding checkout observations.
The renderer observer reads its version from the development pins.
`compare-flight` separately resolves the specified release triplet from
the caller's project for that command. Making it a peer would affect
unrelated installs and would not ensure resolution from the caller.

The bin dispatches lookup, model checking, conformance and Flight comparison.
Keep the typed API and compatibility paths, TLA+ and data exports, skill,
tree wildcard and manifest. Keep the shipped sources and scripts needed by
those paths, the pin and revision stamps, LLPs and conformance evidence.
The file exclusions keep workspace modules, generated trace directories
and tests out of the archive. Clear the inherited `NODE_PATH` for the
consumer test. The pnpm Vitest wrapper can expose checkout-only packages
such as jest-react to CommonJS resolution even from a new temporary directory.
Check the installed surface with
`pnpm exec vitest run test/package/specs.test.mjs`.

## Build React

Run `pnpm build react` with Corepack and Java available. The script fetches
the commit in [react.sha](../react.sha) under `.react/source`, applies the
profiling flag patch ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `patches/0001-enable-scheduling-profiler.patch`),
and builds the targeted Node bundles for React, client and server JSX,
the reconciler and its constants, and the scheduler and its mock.
It also builds the pinned test
renderer, DOM client, and Fizz with probes. A full React build clears
the Flight, DevTools, Fabric, Fizz platform, helpers and compiler stamps
because Rollup removes their old output.
Corepack runs React's own Yarn 1 only inside that checkout.

Use `pnpm build <target>` to rebuild `test-renderer`, `dom`, `fizz`,
`flight`, `devtools`, `fizz-platforms`, `helpers`, `compiler` or `fabric` against an
existing pinned React build.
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

Check the [fixture prerequisites](composition/failures.tsv) when a test
cannot load a build or launch a browser. A missing input provides no
evidence for or against the property being tested.

This guide owns the workspace-wide reference and pairing commands. Use
the owning LLP for model selectors and commands specific to an archive.

Run `pnpm test` in a clean Git checkout or a
[source archive](../README.md#extract-a-clean-source-workspace) of a
commit so replay can verify the proof revision. The full suite exercises
the pinned and release controls. A missing or stale build stamp fails
the affected replay. Run the builds below in order after changing the pin
or rebuilding React. The [compiler build](#build-compiler-fixtures)
requires Rust and Cargo. The platform tests use Bun on PATH. For the
[browser tests](0416-fragment-browser.explainer.md#verification-and-completion)
provide Playwright's Chromium or set `REACT_TLA_CHROMIUM` to a local
headless Chromium executable.

For an individual closed inventory row, `pnpm check explain G43` for
example lists the model selectors and the Vitest command for its React
observations. The model selectors alone do not execute React. Focused
tests check the builds used by the selected cases. If an explainer has
several Vitest commands, list one per line under Verification and
completion. Start each line with the behaviours it checks, as in
[the DOM forms replays](0408-dom-forms.explainer.md#verification-and-completion).
Use `-t` to select the relevant tests within a shared file. A single
unlabelled command applies to every linked behaviour in that explainer.

Run from a fresh local clone:

```sh
pnpm install --frozen-lockfile
pnpm build react
pnpm build flight
pnpm build devtools
pnpm build fizz-platforms
pnpm build helpers
pnpm build compiler
pnpm --filter react-tla-harness run generate:trace-types
pnpm check llp-refs
pnpm check pairing
pnpm test
pnpm check
pnpm check gate --mode both --host both
pnpm check conformance --strict --mode both --host both
pnpm check self-test
pnpm check leaf-mutants
```

Run `pnpm check --help` to list suites and model options. The unqualified
`pnpm check` runs the exhaustive model and mutant checks. Use
`pnpm check quick` for the partial preset, or pass selectors such as
`pnpm check --only UpdateQueue`.

The gate checks API coverage, strict conformance, and report drift.
Inspect `summary.allowedFailureClasses` and the underlying `checks` even
when the gate exits successfully. The `unexpected`, `unused` and `drift` fields explain
gate failures. [LLP 0004 B3](0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)
defines the report policy.
Use `pnpm check conformance` to run the replay with raw reports and its
own source, mode, and host selection. Unexpected failures, including
failed required handshakes, mounts, and observations, return a nonzero
exit status. Report regeneration also checks for unused allowances
across the complete report set.

The compiler and companion builds include the platform build when
its stamp is missing or stale. Their controls use the public Node
server wrapper.

## Build compiler fixtures

With Rust and Cargo on PATH run `pnpm build compiler` after
`pnpm build react`. The compiler workspace has its own Yarn 1 lock.
The build uses Corepack there, builds the JavaScript and Rust plugins,
the compatibility runtime, the read-only utility, the MCP and language
servers, and loads the
native binding before writing the compiler stamp. On Linux and macOS
with Nix, `nix shell nixpkgs#cargo nixpkgs#rustc -c pnpm build compiler`
provides the toolchain. Repeat this step after rebuilding React.

## Build companion packages

Run `pnpm build helpers` after building React to add the cache,
classification, refresh, subscription and external store bundles and
the postTask scheduler. The harness resolves the published companions
separately. The last published react-cache alpha requests React 16
as a peer. Its compatibility check deliberately loads it against
React 19.3.1.

## Build additional server platforms

After building React, run `pnpm build fizz-platforms` to add the
legacy Node and browser renderers, browser, Edge and Bun streaming
entries, FB streaming renderer and both markup entries. This partial
build leaves the instrumented Node renderer in place. A full React
build invalidates the separate platform stamp.

## Replay DevTools and Flight traces

After the [workspace checks](#verify), use these focused suites to
reproduce the [trace profiles](0004-conformance-and-verification.explainer.md#trace-profiles).
The gate checks API coverage and strict report drift. Run the focused
suites separately to exercise the runtime fixtures and their controls.

```sh
pnpm build devtools
pnpm check devtools-all
pnpm check flight-traces
```

Build React first, then Flight and DevTools. Repeat both partial builds
after rebuilding React. The DevTools build supplies the browser Flight
renderer used by backend attachment. The socket and launcher fixtures
use local loopback ports. The add-on sweep includes `pnpm check devtools`
for the hook and debug labels, plus the individual integration suites.

The Flight sweep runs each listed trace case in its declared modes,
including the pin and release action results, plus `binary-current`.
It leaves historical archives and other Flight cases to their named
recipes. Use `pnpm check explain coverage` to browse groups. Look up
`pnpm check explain G61` or `pnpm check explain react-devtools-core`
for the backend and socket suites. Use `pnpm check explain 'TraceRenderService#StableReads'`
and `pnpm flight --describe render-service` for the renderer recipe.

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
Use the [evidence index](../README.md#proof-evidence) to find the
matching record. A newer run can have the same configuration name.

## Serial verification

1. In a clean extraction, install from the frozen lockfile. Use the offline
   option only with a populated cache. Run the reference and pairing checks.
   Prepare the targets in [Verify](#verify) before running the test suite.
2. For integration use a separate prepared checkout. Check the React pin,
   patch, lockfile and build stamps before reusing artifacts. A cold
   [build](#build-react) can fetch sources and dependencies. The React
   build clears Flight, so build Flight afterwards. The gate reads its
   stamp in the [API inventory](../tree/l5/api-coverage/inventory.mjs).
   If `.react/flight.sha` is missing after the React build, run
   `pnpm build flight` and recheck with `pnpm check api-coverage`.
   Build Fabric separately for runs that require it.
3. For a dry run on the prepared checkout, regenerate the trace types as
   in [Verify](#verify), then run `pnpm test`, `pnpm check leaf-mutants`,
   `pnpm check self-test`, the reference and pairing checks and finally
   `pnpm check gate --mode both --host both`. Stop on a failed command.
   Run one job at a time. A mutant build can temporarily replace a bundle.
   Give the gate exclusive use of the checkout and let it manage its workers.
   For changes to the DevTools or Flight traces, run the corresponding
   [focused replay suites](#replay-devtools-and-flight-traces) separately.
4. Keep stdout, stderr and exit status separately in local scratch space.
   Check the [gate rows](0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)
   and compare ordered identities and outcomes with the same workload.
   Exclude elapsed time only. Investigate drift before any report update.
   Keep skips, allowed failures, deep omissions and partial results visible.
   The JSON summary and stderr show the witness count per configuration.

## Follow a disagreement

Save the smallest replay, the expected reading and its source, and the
observed difference. Separate a checker or adapter error from a model
counterexample. Look for an existing decision or ruling before proposing
a new finding. Follow [LLP 0003](0003-sources-and-rulings.explainer.md#rulings)
and [manual triage](0003-sources-and-rulings.explainer.md#b2-rule-on-backwards-failures). Keep the verdict and its basis in the owning LLP or TLA annotation. See
[the ruling index](0003-sources-and-rulings.explainer.md#category-counts). A draft or a passing gate cannot
settle a disagreement.

## Trace the material

Use the path history at the recorded revision to find contributors and
the introducing change. Distinguish the author of a model or probe from
the authors of its inputs, the person recording a run and the decision
maker. Keep existing notices and record the source, version, modifications
and any outstanding attribution questions with the relevant evidence.

| Material | Where to check provenance |
| --- | --- |
| Hand-written contracts, models, explainers and tooling | Follow the [LLP index](../README.md#llp-index), file history and cited sources. Credit [prior work](../conformance/source-index.md#prior-art) separately from dependencies. |
| Generated artifacts | Follow the generator header to its input, for example [UpdateQueue](../tree/l0/update-queue/UpdateQueue.tla) to [updateQueue.ts](../tree/l0/update-queue/updateQueue.ts). Trace records come from [the schema generator](../harness/trace/generate-trace-types.mjs). |
| React code, excerpts, probes and patches | Check the cited commit in the [source index](../conformance/source-index.md), the patch ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `patches/0001-enable-scheduling-profiler.patch`) and the [release manifest](../harness/package.json). Follow the separate [React Native sources](../conformance/react-native-source-index.md) for Fabric. |
| Quotations, tests and fixtures | Follow the [documentation](../conformance/docs-index.md) and [test](../conformance/test-index.md) indexes. Identify any copied text or adapted case separately from a newly authored scenario. |
| Recorded traces, reports and archived programs | Check the observer, fixture, original checkout, subject and run in the [evidence index](../README.md#proof-evidence) and owning LLP. Keep missing provenance explicit, including the [decoded convergence manifest](0162-flight-final-tree-lift.explainer.md#verification-and-completion). |

The [MIT licence](../LICENSE) ships with the package. Third-party notices still apply.
