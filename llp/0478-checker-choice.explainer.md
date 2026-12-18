# Choosing a checker for the React corpus

**Type:** Explainer
**Status:** Active
**Systems:** Model generation, checking and trace replay

## Decision under Q118

Keep everystate 0.4.13 as the only checker. Use tla-ts 0.0.22 for generation.
Remove the Java path. Keep React at bd1b10d8245dafb4aa78bd459ea546464fd0faa0
and release 19.3.1. This comparison was made against fe71933c before migration.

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

The [lock inventory](dependency-audit.tsv) joins the two lockfile documents
before and after migration by package name. A dash indicates absence. Read
each held transitive version with its incoming range in pnpm-lock.yaml.
The registry column is the latest tag at the audit. The Q118 column
also includes the 41 later Q122 tooling entries (two tools, 38 platform
bindings and tinypool) with a dash in the historical registry column. The three direct
columns list declaration sections in each manifest, separated by commas.
A section uses the resolved version unless followed by `@range`. A dash there
means no direct declaration, including when a transitive edge remains.
See [installed dependencies](0001-project-setup.guide.md#installed-dependencies). For platform packages
use the version required by pnpm even when the tag points to 0.0.0.

* Enumerate packageManager, root, harness and kit declarations, traverse
  regular and optional snapshot edges including platform binaries and
  compare integrity against version metadata from `pnpm view`. All 174
  original and 145 resulting rows were reachable with matching integrity.
  Re-resolve with `pnpm update -r --include-workspace-root --depth Infinity`.
  Of the new rows, 44 differ from the latest tag due to parent constraints,
  and two direct dependencies are held. Keep the two exact release-age
  exceptions for the measured checker and generation packages. No package
  requires the former esbuild build approval.
* Use pnpm 12.30.1 and Vitest 5.1.2 for development. Keep jsdom 26.1.0
  in both manifests. Latest 31.3.0 excludes early Node 22. Both 27.0.0
  and 27.0.1 fail to load their CSS dependency with
  `node --no-experimental-require-module`, the CommonJS behaviour on early
  Node 22. Version 26.1.0 constructs a document in that check. The inherited
  whatwg-encoding deprecation remains until this constraint changes.
* TypeScript 7.1.2 lacks the classic createProgram API used here. Keep
  TypeScript 6.0.3 for workspace checks and trace types. Installed
  generators use the [required peer](0001-project-setup.guide.md#installed-dependencies)
  `typescript@^6.0.3` under Q121. The two
  optional peer extensions and the deliberate react-cache peer exception
  in [setup](0001-project-setup.guide.md) still apply.
* React 19.3.1, react-reconciler 0.34.0 and the companion packages keep
  their pins. React and DOM 15.6.2 and ws 7.5.13 are DevTools fixture
  inputs. Hermes, Yarn 1.22.22, Playwright 1.65.1 and esbuild 0.25.1
  describe React checkout tools or archived evidence. Updating them
  independently would change the comparison input. The macOS Java
  wrapper used by React's build remains unrelated to model checking.
* The generic compiler in tla-ts 0.0.22 emits Program and ESRuntime for
  six sources and rejects actionConstraint or noDeadlock in three.
  The refinements need the named state operators. The [finite
  frontend](../scripts/model/generate.mjs) compiles the supported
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
initial violations. The nine positive profiles retain every generated
and distinct count in the ledger. All 47 associated controls are caught.
No change to checker verdict parsing is needed.

## Package execution on other architectures

The consumer command prefers a native executable. The packaged binaries
cover Linux and macOS x64 and arm64 and Windows x64. Without a matching
file the same everystate build runs via WebAssembly in a single worker.
Only a missing binary selects this path. A native failure cannot trigger
a second checker. The bridge reports the actual exit, property, trace
and search counts. Check errors remain errors. Local shell recipes
requiring native output are outside this package path.

Forced WebAssembly checks of both SelectorStore and ProjectionKernel
profiles matched the native pass counts (110, 24, 704 and 15,488
distinct states) and detected all twelve controls, including starvation.
The simulated unbundled-host test also checks a library import and
configuration rejection. This is execution-path evidence on macOS arm64.
The other operating systems were not tested here.

## Decision record

## Q118 — tla-ts pass scope (Phil, 18 Dec 2026, 14:40 GMT)
Phil, widget answers to Lane, verbatim: "Portability: Drop the portability check entirely" and "Everything in one coordinator, ending with the rulings digest". Raised after Phil asked (14:36 GMT, t235u) what to do alongside the tla-ts upgrade, with the goal of being "done" with react-tla afterwards, and (14:39 GMT, t237u) whether TLC and tla-ts/everystate had ever disagreed. Record: the 10–11 Dec everystate switch matched 51/52 check.mjs cases and 796/816 shell cases exactly, with 10 ruled stop-point differences and 10 unfinished liveness cases; later Java TLC cross-checks agreed.
Decision: drop the Java TLC/SANY portability check from the Q117 held list. One warm Astra coordinator runs the whole final pass in this order: tla-ts upgrade and alignment (including model generation off 0.0.10); the remaining Q117 held items (companion-property register, general composition proofs and cutoff arguments, historical-limit and advisory triage); Plan 14c final React pin refresh and release re-check with a single strict gate; lifetime and replay coverage (P2); the 18 Dec loose ends (unclassified sweep discrepancies, the five-operation queue sweep and wider joint queue bounds partial work, unused R-406/R-407, joint-lanes.test.mjs:76 and LLP 0462:362, support drafts split between docs/support and conformance/); emptying docs into LLPs and TLA (t148u) and the usability and model-linking review (t151u); and ends with Plan 17, the rulings digest and polished docs/support drafts for Phil's end review. One Sol 6.2 read-only review at the end, not per step. Hard stops unchanged: publishing, licence, visibility, the 218-match scan and upstream filing stay with Phil. Next free Q is Q119 (Q120 already used).
Q118 addendum (Phil, 14:40 GMT, t238u, verbatim): "Ideally, we use everystate because it's fast and expose (and upgrade tla-ts). Java TLC/SANY probably just slows us down." Lane's reading: everystate becomes the sole model checker and is the checker exposed to consumers (package, CLI and docs); tla-ts is upgraded for model generation and proofs; Java TLC/SANY are removed as cross-checks and fallbacks, replacing the plan.md "TLC fallback" (Q12) for checking. Exposure changes stay local; publishing remains a hard stop.
Q118 addendum 2 (Phil, 14:41 GMT, t239u/t240u): "We should hence also check if we need to bump everystate?" / "Are there other dependencies to drop or upgrade?" Lane's call: the pass opens with a dependency audit of every pin in the repo and lockfile; upgrade each to its latest release where checks hold (everystate 0.4.13 and tla-ts 0.0.22 were latest on npm at 14:41 GMT; React 19.3.1 and react-reconciler 0.34.0 unchanged), drop anything only Java TLC/SANY or dropped work needed, and rule any verdict or state-count change from a checker bump. pnpm-only and the React-checkout yarn exception stay.
Q118 addendum 3 (Phil, 14:42 GMT, t241u, verbatim): "Is everystate@0.4.13 actually faster than tla-ts@0.0.22? Maybe we can drop everystate to simplify". Lane's call: the dependency audit opens with a head-to-head of everystate 0.4.13 and tla-ts 0.0.22's checker on react-tla's own profiles (verdicts, distinct-state counts, wall time on the same worker count, and support for liveness, fairness, symmetry and VIEW). If tla-ts matches every verdict and state count, and its suite time is not materially slower, drop everystate and use tla-ts alone; otherwise keep everystate as the checker. The comparison and the choice are recorded before any migration. Published benchmarks (everystate README, run 14 Dec on everystate 0.4.12) are its author's own numbers and do not decide this.
Q118 addendum 4 (Phil, 14:43 GMT, t242u, verbatim): "Keep in mind, we don't live in abundance. We should optimise for efficiency (ideally without affecting consumers of react-tla of course), but we need to ensure that we can perform this large pass efficiently". Lane's rules for the pass: the checker head-to-head runs on a representative sample (one or two profiles per model family plus the slowest and the liveness/refinement ones), not the whole suite; the checker and dependency choice is made before any migration, so the suite is migrated once; during steps only the affected models and tests run; the full suite and the strict gate run once, at the end, after the React pin refresh; work stays in the one warm coordinator with its own sub-agents, with no child T3 threads unless parallel work clearly saves time; one Sol 6.2 review at the end. Consumer-facing behaviour, public contracts and the package interface must not regress.
Q118 addendum 5 (Phil, 15:06 GMT, t244u, verbatim): "Let's defer this. react's repo will move all the time. We can stay on our pin". Plan 14c (final React pin refresh) is deferred and dropped from the final pass; react-tla stays on pin bd1b10d8245dafb4aa78bd459ea546464fd0faa0, with black-box checks on 19.3.1. The single full suite and strict gate at the end run on that pin.
