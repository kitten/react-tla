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

Consumers need Node 22 or newer. Use pnpm and the default isolated linker
so each package resolves the dependencies it declares. The source checkout
includes build and verification instructions in `llp/private/workspace.md`.

## Workspace style checks

The style suite checks lint, formatting, generated tables, receipts and
installation examples in a checkout. The installed CLI omits this suite.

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
overlap throughout the peer range. With a fresh pnpm lock the shim,
generator and application share a compiler object. An existing lockfile
can retain a separate compatible version.

`compare-flight` resolves the specified release triplet from the caller's
project. Making it a peer would affect unrelated installs and would not
ensure resolution from the caller.

The bin dispatches proof lookup, model checking, conformance and Flight
comparison. The package includes the typed API, TLA+ and data exports,
skill, tree wildcard, manifest, revision stamps, numbered LLPs and
conformance evidence.

## Build React

Checks against main require a source checkout built from the commit in
[react.sha](../react.sha) with the profiling patch and matching build
stamps. The harness resolves release pins separately from
[its manifest](../harness/package.json).

## Run a Flight case

Each Flight case ID identifies a checkout launcher, build, modes, inputs
and expected checks. Use `pnpm exec react-tla explain flight/pin-refresh`
to look up a case from an installation. In the checkout, `pnpm flight build`
prepares the Flight bundles. For example, `pnpm flight --describe late-pipe-witness`
identifies the late-pipe inputs and `pnpm flight --describe render-service`
identifies the renderer inputs.

## Verify

Workspace verification covers references, rule and property pairing,
models, mutants and replay against the pinned and release builds. Each
LLP records its own selectors and evidence. A model selector alone
does not execute React. See the [browser prerequisites](0416-fragment-browser.explainer.md#verification-and-completion)
and [DOM forms replays](0408-dom-forms.explainer.md#verification-and-completion)
for examples of the additional evidence.

Check the [fixture prerequisites](composition/failures.tsv) when a test
cannot load a build or launch a browser. A missing input provides no
evidence for or against the property being tested.

The [strict gate](0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)
checks API coverage, conformance and report drift. Inspect the underlying
checks and allowed failures even when the gate passes.

## Build compiler fixtures

Compiler observations require the JavaScript and Rust plugins, companion
tools and a working native binding built against the same pin.

## Build companion packages

The checkout builds companions at the React pin. The harness resolves
the published companions separately. The last published react-cache alpha
requests React 16 as a peer. Its compatibility check deliberately loads it
against React 19.3.1.

## Build additional server platforms

The legacy, streaming and markup fixtures need a separate platform build
alongside the instrumented Node renderer.

## Replay DevTools and Flight traces

The [trace profiles](0004-conformance-and-verification.explainer.md#trace-profiles)
have focused replay suites separate from the gate. The DevTools sweep
covers the hook, debug labels and integrations. The Flight sweep checks
the listed trace cases in their declared modes, including pin and release
action results, plus `binary-current`. Historical archives and other
Flight cases have their own recipes.

## Check a local change

Identify the caller, observation, assumptions and bound. Check that an
input reaches the changed branch and a fault violates the named property.
Use the [evidence index](../README.md#proof-evidence) to compare runs at
the same proof revision and with the same inputs.
The [selection rule](0329-library-selector-store.explainer.md#b1-each-published-selection-comes-from-the-store-read)
illustrates [pairing](0002-using-llp-in-react-tla.guide.md#pairing) between a
behaviour and its checked property.

## Serial verification

A mutant build can temporarily replace a bundle. Serial verification
isolates that build and gives the gate exclusive use of a prepared checkout
so its reports can be compared with the committed results.

## Follow a disagreement

Follow [LLP 0003](0003-sources-and-rulings.explainer.md#rulings) and
[manual triage](0003-sources-and-rulings.explainer.md#b2-rule-on-backwards-failures).
The owning LLP or TLA annotation records the verdict and its basis.
See [the ruling index](0003-sources-and-rulings.explainer.md#category-counts).
A draft or a passing gate cannot settle a disagreement.

## Trace the material

| Material | Where to check provenance |
| --- | --- |
| Hand-written contracts, models, explainers and tooling | Follow the [LLP index](../README.md#llp-index), file history and cited sources. Credit [prior work](../conformance/source-index.md#prior-art) separately from dependencies. |
| Generated artifacts | Follow the generator header to its input, for example [UpdateQueue](../tree/l0/update-queue/UpdateQueue.tla) to [updateQueue.ts](../tree/l0/update-queue/updateQueue.ts). Trace records come from [the schema generator](../harness/trace/generate-trace-types.mjs). |
| React code, excerpts, probes and patches | Check the cited commit in the [source index](../conformance/source-index.md), the patch ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `patches/0001-enable-scheduling-profiler.patch`) and the [release manifest](../harness/package.json). Follow the separate [React Native sources](../conformance/react-native-source-index.md) for Fabric. |
| Quotations, tests and fixtures | Follow the [documentation](../conformance/docs-index.md) and [test](../conformance/test-index.md) indexes. Identify any copied text or adapted case separately from a newly authored scenario. |
| Recorded traces, reports and archived programs | Check the observer, fixture, original checkout, subject and run in the [evidence index](../README.md#proof-evidence) and owning LLP. Keep missing provenance explicit, including the [decoded convergence manifest](0162-flight-final-tree-lift.explainer.md#verification-and-completion). |

The [MIT licence](../LICENSE) ships with the package. Third-party notices still apply.
