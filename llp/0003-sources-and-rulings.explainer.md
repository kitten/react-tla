# Sources and rulings

**Type:** Explainer
**Status:** Active
**Systems:** Model properties and conformance

## Intent and status

Record the source of every property and check so the grade follows the
strength of its evidence.

## Behaviour

### B1: grade by source

Prose-only.

| Tag | Evidence | Effect |
|---|---|---|
| DOCUMENTED | React reference, learn material or working group | Fails the gate |
| TESTED | Behaviour stated in a React test | Fails the gate |
| COMMENTED | Behaviour stated in a React source comment | Fails in strict mode |
| OBSERVED | Behaviour of a pinned build | Information |
| DERIVED | Independent model invariant | Failure blocks until ruled |

The initial gate reports all findings. Its transition to strict grading is
defined in @ref LLP 0004#behaviour.

`react-tla` is an independent third-party model, not an official React
specification. Under [B1](#b1-grade-by-source), `COMMENTED`, `OBSERVED`, and
`DERIVED` mismatches are not automatically React bugs: they record
discrepancies against source comments, pinned-build observations, or
independent model invariants that may reflect a model error, intended
behaviour, or undocumented details. Every discrepancy must be minimized and
triaged by hand under [B2](#b2-rule-on-backwards-failures)
rather than auto-filed upstream.

### B2: rule on backwards failures

Prose-only. Minimise the counterexample and replay it on the pinned
development and production builds. Record the triggering inputs, mode,
and observation boundary with each outcome. If a replay cannot exercise
the modeled steps, record the obstruction with the disposition under
[Rulings](#rulings).

## Sources

[Evidence and scope](#evidence-and-scope).
`Docs useSyncExternalStore#caveats` describes the store contract and
Transition consistency check.

## Invariant catalogue

The catalogue assigns identifiers. Each applicable LLP lists the properties
checking its own instances of these invariants.

| ID | Claim |
|---|---|
| INV-RESUME | Interrupting and resuming or restarting yields the same commit as an uninterrupted render of the same updates at the same priority. |
| INV-UPDATES | No lost or duplicated submitted requests across yields, discards, restarts or commits, with final results in submission order and render adjustments governed by R-002 and R-003. |
| INV-ATOMIC | A commit publishes a whole host snapshot. A discarded attempt makes no direct publication or effect calls. Mutation-window reads and later inherited render adjustments are qualified by R-072 and R-003. |
| INV-EFFECTS | Mutation before layout, layout before a paint opportunity, cleanup before setup, passive batches in commit order, and child-first live traversal with parent-first cleanup inside a deleted subtree (R-073). |
| INV-STARVE | Runnable, completable work on expiring lanes eventually commits under weak task fairness, an advancing deadline clock, and finitely many further updates (R-075). Treat non-expiring lanes conditionally. |
| INV-TEAR | Readers in one commit see one version per notifying external store or context provider. |
| INV-HOST | Host instance operations are well formed and persistence replacements are whole child sets. |
| INV-REFS | Attach and detach are paired, and a committed ref points to an attached instance. |
| INV-WIRE | Serializable values round-trip under the explicit LLP 0093 projections. All legal arrival orders yield equal completed decoded models. With fixed render inputs, final rendered trees agree for renderers that do not retain delivery history (decoded convergence). |

## Invariants

The catalogue above is prose-only at setup. Each behaviour slice links the
invariants it checks.

## Model

The checks of these invariants belong with each applicable model in the tree.

## Rulings

Classify each backwards failure by its cause. The categories include MODEL-CORRECTION, CALLER-CONTRACT-BREACH,
REACT-BUG, INTENDED, or UNDOCUMENTED. Record the counterexample, replay,
sources, verdict, and affected LLP rules and TLA properties
in the owning LLP or TLA annotation. See the [rulings](0003-sources-and-rulings.explainer.md#category-counts).

R-001 is UNDOCUMENTED. Qualify the no-tearing invariant to stores that
notify subscribers and record the overstatement in
[docs gaps](0003-sources-and-rulings.explainer.md#documentation-gaps).

R-002 and R-003 are UNDOCUMENTED. A render adjustment can disappear after
publication when an earlier request was deferred, and a later request can
carry an adjustment from a value that never published. See @ref LLP 0010#b2.

## Verification and completion

Every backwards failure has a trace, evidence and one recorded verdict.

## Decisions

### Evidence and scope

The primary target is the instrumented React build at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. Black-box runs against 19.3.1
remain separate because a release can differ from that source revision.
The [source index](../conformance/source-index.md) records the probes.
Development and production results are distinct. Development-only checks
cannot establish production behaviour. Each strict allowance applies only
to the named check, configurations and witness.

Fabric covers native behaviour including imperative paths and event
priorities. Paper is outside that scope. DevTools observations are optional
because they require their own host. Flight uses the Node webpack binding
with a fixed manifest. Evidence about the shared wire format does not
establish bundler-specific lookup or all server action behaviour.

The two schedule-dependent failures are the [surplus request](0130-flight-repeatable-iterator.explainer.md#b8)
and [late pipe](0138-flight-late-pipe-owed-item.explainer.md#b6). Their witnesses
are distinct from the numbered ruling inventory. Both failures are React
bugs on the audited pins. Allow each failure only for its exact main production
mutation witness. All other failures remain unexpected unless independently
ruled. Keep upstream drafts local and unfiled unless the owner approves filing.

### Queue observations

Class membership determines which requests can run. Urgent updates share
Sync. A skipped update stays in insertion order and later updates may be
rebased. A generated word counts submissions separately from calculations
and publications. A state-dependent no-op can still perform a calculation,
so neither an absent frame nor a final value alone proves which requests
were serviced. [Queue replay](0010-update-queue.explainer.md) records
the event sequence and the position of the transition.

### Wire equality

For fixed inputs, compare completed decoded values under every legal
arrival order. Include serviced reads after rejection because an extra
call can change what the consumer sees. Compare final rendered trees only
when the renderer retains no delivery history. The comparison projects
away backing-buffer sharing and ordinary-record identity where specified.
It preserves the observed binary window, collection aliases and array
positions. Production error redaction and omitted undefined record fields
have their own [wire rules](0093-flight-wire.explainer.md). A single
failure rules out a general pass even if a finite slice agrees.

### Cutoff

A smaller domain suffices only when the reduction preserves initial
states, interfering steps and the observation in question. For example,
an injective renaming must preserve equality within each kind and the
relevant transitions. Counts, identity, and arrival order can defeat
that argument. Without a proof, a finite run establishes only its recorded
bound, even if a larger sample produced no new outcomes. The
[bound table](../conformance/bound-table.tsv) links properties to checks,
controls and evidence. Historical proof attempts confer no extra credit.

### Contract boundaries

A shared interface gives the permitted observations and environment
premises. Verify each property against those premises before combining
contracts. A shared name alone does not establish a common action or
exclude interference. See [composition](0458-joint-profiles.guide.md)
for exact groups, projections, bounds and progress conditions. The
[consumer checks](0454-packed-verification.guide.md) distinguish observed
traces, supplied premises and checked guarantees.

<!-- Ruling records -->

The ledger covers React, its tools, the models and their verification.
Consumer implementations require their own runtime evidence.

Retired ruling ID R-371. Never reuse this ID.

## Classification evidence

[R-039](0013-root-schedule.explainer.md#r-039) and
[R-158](0010-update-queue.explainer.md#r-158) describe unintended behaviour.
The latter retains its exact 19.3.1 allowance. [Row 70](0090-flight.explainer.md#r-104)
assumes exclusive ownership of the JavaScript data, which limits the
[correspondence evidence](#end-review-evidence).

The [category tables](#category-counts) link each numbered ruling to its
owning LLP. See [LLP 0002](0002-using-llp-in-react-tla.guide.md#pairing-review-rulings)
for the separate pairing dispositions.

[R-092 in LLP 0093](0093-flight-wire.explainer.md#r-092) is the Map bug.
The [historical R-092 in LLP 0133](0133-flight-date-symbol.explainer.md#authored-date-round-trip-historical-r-092)
qualifies only the authored Date round trip.

## Rulings digest

The [category ledger](#category-counts) indexes each of 314 ruling headings
once. The six primary categories account for 282 entries. The other 32
record qualifications, observation boundaries, correspondence gaps,
coverage and refresh evidence. The [checker comparison](0478-checker-choice.explainer.md)
keeps React at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and the black-box
release at 19.3.1. The R-157 and R-158 release witnesses are already
corrected on the pin. R-407 records the original intermediate differences. R-423 records
a separate five-operation final-value difference.

### Reading a failure category

A category records **what the ruling concerns**. Status records its resolution
in this corpus. The disposition and linked evidence give the scope.
For the status of a run use its verdict, failed checks and allowances.
`react-tla explain R-167`, for example, identifies a corrected environment
step. The public contract already accepted the observed fallback.

- [MODEL-CORRECTION](#model-correction) covers an incorrect model, projection,
  matcher, harness, or claim about evidence. All 63 entries below have
  a correction, narrower premise or withdrawn inference in this corpus.
  R-032 was superseded by R-033. A deliberately bad control should still
  fail. R-379's warnings remain advisory.
- [CALLER-CONTRACT-BREACH](#caller-contract-breach) identifies a caller, adapter
  or trace outside a named obligation. The six cases have different
  owners. The following table distinguishes their outcomes. No entry
  calls for weakening a check to admit the failing input.

| Case | What is resolved here | Continuing limit |
| --- | --- | --- |
| [R-361](0040-render-commit-cycle.explainer.md#r-361) | The checker rejects reordered passive callbacks. | The faulty adapter was planted. |
| [R-364](0443-release-capture.guide.md#r-364) | Stable schedules pass, changed hook lists and stale projections fail. Retry reporting distinguishes recovery. | These are small fixture implementations. |
| [R-374](0447-store-attempt.explainer.md#r-374) | The leak control fails and the clean fixture disposes its last registration. | The control covers one recovery and teardown schedule. |
| [R-381](0450-evidence.guide.md#r-381) | Exceptions, diagnostic-only results and silent listener leaks are distinguished. | Conditional hook fixtures intentionally break the premise. |
| [R-408](0464-composition-resource.explainer.md#r-408) | A commit-time write can leave both readers coherent but stale at first publication. | Fence the actual mutation. Both DOM builds repaired the pair at the next observed commit. | SCOPED |
| [R-414](0477-commit-errors.explainer.md#r-414) | Both public examples use admitted relations and pass the audit. | The internal commit-error profile still uses private helpers. |

### End-review evidence

- **Row 70.** [R-100](0259-flight-paired-stream-isolation.explainer.md#r-100)
  reproduces a client-side loss of a decoded view on both builds in both
  modes. R-104 credits only the two production-pin words under the fixed
  adapter. The delivery and drain models cover 1,562 and 5,998 distinct
  states respectively, with 628 paired replays. The historical
  243,750-state run adds no coverage.
- **Broader checks.** The baseline reproduced five root-scheduling
  failures, a StrictMode injection failure and two queue mutant survivors.
  The follow-up restored distinct forged frames in all four RR9 variants,
  used the release trace for the unclaimed-walk control, and corrected the
  pinned StrictMode and dropped-lane plant sites. It checked early
  acknowledgement and submission-history equality against
  `convergesToInsertionOrder`, rejecting them after 107,883 and 105,759
  distinct states respectively. The original recheck commands, results and
  follow-up record are archived at react-tla commit `1a41df10a89ddde26777898639dc76d01fe8f4f6`.
- **Historical classification questions.** The evidence check below identifies a
  narrower source basis for R-039 and a public-contract question for
  R-158. Both retain their recorded classification.

### React bug evidence check

This is a check of the existing findings and their stated premises.
Replay used existing fixtures and build artifacts where available. The
archived public Node observations cover the original common Flight
behavior at the binding in those captures. No additional binding
coverage is claimed.

| Recorded finding | Cross-check | Review disposition |
| --- | --- | --- |
| R-039 | At the refreshed pin the archived `gesture-ordinary-keeps-detached-transition-task` fixture still reaches a null root callback with one pending callback, then logs the transition and gesture during an otherwise idle flush and leaves lane 64. Replayed in development and production with both hosts. | The symptom still reproduces. The ledger labels the violated suspension boundary COMMENTED and the replay OBSERVED. The rerun checks the named first trigger. |
| R-092 | The original word loses the Map alias in both modes on the pin and 19.3.1. Eight of 24 delivery orders preserve it after drain in each run. | The result changes a Map into null, outside the ordinary identity waiver. See the [replay](0093-flight-wire.explainer.md#r-092). |
| R-093 | The collection admission audit holds the authored iteration fixed and changes only the two admitted delivery orders. The partition splits or stays shared. R-156 records the refreshed pin replay and the strict report retains two exact FAILs. | The completed Map and Set partition remains observable under ordinary-record projection. Refreshed-pin evidence is the recorded correspondence replay. |
| R-096 | React 19.3.1 production replay reproduced positions 1 and 4 as null under early demand and shared under late demand. The 243-byte word digest, surviving bytes and FormData order match. R-156 records refreshed-pin corroboration. | A missing completed value exceeds the qualified identity and metadata observations. The exact combined pair remains enrolled. |
| R-157 | React 19.3.1 replay in both modes replaces only the long lone surrogate in the configured cases. The archived refreshed pin retains U+D800 through the JSON route. | The release changes the actual code unit on round trip. Main already corrects this witness. |
| R-158 | Each generated `useState` release/host/mode row records 382 exact extra trailing copies of the final publication. The corresponding main rows pass. The strict allowance verifies the shape. | The release discrepancy is real and the main fix is recorded. The ledger supplies a queue publication requirement; no independent public promise of a precise publish count was found in the cited evidence. The extra release publication is a historical bug. |
| R-100 | A one-byte view and a one-byte stream share a decoder allocation. Cutting after the payload detaches the sibling view on both builds in both modes. | Native enqueue transfers the allocation offered by the client. Copying the offered byte preserves both values. |
| Flight schedules in R-156 | The React 19.3.1 production replay reproduces the A3 terminal outcome split and A2 item versus rejection split under their respective audited schedules. The refreshed-pin production results are archived in correspondence. | These affect serviced outcomes, so the post-rejection service comparison keeps each difference. The exact observations and allowances stand. |

Production replays on both builds reproduced surplus-read failure, late-pipe failure and
R-096. The text control for R-157 also ran in development. Use
`pnpm flight pin-refresh --mode production -- main .react` and
`pnpm flight pin-refresh --mode production -- release .react`.
The command name refers to the [original refresh](0090-flight.explainer.md#pin-refresh-evidence).
It reads the prepared bundles without advancing the pin.

### Documentation gaps

- [R-001](0019-external-store.explainer.md#r-001) qualifies the Transition caveat.
- [R-002](0010-update-queue.explainer.md#r-002) and [R-003](0010-update-queue.explainer.md#r-003) cover render adjustments.
- [R-072](0040-render-commit-cycle.explainer.md#r-072) and [R-073](0040-render-commit-cycle.explainer.md#r-073) cover layout cleanup.

### Verification on the pin

The single `pnpm test` run passed 1,194 of 1,207 cases. The four affected
files passed 44/44 after fixing the initial invariant checks and loader
identity. The full model run and focused replacements cover 702 core
profiles and 2,823 controls, plus four DevTools profiles and eight controls.
All 706 profile verdicts and available state counts match the baseline.

The single `pnpm check gate --mode both --host both` run exited with one
report difference. Under R-422 the stylesheet observer now waits for host
completion. All 28 DOM resource checks passed on replay. Replacing those
rows by ID changed only `stylesheet-cancel/main/development/mutation`.
Complete strict evaluation of the combined evidence found no drift, no
unused allowances and no unexpected failures. Of 10,701 checks, 8,564
passed, 2,120 skipped and 17 matched the [allow-list](../conformance/allowed.public.json).
Neither the allow-list nor the report snapshots changed.

| Ruling | Class | Witnesses per configuration | Allowed rows | Witnesses |
| --- | --- | --- | ---: | ---: |
| [0130#b8](0130-flight-repeatable-iterator.explainer.md#b8) | flight-wire/rejecting-repeatable-surplus-next | main/production/mutation × 1 | 1 | 1 |
| [0138#b6](0138-flight-late-pipe-owed-item.explainer.md#b6) | flight-wire/late-pipe-owed-item | main/production/mutation × 1 | 1 | 1 |
| [R-002](0010-update-queue.explainer.md#r-002) | update-queue/retain-render-adjustments | main/development/mutation × 1, main/development/persistence × 1, main/production/mutation × 1, main/production/persistence × 1, release/development/mutation × 1, release/development/persistence × 1, release/production/mutation × 1, release/production/persistence × 1 | 8 | 8 |
| [R-093](0096-flight-wire-collections.explainer.md#r-093) | flight-wire/map-bare-field-alias | main/production/mutation × 1 | 1 | 1 |
| [R-093](0096-flight-wire-collections.explainer.md#r-093) | flight-wire/set-bare-field-alias | main/production/mutation × 1 | 1 | 1 |
| [R-096](0245-flight-native-constructor-row.explainer.md#r-096) | flight-wire/blob-formdata-root-alias | main/production/mutation × 1 | 1 | 1 |
| [R-158](0010-update-queue.explainer.md#r-158) | update-queue/generated | release/development/mutation × 382, release/development/persistence × 382, release/production/mutation × 382, release/production/persistence × 382 | 4 | 1,528 |
| **Total** | | | **17** | **1,541** |

### Resolution status

Every R-number below has exactly one status. It applies to the primary
ruling, even when the evidence describes multiple controls or historical
drafts. For instance R-087 retains the accepted projection after the draft
was withdrawn. R-408 limits
the caller's write window. No status describes a new conformance run.

| Status | Count | Meaning |
| --- | ---: | --- |
| CORRECTED | 63 | The model, observer, evidence or caller was corrected locally. |
| SUPERSEDED | 2 | A later decision or ruling replaces the earlier rule or scope. |
| EXPECTED-REJECTION | 4 | A deliberately invalid caller or adapter exercises the stated obligation. |
| UPSTREAM-BUG | 17 | The React build or React-maintained package exhibited the behavior. A fix has not been verified for that finding. |
| FIXED-ON-PIN | 2 | The witness persists on the named release and is corrected on the React pin. |
| ACCEPTED | 73 | The recorded interpretation is retained under its stated assumptions. |
| RECORDED | 21 | The observation or replay stands. It supplies no new guarantee or fix. |
| BOUNDED | 102 | The result is limited to the checked profiles or the stated cutoff argument. |
| SCOPED | 30 | A qualification, observation boundary or coverage decision limits the claim. |

Use `pnpm exec react-tla explain rulings` for JSON. Each object has an
`id`, `category`, `status`, `scope`, `disposition`, `evidence` (package-relative
LLP anchor) and `line` (ledger location). The two former category names
are accepted as filter and lookup aliases for compatibility. Use `explain R-092` to inspect the supporting text.

### Category counts

| Recorded category | Count |
| --- | ---: |
| REACT-BUG | 19 |
| UNDOCUMENTED | 18 |
| INTENDED | 74 |
| Checked bound | 102 |
| MODEL-CORRECTION | 63 |
| CALLER-CONTRACT-BREACH | 6 |
| Contract qualification | 4 |
| Observation boundary | 9 |
| Correspondence gap | 2 |
| Coverage ruling | 16 |
| Refresh confirmation | 1 |
| **Total** | **314** |

### REACT-BUG

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-039](0013-root-schedule.explainer.md#r-039) | A queued callback restarts a suspended gesture commit without an update. | Reproduced on the experimental pin in both modes and hosts. The release lacks gesture entry. | UPSTREAM-BUG |
| [R-092](0093-flight-wire.explainer.md#r-092) | A nested Map alias can remain null after all rows and handlers drain. | Both modes reproduce on bd1b10d8245d and 19.3.1. Eight of 24 orders preserve the alias. | UPSTREAM-BUG |
| [R-093](0096-flight-wire-collections.explainer.md#r-093) | Bare-result-first Map or Set delivery can split an alias that field-first delivery preserves. | Two exact pinned failures stay enrolled and were rechecked at refresh. | UPSTREAM-BUG |
| [R-096](0245-flight-native-constructor-row.explainer.md#r-096) | Early demand can leave repeated Blob and FormData destinations null after clean EOF. | Exact combined pinned failure stays enrolled and was rechecked at refresh. | UPSTREAM-BUG |
| [R-100](0259-flight-paired-stream-isolation.explainer.md#r-100) | Flight byte enqueue detaches a sibling typed array on the pin and 19.3.1. | Reproduced in both modes. Only the isolated adapter has bounded paired-drain credit. | UPSTREAM-BUG |
| [R-157](0327-flight-lone-surrogate.explainer.md#r-157) | React 19.3.1 replaces a lone surrogate in outlined text with the replacement character. | Fixed on the refreshed main pin. | FIXED-ON-PIN |
| [R-158](0010-update-queue.explainer.md#r-158) | React 19.3.1 can publish a trailing duplicate after an interrupted identity-only render. | The 382 differences per release configuration compare with observed pin behavior at length through four. See R-166 for useReducer. | FIXED-ON-PIN |
| [R-207](0402-test-selectors.explainer.md#r-207) | An unmatched :has test selector overflows the diagnostic formatter. | Both builds recurse on the same selector instead of describing its child. | UPSTREAM-BUG |
| [R-217](0405-request-cache.explainer.md#r-217) | The experimental server startTransition throws before entering an empty callback. | Both pinned modes read types on an undefined transition. Release omits the server export. | UPSTREAM-BUG |
| [R-236](0410-element-inputs.explainer.md#r-236) | Production JSX checks the separate argument while selecting a spread optimistic key. | The pinned client and server either throw or keep the wrong key. Development honors config precedence. | UPSTREAM-BUG |
| [R-237](0410-element-inputs.explainer.md#r-237) | After an optimistic array row receives a canonical key, reordering can remount it. | The ordinary keyed control preserves its state. Experimental pin only. | UPSTREAM-BUG |
| [R-242](0411-flight-observations.explainer.md#r-242) | A tainted one-byte view leaves an unpaid Flight definition. | Both pin modes quiesce with one pending chunk and no work left to close the pipe normally. | UPSTREAM-BUG |
| [R-250](0414-hydration-entry.explainer.md#r-250) | A portaled Fragment reports containment by an unrelated React sibling. | Both DOM builds omit the implementation-specific bit for the target’s parent. | UPSTREAM-BUG |
| [R-291](0426-test-output.explainer.md#r-291) | Published jest-react 0.18.0 imports an unavailable internal console mock. | Both modes fail before the controlled run supplies just that dependency. | UPSTREAM-BUG |
| [R-334](0437-compiler-health.explainer.md#r-334) | Compiler healthcheck omits a Hooks error from the component total. | The stale severity switch throws and the file catch suppresses that diagnostic. | UPSTREAM-BUG |
| [R-336](0438-compiler-tools.explainer.md#r-336) | Locked MCP SDK rejects compile arguments before the handler runs. | The Zod 3 validator expects a method missing on the Zod 4 arguments. The aligned schema control reaches the handler. | UPSTREAM-BUG |
| [R-348](0440-plugin-entry.explainer.md#r-348) | The JavaScript plugin emits a cache despite noEmit on the annotated array function. | Both backends suppress the import with explicit lint mode. Rust also suppresses it under noEmit. | UPSTREAM-BUG |
| [R-351](0441-compiler-helpers.explainer.md#r-351) | The first compiler guard frame reads the former dispatcher shape. | Both tested React runtimes throw before frame installation. | UPSTREAM-BUG |
| [R-352](0441-compiler-helpers.explainer.md#r-352) | An updated component drops out of the render counter registry. | The retained ref prevents registration after cleanup and clearing misses the live cell. | UPSTREAM-BUG |

### UNDOCUMENTED

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-001](0019-external-store.explainer.md#r-001) | Silent mid-render external store writes can tear. | The notification premise qualifies the invariant to notifying stores. | RECORDED |
| [R-002](0010-update-queue.explainer.md#r-002) | A render adjustment disappears when an earlier deferred request finally applies. | Exact unqualified retention failures stay enrolled. | RECORDED |
| [R-003](0010-update-queue.explainer.md#r-003) | An eager setter can carry a render adjustment from an attempt that never published. | The updated contract includes inherited calculations. | RECORDED |
| [R-031](0013-root-schedule.explainer.md#r-031) | The gesture's own scheduling microtask can leave a gesture callback pending. | gesture coverage and R-033 narrow follow-up scheduling. Stable 19.3.1 lacks the entry. | RECORDED |
| [R-097](0245-flight-native-constructor-row.explainer.md#r-097) | FormData File decoding can lose authored names and regenerate timestamps. | B3 and R-182 check the receiver fields for two authored pairs. Error and field projection still gives no equivalence waiver. | RECORDED |
| [R-183](0133-flight-date-symbol.explainer.md#r-183) | A nonfinite Date is null in a nested slot and a nonfinite Date when bare. | Primary 7 distinct states and alternate 4. Pin and React 19.3.1 agree in both modes. | RECORDED |
| [R-202](0401-dom-hints.explainer.md#r-202) | A null second argument to prefetchDNS throws in development. | Production emits a DNS link. Both builds agree on this unsupported call. | RECORDED |
| [R-206](0402-test-selectors.explainer.md#r-206) | A test name and substring can match on one node while the diagnostic reports a missing substring. | Both builds distinguish the diagnostic from the query. | RECORDED |
| [R-208](0402-test-selectors.explainer.md#r-208) | Observer updates compare against the setup targets on each development commit. | The production builds skip commit updates in the checked trace. | RECORDED |
| [R-218](0405-request-cache.explainer.md#r-218) | Flight use on null reaches the client-reference brand check. | Both builds distinguish that TypeError from the unsupported-number diagnostic. | RECORDED |
| [R-223](0406-reconciler-entry.explainer.md#r-223) | A missing form marker during hydration can produce two recoverable error reports. | Both sources give one development report and two production reports. | RECORDED |
| [R-230](0408-dom-forms.explainer.md#r-230) | A null idle host status fails on reading then after the pending layout. | Both builds reproduce the failure. The non-null idle control settles. | RECORDED |
| [R-322](0434-memo-attempts.explainer.md#r-322) | Invalid length changes reuse equal prefixes. | Adding a list warns in development while removing it is silent. | RECORDED |
| [R-327](0435-act-continuations.explainer.md#r-327) | A rejected development act can leave work for the next successful scope. | An empty scope drains the outstanding mount and effect on both builds. | RECORDED |
| [R-349](0440-plugin-entry.explainer.md#r-349) | The unannotated input with target 30 throws only in the JavaScript plugin. | The Rust plugin passes this program through unchanged. | RECORDED |
| [R-412](0477-commit-errors.explainer.md#r-412) | Throwing layout and passive callbacks. | Stop only the failed setup list and consume each installed destroy once. Documentation draft and repro. | RECORDED |
| [R-407](0010-update-queue.explainer.md#r-407) | Release and pin can select different intermediate updates. | Keep all 32 nonduplicate differences outside the four-operation gate. | RECORDED |
| [R-423](0010-update-queue.explainer.md#r-423) | At position nine the five-operation adjustment word drains to 13 on the pin and 3 on release. | Both traces pass individually. The difference follows identity retirement. No gate allowance. | RECORDED |

### INTENDED

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-072](0040-render-commit-cycle.explainer.md#r-072) | A layout cleanup can see intermediate host writes in an otherwise atomic publication. | INV-ATOMIC is qualified at the observation boundary. | ACCEPTED |
| [R-073](0040-render-commit-cycle.explainer.md#r-073) | A deleted subtree uses a different layout cleanup order from a live update. | The deletion case has its own checked order. | ACCEPTED |
| [R-074](0041-concurrent-updates.explainer.md#r-074) | Staged dispatch can precede updating ancestor child-lane summaries. | The ancestor obligation applies after staging drains. | ACCEPTED |
| [R-075](0046-lanes-scheduler-work-loop.explainer.md#r-075) | Weak task fairness and finite updates alone do not imply progress for the suspended case. | Starvation guarantee uses a service premise. | ACCEPTED |
| [R-076](0074-dom-resources.explainer.md#r-076) | Preloads and metadata make the raw document head a poor atomic resource view. | The resource model projects committed ownership. | ACCEPTED |
| [R-077](0075-dom-singletons.explainer.md#r-077) | Releasing ownership of a singleton can leave its document node alive. | Hide, reveal and deletion control the association. | ACCEPTED |
| [R-078](0076-hydration.explainer.md#r-078) | An ordinary hydration attribute mismatch can leave the server value visible. | Development warns in the checked case. | ACCEPTED |
| [R-080](0092-flight-client.explainer.md#r-080) | Normal Flight end can retain a complete uninitialized model, while an absent strong reference fails. | End is separate from readiness and initialization. | ACCEPTED |
| [R-081](0093-flight-wire.explainer.md#r-081) | Development debug rows may carry dependencies on other data rows. | The fixture comparison projects the supported debug boundary. | ACCEPTED |
| [R-084](0093-flight-wire.explainer.md#r-084) | Production omits Error content, while development keeps the configured content. | error and field projection permits the documented redaction. | ACCEPTED |
| [R-085](0093-flight-wire.explainer.md#r-085) | Development Error stack projection filters selected frames. | error and field projection permits the documented stack projection. | ACCEPTED |
| [R-086](0093-flight-wire.explainer.md#r-086) | Development supplies a diagnostic for an empty Error message. | error and field projection records the documented receiver projection. | ACCEPTED |
| [R-087](0093-flight-wire.explainer.md#r-087) | Plain records lose enumerable own fields whose value is undefined. | error and field projection supersedes the draft. The accepted field projection still preserves array positions. | ACCEPTED |
| [R-089](0094-flight-ordered-terminal.explainer.md#r-089) | Byte-stream writes may be split or merged into different reader chunks. | Ordered bytes and the serviced terminal are the observation. | ACCEPTED |
| [R-166](0010-update-queue.explainer.md#r-166) | The interrupted `useReducer` words still publish a trailing duplicate on the pin and React 19.3.1. | A later render may use a different reducer. The R-158 correction is specific to `useState`. | ACCEPTED |
| [R-203](0401-dom-hints.explainer.md#r-203) | Development diagnoses invalid hint inputs. | The production calls omit diagnostics. The DOM checks distinguish ignored and forwarded inputs. | ACCEPTED |
| [R-210](0403-ledger-aggregation.explainer.md#r-210) | Ledger availability depends on the server entry. | The pin exposes all seven exports and React 19.3.1 omits them in both modes. | ACCEPTED |
| [R-214](0404-client-wrappers.explainer.md#r-214) | The prefixed optimistic export warns on every development invocation at the pin. | React 19.3.1 omits the alias and exposes the ordinary hook. | ACCEPTED |
| [R-216](0405-request-cache.explainer.md#r-216) | Experimental cache lookups and server transition exports differ by release channel. | Release omits those exports and diagnoses an unsupported refresh seed in development. | ACCEPTED |
| [R-222](0406-reconciler-entry.explainer.md#r-222) | Key, error and strict lookup diagnostics depend on mode. | Production omits development advice and environment binding. | ACCEPTED |
| [R-227](0407-dom-entry.explainer.md#r-227) | Mode diagnostics, strict render count, comment validator and FB error dialog defaults. | The WWW validator admits the mount marker. Both public clients reject it. | ACCEPTED |
| [R-229](0408-dom-forms.explainer.md#r-229) | Reset request outside a transition and invalid form targets. | Development warns on the synchronous request. Invalid targets fail in both modes. | ACCEPTED |
| [R-232](0408-dom-forms.explainer.md#r-232) | Empty-manifest action decoding with two unknown IDs. | Both reject. The application uses decoded fields and a local handler table with Node webpack. | ACCEPTED |
| [R-235](0410-element-inputs.explainer.md#r-235) | JSX spread warning, symbol rejection and sentinel availability. | Development warns. Both release conditions omit the sentinel. | ACCEPTED |
| [R-241](0411-flight-observations.explainer.md#r-241) | React 19.3.1 omits both experimental taint exports. | Ordinary values at the same locations serialize and finish. | ACCEPTED |
| [R-259](0417-browser-events.explainer.md#r-259) | Eager commit service on the experimental pin and scheduled service on the release. | The surviving mouse clone precedes the layout microtask only at the pin. | ACCEPTED |
| [R-261](0418-animated-host.explainer.md#r-261) | The release omits gesture and public packages omit the unstable aliases. | Ordinary nested captures agree. Alias and gesture behavior is pinned. | ACCEPTED |
| [R-267](0419-child-paths.explainer.md#r-267) | Pending and rejected children interrupt traversal. | Both lazy and direct promise retries preserve the error or return the resolved items. | ACCEPTED |
| [R-277](0422-request-storage.explainer.md#r-277) | The FB server entry is private. | React 19.3.1 exercises a public streaming control. | ACCEPTED |
| [R-278](0422-request-storage.explainer.md#r-278) | The pin restores the caller store on retry in Node Fizz and Flight and on edge with storage. | The release reads the resolver store in those cases. | ACCEPTED |
| [R-280](0423-markup.explainer.md#r-280) | There is no matching react-markup package for React 19.3.1. | The release comparison uses the ordinary public renderer. | ACCEPTED |
| [R-292](0426-test-output.explainer.md#r-292) | Development renderer deprecation, invalid lookups, dirty yields and unequal JSX. | Both targets distinguish thrown guards from a comparison failure. | ACCEPTED |
| [R-295](0427-test-utils.explainer.md#r-295) | Stale yield and mismatch guards and ordinary errors in the retry helper. | Both sources clear the asserted log, retry settlements and propagate the ordinary throw. | ACCEPTED |
| [R-302](0428-resources-and-types.explainer.md#r-302) | The react-cache alpha expects a React 16 peer. | Loading it with React 19.3.1 fails on absent legacy internals. The resource API runs at the pin. | ACCEPTED |
| [R-305](0429-refresh-families.explainer.md#r-305) | Production refresh registration and transformation are guarded. | The runner checks both production diagnostics. | ACCEPTED |
| [R-307](0430-scheduler-hosts.explainer.md#r-307) | PostTask cancellation, callback error reporting, unsupported native methods and uncleared mock logs. | Cancellation rejection is suppressed and callback errors reach a timer. | ACCEPTED |
| [R-310](0431-store-adapters.explainer.md#r-310) | Shared modules are internal and gesture support is channel-dependent. | Direct feature flag observations apply to the pin. React 19.3.1 checks public behavior. | ACCEPTED |
| [R-317](0432-private-entries.explainer.md#r-317) | The experimental list and private WWW entries differ from the ordinary release. | The release alternate checks absent names and sibling publication. | ACCEPTED |
| [R-323](0434-memo-attempts.explainer.md#r-323) | The development gates select strict invocation, refresh and diagnostics. | Both modes agree on retained committed values in the suspension profiles. | ACCEPTED |
| [R-326](0435-act-continuations.explainer.md#r-326) | Overlap and delayed awaits produce development diagnostics. | Exiting the older pending scope first violates the depth check twice. | ACCEPTED |
| [R-332](0436-compiler-lint.explainer.md#r-332) | The hooks package adds hand-written rules and distinct severities. | Conditional call and dependency reports differ while compiler purity agrees. | ACCEPTED |
| [R-338](0438-compiler-tools.explainer.md#r-338) | The compiler tool handles logged failures and parser exceptions separately. | The aligned control returns diagnostic text or an error result. | ACCEPTED |
| [R-340](0439-compiler-snap.explainer.md#r-340) | The reporter requires matching content and the expected error status. | An error-prefixed success, missing snapshot and stale input fail their controls. | ACCEPTED |
| [R-347](0440-plugin-entry.explainer.md#r-347) | Malformed AST JSON, conditional Hook validation and out-of-render compiler calls. | The native parser, plugin threshold and dispatcher checks give distinct failures. | ACCEPTED |
| [R-353](0441-compiler-helpers.explainer.md#r-353) | Legacy guard rejection and unimplemented compatibility helper. | Direct unexpected Hooks, stack underflow and the read-only stub throw explicitly. | ACCEPTED |
| [R-356](0442-child-lifetime.explainer.md#r-356) | Duplicate sibling keys. | Check the diagnostic and exclude state predictions. | ACCEPTED |
| [R-357](0022-activity.explainer.md#r-357) | Public Activity predicates. | Retain the state of a continuing child across visibility changes. | ACCEPTED |
| [R-358](0317-memoization.explainer.md#r-358) | Default memo comparison. | A skipped attempt requires eligible props, ref and work. | ACCEPTED |
| [R-359](0333-usereducer-bailout.explainer.md#r-359) | Reducer equivalence. | Mount and dispatch counts and values for the measured batch. | ACCEPTED |
| [R-360](0021-transitions.explainer.md#r-360) | Public deferred publication. | Admit the three modeled kinds, with no debounce deadline. | ACCEPTED |
| [R-365](0444-external-store-environment.explainer.md#r-365) | External-store environment. | Check read, review, publish, refresh and subscription changes. | ACCEPTED |
| [R-366](0024-strict-mode.explainer.md#r-366) | Strict Mode residual windows. | Admit separate layout, resubscription, two-reader and render-write observations. | ACCEPTED |
| [R-367](0019-external-store.explainer.md#r-367) | Distinct server and client stores. | Transfer the shell value or observe hydration recovery. | ACCEPTED |
| [R-368](0445-transition-schedule.explainer.md#r-368) | Pending and request classes. | Connect the fallback and completion frames to the dispatch source. | ACCEPTED |
| [R-370](0445-transition-schedule.explainer.md#r-370) | Fair drain after settlement. | Check conditional progress on the finite schedule. | ACCEPTED |
| [R-372](0446-store-boundary.explainer.md#r-372) | Joint store and boundary observations. | Check handled error reports, committed payloads, replay updates and public callers. | ACCEPTED |
| [R-373](0447-store-attempt.explainer.md#r-373) | Store attempt ownership. | Check selection, samples, listeners and service. | ACCEPTED |
| [R-375](0448-resource-attempt.explainer.md#r-375) | Resource tickets. | Check serviced outcomes, participants and fallback fields. | ACCEPTED |
| [R-376](0448-resource-attempt.explainer.md#r-376) | Store transition experiment. | Join review and publication to one attempt. | ACCEPTED |
| [R-377](0449-action-queue.explainer.md#r-377) | Action and queue observations. | Validate serial action words and ordered receipts. | ACCEPTED |
| [R-378](0449-action-queue.explainer.md#r-378) | Interrupted search experiment. | Distinguish arrival windows and service assumptions. | ACCEPTED |
| [R-380](0450-evidence.guide.md#r-380) | Legacy trace value limits. | Distinguish value tags in a separate experiment. | ACCEPTED |
| [R-382](0451-commit-observations.explainer.md#r-382) | Commit observation profiles. | Check completed logs, replay, refresh and reveal. | ACCEPTED |
| [R-383](0451-commit-observations.explainer.md#r-383) | Original group evidence. | Scope superseded by [R-394](0458-joint-profiles.guide.md#r-394) under joint profiles and exact matching. | SUPERSEDED |
| [R-384](0452-lifetime-history.explainer.md#r-384) | Tagged lifetime histories. | Track retirement across return and replacement. | ACCEPTED |
| [R-385](0453-hook-observations.explainer.md#r-385) | Hook observation profiles. | Separate body entry, publication and stored value. | ACCEPTED |
| [R-390](0455-cache-observations.explainer.md#r-390) | Dependency, ref and comparator observations. | Separate cache restoration and comparator faults. | ACCEPTED |
| [R-391](0456-scheduler-environment.explainer.md#r-391) | Conditional root choice and service. | Check transfer and cancellation separately from progress. | ACCEPTED |
| [R-394](0458-joint-profiles.guide.md#r-394) | Six conditional joint profiles. | Require one exact binding and every listed premise. | ACCEPTED |
| [R-401](0461-composition-queue.explainer.md#r-401) | Transition lane wrap and continuation. | Follow the pinned selector on the represented masks. | ACCEPTED |
| [R-402](0462-composition-root.explainer.md#r-402) | Sync interruption before or during commit. | Match the yielded draft, queue copies and both publication receipts. | ACCEPTED |
| [R-403](0462-composition-root.explainer.md#r-403) | Keyed replacement. | Match both frames and the attachment windows. | ACCEPTED |
| [R-409](0464-composition-resource.explainer.md#r-409) | Fenced writes and recovery. | Distinguish first-frame freshness from a later repair. | ACCEPTED |
| [R-411](0477-commit-errors.explainer.md#r-411) | Commit-phase capture. | Skip deleted boundaries and finish the commit before recovery. | ACCEPTED |

### Checked bound

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-098](0093-flight-wire.explainer.md#r-098) | Five captured cyclic authors have bounded ownership and completed-observation correspondence. | Credit only the audited cyclic scope. | BOUNDED |
| [R-099](0237-flight-evaluated-host.explainer.md#r-099) | Evaluated host and lazy author profiles cover synchronous and suspended cases. | Credit exactly the checked source and receiver profiles. | BOUNDED |
| [R-103](0090-flight.explainer.md#r-103) | Five reservation and lifecycle rows have exact finite witnesses and named gaps. | Finite Flight checks only, with remaining correspondence in R-153. | BOUNDED |
| [R-104](0090-flight.explainer.md#r-104) | Stream rows 65, 66, 69 and 70 have finite credit within their named bounds. | Row 70 covers two fixed words under frame isolation with default demand. Ordinary delivery can lose a retained view. | BOUNDED |
| [R-105](0090-flight.explainer.md#r-105) | Async sequence and rejecting iterator results apply only to listed programs and cuts. | the surplus-read and late-pipe failures remain failed. The other named cells stay open. | BOUNDED |
| [R-106](0098-flight-wire-constructors.explainer.md#r-106) | Four producer dispositions bound native definitions, constructors and joint production. | Only checked scopes have credit. Correspondence gaps remain. | BOUNDED |
| [R-107](0090-flight.explainer.md#r-107) | Ordinary replies, action invocation and form state have finite coverage. | Respect the transport and entry-point boundaries. | BOUNDED |
| [R-108](0090-flight.explainer.md#r-108) | Configured Flight observation, hint, rejecting-iterator and scalar-return profiles have finite credit. | Accepted as final bounded dispositions within the Flight scope. | BOUNDED |
| [R-109](0090-flight.explainer.md#r-109) | Configured publication, re-split, return and surplus profiles have finite credit. | Accepted as final bounded dispositions within the Flight scope. | BOUNDED |
| [R-110](0090-flight.explainer.md#r-110) | Flight entry transport and transport steps have exact finite checks. | Accepted as final bounded dispositions within the Flight scope. | BOUNDED |
| [R-111](0302-fabric-mounting.explainer.md#r-111) | Fabric publication and mounting checked across the named draft and mount profiles. | Exact configs only. | BOUNDED |
| [R-112](0303-fabric-imperative-props.explainer.md#r-112) | Fabric imperative prop overrides checked for ownership and publish-or-discard behavior. | Exact configs only. | BOUNDED |
| [R-113](0304-fabric-update-priorities.explainer.md#r-113) | Fabric event delivery, priority and gesture scope checked in finite profiles. | Exact configs only. | BOUNDED |
| [R-114](0305-fabric-event-delivery.explainer.md#r-114) | Fabric event coalescing and detached batch drainage checked. | Exact configs only. | BOUNDED |
| [R-115](0306-dom-event-listeners.explainer.md#r-115) | DOM listener installation across two documents and three containers. | Primary, alternate and fixed caller only. | BOUNDED |
| [R-116](0307-dom-event-plugins.explainer.md#r-116) | DOM event extraction across the enumerated delivery and input kinds. | Primary and alternate only. | BOUNDED |
| [R-117](0308-dom-event-dispatch.explainer.md#r-117) | DOM wrapper dispatch across the fixture routes and wrapper counts. | Primary, alternate and fixed caller only. | BOUNDED |
| [R-118](0309-dom-event-priority.explainer.md#r-118) | DOM event admission and flushing through finite requests and deliveries. | Primary, alternate and fixed caller only. | BOUNDED |
| [R-119](0310-dom-event-hydration.explainer.md#r-119) | DOM hydration event handoff over the configured mouse and click histories. | Primary, alternate and fixed caller only. | BOUNDED |
| [R-127](0004-conformance-and-verification.explainer.md#r-127) | Reconciler, renderers and Fizz receive exact configured checks. | Bound inventory records later additions and refreshed queue counts. | BOUNDED |
| [R-128](0004-conformance-and-verification.explainer.md#r-128) | Flight receives exact passing configurations, with named excluded profiles. | Bound inventory controls the credit. | BOUNDED |
| [R-129](0004-conformance-and-verification.explainer.md#r-129) | Trace templates receive credit for concrete checked words. | Use the trace runner inventory and listed evidence. | BOUNDED |
| [R-130](0311-class-update-queue.explainer.md#r-130) | Class queue and updater cover primary and alternate command alphabets. | Finite configurations only. | BOUNDED |
| [R-131](0312-class-lifecycle.explainer.md#r-131) | Class lifecycle preparation, commit and follow-up cover one bounded lifetime. | Exact configurations only. | BOUNDED |
| [R-132](0313-pure-component.explainer.md#r-132) | Pure class comparison covers the specified enumerable-property pairs. | Exact comparison profiles only. | BOUNDED |
| [R-133](0314-class-reconciler-parity.explainer.md#r-133) | Class queue and reconciler publication are composed under finite request bounds. | Primary, alternate and caller only. | BOUNDED |
| [R-134](0315-children-traversal.explainer.md#r-134) | Children traversal and identity mapping check four primary inputs. | Only the recorded profiles. | BOUNDED |
| [R-135](0316-fragment-normalization.explainer.md#r-135) | Fragment normalization checks the configured observation pairs. | Only the recorded profiles. | BOUNDED |
| [R-136](0317-memoization.explainer.md#r-136) | Memo decisions check the primary, alternate and fixed comparison profiles. | Only the recorded profiles. | BOUNDED |
| [R-137](0318-effect-event-publication.explainer.md#r-137) | Effect Event preparation and publication check finite implementation choices. | Only the recorded profiles. | BOUNDED |
| [R-140](0319-use-id-hydration.explainer.md#r-140) | useId hydration covers bounded prefixes, paths and occurrence pairs. | Only the recorded profiles. | BOUNDED |
| [R-141](0320-act-queue.explainer.md#r-141) | Nested awaited act covers the configured depths and job counts. | Only the recorded profiles. | BOUNDED |
| [R-142](0321-profiler-commit.explainer.md#r-142) | Profiler commit observations cover finite commits and durations. | Only the recorded profiles. | BOUNDED |
| [R-143](0322-compiler-cache.explainer.md#r-143) | Compiler cache checks finite attempts and copy-on-write profiles. | Only the recorded profiles. | BOUNDED |
| [R-144](0323-view-transition-commit.explainer.md#r-144) | ViewTransition capture and gesture entry cover finite host and type combinations. | Only the recorded profiles. | BOUNDED |
| [R-145](0324-dom-fragment-listeners.explainer.md#r-145) | DOM Fragment listeners check a finite child and operation alphabet. | Only the recorded profiles. | BOUNDED |
| [R-146](0325-children-map-replacement.explainer.md#r-146) | Children.map replacement checks finite mapper and path profiles. | Only the recorded profiles. | BOUNDED |
| [R-147](0326-element-record.explainer.md#r-147) | Element and JSX record construction check fixed input shapes. | Only the recorded profiles. | BOUNDED |
| [R-153](0090-flight.explainer.md#r-153) | The correspondence check preserves finite credit and named Flight limits. | Frame isolation in the two-word adapter does not qualify ordinary Node delivery. | BOUNDED |
| [R-159](0328-devtools-hook.explainer.md#r-159) | DevTools renderer registration and notifications check separate finite profiles. | Primary, alternate, caller and replay evidence are distinct. | BOUNDED |
| [R-163](0329-library-selector-store.explainer.md#r-163) | Selector store and router clients pass bounded public-contract checks and replays. | Exact primary, alternate and zero-budget caller evidence only. | BOUNDED |
| [R-168](0332-usestate-bailout.explainer.md#r-168) | useState Object.is bailout, pending lanes, render-phase restart, and the mount initializer. | Primary 119 distinct states and alternate 9. Pin and React 19.3.1 agree in both modes. | BOUNDED |
| [R-169](0333-usereducer-bailout.explainer.md#r-169) | useReducer Object.is dispatch, pending lanes, render-phase restart, and the mount initializer. | Original primary 119 distinct states and alternate 9. Corrected by R-173. | BOUNDED |
| [R-170](0334-usedeferredvalue-objectis.explainer.md#r-170) | useDeferredValue Object.is on urgent and background publications. | Original primary 17 distinct states and alternate 5. Corrected by R-174. | BOUNDED |
| [R-171](0335-useoptimistic-passthrough.explainer.md#r-171) | useOptimistic Object.is passthrough for no action, an identity action, and a replacement. | Original primary 25 distinct states and alternate 7. Corrected by R-175. | BOUNDED |
| [R-172](0336-context-objectis.explainer.md#r-172) | Context Object.is for NaN and signed zero on one provider and one consumer. | Original primary 9 distinct states and alternate 5. Corrected by R-176. | BOUNDED |
| [R-181](0262-flight-transport-envelope.explainer.md#r-181) | Same-word Flight comparisons for three delivery schedules and four read programs. | Primary 2,160 distinct states and alternate 228. Pin and React 19.3.1 agree in both modes. | BOUNDED |
| [R-182](0245-flight-native-constructor-row.explainer.md#r-182) | Full authored and received File fields in two fresh roots at both demand timings. | Primary 4 distinct states and alternate 2. Pin and React 19.3.1 agree in both modes. | BOUNDED |
| [R-184](0024-strict-mode.explainer.md#r-184) | Strict Mode layout, update re-subscription, replay writes with zero or one listener and render-phase update. | Primary 11 distinct states and alternate 6. Pin and React 19.3.1 agree in both modes. | BOUNDED |
| [R-200](0400-debug-values.explainer.md#r-200) | Debug value forwarding and optional hook inspection. | Core dispatch has 26 distinct states. The 28-state add-on checks one owner tree. | BOUNDED |
| [R-201](0401-dom-hints.explainer.md#r-201) | Six DOM hint APIs, 52 call shapes, two modes and up to two calls. | 2,914 distinct states. Both builds check 48 ordered pairs per mode. | BOUNDED |
| [R-205](0402-test-selectors.explainer.md#r-205) | Selector construction, traversal, rectangle merging, focus, diagnostics and observers on a supporting host. | 46 distinct states. Both builds check 24 traces per mode. | BOUNDED |
| [R-209](0403-ledger-aggregation.explainer.md#r-209) | Five ledger types, two tasks, two overlapping captures and both settlement orders. | 264 distinct states and 72 in the alternate. The pin checks 32 traces per mode. | BOUNDED |
| [R-213](0404-client-wrappers.explainer.md#r-213) | Client context, ref and insertion lifecycles, owner stack, optimistic calls and lazy caching. | Twenty client states and ten lazy states. Both modes on both builds. | BOUNDED |
| [R-215](0405-request-cache.explainer.md#r-215) | Request caches, cancellation, resource factories, refresh and conditional use. | 392 consecutive request, 54 overlapping request and 56 client states. Both builds and modes replayed. | BOUNDED |
| [R-220](0406-reconciler-entry.explainer.md#r-220) | Custom factory and container options, portal records, error handlers and instance lookup. | 122 distinct states. Both modes and both builds exercise fifteen traces. | BOUNDED |
| [R-226](0407-dom-entry.explainer.md#r-226) | Portal records, flush cuts, public client roots and FB option wrappers. | 168 distinct states and seven mutants across six entry properties. | BOUNDED |
| [R-228](0408-dom-forms.explainer.md#r-228) | DOM reset timing, pending form status and custom host transitions. | 54 distinct states and four mutants. | BOUNDED |
| [R-231](0408-dom-forms.explainer.md#r-231) | Node form reference, arguments and destination state reuse. | Two submissions with four response variants, 32 distinct states and three mutants. | BOUNDED |
| [R-233](0409-reconciler-priority.explainer.md#r-233) | Three priority scopes, return or throw, and explicit flushes through removal. | 36 distinct states and eight caught mutants. Both builds agree in both modes. | BOUNDED |
| [R-234](0410-element-inputs.explainer.md#r-234) | Default props, descriptor choices, server JSX and optimistic sibling keys. | 364, 260 and 32 distinct states. Nine mutants and 72 rejected trace changes. | BOUNDED |
| [R-240](0411-flight-observations.explainer.md#r-240) | Reference, string, bigint and binary taint in overlapping Node requests. | 28 distinct states. Two owners exercise retention and final release. | BOUNDED |
| [R-243](0411-flight-observations.explainer.md#r-243) | Node and browser console replay and side channel attachment. | 80 distinct states and four mutants. Both adapters receive the delayed debug input in development. | BOUNDED |
| [R-244](0412-native-sequence.explainer.md#r-244) | Two native Flight sequence shapes and their ordered certificates. | 588 distinct states per model and seven mutants, including a temporal service failure. | BOUNDED |
| [R-248](0414-hydration-entry.explainer.md#r-248) | Direct hydration calls and reconciler constants and reflection. | 112 and 14 distinct states, seven mutants. | BOUNDED |
| [R-251](0415-fb-client.explainer.md#r-251) | Classic and modern FB host lookup, event handles and priority scopes. | 48 FBClient states, 1,584 RootFlush states and seven mutants. | BOUNDED |
| [R-256](0416-fragment-browser.explainer.md#r-256) | Fragment ref lifetime, native events, focus, geometry and observation in Chromium. | Six states, four mutants and five samples through full unmount. | BOUNDED |
| [R-257](0417-browser-events.explainer.md#r-257) | Tracked browser edits, drag suppression, composition, sibling crossing and submit. | 16 distinct states and three mutants. | BOUNDED |
| [R-258](0417-browser-events.explainer.md#r-258) | Retained hydration event commitment and replay service through the abstract handoff. | 36 primary and 18 alternate states per model. Five mutants. | BOUNDED |
| [R-260](0418-animated-host.explainer.md#r-260) | Nested CSS transition captures, FB aliases and custom gesture timeline releases. | 18 primary states and eight alternate states. Six mutants and twelve Chromium traces. | BOUNDED |
| [R-266](0419-child-paths.explainer.md#r-266) | Child traversal, mapped key composition and deferred reads. | 56 distinct states and four mutants. B1 also gives the finite tree induction. | BOUNDED |
| [R-274](0420-legacy-html.explainer.md#r-274) | Legacy string and static HTML output across four server wrappers. | 80 distinct states with completion and Suspense fallback controls. | BOUNDED |
| [R-275](0421-fizz-platforms.explainer.md#r-275) | Public streaming and resume options on Node, Bun, browser and edge. | 36 distinct states, twelve traces per source and mode. | BOUNDED |
| [R-276](0422-request-storage.explainer.md#r-276) | Request storage across asynchronous retry and the private FB streaming destination. | 96 and 30 distinct states with two callback contexts and buffered handoff. | BOUNDED |
| [R-279](0423-markup.explainer.md#r-279) | HTML-only host props and completion through the two markup entries. | 18 distinct states with rejection and successful output. | BOUNDED |
| [R-287](0424-fabric-compat.explainer.md#r-287) | Fabric public identity over a clone, command dispatch and surface restart. | 12 distinct states, three mutants and four runtime profiles. | BOUNDED |
| [R-289](0425-art-surface.explainer.md#r-289) | ART SVG rendering, fill resources and click delivery. | Five states, three mutants and matching observations in both modes. | BOUNDED |
| [R-290](0426-test-output.explainer.md#r-290) | Noop output inspection, test instance traversal and matcher results. | Five distinct states. Three mutants. | BOUNDED |
| [R-293](0427-test-utils.explainer.md#r-293) | Test dispatch, task assertions and waitForSuspense. | Six states and three mutants across five traces per build and mode. | BOUNDED |
| [R-301](0428-resources-and-types.explainer.md#r-301) | Resource read gating, shared pending work and global cache eviction. | 16 states and two resource traces per mode. | BOUNDED |
| [R-303](0428-resources-and-types.explainer.md#r-303) | Element categories and admissible types. | 63 states, two mutants and 24 traces per build and mode. | BOUNDED |
| [R-304](0429-refresh-families.explainer.md#r-304) | Refresh family classification and transformed edits. | 22 states and three mutants. Nine development traces and one production trace per source. | BOUNDED |
| [R-306](0430-scheduler-hosts.explainer.md#r-306) | PostTask signal reuse, native scheduler selection and mock control operations. | 40, six and seven states with thirteen traces per source and mode. | BOUNDED |
| [R-308](0431-store-adapters.explainer.md#r-308) | Subscription, external store shims and selector identity. | 34 and 24 states and twelve traces per build and mode. | BOUNDED |
| [R-309](0431-store-adapters.explainer.md#r-309) | SameValue comparison, DOM environment and feature forks. | 18 states and two mutants. Each mode checks five pin traces and a public release control. | BOUNDED |
| [R-316](0432-private-entries.explainer.md#r-316) | LegacyHidden, Scope, SuspenseList and transition tracing. | 47 primary and five alternate states, with nine mutants. | BOUNDED |
| [R-318](0433-id-dispatch.explainer.md#r-318) | ID allocation through render-phase retry, remount, Flight requests and inspection. | 19 states, five mutants and fourteen runtime traces. | BOUNDED |
| [R-321](0434-memo-attempts.explainer.md#r-321) | Dependency shape, strict replay, suspension, refresh and comparator outcomes. | 29 states in each configuration, ten mutants and 40 traces. | BOUNDED |
| [R-325](0435-act-continuations.explainer.md#r-325) | Overlapping scopes, error identity, missing await and suspension continuations. | 23 primary and two alternate states with seven mutants. | BOUNDED |
| [R-331](0436-compiler-lint.explainer.md#r-331) | Compiler diagnostic mapping and hook lint integration. | Three states and two mutants with runtime output controls. | BOUNDED |
| [R-333](0437-compiler-health.explainer.md#r-333) | Project scan with a filtered test and a component with an invalid hook. | Four states and one mutant across three scans per build. | BOUNDED |
| [R-335](0438-compiler-tools.explainer.md#r-335) | Editor document exchange and compiler tool transport. | Four states and two mutants with generated modules executed against both React builds. | BOUNDED |
| [R-339](0439-compiler-snap.explainer.md#r-339) | Snapshot transformation, comparison and fixture reporting. | Three states and two mutants, with generated code run on both React builds. | BOUNDED |
| [R-346](0440-plugin-entry.explainer.md#r-346) | Two compiler plugins, generated cache reuse and React package selection. | 48 transform states and 12 package states, five mutants. | BOUNDED |
| [R-350](0441-compiler-helpers.explainer.md#r-350) | Compiler compatibility, guard control, diagnostics and read-only tracking. | Twelve states and four mutants across native and fallback storage. | BOUNDED |
| [R-354](0442-child-lifetime.explainer.md#r-354) | Local slot and parent matching. | Named short histories and a two-slot array comparison. | BOUNDED |
| [R-355](0442-child-lifetime.explainer.md#r-355) | Suspense replacement, return and late wakeup. | Two keys through five steps with retirement and publication checks. | BOUNDED |
| [R-398](0476-composition-coverage.guide.md#r-398) | Conditional pair callers. | Keep both profiles and their discriminating controls. | BOUNDED |
| [R-413](0477-commit-errors.explainer.md#r-413) | One commit fault and a healthy remount. | Two three-slot profiles with exact trace replay. | BOUNDED |
| [R-415](0479-historical-limits.explainer.md#r-415) | Historical proof limits. | Keep the named finite profiles and exclude unsupported extensions and source transfers. | BOUNDED |
| [R-416](0480-composition-proofs.explainer.md#r-416) | Private frames, common publication and service. | Check two and three ports. Apply the local projection argument only to the stated observations and assumptions. | BOUNDED |
| [R-417](0468-composition-discharge.guide.md#r-417) | Common publication on 19 endpoints. | One occurrence, all 85 edges and 142 triangles. | BOUNDED |

<a id="model-error"></a>

### MODEL-CORRECTION

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-004](0010-update-queue.explainer.md#r-004) | Identity updates and silent commits can look alike in a reduced queue trace. | The matcher now distinguishes the bounded witnesses. | CORRECTED |
| [R-005](0010-update-queue.explainer.md#r-005) | Canceling the adjustment prop before the first render cannot leave a discarded adjustment. | No-yield control corrects the matcher. | CORRECTED |
| [R-006](0010-update-queue.explainer.md#r-006) | An unchanged yielded adjustment must not be inferred again. | Fixed by the unchanged-yield control. | CORRECTED |
| [R-007](0010-update-queue.explainer.md#r-007) | A deferred identity can change which base an eager setter observes. | Base-identity witness corrects the queue matcher. | CORRECTED |
| [R-008](0010-update-queue.explainer.md#r-008) | Separate deferred classes cannot be collapsed when their selections differ. | The public contract requires enough class detail. | CORRECTED |
| [R-009](0010-update-queue.explainer.md#r-009) | A single yield can follow a silent commit before deferred identity work. | The checker now keeps the silent boundary available. | CORRECTED |
| [R-010](0010-update-queue.explainer.md#r-010) | A generated two-group transition trace can lose a required allocation distinction. | bounded sequence generation regression and group-order controls recorded. | CORRECTED |
| [R-011](0011-lanes.explainer.md#r-011) | One render can clear all lanes in an entangled queue. | Both retained and drained queue cases are checked. | CORRECTED |
| [R-012](0011-lanes.explainer.md#r-012) | Disappeared lanes alone cannot prove an arbitrary entanglement. | Trace check uses the actual queue evidence. | CORRECTED |
| [R-021](0012-scheduler.explainer.md#r-021) | Equal scheduler expirations break ties by scheduling order. | Scheduling counter and mutation control enrolled. | CORRECTED |
| [R-022](0012-scheduler.explainer.md#r-022) | A running Scheduler callback can schedule another task. | The model admits child callbacks. | CORRECTED |
| [R-023](0012-scheduler.explainer.md#r-023) | Generated scheduler logs were compared against themselves. | Corrected oracle compares independent observations. | CORRECTED |
| [R-032](0013-root-schedule.explainer.md#r-032) | The earlier sync-only microtask rule missed gesture work selected in a follow-up walk. | Withdrawn under gesture coverage and superseded by R-033. | SUPERSEDED |
| [R-033](0013-root-schedule.explainer.md#r-033) | A gesture follow-up can arise from a claimed event and another scheduling walk. | The corrected model tracks the event claim. | CORRECTED |
| [R-034](0013-root-schedule.explainer.md#r-034) | An ordinary update on a second root changes which queued gesture callback remains runnable. | Multi-root scheduling regression retained. | CORRECTED |
| [R-035](0013-root-schedule.explainer.md#r-035) | Default and continuous work can change the root-schedule observation used by the previous model. | Corrected root-schedule trace and controls. | CORRECTED |
| [R-036](0013-root-schedule.explainer.md#r-036) | A gesture-eligible scheduling walk can differ from a Scheduler task flush. | Gesture scheduling witness and corrected rule recorded. | CORRECTED |
| [R-037](0013-root-schedule.explainer.md#r-037) | The previous trace projection lost distinctions between ordinary and gesture scheduling work. | Replay uses the finer scheduling boundaries. | CORRECTED |
| [R-038](0013-root-schedule.explainer.md#r-038) | A broad rule for keeping tasks across gesture and ordinary work failed on both pinned hosts. | Corrected root-schedule observation scope. | CORRECTED |
| [R-040](0013-root-schedule.explainer.md#r-040) | A null root callback does not establish that no runnable work remains. | Replay distinguishes tracked and detached callbacks. | CORRECTED |
| [R-041](0014-render-phase.explainer.md#r-041) | Render trace acceptance omitted a yield and completion distinction. | Corrected projection and negative control. | CORRECTED |
| [R-042](0014-render-phase.explainer.md#r-042) | Render boundaries and public observations can disagree if the matcher drops an interrupted attempt. | Pin and release controls qualify the trace. | CORRECTED |
| [R-043](0013-root-schedule.explainer.md#r-043) | Rendered gesture work and remaining callbacks need separate accounting. | LLP 0013 and HostSchedule controls retain that separation. | CORRECTED |
| [R-051](0015-commit-phase.explainer.md#r-051) | An empty or prepare-only commit trace incorrectly passed. | Trace now requires the applicable completion observations. | CORRECTED |
| [R-061](0016-effects.explainer.md#r-061) | Discarding empty effect lists hid missing cleanup and setup observations. | The generated matcher and mutant retain empty lists. | CORRECTED |
| [R-071](0017-refs.explainer.md#r-071) | An imperative handle update can replace the attached callback target. | Replacement is checked in both builds. | CORRECTED |
| [R-079](0091-flight-server.explainer.md#r-079) | Abort entry counted a redundant call as another cancellation. | The probe now observes the effective transition. | CORRECTED |
| [R-155](0000-boundaries.explainer.md#r-155) | Corrected the projected element record and the package inventory. | The correspondence replay and inventory record the corrections. | CORRECTED |
| [R-160](0328-devtools-hook.explainer.md#r-160) | Deletion can trigger a post-commit callback even without a user passive effect. | The initial replay expectation was corrected. | CORRECTED |
| [R-161](0329-library-selector-store.explainer.md#r-161) | The selector embedding compared numeric values with a string sentinel. | The adapter preserves equality and uses the leaf contract for differing selectors. | CORRECTED |
| [R-162](0330-library-cache-router.explainer.md#r-162) | The router invariant demanded pending immediately at navigation rather than at publication. | The replay distinguishes the old view from the next publication. | CORRECTED |
| [R-164](0330-library-cache-router.explainer.md#r-164) | The initial router model admitted navigation before mount. | The guarded model rejects a premature reveal that its scratch mutant accepts. | CORRECTED |
| [R-165](0329-library-selector-store.explainer.md#r-165) | A stale repeated selector frame could stutter past the initial checker. | Each observed frame now checks the publication rule. | CORRECTED |
| [R-167](0044-suspense-transitions.explainer.md#r-167) | A fallback preserves the committed primary fields or the empty fields before first reveal. | Corrected `SuspenseTransitionsEnvironment!PublishFallback` to change only the view. The contract already admitted React's frame. | CORRECTED |
| [R-173](0333-usereducer-bailout.explainer.md#r-173) | The reducer trace lost initializer inputs and Strict Mode order. | Check the argument, stored result and interleaved calls. Primary 121 distinct states and alternate 9. | CORRECTED |
| [R-174](0334-usedeferredvalue-objectis.explainer.md#r-174) | A deferred render could be counted without its host publication. | Compare complete committed sequences and reject the dropped background frame. | CORRECTED |
| [R-175](0335-useoptimistic-passthrough.explainer.md#r-175) | A parent bailout hid equal passthroughs and draining could retire the identity action. | Offer props directly, check both reducer inputs and observe completion. | CORRECTED |
| [R-176](0336-context-objectis.explainer.md#r-176) | Parent and child renders masked the context comparison. | Update the provider around a stable child and check the committed reading under context read. | CORRECTED |
| [R-177](0333-usereducer-bailout.explainer.md#r-177) | Boolean observations admitted a skipped restart or extra frame. Callback calls and warnings were unobserved. | Count body entries, frames, calls and warnings by mode. | CORRECTED |
| [R-178](0335-useoptimistic-passthrough.explainer.md#r-178) | Prop updates masked a faulty optimistic fold comparison. | Hold props fixed and check the action and completion frames independently. | CORRECTED |
| [R-362](0004-conformance-and-verification.explainer.md#r-362) | Installed proof selection and packaging instructions. | Route identity, API and pin questions to scoped checks. Isolate the transient manifest and show the selected verdict. | CORRECTED |
| [R-363](0443-release-capture.guide.md#r-363) | Incomplete recorder projection. | Record returned snapshots separately from committed text. | CORRECTED |
| [R-369](0445-transition-schedule.explainer.md#r-369) | Permissive interrupt replay. | Require sync preemption and reject the permissive replay environment. | CORRECTED |
| [R-379](0450-evidence.guide.md#r-379) | Unrelated replay and duplicate bounds. | Report advisory correspondence separately from the verdict. | CORRECTED |
| [R-386](0454-packed-verification.guide.md#r-386) | Incomplete StrictMode replay window. | Require the reconnect sample and setup trace together. | CORRECTED |
| [R-387](0454-packed-verification.guide.md#r-387) | Public relation lookup. | Combine evidence for one definition and resolve environment operators. | CORRECTED |
| [R-388](0454-packed-verification.guide.md#r-388) | Package export lookup and profile staging. | Resolve printed exports and reuse identical staged files. | CORRECTED |
| [R-389](0432-private-entries.explainer.md#r-389) | Marker timing mixed earlier commits into a fresh scenario. | Trace only the marker root and reject a stale end time. | CORRECTED |
| [R-392](0457-trace-capture.guide.md#r-392) | Unmeasured teardown. | Require the events requested by each profile. | CORRECTED |
| [R-393](0457-trace-capture.guide.md#r-393) | Loss of identity in trace values. | Preserve versioned payload tags and detect ambiguous legacy comparisons. | CORRECTED |
| [R-395](0468-composition-discharge.guide.md#r-395) | Idle ref publication. | Synchronize the mutation and layout steps. | CORRECTED |
| [R-396](0468-composition-discharge.guide.md#r-396) | Completion without readiness. | Require a separate ready sample. | CORRECTED |
| [R-397](0468-composition-discharge.guide.md#r-397) | Coherent batch with one reader. | Require both actual root slots. | CORRECTED |
| [R-400](0461-composition-queue.explainer.md#r-400) | Symbolic eligibility used as exact selection. | Rank the task before expanding entanglement. | CORRECTED |
| [R-404](0462-composition-root.explainer.md#r-404) | Altered linked histories. | Reject the wrong leader and the wrong first receipt separately. | CORRECTED |
| [R-405](0463-composition-store.explainer.md#r-405) | Coherent rows without the actual reads. | Bind each row to a fresh ordered occurrence. | CORRECTED |
| [R-410](0477-commit-errors.explainer.md#r-410) | Commit-error model construction and controls. | Require a consumed destroy, synchronous capture and a complete phase transition. | CORRECTED |
| [R-418](0468-composition-discharge.guide.md#r-418) | Publishing an empty fold remained enabled. | Require the example’s value and acknowledgement as well as enabledness. | CORRECTED |
| [R-419](0471-composition-lifetimes.explainer.md#r-419) | Counting Activity hide as one host publication. | Retain the child element for the one-step witness. Check the extra hidden commit separately. | CORRECTED |
| [R-406](0010-update-queue.explainer.md#r-406) | Render adjustments consumed setter IDs past the fixed trace limit. | Bound both submission paths by the observed calls. | CORRECTED |
| [R-420](0481-model-links.guide.md#r-420) | Misleading public caller labels | Audit each example and identify internal and joint profiles separately. | CORRECTED |
| [R-421](0478-checker-choice.explainer.md#r-421) | Constant observation used as an invariant. | Evaluate input-only observations at initial states. Keep configuration errors fatal. | CORRECTED |
| [R-422](0074-dom-resources.explainer.md#r-422) | Stylesheet cancellation sampled before a pending host turn. | Observe completion of the residual suspension check after replacement. | CORRECTED |

<a id="contract-violation"></a>

### CALLER-CONTRACT-BREACH

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-361](0040-render-commit-cycle.explainer.md#r-361) | Planted passive setup before cleanup. | Reject the modified release and name B4 on the failed trace. | EXPECTED-REJECTION |
| [R-364](0443-release-capture.guide.md#r-364) | Hook schedules and stale projection. | Reject changed hook lists, static-flag diagnostics and stale text. | EXPECTED-REJECTION |
| [R-374](0447-store-attempt.explainer.md#r-374) | Planted hydration listener leak. | Reject abandoned tracking after recovery. | EXPECTED-REJECTION |
| [R-381](0450-evidence.guide.md#r-381) | Conditional hook schedules. | Separate diagnostics, exceptions and listener leaks. | EXPECTED-REJECTION |
| [R-408](0464-composition-resource.explainer.md#r-408) | Renderer writes during commit preparation. | Enforce the caller write fence through publication. | SCOPED |
| [R-414](0477-commit-errors.explainer.md#r-414) | Boundary caller examples used private relations. | Keep the render examples auditable and identify the internal commit-error check. | CORRECTED |

### Contract qualification

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-082](0093-flight-wire.explainer.md#r-082) | An ArrayBuffer and its view can lose shared backing storage across Flight. | backing-buffer projection ignores backing-buffer identity in the specified domain. | SCOPED |
| [R-083](0093-flight-wire.explainer.md#r-083) | Two ordinary fields can decode as distinct wrappers for one authored record. | ordinary-record projection qualifies ordinary record identity. | SCOPED |
| [R-088](0112-flight-ordinary-end-to-end.explainer.md#r-088) | Completed decode can agree while a reveal-history renderer ends with a different tree. | decoded convergence restricts final-tree convergence to history-independent renderers. | SCOPED |
| [R-090](0093-flight-wire.explainer.md#r-090) | Repeated authored arrays in separately ordered stream items may decode as distinct arrays. | ordinary-record projection applies to the checked occurrence pair. | SCOPED |

### Observation boundary

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-091](0093-flight-wire.explainer.md#r-091) | Root fulfillment alone can expose an incomplete reachable graph. | Compare completed drain separately from early observations. | SCOPED |
| [R-094](0098-flight-wire-constructors.explainer.md#r-094) | A completed comparison keeps all outcomes serviced by the same designated program. | Partial cuts have credit only when they complete that program. | SCOPED |
| [R-095](0093-flight-wire.explainer.md#r-095) | A fixed renderer program can submit its immutable return list after the root callback. | Requires the named serviced and retained runtime correspondence. | SCOPED |
| [R-221](0406-reconciler-entry.explainer.md#r-221) | The factory and portal constructors accept an empty host object and a null target respectively. | The check stops before use of these invalid hosts. The no-portals lookup receives a host-supplied parent handle. | SCOPED |
| [R-249](0414-hydration-entry.explainer.md#r-249) | Release omits the Fragment root container accessor. | Both targets exercise common parent, portal and root lookups. | SCOPED |
| [R-252](0415-fb-client.explainer.md#r-252) | Only classic exposes the host lookup. Both FB entries expose event handles and priority scopes. | The ordinary clients check absence and execute refs, keydown and flush controls. | SCOPED |
| [R-288](0424-fabric-compat.explainer.md#r-288) | The private renderer runs with the pinned React build and with React 19.3.1. | The JavaScript native interface records command targets and surface effects. | SCOPED |
| [R-294](0427-test-utils.explainer.md#r-294) | Private test helpers use either React runtime. | DOM listeners, element validation and dispatcher inspection have separate scopes. | SCOPED |
| [R-337](0438-compiler-tools.explainer.md#r-337) | The editor package build supplies the Prettier plugin. | The check stops after resolving the server lens and command payload. | SCOPED |

### Correspondence gap

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-101](0263-flight-object-stream-development-bound.explainer.md#r-101) | Empty owned views initialize before referring model dispatch in twelve traces. | Record three placements with and without an extra header cut, each with live and late demand. Direct empty items are separate. | RECORDED |
| [R-102](0093-flight-wire.explainer.md#r-102) | Identical producer errors can leave readers with different consumed prefixes. | Equal offsets agree in 40 traces. R-094 distinguishes unequal completed observations. No whole-row credit. | RECORDED |

### Coverage ruling

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-120](0000-boundaries.explainer.md#r-120) | Error recovery alone cannot establish class parity. | R-130–R-133 check class queues, lifecycle, shallow comparison and publication within their bounds. | SCOPED |
| [R-121](0000-boundaries.explainer.md#r-121) | Transition entry and compiler memo caches have separate scope. | See R-143 and R-144 for selected profiles. | SCOPED |
| [R-122](0000-boundaries.explainer.md#r-122) | The API inventory identifies unmodeled runtime families. | Use the current API map and R-154 for residual scope. | SCOPED |
| [R-123](0000-boundaries.explainer.md#r-123) | Partly covered APIs retain their original finite behavior and missing facets. | Use the current coverage map rather than treating assignment as coverage. | SCOPED |
| [R-124](0000-boundaries.explainer.md#r-124) | Version and private internals are build surface entries. | Consult correspondence dispositions for the separately named APIs. | SCOPED |
| [R-125](0000-boundaries.explainer.md#r-125) | Flow aliases in the literal index are erased from the runtime entry points. | Inventory only. | SCOPED |
| [R-126](0000-boundaries.explainer.md#r-126) | DOM and Fabric event maps credit the existing bounded renderer profiles. | Broader coverage requires its own evidence. | SCOPED |
| [R-138](0073-dom-mutation-host.explainer.md#r-138) | Legacy root entry points are absent from the inspected React DOM builds. | API-absence evidence, separate from legacy behavior. | SCOPED |
| [R-139](0070-host-config-contracts.explainer.md#r-139) | Renderer export tables credit specified contract projections. | Private and build markers remain separate. | SCOPED |
| [R-148](0000-boundaries.explainer.md#r-148) | Static compiler tooling and compatibility surfaces were inventoried. | Uncovered facets remain identified in the package map. | SCOPED |
| [R-149](0000-boundaries.explainer.md#r-149) | Test and inspection helpers have uncovered observation surfaces. | Review coverage, separate from runtime behavior claims. | SCOPED |
| [R-150](0000-boundaries.explainer.md#r-150) | Alternate hosts and platform adapters have uncovered behavior. | Preserve the pinned package scope and exclusions. | SCOPED |
| [R-151](0000-boundaries.explainer.md#r-151) | Element inspection, Refresh and cache helpers have residual coverage gaps. | Use the package coverage map. | SCOPED |
| [R-152](0000-boundaries.explainer.md#r-152) | The core external-store hook alone leaves shim and selector behavior uncovered. | R-308 adds finite subscription, fallback and selector identity checks in LLP 0431. | SCOPED |
| [R-154](0000-boundaries.explainer.md#r-154) | Core runtime packages have the residual facets listed in the current API map. | Review only the named uncovered facets. | SCOPED |
| [R-185](0019-external-store.explainer.md#r-185) | Server snapshot selection, DOM hydration recovery and live subscription. | Primary 50 distinct states and alternate 20. Pin and React 19.3.1 agree in both modes. | SCOPED |

### Refresh confirmation

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-156](0090-flight.explainer.md#r-156) | surplus-read failure, late-pipe failure, R-093 and R-096 retain the same enrolled failures at the refreshed pin. | Runtime replays corroborate the named profiles. | RECORDED |
