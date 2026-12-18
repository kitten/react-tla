# Conformance and verification

**Type:** Explainer
**Status:** Active
**Systems:** Kit, harness and model checker
**Date:** 2026-12-01

## Intent and status

Check real traces against the set of allowed model behaviours. The setup kit
checks the handshake, empty root and observation paths.

## Behaviour

### B1: the kit controls adapter steps

Prose-only. The protocol uses one JSON object per line. The kit sends
`hello` with protocol 1 and receives `ready` with build identity and
host mode. It sends `mount` for the `empty` fixture and receives
`mounted`, then sends `flush` to drain host microtasks and the mock
scheduler and receives `idle`. The event stream travels separately via 2g
and every trace event has a monotonically increasing sequence number from
zero. The kit owns nondeterministic inputs as the protocol expands.
Generated words include the transition-counter position when they can
allocate a deferred class. See @ref LLP 0010#b5.

### B2: observe each build at its chosen boundary

Prose-only. Check the pinned main development and production builds
grey-box, using scheduling-profiler markers where compiled in, probes by
function name for gaps and production, and the DevTools hook for root fields
at commit. Probe transforms fail on required functions missing, ambiguous
function names or missing required parameters. Main build patches beyond
the flag patch are a last resort. Check exact published release bundles
black-box using only host-visible observations. Development is the default
and StrictMode checks apply to development builds only. Derive instrumented
bundles, raw traces and per-case modules per run. Generate trace record
definitions from the 2g event schema.

### B3: the gate enforces the strict report

