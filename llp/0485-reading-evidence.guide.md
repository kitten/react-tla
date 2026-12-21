# Reading proof evidence

**Type:** Guide
**Status:** Active
**Systems:** Source citations, build identity and property pairing

## Reading source evidence

A link labelled **source checkout** identifies a file relative to the
[installed revision](../README.md#pin-the-proofs). A citation to an earlier
revision belongs to that revision. Source tests, instrumented builds and
raw reports require that checkout. Workspace launchers and Vitest commands
identify the source cases. For installed results, start with the
[verification summary](0486-ruling-catalogue.explainer.md#verification-on-the-pin)
and use `react-tla explain` with the rule or property key. The
reported bounds and premises limit what each result establishes.

## Report citations

Checkouts, source archives and installed packages use the same
[allowances](../conformance/allowed.public.json). The only Flight failures
identified by rule keys are the [serviced surplus read](0130-flight-repeatable-iterator.explainer.md#b8)
and the [late pipe](0138-flight-late-pipe-owed-item.explainer.md#b6).
Use `@0no-co/react-tla/allowed.json` to load the data. Each allowance requires
its exact witness, build and configuration. Neither failure covers a
different schedule. The committed snapshots use these same keys.

## Build provenance

Checks against main require a source checkout built from the commit in
[react.sha](../react.sha) with the profiling patch and matching build
stamps. The harness resolves release pins separately from
[its manifest](../harness/package.json).

See [runtime and peer requirements](0483-library-verification.guide.md#installed-dependencies).

For Flight, `react-tla explain build` identifies the build used by the
checkout launcher. `react-tla explain late-pipe-witness` identifies the inputs
for the late-pipe observation and `react-tla explain render-service`
identifies the renderer inputs. Use `react-tla explain flight/pin-refresh`
for the pin comparison. Live pin replays require matching build artifacts.

## Pairing

Every invariant or temporal property named in a checker config refers to
a numbered behaviour through an `@ref LLP` reference with a `#bN` anchor.
The rule names the matching TLA module and property in return. A rule
without a TLA property says `prose-only`. Checked backwards invariants also
pair the LLP's invariant ID with the property definition.

The [selection rule](0329-library-selector-store.explainer.md#b1-each-published-selection-comes-from-the-store-read)
illustrates [pairing](0485-reading-evidence.guide.md#pairing) for a published selection.

## Verify

A passing model run needs a successful exit, a completion report and a
final count with at least one distinct state and an empty queue. An
inconsistent initial predicate can produce a no-error message with no
states. Even a nonempty search needs independent witnesses for the
behaviours claimed by each rule.

Before accepting results, the checker compares the configuration inventory
of the core tree or requested add-on against both the recorded searches
and the [property table](../conformance/bound-table.tsv). Each primary or
alternate profile must still configure its own recorded properties.
Manual and trace configurations use their separate runners.

For each selected baseline, `react-tla check` compares both generated
and distinct state counts to the latest passing receipt for that exact
configuration in ledger order. This detects a disconnected driver even
when named actions remain enabled in isolation. A count change requires
review of the affected inputs and transitions before recording new
evidence. Equal counts alone cannot establish equal behaviours.
Mutants use a separate verdict because they intentionally change the graph.
An explicit mutant selection runs its pristine profile too. A control earns
credit only after that profile passes. The quick preset reports controls
of skipped deep baselines as skipped too. An explicit selection overrides
that preset for the selected control and its baseline.

Each tree mutant runs with just its target property selected. The first
checker error must identify a violation of the expected kind, with exit
12 for an invariant or 13 for an action or temporal property. The
single-run interface also accepts unnamed property diagnostics for that
isolated property. Require evidence of a nonempty search or a printed
initial-state binding when an invariant fails before counting starts.
Caller-owned three-run checks require the name.

Host trace witnesses, Flight replay controls, standalone Flight bounds and catalogue counterexamples require the expected
first diagnostic and its matching exit code. A violation mentioned in a
printed variable or after an unrelated error cannot earn credit.

Flight client, server and wire session replays must explore one initial
state and one successor per step for every input word, including hidden
wire steps. Count client and server fixtures by index and wire words by
set membership. Live DevTools hook, selector store and cache router
replays have one initial state followed by one state per supplied row.
A drained search that stops at a proper prefix fails. In the installed
catalogue, passing trace fixtures carry both generated and distinct state
counts beside their input digest. The same bounds apply to same-shape
replacement observations. A witness by counterexample stops on acceptance
and uses the named violation instead.

When rendering observations as TLA+ literals, the shared replay helpers
reject unpaired UTF-16 surrogates and ASCII controls other than line feed,
carriage return, tab and form feed. The checker would read JSON escapes
such as \b and \u0000 as ordinary letters and digits. A rejected string
provides no replay evidence.

Match the reported configuration, bound, inputs and build to the claim.
A model selector alone does not execute React. A guarded property needs a
reachable trigger. Missing inputs give no evidence either way. See the
[browser prerequisites](0416-fragment-browser.explainer.md#verification-and-completion)
and [DOM forms replays](0408-dom-forms.explainer.md#verification-and-completion)
for examples of separate runtime evidence.

The [strict gate](0487-conformance-results.explainer.md#b3-the-gate-enforces-the-strict-report)
checks API coverage, conformance and report drift. Inspect the underlying
checks and allowed failures even when the gate passes.

The [trace profiles](0487-conformance-results.explainer.md#trace-profiles)
have focused replay suites separate from the gate. The DevTools sweep
covers the hook, debug labels and integrations. The Flight sweep checks
the listed trace cases in their declared modes, including pin and release
action results, plus `binary-current`. Historical archives and other
Flight cases have their own recipes.

## Follow a disagreement

Follow [LLP 0486](0486-ruling-catalogue.explainer.md#rulings) and
[manual triage](0486-ruling-catalogue.explainer.md#b2-rule-on-backwards-failures).
The owning LLP or TLA annotation records the verdict and its basis.
See [the ruling index](0486-ruling-catalogue.explainer.md#category-counts).
A draft or a passing gate cannot settle a disagreement.

## Trace the material

| Material | Where to check provenance |
| --- | --- |
| Hand-written contracts, models, explainers and tooling | Follow the [LLP index](../README.md#llp-index), file history and cited sources. Credit [prior work](../conformance/source-index.md#prior-art) separately from dependencies. |
| Generated artifacts | Follow the generator header to its input, for example [UpdateQueue](../tree/l0/update-queue/UpdateQueue.tla) to [updateQueue.ts](../tree/l0/update-queue/updateQueue.ts). Trace records come from [the schema generator](../harness/trace/generate-trace-types.mjs). |
| React code, excerpts, probes and patches | Check the cited commit in the [source index](../conformance/source-index.md), the patch ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `patches/0001-enable-scheduling-profiler.patch`) and the [release manifest](../harness/package.json). Follow the separate [React Native sources](../conformance/react-native-source-index.md) for Fabric. |
| Quotations, tests and fixtures | Follow the [documentation](../conformance/docs-index.md) and [test](../conformance/test-index.md) indexes. Identify any copied text or adapted case separately from a newly authored scenario. |
| Recorded traces, reports and archived programs | Check the observer, fixture, original checkout, subject and run in the [evidence index](../README.md#proof-evidence) and owning LLP. Keep missing provenance explicit, including the [decoded convergence manifest](0162-flight-final-tree-lift.explainer.md#verification-and-completion). |

The [MIT licence](../LICENSE) ships with the package. Third-party notices still apply.
