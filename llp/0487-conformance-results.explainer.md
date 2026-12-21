# Reading conformance and model results

**Type:** Explainer
**Status:** Active
**Systems:** Adapter observations, allowances, bounds and checker outcomes

A trace check asks whether the model admits the recorded observations.
Read the [adapter protocol](0484-adapters-and-replay.guide.md#follow-an-adapter-session)
alongside the build, mode, host and projection in the report.

## Behaviour

### B1: the kit controls adapter steps

Prose-only. The protocol uses one JSON object per line. The kit sends
`hello` with protocol 1 and receives `ready` with build identity and
host mode. It sends `mount` for the `empty` fixture and receives
`mounted`, then sends `flush` to drain host microtasks and the mock
scheduler and receives `idle`. By default the event stream travels separately via 2g.
An adapter declaring `events: "ndjson"` sends events on stdout. Both
encodings number events consecutively from zero. The kit chooses inputs.
Generated words include the transition-counter position when they can
allocate a deferred class. See @ref LLP 0010#b5.

### B2: observe each build at its chosen boundary

Prose-only. Pinned builds expose scheduling markers, probes and DevTools
root fields. Release checks observe host-visible behaviour. A missing
probe or incompatible build cannot supply a matching observation.
Development StrictMode replay does not establish production behaviour.
Scheduler replay and its mutation controls load a fresh mock for the
requested mode. The development bundle guards its exports with
`NODE_ENV`, so the mock receives that mode locally even when the caller
runs in production or has already loaded the same bundle.

### B3: the gate enforces the strict report

Prose-only. The gate runs the kit with `--strict` and reads the resulting report.
A worker must deliver a result before exit. A zero exit without a result
is an error and cannot leave the gate waiting for a report.
A scheduled run cannot use `--per-change`. That selection omits generated
programs and would bypass the scheduled queue exploration.
Every failing check needs an allow-list entry with its ID, a reason, and a
citation to a recorded ruling or an exact public rule. The report retains
allowed failures for review. A fixture may report SKIP only when its
declared prerequisite is missing on that build. The gate permits this
for the release root-schedule gesture fixtures and checks the missing
gesture entry in the selected mode. Probe the same React module that the
adapter resolves, including its harness dependency when present. The
package and runtime versions must match the declared release. A broken
load, malformed export or failed probe is a check error. An available
gesture entry requires a replay. When an evaluator supplies a
`hasEntry` callback, it receives the declared capability name
`react.unstable_startGestureTransition` and must explicitly return
`false` to confirm absence or `true` to confirm availability. A missing
return value, a promise or another non-boolean response permits
neither a pass nor a skip. Each declared gesture fixture must
contain a gesture update. Merely using the gesture host does not qualify.
Without that entry, a gesture observation cannot pass, including when
grading saved results. In a direct pass query the fixture ID determines
whether the capability is required. Omitted configuration fields cannot
waive the probe, and supplied fields must agree with the ID.
A skip retains only the check identity, status,
capability and reason. It cannot carry a finding or observed values,
or consume an allow-list entry. Each complete report must contain one
root-schedule check per registered fixture and one generated check per
selected build, mode and host. This includes ordinary inputs on the
gesture host and applies even when no saved report is compared.
Scheduled runs and report writes also validate the selected variants,
unique row IDs, check status, pinned build identity, all registered
inputs and the generated queue totals and witness replays. Require
exactly the fixtures for the selected source, mode and host, including
the main-only lane checks, mutation-only DOM checks, host-specific
core API and no-op inputs, and audited Flight cases. The queue
totals follow the requested depth (four, or five for scheduled runs).
Each word with a deferred operation visits every transition position,
and each other word runs once. An R-158 witness must repeat the last
pinned publication exactly once. Each replay must accept its source's
publication sequence without a failure diagnostic. The originating
replay must agree on the observed calculation count.

For every other generated leaf the categories of executed, invalid,
outside-bound, stuttering and unwind-suffix words must partition its
declared word space. The named outside bound and its value must agree
with the corresponding checker. Check invalid and inactive counts against the
input grammars and require the corresponding disabled-word checks.
A pass has no mismatches or counterexamples. These checks also apply
without a saved report. Before refreshing the ruling catalogue or the
report fingerprints, grade all eight stored variants under the same
complete inventory and allow-list checks.
A full run reports malformed
fixture exception IDs even if no check used them.

A complete strict check retains its MUST grade. Fixed queue and scheduler
successes must carry the fixture's expected publications and task log.
For a fixed queue pass, even in a partial selection, require the main
fixture's render, commit, root and profiler counts. Release rows have
no private counts. The separate retention grade uses only the isolated
adjustment fixture's publications and carries no counts on either build.
Require observations from the drivers that report them, including every
Strict Mode step and each requested schedule walk, flush or slice.

A fixed pass cannot carry a mismatch count or a generated witness.
In a partial selection as in a full grade, a pass cannot carry a failure
finding, a failed rule, a skip capability or reason, a counterexample or
an unrelated ruling. Check live diagnostic
fields on these passes too.
Check retained step fields and snapshot collections at each driver
boundary. For class components the fixed programs distinguish callback
order, snapshots before publication, later publications from queued
updates and the props and state results of each pure comparison.
Only the pinned class queue reports committed lanes. The silent store
fixture retains its R-001 qualification even when its replay passes.

For a partial grade with a plan, compare each built-in driver's
`observed` field with its own retained reference. Even a single selected
fixture must keep the last snapshot, end marker or case. The historical
main pair has its own reference when the observation differs, including
the earlier useId cases. External adapters use their own planned build
and driver checks.

The complete gate checks each recorded row against a reviewed reference
for its area, source, mode and host. This includes source metadata,
phase order, walks, slices, flushes and all other fields saved by the
report writer. As in a saved report, wall time and the optional
drained-comparison diagnostics are excluded from the digest. When present, the live
drain fields must agree with the fixture and last publication as a group.
Only generated queue runs can supply finite, nonnegative wall time.
The reference preserves the check ID,
array order and empty steps. It ignores object key order. It detects
lost steps, including those which leave the final result unchanged.
Generated rows have separate grammar and witness checks. Compare their
recorded partitions too. Moving an execution to the outside count or
erasing a stutter can preserve the total. The scheduled five-operation
queue uses a different population, so only that row omits the
four-operation digest comparison. Its inventory, witness and ruling
checks still apply. Match every worker result in order to its submitted
word and transition position before summing calculation counts. Require
a boolean verdict and a dense publication list. Its initial value is the
empty string. Every subsequent index must contain a string, including
after worker transfer. A passing result cannot carry a failure diagnostic. A
complete scheduled grade requires the original worker result. Compare
that result with the row before accepting the totals, excluding only
the subsequent cross-build replays that receive separate checks.
The [completed sweep](0010-update-queue.explainer.md#complete-five-operation-comparison)
records 813,616 words and 7,538,290 positions per configuration, with
23,437,575 main and 8,804,705 release calculations. Check these totals
even for a selected five-operation row. The committed counts and
final-value examples do not supply all the original worker observations.

Retain the actual pre-comparison results of the two
R-407 examples and the R-423 word in LLP 0010. Across all four mode and
host pairs those three runs add 15 calculations on main and eight on
release. All three differ across builds. The release evidence must
include the three differences after minimization. Each has a different
finding from every shorter discrepancy. None is added to the allow-list.

The installed kit includes these SHA-256 digests in
[retained.json](../kit/reporting/retained.json). To review a fixture
change, compare the newly captured words with the model, its LLP and
the previous observations. Generate candidate digests from the four
reviewed reports and the archived main pair with `pnpm exec node scripts/check/acceptance/retained.mjs`.
Review the changed groups before updating the reference. Ordinary
report grading and catalogue generation never rewrite the reference.

A summary of a live gate result uses the rows, unexpected failures and
unused entries that were graded. Reference drift fails the gate even
when all allowances match. Both the `clean` field returned by `runReport` and the summary
reflect that result. Regrade after changing that evidence.
The CLI appends proof links after grading.

Generated queue rulings belong to individual counterexamples only.
Ordinary failure rulings belong to the check itself. Reject misplaced
rulings or extra counterexamples and exclude them from the summary.
A ruling must be an own field visible in that summary. The generated
witness list must contain real entries at every index and count each
word and position only once per failure row. Replays supply
neither additional rulings nor nested counterexamples. These checks
apply to live allowances and partial grades too. A direct allowance
query may name only the ruling, word and position for each generated
witness. Once the row supplies its mismatch count or the R-158 witness
offers observations, require the complete repeated publication and its
eight agreeing replays. Before building configuration keys, require each
source, mode and host in the selection, scope, generated check and
replays to be the corresponding enum string. An array containing
`"main"` could otherwise occupy the main slot but compare against the
release observations. The run and matched counts together also
determine the mismatch count. Any supplied bound must cover the words.
Apply the [maximum-length rule](0010-update-queue.explainer.md#b5)
even without an inventory. At bound four, 382 length-four witnesses
cannot account for 383 mismatches. Check supplied differential counts
and the recorded calculation count for a full release matrix as well.
For a direct query, check any supplied seed, word and run totals
against the declared population. An exact four- or five-operation
population also identifies its bound when the field is absent.
The run count, number of compared positions and sum of matches and
mismatches must agree wherever supplied. The same arithmetic applies
when one of those totals or the declared word count identifies the
population. A word contributes one to ten positions. A comparison
cannot report more differing positions than maximal-length witnesses
when all witnesses have that length. Even without a declared bound,
equal-length witnesses cannot account for other positions of the same
words. Each additional word can minimize onto at most one witness per
reported allocator position when all the positions are non-null.
Minimization preserves the ruling. When every minimized witness is
R-158, every mismatch must be a difference from the pin. Each full
witness without a pinned difference requires a separate non-differing
failure in the totals.
A calculation total must cover
at least the calculations recorded on the distinct R-158 witnesses.
The scheduled release comparison requires its measured calculations,
sample histories and longer failures. The four-operation witnesses
alone cannot earn an allowance for that comparison.

A fixture exception ID names the leaf, fixture, build source, build mode,
and host mode. Even without a report plan, check the generated row's
configuration against its full ID. Ordinary fixture IDs can stand
alone, but supplied configuration fields must agree with the ID.
A fixture allowance with a specific finding requires both
that finding and its cited ruling on the failure row. A generated update-queue
allowance instead names its ruling and lists the exact minimized words
and counter positions for each build and host variant it covers.
The surplus-read failure, late-pipe failure, R-093 and R-096 Flight failure rows each need to appear
exactly once, in the unique main production grey-box report for a React
commit audited for that finding. These rows record source-backed
counterexamples as listed under [R-156](0090-flight.explainer.md#r-156).

Under witness reporting, the gate summary
and every report citing the gate list each allowed failure
class with its ruling or LLP rule, witness count per source, mode and host,
class total and overall total. Keep distinct fixtures separate even when
they share a ruling. Count one witness per allowed fixture row and one
per minimized word and position in each allowed generated row. Replaying a
witness adds no count. For example, [R-158](0010-update-queue.explainer.md#r-158)
accounts for four release rows with 382 witnesses each, or 1,528 occurrences
across the four configurations.

The stderr breakdown uses dev/prod for development/production and mut/pers
for mutation/persistence. JSON `summary.allowedFailureClasses` gives each
`ruling`, check `name`, full `byConfiguration` counts and `total`.
`allowedWitnesses` sums those totals. `allowedFails` and `rulingCounts`
still count rows. A generated row can cite several rulings and counts once
under each. Only adjudicated allowances contribute to the gate breakdown.

The fixture report cites source-backed rules in the leaf LLPs using
COMMENTED, or records the pinned observation using OBSERVED. The
generated checks against the executable models are DERIVED. A failure
from a planted React variant counts only if the relevant observation or
model check rejects it. Adapter and checker errors are not mutant kills.

## Sources

[Decisions](0486-ruling-catalogue.explainer.md#decisions) describe the build modes, observation boundaries and conditions on finite checks.
`Source scripts/jest/setupHostConfigs.js:250@f732f2ad70f3` substitutes the
mock scheduler. `Source packages/shared/ReactFeatureFlags.js:251@f732f2ad70f3`
defines the profiler build condition.
`Source packages/react-reconciler/src/ReactFiberDevToolsHook.js:111@f732f2ad70f3`
reports committed roots.

## Invariants

Live and saved DOM event grades, including partial grades, require
the suite's complete success message for a pass. It must include
the counted cases and the negative control. The
source and mode prefix alone does not identify the suite.

Strict Mode reports retain the host value and ordered render,
publication and effect trace for each fixture step. The gate checks
development replay only for strict mounts, the writer's zero-listener
window and the store reader's recovery. Ordinary pinned fixtures also
require the internal render, commit, pending lanes and development
profile pass. Release and window samples expose only the host trace.

Ordinary root-schedule fixtures that inspect tasks retain the full
microtask view. Check both roots' lanes, callback presence, log and
mock pending bit at each cut. A split sync cancellation can leave
the mock pending after the callback node clears. Only the pinned
build promotes ordinary work when an update claims a transition.

For gesture-host receipts, match walk groups, flushes and slices to
the requested cuts. Check both roots' task and lane observations,
render values against the inputs so far, gesture starts and the
scheduler/drain split. An empty walk group needs an event whose
updates can all drop as repeats. A fixture with only a slice retains
an empty list of walk groups. The saved walk arrays omit the
microtask pending bit and dropped-update positions. Those fields
are checked in the driver's live schedule replay.

For a single first update the gate predicts the complete first
walk group and the following slice or flush if present. Sync work
publishes during the drain. A transition stopped after one yield
retains its task, while stopping at paint clears the callback but
can leave the mock pending. A gesture render leaves its gesture
lane suspended. The task comparison follows the slice's target
root, which can differ from the updated root.

Apply [LLP 0013](0013-root-schedule.explainer.md) to the retained
walk groups. A nonempty drain ends with one quiet walk. Without
a suspended gesture the remaining lanes own a callback. The named
gesture fixtures share their last-drain predictions with the live
driver tests. In the traversal controls the detached callback must
render during the scheduler flush. A sync update removes that callback.
The empty-root smoke check ensures one empty host commit and verifies the
build-specific observation stream. Check model invariants on the corresponding model states.

## Verification and completion

A full strict report covers both build sources, modes and host modes.
A partial report covers only the selected inventory. Check the
[source grades](0486-ruling-catalogue.explainer.md#b1-grade-by-source)
and [grade saved reports](0484-adapters-and-replay.guide.md#grade-saved-conformance-reports)
against independent inputs. Each model result applies to its configured bounds.

<!-- Ruling records -->

## R-127

coverage, finite verification. RECONCILER, RENDERER AND FIZZ CONFIGURED PROFILES.
The [bound audit](0487-conformance-results.explainer.md#bound-audit) and
[property table](../conformance/bound-table.tsv) give the exact configurations
and [Everystate 0.4.7 search counts](../conformance/baseline-bound-evidence.ndjson).
Credit each listed operator for the positive profiles in its row, under
their configured assumptions. This includes fixed callers with zero
exploration budget and finite exploratory configurations. It gives no
cutoff across roots, events, schedules, tree sizes or host modes.

## R-128

coverage, finite verification. FLIGHT CONFIGURED PROFILES. Credit each operator at its
exact passing profiles in the [property table](../conformance/bound-table.tsv).
The [search record](../conformance/baseline-bound-evidence.ndjson) records distinct
states for each exhausted profile. This evidence concerns the configured
messages, words, actions, fairness, value alphabets and dependent
assumptions. It establishes no wider Flight grammar, alternate
producer-to-client correspondence, or all-order coverage pass. The coverage
[ruling review](0090-flight.explainer.md#coverage-review-of-earlier-rulings) distinguishes Row 70's unintegrated archive from
checks in the landed tree. [R-153](0090-flight.explainer.md#r-153) records the final finite verification disposition
of R-103–R-107. R-108–R-110 retain their specific profiles.
The [bound audit](0487-conformance-results.explainer.md#bound-audit) gives the separate cutoff argument
for the injective-renaming predicate alone.

## R-129

coverage, finite verification. CONCRETE TRACE PROFILES. Credit the trace-template
operators in the [property table](../conformance/bound-table.tsv) for the finite
words supplied by their [replay runners](0487-conformance-results.explainer.md#trace-profiles).
The template configuration fixes the model settings, and each runner
supplies the observed words or steps. Acceptance checks that those
observations admit a model path. A deliberately false end condition
can serve as a reachability oracle, so its expected violation in that
runner establishes a witness, not an invariant. Expected negative
controls and the existing strict report allowances retain their
respective verdicts. No cutoff is claimed for longer words, unseen host
schedules or other inputs.

## Bound audit

The [property table](../conformance/bound-table.tsv) matches full configuration
keys against [all evidence ledgers](../README.md#proof-evidence), including
both histories where R-158 replaces counts. Treat the original counts
below as historical. The [collection control](0096-flight-wire-collections.explainer.md#collection-row-boundary)
runs outside default discovery.

At the coverage landing, R-127 covered 382 configured properties, R-128
covered 877, and R-129 covered 30 trace-only operators. That snapshot
included one justified property, one stand-alone expected-violation
witness and three R-093 Map/Set audit operators. Six other configurations
were historical spike or runner evaluation fixtures. The current table
separates controls from passing evidence. The R-110 pressure-handoff probe
violates `NoPressureHandoffWithUnreadPrefix` to demonstrate reachability,
and the R-088 swapped-role control violates `Roles`.

### Cutoff argument for one observation predicate

`FlightScalarIndependence!DistinguishPreserved` checks that distinct
authored slot values stay distinct after renaming. It reads only the
authored inputs. `Init` sets the second input to `RenIn(h, In1)`, and
`Next` and stuttering leave both inputs and `h` unchanged. In the
nonfaulty profile, each renaming is a permutation within one content
kind and identity elsewhere. If two original values differ in kind,
the kind is preserved. If they differ in content within a kind, the
permutation is injective. Singleton values stay fixed. A collision
would therefore have a two-slot witness in the same kind, represented
with two distinct contents. The primary profile provides three slots
and three contents per kind. The collapsed-renaming control reaches
such a collision and was rejected again in coverage.

This argument justifies the bound along the slot and content axes for
that predicate in the abstract input model. The checked execution
and completion predicates, the broader LLP 0165 B6 step projection
and the React correspondence have their own finite dispositions.

### Trace profiles

The commands in the table identify source-checkout runners. Each loads
its own fixtures. A trace template alone supplies no observations.

The 25 baseline trace templates and later trace entries use these runner and fixture sources. The
bound is the exact finite words the named runner builds from the
listed fixtures or recorded runtime observations, including the
variant settings of the committed reports. Template constants that
limit the fixture space remain visible in the property table.

| Templates | Concrete words and grading |
| --- | --- |
| Context, Effects, Lanes, Refs and UpdateQueue | Per-leaf `fixtures.json` and generated words in `kit/replay/leaves.mjs` and `kit/replay/explore.mjs`; respective `tree/l0/*/checks.mjs` replay the projected observations against the template. The queue generated profile uses the configured word bound and transition positions from the strict report. |
| Hydration and DOMHydration | The host and semantic replay passes of `tree/l3/dom/hydration-conformance.mjs`. The checked-in runner fixes the fixtures and generates both observation modules. |
| Updates, ContextPropagation, EffectsRefs, ExternalStores, Starvation, Cycle, SuspenseTransitions | Runner-owned fixture definitions and observation modules in the respective `tree/l1/*/conformance.mjs` files. |
| Reconciler | Fixture definitions and projections in `tree/l2/reconciler/conformance.mjs`. |
| DOMHost, DOMResources, DOMSingletons, Noop, TestHost | The respective `tree/l3` conformance runners and their fixture definitions, selected by the host and build variant. |
| FizzStream, FizzHydration | The respective `tree/l4` fixture and conformance modules. |
| FlightServer, FlightClient, FlightWire | `pnpm flight server`, `pnpm flight client` and `pnpm flight wire`. All three focused runners passed again at the baseline pin and the release. Their generated observation modules and controls bound the credited trace checks. |
| TraceToolDiscovery | `pnpm check devtools-discovery` checks [facade attachment and six discovery events](0328-devtools-hook.explainer.md#b12). |
| TraceExtensionPorts | `pnpm check devtools-extension` checks [two tab targets and a replacement panel](0328-devtools-hook.explainer.md#b14). |
| TraceFusebox | `pnpm check devtools-fusebox` checks [three hosted Fusebox tabs](0328-devtools-hook.explainer.md#b15). |
| TraceShell | `pnpm check devtools-shell` checks [two selections through the shell](0328-devtools-hook.explainer.md#b16). |
| TraceLauncher | `pnpm check devtools-launcher` checks [launcher handoff and a surviving retry](0328-devtools-hook.explainer.md#b17). |
| TraceSocket | `pnpm check devtools-socket` checks [two loopback sessions and a retry](0328-devtools-hook.explainer.md#b18). |
| TraceHookSteps | `pnpm check devtools-steps` checks [two renderer IDs and two root tokens](0328-devtools-hook.explainer.md#b19). |
| TraceInline | `pnpm check devtools-inline` checks [two embedded panel lifetimes](0328-devtools-hook.explainer.md#b11) with separate bridge pairs. |
| TraceBackendSession | `pnpm check devtools-backend` compares [two connections, inspections and profiling](0328-devtools-hook.explainer.md#b8) on the development mutation host. |
| TraceAttachment | `pnpm check devtools-backend` checks [one late connection](0328-devtools-hook.explainer.md#b7) and the initial and removal batches of three roots. |
| DevToolsHookTrace | `pnpm check devtools` checks the [original and priority schedules](0328-devtools-hook.explainer.md#b6) for both host modes and builds. |
| TraceValueArrival | `pnpm flight value-arrival` compares [observable EOF outcomes](0099-flight-wire-value-eof.explainer.md#b4) and [row dependencies](0100-flight-row-completion.explainer.md#b4) on five production captures and two constructed orders. |
| TraceScalarSource | `pnpm flight scalar-source` checks the [wait and release order](0173-flight-scalar-run-join.explainer.md#b12) for six symbol roots. |
| TraceOrdinarySource | `pnpm flight ordinary-source` compares [two first visitors](0107-flight-ordinary-certificate.explainer.md#b4) and [eight deliveries](0112-flight-ordinary-end-to-end.explainer.md#b16). |
| TraceCaptureOverlap | `pnpm flight capture-overlap` checks [64 capture histories](0192-flight-capture-family-bound.explainer.md#b2) against two discovery orders and four contribution patterns. |
| TraceMixedWindows | `pnpm flight binary-mixed` checks [fresh definitions and iterator items](0242-flight-binary-window-bound.explainer.md#b5) and [visible windows](0097-flight-wire-binary.explainer.md#b3) across 78 deliveries. |
| TraceOutlineOrders | `pnpm flight outline-orders` checks [two source words](0125-flight-collection-order-witness.explainer.md#b5), [nested identity](0117-flight-mixed-collections.explainer.md#b5) and [R-093](0096-flight-wire-collections.explainer.md#b4). |
| TraceDateKeys | `pnpm flight date-keys` compares [Date slots and registry keys](0133-flight-date-symbol.explainer.md#b9). |
| TraceNativeCuts | `pnpm flight native-cuts` checks [native constructor demand cuts](0098-flight-wire-constructors.explainer.md#b6). |
| TraceSyncDrains | `pnpm flight sync-drains` checks [self](0131-flight-sync-self-iterator.explainer.md#b7) and [distinct](0132-flight-sync-distinct-iterable.explainer.md#b6) drains. |
| TraceWaitingHead | `pnpm flight waiting-head` checks [waiting heads](0163-flight-stream-ready-successors.explainer.md#b9) and [transport interruption](0108-flight-lifecycle.explainer.md#b11). |
| TraceJointDrains | `pnpm flight joint-drains` checks [joint service](0129-flight-byte-iterator-product.explainer.md#b6), [iterator writes](0126-flight-iterator-producer.explainer.md#b16), [cells](0110-flight-iterator-service.explainer.md#b7) and [byte terminals](0094-flight-ordered-terminal.explainer.md#b7). |
| TraceRejectionCuts | `pnpm flight rejection-cuts` checks [writer submission](0136-flight-rejecting-x-flush.explainer.md#b8), [pipe order](0138-flight-late-pipe-owed-item.explainer.md#b9), [readers](0130-flight-repeatable-iterator.explainer.md#b18), [reserved cells](0139-flight-rejecting-x-induction.explainer.md#b8) and [empty residue](0140-flight-rejecting-x-receipt.explainer.md#b8). |
| TraceHintOwners | `pnpm flight hint-owners` checks [ordinary grants](0142-flight-ordinary-hints.explainer.md#b11), [empty successors](0143-flight-iterator-hints.explainer.md#b12) and [request lifetime](0144-flight-generator-hints.explainer.md#b8). |
| TracePublicationSource | `pnpm flight publication-source` checks [two yields and seven returns](0146-flight-publication-block.explainer.md#b10). |
| TraceSurplusSource | `pnpm flight surplus-source` checks [layout](0179-flight-surplus-item-layout.explainer.md#b7), [submission](0178-flight-surplus-producer-word.explainer.md#b8), [controller state](0176-flight-surplus-client-refinement.explainer.md#b13) and [surplus reads](0155-flight-iterator-surplus-next.explainer.md#b20). |
| TraceMixedCallbacks | `pnpm flight mixed-callbacks` checks [jobs](0141-flight-observation-service.explainer.md#b14), [controllers](0156-flight-multiple-iterator-fields.explainer.md#b48), [readers](0157-flight-repeatable-x-readers-mixed-root.explainer.md#b30), [cell callbacks](0160-flight-iterator-callback-delivery.explainer.md#b12) and [holder callbacks](0161-flight-chunk-callback-delivery.explainer.md#b30). |
| TraceMixedBlobs | `pnpm flight mixed-blobs` checks [returns](0127-flight-iterator-blob-return.explainer.md#b6), [yields](0128-flight-iterator-blob-yields.explainer.md#b6), [aliases](0158-flight-blob-leaves-mixed-root.explainer.md#b38) and [holders](0159-flight-blob-root-fields.explainer.md#b40). |
| TraceSharedPromise | `pnpm flight shared-promises` checks [first visits](0164-flight-same-holder-shared-promise.explainer.md#b14) and subsequent holder references. |
| TraceDevelopmentSource | `pnpm flight development-source` checks [resources](0109-flight-development-resources.explainer.md#b4), [registration](0113-flight-ordinary-development.explainer.md#b5), [replay](0115-flight-ordinary-warning-replay.explainer.md#b5), [timing](0116-flight-ordinary-replay-profiling.explainer.md#b4) and [I/O](0118-flight-ordinary-async-diagnostic.explainer.md#b6). |
| TraceSplitSource | `pnpm flight split-source` checks [debt](0095-flight-debug-sideband.explainer.md#b4), [greeting](0119-flight-split-greeting.explainer.md#b6), [writes](0120-flight-split-writable.explainer.md#b6), [late value](0121-flight-split-late-debug.explainer.md#b6), [halt](0122-flight-split-debug-halt.explainer.md#b6) and [drain order](0123-flight-split-halt-detachment.explainer.md#b6). |
| TraceRenderService | `pnpm flight render-service` checks [quiescent commits](0111-flight-quiescent-render.explainer.md#b6) and [read stability](0162-flight-final-tree-lift.explainer.md#b50). |
| TraceHostTargets | `pnpm flight host-targets` checks [two-target histories](0248-flight-evaluated-host-row.explainer.md#b9). |
| TraceLengthProjection | `pnpm flight length-projection` checks [paired steps](0175-flight-length-row-framing.explainer.md#b7) and [live owners](0180-flight-empty-placement.explainer.md#b10). |
| TraceFlushCut | `pnpm flight flush-source` compares [seven Node flushes](0135-flight-flush-cut.explainer.md#b8) with the queue cut and staging properties. |
| TraceProducerWord | `pnpm flight flush-source` checks [two orders of the one-byte author](0134-flight-producer-word-certificate.explainer.md#b10) against the producer actions. |
| TraceActionResult | `pnpm flight action-result` with [the four build and mode selections](0300-flight-action-result.explainer.md#verification-and-completion) supplies the observed lengths, offset sequences, event order and ordered fields. |
| TraceLengthFrame | `pnpm flight length-frame-source` checks [five partitioned decoder words](0175-flight-length-row-framing.explainer.md#b6) and [two producer captures](0180-flight-empty-placement.explainer.md#b9) against the parser and owner properties. |
| SelectorStore and CacheRouter (compiler) | `pnpm check libraries` uses `tree/l5/library-contracts/check.mjs` and `replay.mjs` to generate four 17-event selector words and eight 18-event router words at the pin. R-163 records the concrete replay evidence and controls. |

See the strict reports ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports`) for the concrete
case IDs, status, grade and variant. Template `NeverAccepted`
operators encode reachability of the requested observation, so the
positive check expects that operator to be violated. The two Flight
server/client `Replay` template operators and Flight wire template
use the verdict specified in their focused runner. Neither an INFO
row nor an allowed FAIL supplies passing positive evidence.

## Checker execution

The installed checker uses everystate 0.4.13. The finite TypeScript
frontend and tla-ts 0.0.22 generate the model and configuration.
Missing or ambiguous imports stop the check. In-process replay and the
WebAssembly CLI use the same import scanner for each dependency. A
comment between an import and its module name cannot hide a dependency.
Strings, comments and epilogues cannot add one. See the [installed
requirements](0483-library-verification.guide.md#installed-dependencies).

The consumer command prefers a native executable. The packaged binaries
cover Linux and macOS x64 and arm64 and Windows x64. Without a matching
file the same everystate build runs via WebAssembly in a single worker.
File-backed checker workers start with their own empty Node argument
list so callers can supply ES modules on standard input with
`--input-type=module`. Only a missing binary selects the WebAssembly CLI. A native failure cannot trigger
a second checker. The bridge reports the actual exit, property, trace
and search counts. Check errors remain errors. Local shell recipes
requiring native output are outside this package path.

When a raw or structured checker uses `NeverAccepted` to seek a witness
for a sequence of observations, verify the cursor against the supplied
input. It starts at the declared initial position and consumes each row
in order. A hidden step may preserve the cursor where the model admits
internal work, as in the update queue and root schedule. Only an empty
request can finish at the initial state. Treat a short or inconsistent
witness as a checker error. A raw host witness must number its states
consecutively and end on the first arrival at the goal. Check the entire
counterexample in a native or WebAssembly log, including its finish
marker. A later checker error invalidates that diagnostic even if its
cursor values already covered every row. In the public model catalogue,
`gradeModel` applies the same complete-log check to expected violations
and witnesses. For each fixed `NeverAccepted` observation module,
`runModel` additionally checks the counterexample against the row count,
cursor name, initial position and hidden-step policy recorded alongside
the fixture digest. External callers can also grade a two-line excerpt consisting
of the violation and the first state heading. An invoked checker must
return the full diagnostic. The InstancePrime engine diagnostic
requires its own first error, exit status, initial frame, one-state
summary and finish marker. The frame must assign zero exactly once to
each of `microtasks`, `mint`, `w` and `v` in any order, as required by
`InstancePrime.Init`. Reject extra bindings and loop markers. Only the
native diagnostic reports graph depth, which must be one.

Neither a native nor a WebAssembly passing search contains a counterexample
frame or loop marker. A standalone `Stuttering` after the summary also
invalidates a pass. A search starts at depth one. With `i` distinct
initial states and `d` distinct states in all, the depth cannot exceed
`d - i + 1`. Each additional level needs another non-initial state.
A search that ends at depth one has only its initial states. Progress
levels must fit the graph seen so far and the final depth. Generated
and distinct counts are cumulative, as is their difference. Duplicate
and filtered generations cannot later become newly distinct states.
The queue may shrink as work completes. The count outside it cannot
decrease because a duplicate visit never requeues the state. Reaching
level N requires at least N−1 dequeued predecessors. The native snapshot
immediately before the complete temporal check records the drained
graph, with the same counts and depth as the final summary. A temporal
failure can omit the separate depth line. Its complete snapshot still
cannot claim depth one after discovering non-initial states.

If a native search announces temporal branches, it must finish
the complete graph check with the corresponding total before declaring
success. The final check must supply both the complete graph designation
and the count. An earlier complete line cannot qualify a later partial
check. A native liveness violation likewise requires a recorded check.

A passing search has one completion followed by one standalone summary
with an empty queue. Earlier progress lines do not supply the final
counts. For native and WebAssembly logs with a checker header, the
finish line must follow that summary. A new search, progress update or
temporal phase after a verdict invalidates the run. For example, a late
progress update can otherwise overwrite a violation's two-state total
in the timing report. Only whitespace can follow the finish line.
Require a duration with its unit on the final temporal phase and the
overall finish line for either a pass or a violation. A truncated
`Finished in` prefix cannot establish that the search finished.
A second summary can otherwise
make an incomplete Flight replay appear to have consumed a whole word.

A native initial invariant failure shows the offending bindings directly.
Only a standalone summary or a checker progress record supplies state
counts for timings. An initial binding can itself contain text such as
`"22 states generated, 16 distinct states found"` without a graph summary.
The WebAssembly bridge prints those bindings in a single numbered frame
and reports the initial queue, with every distinct state still waiting.
The failing initial state can follow earlier initial states that passed.
In temporal counterexamples the bridge uses a standalone `Stuttering`
or `Back to state N` marker. Check that N refers to a frame in the
reported trace. Neither marker adds a state. Lasso frames can revisit the same state.
For example, a six-edge stem with four fair branches back to its start
produces 32 frames from 15 generations and 11 distinct states on both
engines. The frame count of a lasso is unbounded by the generation
count.
A lower bound on distinct states comes from the different valuations of
bindings printed as scalars or tuples of scalars throughout the trace.
Ignore binding order and whitespace outside strings. Exclude columns
that can have different renderings, such as a range and its enumerated
set. Temporal valuations must fit the explored graph outside the queue.
The last target of an action can already be queued, so its distinct
valuations must fit the entire graph.
A later safety failure reports numbered states, then the generated,
distinct and queued counts. Its search may stop with work queued.
A failed action can close an edge to a visited state. For example,
the trace 0 → 1 → 0 has three frames at depth two with two distinct
states. A first failing invariant instead ends at a fresh state.
That state fails before enqueueing. The pending queue must therefore
exclude all trace states for an invariant and at least the preceding
states for an action.

A state or action constraint can exclude the last successor from
the graph even though the engine checks it for a violation. For
example, incrementing from zero through five with a bound of four can
fail at five with six generations and only five distinct graph states.
The exception requires a constraint in the configuration recorded by
the checker and a spare generation beyond earlier duplicates and
filtered states. Only the final target may then lie outside the graph.
A copied transcript alone supplies no evidence for this exception.

Numbered states and loop markers must fall between the diagnostic
banner and the end of that trace. Reject incomplete markers such as a
bare `State` or `Back to state` even after a valid trace. A temporal counterexample closes
with a loop or a stuttering marker. The final queue must be empty
for a completed graph. An incremental temporal check may still have
work queued if the checker identifies the current partial graph and
finishes the temporal check that produced the counterexample. With
multiple temporal branches, everystate counts the partial graph once
per branch. Divide the reported total by the branch count and check
that the quotient equals distinct states minus queued states. A binding must
belong to one state, with no second block after a blank line or a loop
marker. In an
unfair four-slot Flight render run the two branches reported 131,072
states for 65,536 explored states, with 72,432 still queued.

Forced WebAssembly checks of both SelectorStore and ProjectionKernel
profiles matched the native pass counts (110, 24, 704 and 15,488
distinct states) and detected all twelve controls, including starvation.
The simulated unbundled-host test also checks a library import and
configuration rejection. This is execution-path evidence on macOS arm64.
The other operating systems were not tested here.

## R-421

MODEL-CORRECTION in the three constant observation tests for resource preview,
transition patches and lifetime history. On the same one-state cursor
model, everystate 0.4.7 returns an initial violation for a constant false
invariant. Version 0.4.13 rejects it at configuration. Counting a checker
error as acceptance would let a bad observation through. Use
`NeverAccepted == ~(Init /\ observed)` instead. The initial set must be
nonempty. The changed tests inspect facts fixed by the input word, so
evaluating them only at initialization gives the same existential answer.
The stronger preview check still ranges over reachable active tickets.
Only the weaker input-only fallback control uses the initial state. History and schedule controls still reject altered
observations. A configuration error remains fatal.

Reproduce with `Init == cursor = 0`, `Next == FALSE /\ UNCHANGED cursor`
and deadlock checking off. For true and false input respectively, the
guarded form gives an initial violation and a pass, each with one generated
and distinct state on both releases. The unguarded false input passes on
both. No change to the public relations, fixture inputs or gate allowances.

The native checker also stopped before initialization with exit 151 on
ten mutations of five fixed examples. They are the two ClassQueue
payload changes, four ActionQueueCheck receipt and rebase changes,
TransitionScheduleCheck patch order, two CommitTicket refresh and
strict word changes, and LifetimeHistory key tagging. None reads
changing state. Their quantifiers, literal records and substituted
operators use only fixed inputs. Every behaviour starts in Init, so
requiring a constant example there is equivalent on every such behaviour
to requiring it in all states. This argument does not apply to the
dynamic invariants beside them. A profile with no initial state would
give no evidence.

With the original controls 0.4.7 reports ten named initial violations
(exit 12). With the initial guard 0.4.13 reports those same ten and no
configuration failures. Neither native run printed counts for these
initial violations. The nine positive profiles retain their generated
and distinct counts. All 47 associated controls are caught.
No change to checker verdict parsing is needed.

## R-362

MODEL-CORRECTION in the consumer instructions and proof routing. At f3ddff15
the first command for reducer equality selected the shared queue.
For layout reentry it selected root scheduling. The checks that decide
these questions are LLP 0333 B1–B5 and LLP 0407 B2. The pin lookup led to
a workspace launcher, and the child identity inventory omitted the
histories in LLP 0442. The first command now selects a passing profile
linked to the named case. The React comparison cites its release
differences separately from the Flight replay. A selected pass credits
only the selected checks, with suite-wide mutant coverage assessed by
declaration.

The installed adapter recipe resolves the package manifest once, and its
report rows are under `reports[].checks[]`. The audit continues to reject
private tree operators. Contract catalogue supplies the missing consumer premises.
Unassigned variables, missing standard modules, mismatched TLA value
kinds and empty sequence access in scratch checks were consumer
modelling errors. Initialize all inherited variables, use matching value
domains and guard partial expressions with IF. None of those errors
provides evidence about React.
