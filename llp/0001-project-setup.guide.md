# Source evidence and build provenance

**Type:** Guide
**Status:** Active
**Systems:** Proof revisions, React builds and reported observations

## Reading source evidence

For workspace setup and build commands, follow `AGENTS.md` in the source
checkout at the cited revision.

A link labelled **source checkout** identifies a file relative to the
[installed revision](../README.md#pin-the-proofs). A citation to an earlier
revision belongs to that revision. Source tests, instrumented builds and
raw reports require that checkout. For installed results, start with the
[verification summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin)
and use `react-tla explain` with the rule or property key. The
reported bounds and premises limit what each result establishes.

## Report citations

Checkouts, source archives and installed packages use the same
[allowances](../conformance/allowed.public.json). The only Flight failures
identified by rule keys are the [serviced surplus read](0130-flight-repeatable-iterator.explainer.md#b8)
and the [late pipe](0138-flight-late-pipe-owed-item.explainer.md#b6).
Use `react-tla/allowed.json` to load the data. Each allowance requires
its exact witness, build and configuration. Neither failure covers a
different schedule. The committed snapshots use these same keys.

## Installed dependencies

See [runtime and peer requirements](0483-library-verification.guide.md#installed-dependencies).

## Build React

Checks against main require a source checkout built from the commit in
[react.sha](../react.sha) with the profiling patch and matching build
stamps. The harness resolves release pins separately from
[its manifest](../harness/package.json).

## Run a Flight case

Each Flight case ID identifies a checkout launcher, build, modes, inputs
and expected checks. Use `react-tla explain flight/pin-refresh`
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

The [selection rule](0329-library-selector-store.explainer.md#b1-each-published-selection-comes-from-the-store-read)
illustrates [pairing](0002-using-llp-in-react-tla.guide.md#pairing) between a
behaviour and its checked property.

## Replay DevTools and Flight traces

The [trace profiles](0004-conformance-and-verification.explainer.md#trace-profiles)
have focused replay suites separate from the gate. The DevTools sweep
covers the hook, debug labels and integrations. The Flight sweep checks
the listed trace cases in their declared modes, including pin and release
action results, plus `binary-current`. Historical archives and other
Flight cases have their own recipes.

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
