# Workspace checks and builds

**Type:** Guide
**Status:** Active
**Systems:** Checkout, tooling and pinned builds

Run these commands from the checkout root. See [installed dependencies](../0483-library-verification.guide.md#installed-dependencies)
and [build provenance](../0485-reading-evidence.guide.md).

## Workspace

Use Node 22.12+, 24 or 26+ within the supported Vitest lines. Use pnpm
with the default isolated linker. Each package declares its imports.
Run tools via pnpm scripts, `pnpm exec` or `pnpm dlx`. The pnpm store and
cache live under the ignored `.react/` directory. Use Vitest for tests
and `pnpm check style` for lint and formatting.

### Extract a clean source workspace

From a local clone, extract any verified commit without switching branches:

```sh
revision=$(git rev-parse --verify HEAD)
proofs=$(mktemp -d)
git archive --format=tar --prefix=react-tla/ --output="$proofs/source.tar" "$revision"
tar -xf "$proofs/source.tar" -C "$proofs"
cd "$proofs/react-tla"
pnpm install --frozen-lockfile
pnpm check --help
pnpm flight --list
```

With packages already cached for the workspace, add `--offline` to
`pnpm install --frozen-lockfile`.

## Audit dependency changes

Check root, harness and kit declarations against [the inventory](../dependency-audit.tsv).
Traverse regular and optional snapshot edges including platform binaries.
Compare integrity against version metadata from `pnpm view`. To re-resolve
all ranges use `pnpm update -r --include-workspace-root --depth Infinity`.
Keep the release-age exceptions scoped to the measured checker and
generator versions. See [the audit](0478-checker-choice.explainer.md#dependency-audit-and-generation)
for compatibility limits.

## Workspace style checks

The workspace pins the standalone CLIs as development dependencies. Run `pnpm lint` for repository
JavaScript and TypeScript and `pnpm run format:check` to check formatting.
Use `pnpm format` to rewrite the CLI, root API, contracts, composition and integration
modules and declarations under `src/`. Both the command paths and the formatter
allow-list limit writes. This preserves model syntax, generated output,
quoted evidence, fixtures and prose. The installed CLI omits this suite.

The checkout’s `.oxlintrc.json` records 41 file-specific exceptions.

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

## Installed dependencies

Keep the exact development pins for the renderer, ART, Jest matcher,
Flight, refresh, cache, type predicate and subscription observations.
The renderer observer reads its version from the development pins.
In the harness, TypeScript generates trace types.

Check the installed surface with
`pnpm exec vitest run test/package/specs.test.mjs`.
Clear the inherited `NODE_PATH` for the consumer test. The pnpm Vitest
wrapper can expose checkout-only packages such as jest-react to CommonJS
resolution even from a new temporary directory.

With a fresh pnpm lock, check that the TypeScript shim, the generator
and the application resolve the same compiler object. Disable automatic
installation, hoisting and peer deduplication in the missing-peer case
so the alias cannot mask a missing peer. Check that the archive contains
the typed API, TLA+ and data exports, skill, tree wildcard, manifest,
runtime sources, revision stamps, numbered LLPs and conformance evidence.
Exclude workspace modules, generated trace directories, checkout tools,
maintainer guides and tests.

### Test a staged archive

Run `pnpm pack` from a clean checkout. For a temporary release, you may
edit just the root `package.json` version before packing. The prepack hook
archives committed `HEAD` and stages its full revision with the local
version in `.react/pack/`. Other manifest fields must match the commit.
The tracked `react-tla.sha` stays unchanged. A source archive without Git
metadata needs the full revision already expanded by Git. Use the pinned
pnpm with lifecycle scripts and the workspace pnpmfile enabled. Each pack
waits for the previous reader to exit. The packing hook checks that the
stage belongs to this invocation and consumes its manifest even on dry
runs, so a later command cannot reuse it with lifecycle scripts disabled.

The staged manifest keeps `publishConfig.access` set to `public` for
`@0no-co/react-tla` and omits the checkout's directory settings and scripts.
By default pnpm writes `0no-co-react-tla-<version>.tgz` inside the staging directory. Use
`--out` with an absolute path to choose a destination. The helper below
uses the same hook and prints the path to a temporary tarball.

```sh
(
  set -eu
  unset NODE_PATH
  tarball=$(pnpm exec node scripts/package/staged-pack.mjs)
  consumer=$(mktemp -d)
  printf 'Tarball %s\nConsumer %s\n' "$tarball" "$consumer"
  cd "$consumer"
  pnpm init
  pnpm add -D @0no-co/react-tla@file:"$tarball" react@19.3.1 react-dom@19.3.1 "typescript@^6.0.3"
  ./node_modules/.bin/react-tla --help
  cat node_modules/@0no-co/react-tla/react-tla.sha node_modules/@0no-co/react-tla/react.sha
)
```

Before a release, compare the installed version and `reactTlaRevision()`
with the intended manifest and source commit. The configured publish branch
is `main`. Check that it is clean and current with its upstream. For an
interactive npm release, verify the account with
`pnpm whoami --registry https://registry.npmjs.org/` and confirm its
permission to publish the package. A missing registry entry alone does
not establish permission.

## Build React

Run `pnpm build react` with Corepack and Java available. The script fetches
the commit in [react.sha](../../react.sha) under `.react/source`, applies the
profiling flag patch ([source checkout](../0485-reading-evidence.guide.md#reading-source-evidence) `patches/0001-enable-scheduling-profiler.patch`),
and builds the targeted Node bundles for React, client and server JSX,
the reconciler and its constants, and the scheduler and its mock.
It also builds the pinned test renderer, DOM client and Fizz with probes. A full React build clears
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

## Run a Flight case

`pnpm flight --list` lists stable case IDs. Use
`pnpm flight --describe <case>` to see the launcher, build, modes, inputs,
and expected checks. Pass case arguments in order after `--`.
Inspect the inputs with `pnpm flight --describe late-pipe-witness` or
`pnpm flight --describe render-service`.
For example, `pnpm flight late-pipe-witness -- <new-report-dir>`.
Use `--mode` before the separator for cases that take a Node build mode
from the caller.

## Verify

Check the [fixture prerequisites](../composition/failures.tsv) when a test
cannot load a build or launch a browser. A missing input provides no
evidence for or against the property being tested.

Use the owning LLP for model selectors and commands specific to an archive.

Run `pnpm test` in a clean Git checkout or a
[source archive](#extract-a-clean-source-workspace) of a
commit so replay can verify the proof revision. The full suite exercises
the pinned and release controls. A missing or stale build stamp fails
the affected replay. Run the builds below in order after changing the pin
or rebuilding React. The [compiler build](#build-compiler-fixtures)
requires Rust and Cargo. The platform tests use Bun on PATH. For the
[browser tests](../0416-fragment-browser.explainer.md#verification-and-completion)
provide Playwright's Chromium or set `REACT_TLA_CHROMIUM` to a local
headless Chromium executable.

For an individual closed inventory row, `pnpm check explain G43` for
example lists the model selectors and the Vitest command for its React
observations. The model selectors alone do not execute React. Focused
tests check the builds used by the selected cases. If an explainer has
several Vitest commands, list one per line under Verification and
completion. Start each line with the behaviours it checks, as in
[the DOM forms replays](../0408-dom-forms.explainer.md#verification-and-completion).
Use `-t` to select the relevant tests within a shared file. A single
unlabelled command applies to every linked behaviour in that explainer.

Run the following commands in a fresh clone.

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
gate failures. [LLP 0487 B3](../0487-conformance-results.explainer.md#b3-the-gate-enforces-the-strict-report)
defines the report policy.
Use `pnpm check conformance` to run the replay with raw reports and its
own source, mode, and host selection. Unexpected failures, including
failed required handshakes, mounts, and observations, return a nonzero
exit status. Report regeneration also checks for unused allowances
across the complete report set. See [Maintaining evidence](0004-conformance-and-verification.explainer.md)
for report replacement and bound updates.

The compiler and companion builds include the platform build when
its stamp is missing or stale. Their controls use the public Node
server wrapper.

## Reproduce the unpatched Flight development build

For the [timing-on probe](../0263-flight-object-stream-development-bound.explainer.md#unpatched-timing-on-build-and-replay),
use the recorded React commit without patches in isolation. In that source
directory, with `yarn_cache` set to an isolated copy of the offline cache, run

```sh
corepack yarn install --offline --production=false --frozen-lockfile --non-interactive --cache-folder "$yarn_cache"
RELEASE_CHANNEL=experimental node scripts/rollup/build.js react/index,react-dom/index,react.react-server,react-dom.react-server,react-server-dom-webpack-server.node,react-server-dom-webpack-client.node --type=NODE_DEV
```

## Replay Fabric with Fantom

After `pnpm build react`, run `pnpm build fabric`. In a disposable React
Native checkout under `TMPDIR` at `react-native.sha`, install the upstream
dependencies. If the Hermes compiler version is a placeholder, the
[recorded replay](../0302-fabric-mounting.explainer.md#fabric-replay) used
`corepack yarn workspace react-native add hermes-compiler@260318099.0.9 --exact`.
Use an available Android SDK CMake installation if the default is read-only.

```sh
corepack yarn --cwd packages/react-native-codegen build
corepack yarn workspace @react-native/fantom build
```

Restore any tracked manifest or lockfile edits from installation in the
disposable checkout. The launcher requires a clean tracked tree. From
react-tla with `rn_source` set to that checkout, capture or recheck a log.

```sh
pnpm exec node conformance/fabric/run-fabric-fantom.mjs "$rn_source" .react/source > fabric.log
pnpm exec node conformance/fabric/replay-fabric-trace.mjs fabric.log
```

## Check altered renderer builds

For [hydration](../0076-hydration.explainer.md), run
`pnpm build dom reject-matching-hydration-text <absolute-output-directory>`
then `pnpm exec node tree/l3/dom/hydration-self-test.mjs <output-directory>`.
For Fizz, pass the same existing output directory to `pnpm build fizz`
and `pnpm exec node tree/l4/fizz/self-test.mjs`.

## Build compiler fixtures

With Rust and Cargo on PATH run `pnpm build compiler` after
`pnpm build react`. The compiler workspace has its own Yarn 1 lock.
The build uses Corepack there, builds the JavaScript and Rust plugins,
the compatibility runtime, the read-only utility, the MCP and language
servers, and loads the native binding before writing the compiler stamp. On Linux and macOS
with Nix, `nix shell nixpkgs#cargo nixpkgs#rustc -c pnpm build compiler`
provides the toolchain. Repeat this step after rebuilding React.

## Build companion packages

Run `pnpm build helpers` after building React to add the cache,
classification, refresh, subscription and external store bundles and
the postTask scheduler.

## Build additional server platforms

After building React, run `pnpm build fizz-platforms` to add the
legacy Node and browser renderers, browser, Edge and Bun streaming
entries, FB streaming renderer and both markup entries. This partial
build leaves the instrumented Node renderer in place. A full React
build invalidates the separate platform stamp.

## Replay DevTools and Flight traces

After the [workspace checks](#verify), use these focused suites to
reproduce the [trace profiles](../0487-conformance-results.explainer.md#trace-profiles).
The gate checks API coverage and strict report drift. Run the focused
suites separately to exercise the runtime fixtures and their controls.

Build React first, then Flight and DevTools. Repeat both partial builds
after rebuilding React.

```sh
pnpm build devtools
pnpm check devtools-all
pnpm check flight-traces
```

The DevTools build supplies the browser Flight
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

Start in a [pinned source workspace](../../README.md#pin-the-proofs).
For example, run `pnpm check explain '0329#b1'` and follow
[the selection rule](../0329-library-selector-store.explainer.md#b1-each-published-selection-comes-from-the-store-read)
to `FreshSelection`. Run the [alternate profile](../../README.md#run-the-selector-check-without-building-react).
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
Use the [evidence index](../../README.md#proof-evidence) to find the
matching record. A newer run can have the same configuration name.

## Serial verification

1. In a clean extraction, install from the frozen lockfile. Use the offline
   option only with a populated cache. Run the reference and pairing checks.
   Prepare the targets in [Verify](#verify) before running the test suite.
2. For integration use a separate prepared checkout. Check the React pin,
   patch, lockfile and build stamps before reusing artifacts. A cold
   [build](#build-react) can fetch sources and dependencies. The React
   build clears Flight, so build Flight afterwards. The gate reads its
   stamp in the [API inventory](../../tree/l5/api-coverage/inventory.mjs).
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
   Check the [gate rows](../0487-conformance-results.explainer.md#b3-the-gate-enforces-the-strict-report)
   and compare ordered identities and outcomes with the same workload.
   Exclude elapsed time only. Investigate drift before any report update.
   Keep skips, allowed failures, deep omissions and partial results visible.
   The JSON summary and stderr show the witness count per configuration.

## Trace the material

Use the path history at the recorded revision to find contributors and
the introducing change. Distinguish the author of a model or probe from
the authors of its inputs, the person recording a run and the decision
maker. Keep existing notices and record the source, version, modifications
and any outstanding attribution questions with the relevant evidence.

Use the [source map](../0485-reading-evidence.guide.md#trace-the-material)
to trace each kind of evidence.
