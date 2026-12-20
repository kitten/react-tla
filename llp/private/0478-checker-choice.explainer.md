# Choosing a checker for the React corpus

**Type:** Explainer
**Status:** Active
**Systems:** Model generation, checking and trace replay

## Checker comparison

The workspace uses everystate 0.4.13 as its sole checker and tla-ts 0.0.22
for generation. The policy excludes the Java checker path. The comparison
against fe71933c predates the migration. The workspace retains React at
bd1b10d8245dafb4aa78bd459ea546464fd0faa0 and release 19.3.1.

| One worker, sums of elapsed seconds | Cases | everystate | tla-ts | Agreement |
|---|---:|---:|---:|---|
| Completed by both, below 10,000 states | 111 | 42.596 | 88.246 | 111 |
| Completed by both, larger | 23 | 519.133 | 480.618 | 23 |
| All completed by both | 134 | 561.729 | 568.864 | 134 |
| All starts, including censored time | 139 | 1161.750 | 941.512 | 5 inconclusive |
| In-process queue trace replay | 328 | 4.565 | 9.452 | 328 |
| Same traces, explicit set limit | 328 | 4.565 | 8.713 | 328 |

The large-profile result favours tla-ts, including three completions that
match archived counts where everystate reached the screening limit. Two
more profiles exceeded the limit on both. The censored sum cannot measure
time to completion. The switching criterion requires positive evidence of
parity and comparable speed. The small cases and repeated trace checks are
material workloads in this repository. Even the faster safe configuration
takes 91% longer on replay. The default compiler also crashes in six cases.

## Method and failure analysis

On macOS arm64, Node 24.22.3, stage each module and its local dependency
closure by basename alongside run.cfg. Start one fresh native everystate
process and one tla-ts CLI process per input, each with
`-workers 1 -config run.cfg MODULE.tla`. Compare final verdict and final
distinct count. Ignore progress lines. Five pairs could run concurrently,
with a separate group of four supplemental cases. The 120 s screen is a
sample budget only. The ledger identifies the exact inputs. Pick a profile
near 400 archived states in each of 108 tree family directories, favouring
temporal and refinement profiles, then include deep profiles, refinements,
and targeted fairness, symmetry and liveness cases. The two split probes
use FlightRecordReturnSplitDemand with SFairSpec and Want 3 or 1, checking
QSMTerminates and QSMFair or QSMFair alone respectively. The low case
violates QSMFair at 3,504 distinct states on both engines. SchedulerContractAt1
exercises symmetry. The VIEW probe starts x and ghost at zero, increments x
to two and independently picks ghost in 0..1 each step. Projecting onto x
reduces five states to three. No tree config depended on VIEW.

Six generated JavaScript ReferenceErrors in tla-ts are checker defects.
Passing `-maxSetSize 1000000` explicitly selects the interpreter with
the same limit (tla-ts src/check.ts typed-tier selection and src/values.ts
default). This isolates the crash without changing a model. The ledger
charges both attempts. Context alone took 56.092 s under that workaround
against 1.696 s native. Mutated DOMEntry and RefsRefinement still failed
on both with 81 and 6 distinct states respectively. The workaround does
not justify treating another crash as a pass.

For replay, take every 331st default-alphabet word through length four,
first valid position, production mutation host, both pinned and release
builds. Feed the same 164 traces per build to each in-process checker
without caching. All 328 reach NeverAccepted's expected counterexample,
with identical distinct counts per trace, 74,903 in total. The second
tla-ts run sets maxSetSize explicitly. The table reuses the one everystate
measurement. These are samples, not an exhaustive cross-check.

## Profile ledger

Milliseconds include process startup. An asterisk marks a compiler error
followed by the explicit default. A dash records an unfinished search.