Prose-only. The gate runs the kit with `--strict` and reads the resulting report.
Every failing check needs an allow-list entry with its ID, a reason, and a
citation to a recorded ruling or decided question. The report retains
allowed failures for review. A fixture may report SKIP only when its
declared prerequisite is missing on that build. The gate permits this
for the release root-schedule gesture fixtures and checks the missing
gesture entry in the selected mode. The skip row includes the capability
and reason. A skip cannot consume an allow-list entry. A full run reports malformed
fixture exception IDs even if no check used them. A fixture exception ID
names the leaf, fixture, build source, build mode, and host mode. A
fixture allowance with a specific finding requires both that finding
and its cited ruling on the failure row. A generated update-queue
allowance instead names its ruling and lists the exact minimized words
and counter positions for each build and host variant it covers.
The [Q64](0003-sources-and-rulings.explainer.md#q64), [Q65](0003-sources-and-rulings.explainer.md#q65), R-093 and R-096 Flight failure rows each need to appear
exactly once, in the unique main production grey-box report for a React
commit audited for that finding. These rows record source-backed
counterexamples as listed under [R-156](0090-flight.explainer.md#r-156).

Under [Q117](0003-sources-and-rulings.explainer.md#q117), the gate summary
and any final or round report citing the gate list each allowed failure
class with its ruling or decision, witness count per source, mode and host,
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

[Decisions](0003-sources-and-rulings.explainer.md#decisions) Q1–Q2d, Q12–Q15 and Q25.
`Source scripts/jest/setupHostConfigs.js:250@f732f2ad70f3` substitutes the
mock scheduler. `Source packages/shared/ReactFeatureFlags.js:251@f732f2ad70f3`
defines the profiler build condition.
`Source packages/react-reconciler/src/ReactFiberDevToolsHook.js:111@f732f2ad70f3`
reports committed roots.

## Invariants

The empty-root smoke check ensures one empty host commit and verifies the
build-specific observation stream. Model invariants apply with later slices.

## Model

Keep generated tla-ts modules and configs beside their source in the tree.
Run `pnpm check` on configured modules. Model checking uses the pinned
everystate 0.4.7 by default. Set `REACT_TLA_ENGINE=legacy` to run the
former model checker instead. The TypeScript model compiler uses the
`tla-ts-legacy` dependency pinned to tla-ts 0.0.10 to preserve the generated
model text.
Use `TLA_CHECKER`, for example
`java -cp /path/to/tla2tools.jar tlc2.TLC`, to substitute TLC.
For a module imported from another tree directory, the check passes that
directory of the checked copy as a TLC library. It fails when an import
is unresolved or names distinct files.
Each model property stated from an LLP rule needs a plausible named mutant
that the property catches on its own. The backwards invariant catalogue
is exempt. Mutate checked model copies in a temporary directory. Generate
mutated React builds from the pin on demand for the kit's self-test.

## Rulings

@ref LLP 0003#rulings defines the process.

## Verification and completion

@ref LLP 0001#verify exercises the kit against both build sources and both
host modes. Each later slice commits reproducible reports per graded build.
The default strict gate runs every build and host mode, rejects unused
exceptions and checks the live result against the committed reports.
The four mode and host pairs run at the same time, each in its own
worker with its own trace checker. Inside one configuration the
batches are split across four more workers, on the same batch
boundaries: each batch is still a fresh adapter, and a case seeks to
its own counter position, so the split does not change a publication. The generator's words and
positions are unchanged. A release configuration is compared with the
pinned main run of the same mode and host.

Run the full gate and commands expected to take more than about two
minutes in the background. Log output to a file and check it every few
minutes while continuing work. Between full gates, `--per-change` uses
[the changed-path selectors](../kit/reporting/changed.mjs) to choose changed leaves
and their affected neighbours. It compares only the checks it regenerates.
A clean checkout gives an empty selection.
The full strict gate still runs in the background after the changes
and before the result is reported. When a gate, a generator, a build,
or a self-test gets slow, profile it and speed it up before waiting on
it again: reuse a process, cache a React build, run configurations and
workers together, or batch. A speed-up has to preserve the results.
Do not lower a bound, an alphabet, or the transition positions, and do
not drop a configuration. Equivalent replays may be deduplicated only
when that is shown to be sound.

`pnpm check` runs the model checker with four workers inside each module
and four modules at once. Q48 is decided: each public contract takes its bounds
as configuration values. Exploration caps must live in the checking
wrapper when they are not part of the imported promise. A Q48 alternate
profile pairs the alternate bound with a mutant that hard-codes the
primary bound. A state count records the explored search.

`pnpm check gate --write-reports` runs the full strict replay and writes
reports only if there are no unexpected failures or unused exceptions.
It does not measure drift against the files it writes. After committing
them, `pnpm check gate` reruns the same gate without writes and measures
drift against the existing reports. The gate reports unexpected, unused,
and drift separately, and prints queue totals per configuration.
`--per-change` never writes reports.

<!-- Ruling records -->

## R-127

Plan 12, Q69. RECONCILER, RENDERER AND FIZZ CONFIGURED PROFILES.
The [bound audit](0004-conformance-and-verification.explainer.md#bound-audit) and
[property table](../conformance/bound-table.tsv) give the exact configurations
and [Everystate 0.4.7 search counts](../conformance/baseline-bound-evidence.ndjson).
Credit each listed operator for the positive profiles in its row, under
their configured assumptions. This includes fixed callers with zero
exploration budget and finite exploratory configurations. It gives no
cutoff across roots, events, schedules, tree sizes or host modes.

## R-128

Plan 12, Q69. FLIGHT CONFIGURED PROFILES. Credit each operator at its
exact passing profiles in the [property table](../conformance/bound-table.tsv).
The [search record](../conformance/baseline-bound-evidence.ndjson) records distinct
states for each exhausted profile. This evidence concerns the configured
messages, words, actions, fairness, value alphabets and dependent
assumptions. It establishes no wider Flight grammar, alternate
producer-to-client correspondence, or Q62 pass. The Plan 12
[ruling review](0090-flight.explainer.md#plan-12-review-of-earlier-rulings) distinguishes Row 70's unintegrated archive from
checks in the landed tree. [R-153](0090-flight.explainer.md#r-153) records the final Q69 disposition
of R-103–R-107. R-108–R-110 retain their specific profiles.
The [bound audit](0004-conformance-and-verification.explainer.md#bound-audit) gives the separate Q60 argument
for the injective-renaming predicate alone.

## R-129

Plan 12, Q69. CONCRETE TRACE PROFILES. Credit the trace-template
operators in the [property table](../conformance/bound-table.tsv) for the finite
words supplied by their [replay runners](0004-conformance-and-verification.explainer.md#trace-profiles).
The template configuration fixes the model settings, and each runner
supplies the observed words or steps. Acceptance checks that those
observations admit a model path. A deliberately false end condition
can serve as a reachability oracle, so its expected violation in that
runner establishes a witness, not an invariant. Expected negative
controls and the existing strict report allowances retain their
respective verdicts. No cutoff is claimed for longer words, unseen host
schedules or other inputs.

## Bound audit

Regenerate the [property table](../conformance/bound-table.tsv)
with `node scripts/reference/bound-inventory.mjs --table`. Match full configuration
keys against [all seven runs](../README.md#proof-evidence), including
both histories where R-158 replaces counts. Treat the original counts
below as historical. The [collection control](0096-flight-wire-collections.explainer.md#collection-row-boundary)
runs outside default discovery.

At the Plan 12 landing, R-127 covered 382 configured properties, R-128
covered 877, and R-129 covered 30 trace-only operators. That snapshot
included one Q60-justified property, one stand-alone expected-violation
witness and three R-093 Map/Set audit operators. Six other configurations
were historical spike or runner evaluation fixtures. The current table
separates controls from passing evidence. The R-110 pressure-handoff probe
violates `NoPressureHandoffWithUnreadPrefix` to demonstrate reachability,
and the R-088 swapped-role control violates `Roles`.

### Q60 argument for one observation predicate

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
such a collision and was rejected again in Plan 12.

This argument justifies the bound along the slot and content axes for
that predicate in the abstract input model. The checked execution
and completion predicates, the broader LLP 0165 B6 step projection
and the React correspondence have their own finite dispositions.

### Trace profiles

Use the [focused replay suites](0001-project-setup.guide.md#replay-devtools-and-flight-traces)
for the DevTools and Flight trace launchers below. Each launcher
loads its own fixtures. A trace template alone supplies no observations.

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
| SelectorStore and CacheRouter (Plan 16) | `pnpm check libraries` uses `tree/l5/library-contracts/check.mjs` and `replay.mjs` to generate four 17-event selector words and eight 18-event router words at the pin. R-163 records the concrete replay evidence and controls. |

See the [strict reports](../conformance/reports) for the concrete
case IDs, status, grade and variant. Template `NeverAccepted`
operators encode reachability of the requested observation, so the
positive check expects that operator to be violated. The two Flight
server/client `Replay` template operators and Flight wire template
use the verdict specified in their focused runner. Neither an INFO
row nor an allowed FAIL supplies passing positive evidence.

## Checker comparison

The upstream publishing run concerned the checkers. At `8a1611d` the
same-profile comparison measured the following exits, counts and
capped runs. Times are observations. An unfinished run supplies no pass.

| Case | Engine | Exit | Verdict | Generated / distinct | Depth | Wall |
| --- | --- | --- | --- | --- | --- | --- |
| split-terminal-first (safety control) | tla-ts 0.0.10 | 12 | TerminalLast violated | 56,458 / 16,426 | 38 | 0.7 s |
| | tla-ts 0.0.20 | 12 | TerminalLast violated | 56,458 / 16,426 | 38 | 0.7 s |
| | everystate | 12 | TerminalLast violated | 56,458 / 16,426 | 38 | 0.1 s |
| split-fair-low (liveness control) | tla-ts 0.0.10 | 13 | QSMFair violated | 9,059 / 3,504 | 44 | 114 s |
| | tla-ts 0.0.20 | 13 | QSMFair violated | 9,059 / 3,504 | 44 | 123 s |
| | everystate | 13 | QSMFair violated | 9,059 / 3,504 | 44 (Progress line only) | 41 s |
| split-service | tla-ts 0.0.10 | 0 | pass | 62,059 / 18,180 | 48 | 544 s |
| | tla-ts 0.0.20 | killed | — | 4,435 distinct at 180 s | — | >180 s |
| | everystate | 0 | pass | 62,059 / 18,180 | 48 | 217 s |
| split-fair | tla-ts 0.0.10 | killed | — | 6,092 distinct at 180 s | — | >180 s (sealed 733 s) |
| | tla-ts 0.0.20 | killed | — | 3,332 distinct at 180 s | — | >180 s |
| | everystate | 0 | pass | 62,059 / 18,180 | 48 | 384 s |
| two-records | tla-ts 0.0.10 | killed | — | 10,468 distinct at 180 s | — | >180 s (sealed 621 s) |
| | tla-ts 0.0.20 | killed | — | 8,393 distinct at 180 s | — | >180 s |
| | everystate | killed | — | 8,213 distinct at 180 s | — | >180 s |
| demand-fair | tla-ts 0.0.10 | killed | — | 2,289 distinct at 180 s | — | >180 s |
| | tla-ts 0.0.20 | killed | — | 684 distinct at 180 s | — | >180 s |
| | everystate | killed | — | 4,136 distinct at 180 s | — | >180 s |

### Shell parity reconciliation

Use the recount for the historical suite. At an early violation,
compare the named failure separately from the queue and the exhausted
graph without properties. The initially unfinished cases are separate
from the subsequent focused reruns.

| Shell suite or case | Legacy | Everystate |
| --- | ---: | ---: |
| resplit | 302 s | 74 s |
| flush-cut | 136 s | 14 s |
| return-split | 335 s | 453 s |
| yield-return | 223 s | 254 s |
| fair-adjacent | 33 s | 327 s |
| demand-four | 110 s | 316 s |
| demand-four-done | 139 s | 393 s |
| split-fair | 198 s | 423 s |

| Group | Suites | Lane breakdown | Recount | Exact | Count only | Unfinished |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Java-family | 22 | 205 | 210 | 210 | 0 | 0 |
| Small tla-ts, return-split, yield-return | 16 | 287 | 328 | 325 | 3 | 0 |
| yield-induction | 1 | 114 | 114 | 101 | 4 | 9 |
| record-return (both sections, deep cases) | 1 | 164 | 164 | 160 | 3 | 1 |
| Total | 40 | 770 | 816 | 796 | 10 | 10 |

| Case | Property | Legacy at violation (queue) | everystate at violation (queue) | Graph without properties |
| --- | --- | --- | --- | --- |
| flush-cut `premise-syncdrain` | EventuallyClosed | 188,936 / 110,747 (17,263) | 134,140 / 79,897 (14,361) | 1,154,442 / 689,683 |
| yield-return `fair-no-demand` | RTerminates | 9,548 / 3,713 (188) | 10,824 / 4,241 (0) | 10,824 / 4,241 |
| yield-return `fair-no-service` | RTerminates | 10,150 / 3,947 (132) | 10,824 / 4,241 (0) | 10,824 / 4,241 |
| yield-induction `fair-unfair` | YieldFair | 1,110 / 672 (140) | 9,446 / 4,248 (0) | 9,446 / 4,248 |
| yield-induction `drained-unfair` | YDrained | 4,618 / 2,320 (297) | 9,446 / 4,248 (0) | 9,446 / 4,248 |
| yield-induction `demand-no-service` | DCompletes | 5,392 / 2,284 (512) | 51,078 / 18,376 (0) | 51,078 / 18,376 |
| yield-induction `demand-no-service-done` | DTerminates | 5,421 / 2,297 (515) | 51,078 / 18,376 (0) | 51,078 / 18,376 |
| record-return `fair-no-service` | QMTerminates | 8,811 / 3,448 (334) | 14,896 / 5,744 (0) | 14,896 / 5,744 |
| record-return `split-ctl-SHandlerSpec` | QSMTerminates | 51,393 / 15,016 (883) | 62,059 / 18,180 (0) | 62,059 / 18,180 |
| record-return `text-fair-no-service` | QMTerminates | 8,931 / 3,488 (332) | 14,896 / 5,744 (0) | 14,896 / 5,744 |

| Case | Legacy | everystate | Graph without properties | Ruling |
| --- | --- | --- | --- | --- |
| yield-induction `fair-main` | pass, 9,446 / 4,248, 63 s | no verdict at 170 s and 400 s; search done at 9,446 / 4,248 | — | everystate verdict missing |
| yield-induction `fair-three` | pass, 13,476 / 5,980, 140 s | no verdict at 170 s and 400 s; search done at 13,476 / 5,980 | — | everystate verdict missing |
| yield-induction `unread-done` | YieldFair, exit 13, 9,426 / 4,235, 73 s | no verdict at 170 s and 400 s; in the temporal check at 4,235 distinct | — | everystate verdict missing |
| yield-induction `demand-fair-short` | pass, 26,456 / 9,860, 137 s | no verdict at 170 s and 400 s; search done at 26,456 / 9,860 | — | everystate verdict missing |
| yield-induction `demand-short-fair` | DDemandFair, exit 13, 26,456 / 9,860, 161 s | no verdict at 170 s and 400 s; in the temporal check at 9,860 distinct | — | everystate verdict missing |
| yield-induction `demand-fair` | no verdict at 170 s; 4,762 distinct, 799 queued | no verdict at 170 s; 7,583 distinct, 928 queued | 51,078 / 18,376 both | no verdict on either engine |
| yield-induction `demand-fair-items` | no verdict at 170 s; 5,954 distinct, 763 queued | no verdict at 170 s; search done at 38,583 / 14,042 | 38,583 / 14,042 both | no verdict on either engine |
| yield-induction `demand-items-donefair` | no verdict at 170 s; 9,670 distinct, 752 queued | no verdict at 170 s; in the temporal check at 14,042 distinct | 38,583 / 14,042 both | no verdict on either engine |
| yield-induction `demand-four-fair` | no verdict at 170 s; 2,371 distinct, 364 queued | no verdict at 170 s; 5,411 distinct, 554 queued | 26,258 / 10,319 both | no verdict on either engine |
| record-return `split-refines-two` | no verdict in two capped runs; at the solo 590 s cap 123,365 distinct, 7,442 queued | no verdict in two capped runs; at the solo 590 s cap 59,812 distinct, 7,340 queued | 660,324 / 170,040 both, invariants kept (legacy 99 s, everystate 2 s) | no verdict on either engine |

### Engine controls

At `978d4bc` the JavaScript lane compared 1,244 checks.

| Result | Models | Mutants |
| --- | ---: | ---: |
| Exact verdict, exit status, error line and counts | 269 | 858 |
| Matching result, missing depth line on liveness failure | 0 | 39 |
| Matching verdict, different counts at early violation | 0 | 14 |
| Everystate parse failure | 5 | 57 |
| Neither engine finished under the probe caps | 0 | 2 |

The adapter lane compared 1,209 checks for seven leaves, 24,157
update-queue exploration checks and 311 leaf-mutant checks. It reports
matching verdicts, violated invariants, and generated and distinct
counts. The scheduler counterexample map also matched. Shared-host
times on everystate vs legacy were 37 s vs 108 s for update-queue
exploration, 13 s vs 33 s for self-test, and 35 s vs 39 s for leaf
mutants. The focused Vitest run passed 77 tests across nine files.

The [INSTANCE control](../conformance/runner-evaluation-everystate/InstancePrime.tla)
uses its sibling config and InstanceInner. Compare the qualified variable
tuple with the unchanged frame defined inside the instance.

| Engine | `UNCHANGED <<C!vars, Window>>` | `C!Stay /\ UNCHANGED Window` |
| --- | --- | --- |
| everystate 0.4.7 | exit 75, `microtasks` undefined | 3 / 3 states, pass |
| Java TLC 2026.11.28 (rev 40a7882) | exit 75, same message | 3 / 3 states, pass |
| tla-ts 0.0.10 | 3 / 3 states, pass | 3 / 3 states, pass |
| tla-ts 0.0.20 | 3 / 3 states, pass | 3 / 3 states, pass |

The audited workaround moves the unchanged frame into the
instanced contract as `Stay`. HostSchedule uses `C!Stay`
with its own unchanged variables, preserving both tuples and
the terminal stutter. The full root-schedule runs passed all
47 tests on both engines, and 1,631 replay calls matched on
verdict, invariant, counts, queue size and depth. The audit
independently matched the rewritten live stutter actions and
the minimal reproduction across everystate, both tla-ts
versions and Java TLC. The old failing forms remain historical
evidence. The targeted HostSchedule legacy exception is removed.
The general `REACT_TLA_ENGINE=legacy` comparison flag remains.

### Focused parity at 86eaf0c

The early caps above are historical. The live model and script files
for these comparisons are unchanged from `fc2edea`. The table uses the
exact profiles from [yield-induction](../scripts/flight/iterators/yield-induction.sh)
and [record-return](../scripts/flight/iterators/record-return.sh), with
unlisted constants and deadlock settings inherited from their base
configs. Three current everystate profiles were rerun and agree in
verdict and generated/distinct counts with older legacy results, not
a same-revision legacy rerun. The other seven carry forward prior
focused parity evidence. A named violation has exit 13, and a pass has
exit 0.

| Case | Live spec and profile | Live checks | Matched outcome and counts | Everystate wall |
| --- | --- | --- | --- | ---: |
| `fair-main` | `BlocksFairSpec`, tree | `YieldFair YDrained` | pass, 9,446 / 4,248 | 5.9 s |
| `fair-three` | `BlocksFairSpec`, `three` | `YieldFair YDrained` | pass, 13,476 / 5,980 | 10.6 s |
| `unread-done` | `BlocksFairSpec`, tree with done-row read blocked | `YieldRefines YieldFair` | YieldFair, 9,426 / 4,235 | 11.4 s |
| `demand-fair-short` | `DFairSpec`, demand with `Want = 2` | `DDrained DProducerFair` | pass, 26,456 / 9,860 | 9.2 s |
| `demand-short-fair` | same short profile | `DDemandFair` | DDemandFair, 26,456 / 9,860 | 8.9 s |
| `demand-fair` | `DFairSpec`, demand with `Want = 4` | `DCompletes DDrained DTerminates DDoneFair` | pass, 51,078 / 18,376 | 17.1 s |
| `demand-fair-items` | `DFairSpec`, demand with `Want = 3` | `DCompletes DDemandFair DDrained DProducerFair` | pass, 38,583 / 14,042 | 26.0 s |
| `demand-items-donefair` | same item profile | `DDoneFair` | DDoneFair, 38,583 / 14,042 | 12.8 s |
| `demand-four-fair` | `DFairSpec`, `fourl` (four items, no hints, accepting), `Want = 5` | `DCompletes DDemandFair DDrained DProducerFair DTerminates DDoneFair` | pass, 26,258 / 10,319 | 33 s |
| `split-refines-two` | `CacheSpec`, split `two` | `CacheRefines` and the five `Cache*` invariants | pass, 660,324 / 170,040 | 53.5 s |

The unchanged yield-induction script schedules 115 cases including
34 mutants. It expects 35 passes, 56 invariant violations, 7 action
property violations and 17 temporal property violations. The
implementation reported a 463.8 s suite run, but no retained log was
available to the audit, which did not rerun that suite. Whole-script
throughput remains a separate measurement from the ten-case
reconciliation.

The original benchmark and intermediate optimization runs are preserved
at `60478f12:docs/support/runner-evaluation-everystate.md` (method 44–62,
individual caps and corrections 223–313, runner results 350–517,
quiescence and cache comparisons 532–600).

## R-362

MODEL-ERROR in the consumer instructions and proof routing. At f3ddff15
the first command for reducer equality selected the shared queue.
For layout reentry it selected root scheduling. The checks that decide
these questions are LLP 0333 B1–B5 and LLP 0407 B2. The pin lookup led to
a workspace launcher, and the child identity inventory omitted the
histories in LLP 0442. The first command now selects a passing profile
linked to the named case. The React comparison cites its release
differences separately from the Flight replay. A selected pass credits
only the selected checks, with suite-wide mutant coverage assessed by
declaration.

A pack run in the checkout changed two tracked files before restoration.
Q106 applies to the staged manifest alone. The archive helper supplies
the working directory for each write and rejects checkout stamps. The
installed adapter recipe resolves the package manifest once, and its
report rows are under `reports[].checks[]`. The audit continues to reject
private tree operators. Q107 supplies the missing consumer premises.
Unassigned variables, missing standard modules, mismatched TLA value
kinds and empty sequence access in scratch checks were consumer
MODEL-ERRORs. Initialize all inherited variables, use matching value
domains and guard partial expressions with IF. None of those errors
provides evidence about React.