| Profile | everystate verdict / distinct | tla-ts verdict / distinct | everystate ms | tla-ts ms |
|---|---|---|---:|---:|
| no-view | pass / 5 | pass / 5 | 13 | 85 |
| view | pass / 3 | pass / 3 | 15 | 86 |
| QueueSearch.alt | pass / 1084 | pass / 1084 | 59 | 365 |
| SchedulerContractAt1 | pass / 16614 | pass / 16614 | 60 | 155 |
| FlightOrdinaryMultipart | pass / 4 | pass / 4 | 18 | 124 |
| CompilerHealth | pass / 4 | pass / 4 | 34 | 124 |
| CompilerSnap | pass / 3 | pass / 3 | 37 | 116 |
| CompilerLint | pass / 3 | pass / 3 | 41 | 121 |
| ARTSurface | pass / 5 | pass / 5 | 9 | 120 |
| TestOutput | pass / 5 | pass / 5 | 4 | 82 |
| TestUtils | pass / 6 | pass / 6 | 3 | 84 |
| ChildrenMapping | pass / 9 | pass / 9 | 3 | 86 |
| ContextObjectIs | pass / 9 | pass / 9 | 3 | 85 |
| ClassQueueCaller | pass / 11 | pass / 11 | 4 | 123 |
| FragmentNormalization | pass / 11 | pass / 11 | 4 | 108 |
| FabricCompat | pass / 12 | pass / 12 | 3 | 93 |
| ElementRecord | pass / 15 | pass / 15 | 4 | 96 |
| FlightObjectCancel | pass / 16 | pass / 16 | 3 | 102 |
| AnimatedHost | pass / 18 | pass / 18 | 6 | 106 |
| IdDispatch | pass / 19 | pass / 19 | 4 | 86 |
| ClientWrappers | pass / 20 | pass / 20 | 3 | 87 |
| RefsRefinement | pass / 20 | pass / 20 | 4 | 197\* |
| ActContinuations | pass / 23 | pass / 23 | 3 | 87 |
| MemoAttempts.alt | pass / 29 | pass / 29 | 4 | 91 |
| FlightObjectError | pass / 35 | pass / 35 | 3 | 91 |
| CompositionChildPaths.alt | pass / 34 | pass / 34 | 10 | 162 |
| DOMReplayBridge | pass / 36 | pass / 36 | 4 | 162 |
| PriorityEntries | pass / 36 | pass / 36 | 4 | 92 |
| FlightOrdinaryTransport | pass / 36 | pass / 36 | 4 | 94 |
| UseId | pass / 37 | pass / 37 | 4 | 96 |
| TestSelectors | pass / 46 | pass / 46 | 4 | 114 |
| PrivateEntries | pass / 47 | pass / 47 | 4 | 89 |
| PluginEntry | pass / 48 | pass / 48 | 4 | 87 |
| ProfilerCommit | pass / 49 | pass / 49 | 4 | 102 |
| ActQueue | pass / 54 | pass / 54 | 3 | 84 |
| ChildPaths | pass / 56 | pass / 56 | 4 | 89 |
| TypePredicates | pass / 63 | pass / 63 | 4 | 85 |
| FabricEventQueue.alt | pass / 75 | pass / 75 | 4 | 88 |
| FlightDiagnosticAdapters | pass / 80 | pass / 80 | 3 | 84 |
| RequestStorage | pass / 96 | pass / 96 | 3 | 82 |
| HydrationEntry | pass / 112 | pass / 112 | 3 | 87 |
| ReconcilerEntry | pass / 122 | pass / 122 | 4 | 122 |
| TraceRootSchedule | pass / 135 | pass / 135 | 5 | 310\* |
| CompilerCache | pass / 166 | pass / 166 | 3 | 85 |
| DOMEntry | pass / 168 | pass / 168 | 4 | 187\* |
| ActivityContract.alt | pass / 165 | pass / 165 | 82 | 312 |
| SchedulerProgress | pass / 174 | pass / 174 | 8 | 176 |
| StorePublication | pass / 181 | pass / 181 | 7 | 161 |
| StrictModeReconcilerComposition | pass / 183 | pass / 183 | 6 | 155 |
| FlightSuspenseBridge | pass / 195 | pass / 195 | 18 | 223 |
| VisibilityCommit | pass / 215 | pass / 215 | 10 | 1022 |
| SchedulerProgress.alt | pass / 216 | pass / 216 | 8 | 251 |
| FragmentListeners | pass / 224 | pass / 224 | 4 | 202\* |
| HydrationContract | pass / 247 | pass / 247 | 6 | 259 |
| LaneSelection.alt | pass / 256 | pass / 256 | 10 | 768 |
| LedgerAggregation | pass / 264 | pass / 264 | 590 | 739 |
| BoundaryActionRoute | pass / 257 | pass / 257 | 767 | 828 |
| ReconcilerHostBridge | pass / 269 | pass / 269 | 137 | 737 |
| HiddenView | pass / 283 | pass / 283 | 48 | 269 |
| ClassLifecycle | pass / 276 | pass / 276 | 62 | 313 |
| Suspense | pass / 282 | pass / 282 | 59 | 225 |
| MemoRows | pass / 294 | pass / 294 | 22 | 226 |
| FizzStreamContract | pass / 306 | pass / 306 | 12 | 126 |
| ScheduleReductionContract | pass / 307 | pass / 307 | 22 | 115 |
| EffectEvent | pass / 319 | pass / 319 | 4 | 104 |
| ReplayBatchComposition | pass / 312 | pass / 312 | 16 | 253 |
| EffectsRefs | pass / 332 | pass / 332 | 8 | 152 |
| FlightServerContract | pass / 332 | pass / 332 | 6 | 101 |
| HookObservations | pass / 342 | pass / 342 | 5 | 105 |
| FlightActionResult | pass / 344 | pass / 344 | 4 | 114 |
| ElementInputs | pass / 364 | pass / 364 | 4 | 100 |
| CompositionCohort.alt | pass / 349 | pass / 349 | 17 | 276 |
| CommitPhaseRefinement | pass / 337 | pass / 337 | 160 | 114 |
| RequestCache | pass / 392 | pass / 392 | 4 | 148 |
| UpdateQueueClassSelectionCheck.alt | pass / 394 | pass / 394 | 15 | 176 |
| StoreTransitionTicket.alt | pass / 396 | pass / 396 | 7 | 252 |
| QueueClassRefinement | pass / 416 | pass / 416 | 29 | 338 |
| ViewTransitionCommit | pass / 417 | pass / 417 | 5 | 569 |
| RenderPhaseRefinement | pass / 434 | pass / 434 | 34 | 900 |
| CacheRouter | pass / 465 | pass / 465 | 167 | 738 |
| DOMEventPriority.alt | pass / 535 | pass / 535 | 5 | 218 |
| RootComposition | pass / 500 | pass / 500 | 31 | 425 |
| DevToolsHook | pass / 547 | pass / 547 | 30 | 197 |
| ContextPropagation | pass / 585 | pass / 585 | 34 | 234 |
| CompositionContext | pass / 585 | pass / 585 | 21 | 278 |
| TransitionsContract.alt | pass / 385 | pass / 385 | 1439 | 2533 |
| NativeTransfer | pass / 588 | pass / 588 | 17 | 183 |
| CompositionAttempt | pass / 612 | pass / 612 | 7 | 168 |
| ErrorBoundaries | pass / 628 | pass / 628 | 5 | 146 |
| StoreCut.alt | pass / 652 | pass / 652 | 23 | 214 |
| ClassReconciler | pass / 739 | pass / 739 | 15 | 203 |
| FlightIteratorHintsFlush | pass / 795 | pass / 795 | 47 | 512\* |
| FizzHydrationContract.alt | pass / 946 | pass / 946 | 46 | 763 |
| QueueSearch | pass / 1036 | pass / 1036 | 45 | 357 |
| CompositionIdentity | pass / 1051 | pass / 1051 | 73 | 351 |
| FlightTransportEnvelope | pass / 1134 | pass / 1134 | 7 | 131 |
| FlightServerActions | pass / 1183 | pass / 1183 | 8 | 159 |
| RootScheduleWorkLoopComposition | pass / 1214 | pass / 1214 | 50 | 405 |
| RootFlush | pass / 1584 | pass / 1584 | 4 | 96 |
| ExternalStores.alt | pass / 1665 | pass / 1665 | 23 | 322 |
| OrderedSequence.alt | pass / 2014 | pass / 2014 | 13 | 129 |
| DOMHints | pass / 2914 | pass / 2914 | 14 | 128 |
| ConcurrentUpdatesClassSelectionRefinement.alt | pass / 3132 | pass / 3132 | 142 | 244 |
| FormProgressiveEnhancement | pass / 3600 | pass / 3600 | 19 | 284 |
| QueueComposition | pass / 3160 | pass / 3160 | 178 | 769 |
| ChildReconcileContract.alt | pass / 4225 | pass / 4225 | 78 | 675 |
| CompositionWork | pass / 4463 | pass / 4463 | 137 | 912 |
| CompositionResource.alt | pass / 4801 | pass / 4801 | 52 | 405 |
| FlightLifecycle | pass / 7824 | pass / 7824 | 74 | 258 |
| NoopContract | pass / 6914 | pass / 6914 | 463 | 1792 |
| LanesRefinement | pass / 13822 | pass / 13822 | 35 | 143 |
| CompositionCommit.alt | pass / 11258 | pass / 11258 | 507 | 658 |
| TestHostContract.alt | pass / 17049 | pass / 17049 | 1997 | 3137 |
| StrictModeContract.alt | pass / 481 | pass / 481 | 6034 | 10577 |
| FlightSymbolReserveRefine | pass / 26400 | pass / 26400 | 55 | 528 |
| EffectsRefinement | pass / 28150 | pass / 28150 | 4661 | 505 |
| RootScheduleRefinement | pass / 34502 | pass / 34502 | 1694 | 10334 |
| ConcurrentUpdatesClassSelectionRefinement | pass / 95322 | pass / 95322 | 8872 | 1813 |
| split-fair-low | QSMFair / 3504 | QSMFair / 3504 | 30733 | 47585 |
| RenderCommit.alt | pass / 75453 | pass / 75453 | 21101 | 2176 |
| CompositionWork.alt | pass / 106532 | pass / 106532 | 4951 | 8101 |
| ContextRefinement | pass / 235825 | pass / 235825 | 7279 | 2752 |
| FlightRecordReturnSplitDemand | pass / 18180 | pass / 18180 | 47714 | 57731 |
| Context | pass / 235825 | pass / 235825 | 1696 | 56374\* |
| LanesSchedulerWorkLoop.alt | pass / 440692 | pass / 440692 | 24626 | 50238 |
| FlightMixedSitePairs | pass / 879683 | pass / 879683 | 19393 | 11767 |
| UpdateQueueThreeClass | pass / 943180 | pass / 943180 | 18206 | 8289 |
| SchedulerRefinement | pass / 1320352 | pass / 1320352 | 2956 | 1533 |
| FlightFlushCut.alt | pass / 2036287 | pass / 2036287 | 14330 | 11686 |
| FlightRecordReturnSplitDemand.alt | pass / 18108 | pass / 18108 | 45985 | 58046 |
| FlightYieldDemand | pass / 18376 | pass / 18376 | 66983 | 77476 |
| split-fair | cap / — | cap / — | 120002 | 120009 |
| FlightScalarRunJoin | cap / — | cap / — | 120001 | 120014 |
| FlightBlobRender.alt | pass / 2115554 | pass / 2115554 | 81100 | 91056 |
| SchedulerContractRefinement | pass / 1320352 | pass / 1320352 | 117691 | 13754 |
| UpdateQueue | pass / 2282298 | pass / 2282298 | 27241 | 12366 |
| FlightRootBlobOwed.alt | cap / — | pass / 2096412 | 120006 | 41082 |
| RootScheduleContract | cap / — | pass / 2257188 | 120008 | 46875 |
| UpdateQueueRefinement | cap / — | pass / 2282298 | 120004 | 44668 |

## Dependency audit and generation

The [lock inventory](../dependency-audit.tsv) joins the two lockfile documents
before and after migration by package name. A dash indicates absence. Read
each held transitive version with its incoming range in pnpm-lock.yaml.
The `latest-tag` column is the latest tag at the audit. The `audited` column
also includes the 41 later development tooling entries (two tools, 38 platform
bindings and tinypool) with a dash in the historical registry column. The three direct
columns list declaration sections in each manifest, separated by commas.
A section uses the resolved version unless followed by `@range`. A dash there
means no direct declaration, including when a transitive edge remains.
See [installed dependencies](../0483-library-verification.guide.md#installed-dependencies)
for the runtime requirements.

* All 174 original and 145 resulting rows were reachable with matching
  integrity. Of the new rows, 44 differed from the latest tag due to
  parent constraints and two direct dependencies were held. The audit
  used the platform versions required by the lockfile even where the
  tag pointed to 0.0.0.
* The development check used pnpm 12.30.1 and Vitest 5.1.2. jsdom 31.3.0
  excludes early Node 22. Both 27.0.0 and 27.0.1 fail to load their CSS
  dependency with `node --no-experimental-require-module`, the CommonJS
  behaviour on early Node 22. Version 26.1.0 constructs a document in that
  check. The inherited whatwg-encoding deprecation remains.
* TypeScript 7.1.2 lacks the classic createProgram API used here.
  Workspace checks and trace types use TypeScript 6.0.3.
* React 19.3.1, react-reconciler 0.34.0 and companion packages are pinned.
  The workspace treats webpack and Jest as optional peers for the Flight
  and jest-react fixtures. The react-cache alpha requests React 16 but
  its compatibility check deliberately runs against React 19.3.1.
  React and DOM 15.6.2 and ws 7.5.13 are DevTools fixture inputs. Hermes,
  Yarn 1.22.22, Playwright 1.65.1 and esbuild 0.25.1 describe React checkout
  tools or archived evidence. Updating them independently would change
  the comparison input.
* The generic compiler in tla-ts 0.0.22 emits Program and ESRuntime for
  six sources and rejects actionConstraint or noDeadlock in three.
  The refinements need the named state operators. The [finite
  frontend](../../src/models/run/generate.mjs) compiles the supported
  TypeScript subset, checks its emitted signature against the new
  tla-ts module AST and generates a config from those parsed definitions.
  Reparse the config to verify the exact property categories and flags.
  Unsupported syntax fails generation. Against 0.0.10 the nine sources,
  94 mutants and the extra R-006 control produced 104 byte-identical
  results. Retain the header for source discovery. No legacy compiler
  or evaluator is loaded.
* The 134 completed comparisons above matched archived distinct counts
  where available. An additional 35 shell cases compared with 0.4.7
  agreed on verdict. Both generated and distinct counts agreed in 33.
  Both versions reported two LocalDiamond violations at initialization
  without counts. Historical Java measurements remain attributed to the
  checker that produced them. The twelve archived composition probes now
  run on everystate, including all four expected negative controls.

The [constant observation ruling](../0487-conformance-results.explainer.md#r-421) records the guard required for fixed inputs.

## Technical summary

The checkers agreed on the 134 completed comparisons. Five inconclusive
runs, compiler failures and higher replay cost left insufficient evidence
to switch. Everystate runs checks natively or through WebAssembly. The
package retains tla-ts for generation and uses the host TypeScript peer
so callers can share the compiler. The exact React pin and 19.3.1 release
keep source instrumentation and black-box evidence reproducible.

## Earlier checker comparison

At `8a1611d` the same-profile comparison measured the following exits, counts and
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
counts. The scheduler counterexample map also matched. The focused Vitest
run passed 77 tests across nine files.

The [INSTANCE control](../../conformance/runner-evaluation-everystate/InstancePrime.tla)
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
Checker comparison retired the legacy comparison flag.

### Focused parity at 86eaf0c

The early caps above are historical. The live model and script files
for these comparisons are unchanged from `fc2edea`. The table uses the
exact profiles from yield-induction ([source checkout](../0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/iterators/yield-induction.sh`)
and record-return ([source checkout](../0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/iterators/record-return.sh`), with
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

The yield-induction script schedules 115 cases including
34 mutants. It expects 35 passes, 56 invariant violations, 7 action
property violations and 17 temporal property violations. No
retained suite log was available to the audit, which did not rerun the suite.
The ten-case reconciliation establishes results only for those cases.

The original benchmark and intermediate optimization runs are preserved
at `60478f12:docs/support/runner-evaluation-everystate.md` (method 44–62,
individual caps and corrections 223–313, runner results 350–517,
quiescence and cache comparisons 532–600).
