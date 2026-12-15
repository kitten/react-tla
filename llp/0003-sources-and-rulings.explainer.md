# Sources and rulings

**Type:** Explainer
**Status:** Active
**Systems:** Model properties and conformance
**Date:** 2026-12-01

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

### B2: rule on backwards failures

Prose-only. Minimise the counterexample and replay it on the pinned
development and production builds. Record the triggering inputs, mode,
and observation boundary with each outcome. If a replay cannot exercise
the modeled steps, record the obstruction with the disposition under
[Rulings](#rulings).

## Sources

[Decisions](#decisions) [Q3–Q6](#q3) and [Q23](#q23).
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
| INV-WIRE | Serializable values round-trip under the explicit LLP 0093 projections. All legal arrival orders yield equal completed decoded models. With fixed render inputs, final rendered trees agree for renderers that do not retain delivery history (Q61). |

## Invariants

The catalogue above is prose-only at setup. Each behaviour slice links the
invariants it checks.

## Model

The checks of these invariants belong with each applicable model in the tree.

## Rulings

Give each backwards failure one verdict: MODEL-ERROR, CONTRACT-VIOLATION,
REACT-BUG, INTENDED, or UNDOCUMENTED. Record the counterexample, replay,
sources, verdict, decision maker and affected LLP rules and TLA properties
in [rulings](../docs/support/rulings.md). Rule during the work and leave
Phil's review until the end. Draft upstream reports under `docs/support/`
and keep them local. Keep new scope questions separate and start their
numbering at the next free number in [Decisions](#decisions).

R-001 is UNDOCUMENTED. Qualify the no-tearing invariant to stores that
notify subscribers and record the overstatement in
[docs gaps](../docs/support/docs-gaps.md).

R-002 and R-003 are UNDOCUMENTED. A render adjustment can disappear after
publication when an earlier request was deferred, and a later request can
carry an adjustment from a value that never published. See @ref LLP 0010#b2.

## Verification and completion

Every backwards failure has a trace, evidence and one recorded verdict.

## Decisions

Phil’s 15 December 2026 instruction to empty `docs/` supersedes the
earlier file locations. The records below retain the original wording
and amendment history. Under [Q23](#q23), upstream drafts stay local
and unfiled until Phil approves filing. [Q24](#q24) still requires
indexed citations. References to the next free number describe the
date of each decision.

Phil Pluckthun decided Q1–Q27 and the follow-ups Q1a and Q2a–Q2d in the
2026-12-01 grilling session. Wording follows Phil’s answers. Section numbers
in the “Effect” column refer to the original plan at react-tla commit
`99ba4edb24b21db27b7eb7ccc4a4962eeaf5e408`.
Q28, Q29, Q30 and Q31 were decided on 2026-12-01. Q32 through Q46 were decided in later rounds and are recorded in the leaf LLPs and in docs/support/rulings.md.

### Target and observation

| # | Decision | Effect |
|---|---|---|
| Q1 | <a id="q1"></a>Grade React main from the start. | The graded build is facebook/react main, built from a checkout; reports are keyed by SHA. Plan sections 5, 8, 9; brief requirement 8. |
| Q1a | <a id="q1a"></a>Pinned main SHA, bumped deliberately. | The pin starts at `f732f2ad70f3334c7631b4cf7da413b0471521ea` (the SHA the source anchors cite). A bump is its own change, with the report diff and any rulings it triggers. |
| Q2 | <a id="q2"></a>Grey-box from the start. | Algorithm models (lanes, work loop, update queue) are trace-validated against internal events from the first slice; there is no black-box-only phase. |
| Q2b | <a id="q2b"></a>Also black-box check published releases. | A second report kind: the same contracts against unmodified npm builds of each release (19.3.1 / reconciler 0.34.0 first). |
| Q2a | <a id="q2a"></a>Bundle probe injection by function name (rebuilt per run, never committed) + DevTools global hook for root state + 2g as event collector/schema (typegen -> TLA trace types; seq numbers) + local patches/ only as last resort. | Instrumentation is a committed probe manifest; probed bundles, raw traces and per-case trace modules are derived per run and never committed. Every event carries a harness sequence number. Evidence: [Q2a instrumentation study](../docs/support/q2a-instrumentation.md). |
| Q2c | <a id="q2c"></a>yarn 1 via corepack allowed only inside the React checkout; react-tla itself pnpm-only. | React is built with its own toolchain inside its checkout; nothing in the react-tla repository uses yarn. |
| Q2d | <a id="q2d"></a>Re-enable React's profiling markers in the main build via a one-line flag patch; probes fill gaps. | `patches/` starts with one patch (`enableComponentPerformanceTrack` off so `enableSchedulingProfiler` is on, `shared/ReactFeatureFlags.js:242-252`); name-based probes cover what the markers do not. |

### Grading and rulings

| # | Decision | Effect |
|---|---|---|
| Q3 | <a id="q3"></a>As recommended: `DOCUMENTED`/`TESTED` fail; `COMMENTED` fails under `--strict`; `OBSERVED` info; `DERIVED` must hold, failures block until ruled. | Plan section 2, "Source tags". |
| Q4 | <a id="q4"></a>All rulings (including `REACT-BUG`/`INTENDED`/`UNDOCUMENTED`) made during the work with evidence recorded; Phil reviews at the end. | Rulings do not wait for Phil; each records its evidence and who ruled; Phil's review happens at the end of the run. Filing upstream still waits (Q23). |
| Q5 | <a id="q5"></a>Invariants may be added freely, no mutant requirement. | New INV entries need no mutant. The mutant rule for model properties stated from LLP rules is unchanged. |
| Q6 | <a id="q6"></a>R-001 (uSES tearing) ruled `UNDOCUMENTED` React behaviour. | R-001 is closed as `UNDOCUMENTED`; INV-TEAR is qualified to stores that notify subscribers; a `docs-gaps.md` entry records that the docs over-state the check. |

### Structure and pairing

| # | Decision | Effect |
|---|---|---|
| Q7 | <a id="q7"></a>LLP prose table + hand-written TLA interface module per shared field group. | Plan section 3, boundary contracts. |
| Q8 | <a id="q8"></a>Non-circular assume-guarantee by default, Abadi-Lamport only where mutual. | Plan section 3, composition step 2; LLP 0005. |
| Q9 | <a id="q9"></a>Many TLA modules per LLP allowed (pairing check: every TLA property refs an LLP rule, every LLP rule is covered or marked prose-only). | Replaces "one node, one LLP, one TLA directory". |
| Q10 | <a id="q10"></a>LLP granularity by what they capture; one LLP may describe several nodes as needed. | LLPs are not one-per-node; the tree and the LLP corpus are mapped by references, not by numbering. |

### Order, tooling and gate

| # | Decision | Effect |
|---|---|---|
| Q11 | <a id="q11"></a>Update-queue first after project setup. | Plan 2 is the update-queue slice. |
| Q12 | <a id="q12"></a>tla-ts + TLC fallback. | No Apalache, Quint or P. |
| Q13 | <a id="q13"></a>Lenient gate until POC, then strict with Q40-style allow-list. | Until Plan 2 completes, the gate reports without failing; from then on the kit runs `--strict` and passes only on an explicit allow-list. |
| Q14 | <a id="q14"></a>Scripted mutants from pinned SHA, never committed. | Mutated builds are generated by scripts and gitignored ([React mutant builder](../mutants/react/make.mjs)). |
| Q15 | <a id="q15"></a>Both dev and prod builds, dev default, StrictMode dev-only. | |
| Q16 | <a id="q16"></a>Order after reconciler+renderers: Fizz+hydration, then Flight/RSC, then React Native. | Roadmap Plans 8-10 reordered. |
| Q17 | <a id="q17"></a>RN: Fabric only, imperative paths + native event priorities in scope, read facebook/react-native first. | Reading facebook/react-native is the first step of the React Native plan. |
| Q18 | <a id="q18"></a>Flight: one binding, bundler-specific out. | Use the webpack Node transport with an empty stub manifest. The registry has only a security placeholder for the unbundled package. Bundler integration remains out of scope. |
| Q19 | <a id="q19"></a>Fizz in scope paired with hydration. | |
| Q20 | <a id="q20"></a>Optional TLAPS then Lean after Plan 6. | |
| Q21 | <a id="q21"></a>Class parity branch after Plan 6. | |

### Outside the models

| # | Decision | Effect |
|---|---|---|
| Q22 | <a id="q22"></a>Skip React-tRace. | No differential run; it stays in [prior art](../docs/support/prior-art.md) as background only. |
| Q23 | <a id="q23"></a>Upstream drafts in `docs/support` only; filing waits for Phil. | |
| Q24 | <a id="q24"></a>gqqql citation rule via indexes. | LLPs cite `Docs <page>#<anchor>`, `Test <file> "<title>"`, `Source <file>:<line>@<sha>` through [indexes](0002-using-llp-in-react-tla.guide.md#behaviour-explainers) in `conformance/` (originally `docs/support/`); no external URLs in LLPs. |
| Q25 | <a id="q25"></a>Copy graphql-tla patterns, shared package only for a third project. | |
| Q26 | <a id="q26"></a>Seed a dedicated private repository from the brief and LLP corpus, with project setup as its first goal. | Do not record machine-local checkout paths in the repository. |
| Q27 | <a id="q27"></a>Name react-tla. | No longer a placeholder. |
| Driver | <a id="driver"></a>A dedicated automation coordinator drives the work. Push, PR, merge and publish are hard stops. | The coordinator can make rulings and continue under Q4. |
| NS | <a id="ns"></a>North star: (a) formally verify React to capture bugs; (b) be able to prove and model the behaviour of libraries that use React correct. | Brief "North star" and message 6; plan "North star". (b) makes public-contract modules a deliverable that library models can assume. |

### Public-contract timing

| # | Decision | Effect |
|---|---|---|
| Q28 | <a id="q28"></a>Phil, 2026-12-01, verbatim: "Depends on if there's observable logic we should capture now. It can also be added on later, but I suspect, we'll have to also model the scheduler package then. Just check when it's best to do this." Driver call: add an abstract included-class or skip-set parameter to UpdateQueueContract in the next Plan 2 round, after the in-flight fix-up settles, not mid-run. The hook update queue already exhibits skip-and-rebase. The scheduler is not required for that parameter; it only maps task priorities to lanes in root-schedule. | Plan 2 contract and LLP 0010; numeric lanes, expiration and the scheduler stay Plan 3 leaves; Plan 4 still composes the queue with lanes and the render phase. No decided Q is reopened. |
| Q29 | <a id="q29"></a>Phil, 2026-12-01, verbatim: "Q29: yes, add bounded sequence generation to the kit in Plan 2". Driver call: add it in the current Plan 2 thread, as a strict-gate check. The kit enumerates sequences up to a bound N over the update-queue alphabet, drives them through real React and the model, shrinks and fixes or rules every mismatch, and allow-lists generated mismatch classes by ruling id. Deterministic seeds; no committed traces; reports record N and counts. Mutants and the mutated build must still be rejected, and the generator should catch existing mutants on its own. The rule lives in an LLP (the kit/conformance LLP, or 0010). | Plan 2 kit and gate; LLP 0010 or the kit/conformance LLP. |

Evidence, 2026-12-01 (Q28). At pinned main `f732f2ad70f3334c7631b4cf7da413b0471521ea`, `updateReducerImpl` (`ReactFiberHooks.js:1304-1533`) skips an update when `!isSubsetOfLanes(renderLanes, updateLane)` (`:1380`; Offscreen uses the root render lanes at `:1379`), keeps the skipped update on the base queue (`:1420-1433`), and clones already-applied later updates with `NoLane` so they are not skipped again (`:1443-1457`). The same intent is written in `ReactFiberClassUpdateQueue.js:45-85`: updates are ordered by insertion, not priority; a skipped update keeps later ones in the queue regardless of their priority; the A1 B2 C1 D2 example first publishes `AC` at priority 1, then `ABCD` at priority 2, "deterministic regardless of priority". The test `ReactIncrementalUpdates-test.js:555` ("when rebasing, does not exclude updates that were already committed, regardless of priority") is the same guarantee.

That skip-and-rebase is already in the Plan 2 leaf, with no scheduler. The algorithm model uses two symbolic classes (`updateQueue.ts`, `included` / `beginRender(plan)`). The committed `rebase` fixture (sync, transition, sync, transition → `""`, `"13"`, `"1234"`) is the A1 B2 C1 D2 shape; `interrupt` (transition, yield, sync → `""`, `"2"`, `"12"`) shows the urgent value first. R-002 and the review traces B-1, M-1, F2, F6 and F11 all mix sync and transition and depend on a deferred update being skipped, then replayed. Before the included-class parameter, `Publish(chosen, boundary, adjustments)` let `chosen` be any subset of the available ids, so a library could not assume that a publication which includes an urgent class will not skip an earlier urgent request, or that a deferred request can be skipped while an urgent one is shown. `useTransition` and `useDeferredValue` rely on that intermediate ordering; the drained INV-UPDATES order is already in the contract and is not enough by itself.

Priority is decided outside the queue. Dispatch takes a lane from `requestUpdateLane` (work loop). `getNextLanes` (lanes leaf, `ReactFiberLane.js:243`) chooses `renderLanes`. Root-schedule maps a Scheduler task onto a root and those lanes (`ReactFiberRootScheduler.js:354` `scheduleTaskForRootDuringMicrotask`, `:483` `performWorkOnRootViaSchedulerTask`). The queue only consumes the already-chosen included set. An abstract class or skip-set on `Publish` is therefore enough; it is not React's 31-bit lanes, and it does not pull in the scheduler. The lanes and scheduler leaves, and the Plan 4 composition, stay as planned (Q11, Plan 3–4). The decision was to add the parameter after the then in-flight B-1/M-1 fix-up so that run was not steered mid-flight. Plan 2 added it. The evidence is unchanged and the question is not reopened.

Evidence, 2026-12-01 (Q29). The alphabet named with the decision was an urgent setter, at least two distinct transition setters, an eager-eligible setter, functional and value updates, yield, discard or restart, commit, and flush. LLP 0010 B5 records the fifteen operations that implement that alphabet. The first Plan 2 review and the re-review both found matcher and model gaps only by exploring traces beyond the committed fixtures (5,634 sequences of length 1–4, then 22,800 of length 5). Hand-picked fixtures were not enough to close grey-box gaps. Q29 makes that exploration a strict kit check on the update-queue leaf. The N=4 fifteen-symbol generator, including Q30 counter positions, stays as Plan 2 left it.

### Generator inputs

| # | Decision | Effect |
|---|---|---|
| Q30 | <a id="q30"></a>Driver call, 2026-12-01. The generator must not let hidden React state decide a word's result. React's transition-lane counter cycles through 10 lanes and continues across cases in one adapter process, so 212 of 11,111 words publish different values at different counter positions. Option A: the kit enumerates the counter position together with each word, for every word that can allocate a deferred lane, and records the position in each counterexample. N stays 4 (Q29). Options B (fresh React per case) and C (record batch order only) are rejected: B hides the wrap-around behaviours, C leaves results order-dependent. | Plan 2 kit and strict gate, LLP 0010 B5. At the pin, `ReactFiberLane.js:720-728` defines the cycle. On main and 19.3.1, `flush adjust yield transition-a` publishes empty, `2`, `24` at nine positions and empty, `24`, `24` at wrap-around. |

### Calculation evidence

| # | Decision | Effect |
|---|---|---|
| Q31 | <a id="q31"></a>Phil, 2026-12-01, verbatim: "Q31: add the calculation action and contract variable to UpdateQueueContract". Option B of review 3 of Plan 2. The contract gains a calculation action and a contract variable so a library model cannot under-supply `prepared`. Update LLP 0010, the conformance and refinement checks, the generator and the strict gate in the same change. Option A (leave the record with the library model and only document the obligations) is rejected. | Plan 2 public contract and strict replay. |

Evidence, 2026-12-01 (Q31). Review 3 of Plan 2 found that two obligations of a library model using `UpdateQueueContract` were not written down: class labels must be as fine as React's classes (R-008), and `prepared` must contain every calculation that was not published. The sequences are the same-component adjustments that may have contributed to a previously calculated value, including calculations that were never published. The contract could not check the second obligation. Option A kept that record with the library model. Option B, which Phil chose, moves it into the contract through a calculation action and a contract variable, so a library model cannot supply too little. The Plan 2 decision row above is the authoritative statement. This paragraph restores the evidence that row was shortened from. The contract is not reopened.

### Plan 3 questions closed 2026-12-02

Driver decisions. None of these reopens Q28–Q31. Q32 is the gesture probe, not a choice among the options written before it.

| # | Decision | Effect |
|---|---|---|
| Q32 | <a id="q32"></a>The pinned build, development and production, leaves a gesture lane pending and installs one scheduler task after the microtask. The host gesture callback is not called. React 19.3.1 exports no gesture entry. The model adopts the observation. The flush comment that treats gesture as sync is R-031. | LLP 0013 B2. `FlushLanes` is sync only. |
| Q33 | <a id="q33"></a>A. Sync is not suspended in the lanes leaf. Suspended sync belongs with suspense (Plan 5). | LLP 0011 B4. `LaneSelection` is not weakened. |
| Q34 | <a id="q34"></a>A. The context leaf stays at three fibers. A four-fiber witness waits for L2. | LLP 0018. |
| Q35 | <a id="q35"></a>A. The context contract states the value read. Skipping the consumer function belongs with render. | LLP 0018 B2. |
| Q36 | <a id="q36"></a>A. Exhaustive scheduler checks use timeouts 0, 1, 3, 4, 9 and two tasks. Fixture replay uses the mock's real timeouts. | LLP 0012. |
| Q37 | <a id="q37"></a>A. An expired deferred class still honors the yield flag. Expiration that must not yield is a Plan 5 hand-off with INV-STARVE. | LLP 0014 B6. |
| Q38 | <a id="q38"></a>A. The render walk is a chain. Sibling order belongs with child reconciliation. | LLP 0014. |
| Q39 | <a id="q39"></a>A. A commit may be observed before layout and is then not finished. View-transition animation stays out of this leaf. | LLP 0015. |
| Q40 | <a id="q40"></a>A. This leaf's callback ref returns a cleanup. A null call is the same clear, not a second state. | LLP 0017 B4. |
| Q41 | <a id="q41"></a>A. One attach on mount and one detach on unmount. StrictMode's extra cycle belongs with effects. A hidden subtree belongs with Plan 4. | LLP 0017 B6. |
| Q42 | <a id="q42"></a>A. The effects leaf orders one component. Plan 4 reconciles children-before-parents with the deletion comment in the INV catalogue. | LLP 0016 B3. |
| Q43 | <a id="q43"></a>A. One dependency in {0, 1, 2}, equality by identity. A missing deps list is a different input shape. | LLP 0016 B2. |
| Q44 | <a id="q44"></a>A. Effect kinds stay layout and passive. Insertion belongs with mutation-before-layout in Plan 4. | LLP 0016 B5. |
| Q45 | <a id="q45"></a>A. The effects leaf closes the passive list before the next update. An open passive flush belongs to commit-phase scheduling. | LLP 0016 and LLP 0015. |
| Q47 | <a id="q47"></a>Phil Pluckthun, 2026-12-02. Withdrawn. Gesture behaviour is a regular testable property, modelled forwards from the pin, and it stays in RootScheduleContract. The over-wide rule that every microtask flushes sync work only is replaced by what the pin does. | LLP 0013. R-031 stays the observation. R-032 named the over-wide rule. |
| Q48 | <a id="q48"></a>Phil Pluckthun, 2026-12-02. A. Every public contract takes its bounds as CONSTANTS, and the checked values go in the `.cfg`. This covers every `*Contract.tla`, including `UpdateQueueContract`. A library model instantiates a contract at its own bounds. The checked values stay the values already checked. No bound, alphabet, position, or configuration shrinks. | Every `*Contract.tla`, its `.cfg`, and each refinement or trace module that instantiates it. |
| Q49 | <a id="q49"></a>Phil Pluckthun, 2026-12-02 20:59 GMT. A. When the pinned experimental build and React 19.3.1 differ, parameterize the public contract with a boolean cutoff CONSTANT. Model-check both values and grade both sources through that contract. The pin uses TRUE and 19.3.1 uses FALSE for `enableDefaultTransitionIndicator` / `__EXPERIMENTAL__` (R-034). | Document the flag, source and reason for each value in the TLA header and an LLP rule. If one general behavior explains both builds, use it instead and record the argument and traces from both sources in the LLP. Pin-only with allow-listed release failures (B) and a hand-written passing release signature (C) are rejected. Q2b already forbids C. |
| Q50 | <a id="q50"></a>A. Confirmed by Phil Pluckthun, 2026-12-02 23:12 GMT. With `ExperimentalCutoff = FALSE`, `RootScheduleContract` does not accept gesture updates. No graded build has gesture updates without the cutoff. Option B (admit gestures under FALSE and document that rule as derived and unobserved) is not taken. | The contract header and LLP 0013 state the domain. Grade the pin with TRUE (gesture updates allowed) and 19.3.1 with FALSE (gesture updates excluded) through the same contract, and model-check both values. |
| Q51 | <a id="q51"></a>Phil Pluckthun, 2026-12-02 23:43 GMT. A. Within `RootScheduleContract`, name gesture admission `GestureTransitions` and the scheduling effect of `enableDefaultTransitionIndicator` `FlushOrdinaryOnClaim`. Both are operators equal to `ExperimentalCutoff`, and the latter drives `ClaimedCutoff`. | Keep `ExperimentalCutoff` as the single public graded input. The two profiles remain TRUE and FALSE. See the contract header and LLP 0013 B7. |
| Q52 | <a id="q52"></a>Phil Pluckthun, 2026-12-05 19:51 GMT. “Q52: INV-WIRE may ignore backing-buffer identity; record the aliasing loss as a ruling and state it in the public contract” | R-082 records the loss. The round-trip comparison omits only view-to-backing-buffer identity. Legal arrival-order independence is unchanged. |
| Q53 | <a id="q53"></a>Phil Pluckthun, 2026-12-05 21:25 GMT. “Q53: INV-WIRE may also ignore ordinary record identity; record R-083 as a ruling and state it in the public contract” and “Generally, match what React does in these identity cases” | R-083 qualifies round-trip equivalence. For further identity-only differences, match the pin, check the release black-box, record the evidence and ruling with its public caveat, and continue without a new question. This does not authorize ignoring non-identity differences or weakening arrival-order independence. |
| Q54 | <a id="q54"></a>Phil Pluckthun, 2026-12-05 21:37 GMT. “Q54: Match React (prod ignores redacted Error content, dev keeps full round-trip), and treat any intentional, source-documented React wire loss the same way with a ruling and caveat, without a new question” | R-084 qualifies Error-as-data equivalence by mode. For each other intentional, source-documented loss, record independent equivalence, a public caveat and an executable control. R-087 applies this to own undefined fields of plain records only. Other differences follow Q4 without a separate stop. The legal arrival-order clause is unchanged. |
| Q55 | <a id="q55"></a>Phil, 2026-12-05 23:15 GMT, verbatim (widget): "Q55: event systems are renderer scope; Fabric events go in Plan 10, and a DOM event-system leaf is added under the DOM renderer node after Plan 10". Raised by Phil (t64u/t65u): renderers were scoped only by host-config contract, so the event code in `react-dom-bindings/src/events` and the Fabric renderer's event emitter fell outside every plan. | Each renderer's event system is part of that renderer's scope. Plan 10 adds the Fabric event system alongside native event priorities. A new plan, 10a, adds a DOM event-system leaf under the DOM renderer node (L3) after Plan 10 and before Plan 11. Each gets conformance traces against the pin and a contract for how an event becomes an update at a given priority. Plan 11 API coverage also checks that the event surfaces are mapped. No decided Q is reopened. |
| Q56 | <a id="q56"></a>Phil, 2026-12-05 23:16 GMT, excerpt: "The last plan should also be a full review and expansion. As said, we're aiming to cover all of React with TLA+ hence the last plan should be a full review and expansion." The coordination setup changes for Plan 14, and the exit reviewer uses a different model. The historical assignment is recorded at react-tla commit `1a41df10a89ddde26777898639dc76d01fe8f4f6`. | Plan 14 is the last plan: a full review of every package and surface of facebook/react at the pin against the coverage tree, then expansion to close every gap found. That includes the areas the original plan lists as lower priority (DevTools, React Compiler runtime contract, view transitions and gestures, legacy roots) and anything Plans 1-13 missed. Anything left uncovered must be recorded with a ruling or a decided question. Plan 14 runs after Plans 10, 10a, 11, 12 and 13. The existing coordination setup stays in place for Plans 9-13. No decided Q is reopened. |
| Q57 | <a id="q57"></a>Phil, 2026-12-05 23:17 GMT, verbatim (t67u): "Devtools are potentially negligible as a separate optional plan, if it's structured like an add-on". | DevTools moves out of Plan 14's required scope into Plan 15, an optional add-on plan after Plan 14. It models the DevTools side only against the existing global-hook seam, and no core model depends on it. Plan 14 lists DevTools as deferred to Plan 15, not as a gap. Using `__REACT_DEVTOOLS_GLOBAL_HOOK__` as instrumentation (Q2a) is unchanged. Refines Q56; nothing else is reopened. |
| Q58 | <a id="q58"></a>Phil, 2026-12-05 23:19 GMT, verbatim (t68u): "Ensure that as part of the completion/review plan we don't have artificial bounded checks in place, as the ones you described before". | Changes Q20 (Phil's call): unbounded results are now required, not optional. By the end of Plan 14, no invariant or contract property may rest only on an arbitrary model-checking bound (such as the original plan's section 6 limits of 4 updates, 3 fibers or a few lanes). Each one needs either (a) an unbounded proof (TLAPS checked by tla-ts first, then Lean 4, per Q20) or (b) a bound with a recorded justification proving it is enough, such as a cutoff or small-model theorem, data independence, symmetry, or an inductive invariant checked at the bound. Bounded TLC and tla-ts runs stay as fast regression checks and for finite conformance traces. Plan 12 stops being optional and feeds Plan 14, which audits every bound and lists each property with its proof or justification. Where neither is reachable, the property is ruled with evidence and listed for Phil's end review (Q4) instead of being reported as covered. |
| Q59 | <a id="q59"></a>Phil, 2026-12-05 23:22 GMT, verbatim (widget): "Q59: TLAPS only; drop Lean 4, and rule anything TLAPS can't prove". Context: Phil asked whether Lean 4 integrates well with TLA+; a Lean proof would be about a separate copy of the model, not the TLA+ spec the conformance traces check. | Changes Q20 and Q58: unbounded proofs use TLAPS only, on the same TLA+ specs, checked by tla-ts (TLC and tla-ts stay as the model checkers). Lean 4 is dropped from the plan. A property TLAPS cannot prove, and whose bound has no recorded justification (Q58 b), is ruled with evidence and listed for Phil's end review, not reported as covered. Driver call, 23:24 GMT, after checking graphql-tla at `638d3f9` (4 Dec 2026), which has no TLAPS proofs and states that its bounded fixtures prove nothing about all schemas (README "Bounded fixtures", docs/spec-comparison.md): react-tla is the first in this line of work to use TLAPS, and tla-ts's TLAPS checking is only a README claim. Plan 12 therefore starts with a spike that proves one small leaf lemma (the rebase lemma) with tla-ts. If tla-ts cannot check it, the generated TLA+ is proved with tlapm, the standard TLAPS prover, which is still TLAPS only. |
| Q60 | <a id="q60"></a>Phil, 2026-12-05 23:24 GMT, verbatim (t72u): "We only however need to use TLAPS when we cannot otherwise assume that a bound number of states converges on the same results". | Refines Q58 and Q59 and sets the order. First, every property gets a justified bound: a recorded argument that checking up to that bound gives the same result as any size (a cutoff or small-model argument, data independence, symmetry, or showing that the reachable states or verdicts stop changing as the bound grows). TLAPS is used only for properties where no such argument holds. Plan 12 proves only those properties, not every property, and opens with the tla-ts/tlapm spike once the first such property is found. Plan 14's bound audit records, for each property, its bound with the argument or its TLAPS proof, or a ruling. |
| Q61 | <a id="q61"></a>Driver ruling, 2026-12-06 03:04 GMT, after the grill timeout and referral to Phil for possible override. INV-WIRE requires convergence of the completed decoded model. For fixed render inputs it also requires the same final rendered tree when the renderer does not retain delivery history. | Plan 9 public contract and LLPs 0090 and 0093. R-088 records the render-domain boundary, not a round-trip waiver. |
| Q62 | <a id="q62"></a>Driver ruling, 2026-12-06 03:54 GMT, after the 15-minute grill timeout (asked 03:37 GMT and flagged to Phil, who can still override): “no qualified pass; Plan 9 round 3 may land only once every allowed arrival order is proved or has a Q60 justified bound. Q61 did not relax decoded-model convergence.” | [Plan 9 round 3 schedule proof and evidence limits](../docs/support/flight-wire-all-orders.md). A finite check needs a justification that it represents every size. Neither bounded evidence alone nor deferral to Plan 12 qualifies. |
| Q63 | <a id="q63"></a>Driver ruling, 2026-12-06 08:18 GMT, after the 15-minute grill timeout (asked 07:58 GMT and flagged to Phil, who can still override): “include serviced next() calls beyond each reader’s first rejection in INV-WIRE completed decoded equality. They are part of consuming the decoded iterable, so the current rejecting-iterable pair disagrees and round 3 must not land. Do not shrink the observation to get a pass.” | Plan 9 public contract and [LLP 0130 B6–B8](0130-flight-repeatable-iterator.explainer.md#b6-ordinary-rejecting-x-has-one-same-handle-terminal) at `611ff304f94876e3c34baeb3b531fc3b7190278b`. See the [coverage and sealed evidence](../docs/support/flight-wire-coverage-matrix.md#q63-rejecting-repeatable-iterable). |
| Q64 | <a id="q64"></a>Phil, 2026-12-06 10:04 GMT. REACT-BUG at the existing pin. The audited Ordinary Rejecting X pair differs on the serviced surplus `next()` outcome. Retain the failed check and allow-list that case only. Draft an upstream report locally without filing. | [Draft and sealed evidence](../docs/support/react-bug-q64-draft.md). No change to the Q63 observation, Q62 coverage requirement, Q1–Q63, R-088, the pin or its fidelity model. |
| Q65 | <a id="q65"></a>Phil, 2026-12-06 17:18 GMT. Late and prompt `pipe()` are both in-scope INV-WIRE schedules. REACT-BUG at the existing pin: the authored-item disagreement in audited [LLP 0138](0138-flight-late-pipe-owed-item.explainer.md) B6 is a React bug. Allow-list only that exact case as a counted failure. Draft an upstream report locally without filing. | [Draft and evidence](../docs/support/react-bug-q65-draft.md). No change to the pin or its fidelity model, Q1–Q64, R-088 or the Q62 coverage requirement. |
| Q66 | <a id="q66"></a>Phil, 2026-12-09 12:09 GMT, answer: "Keep round 3 in Plan 9, just apply the speedups". Raised by Phil, who asked whether Plan 9's scope was flawed or blowing up. The driver's scope analysis found the explosion was in proof obligations: round 3 used 572 of 585 children, with no new ruling since Q65, because it walked every combination one cell at a time. | Round 3 (wire / INV-WIRE) stays in Plan 9; there is no checkpoint and no carry-over to Plan 12. Speedups the driver adopted within Q58/Q60: (1) general lemmas instead of per-cell proofs: data independence for scalar leaf types, composition lemmas per leaf class, and one dev-vs-prod noninterference lemma; a new cell cites a lemma unless it adds a new wait or readiness class; (2) parallel children in separate worktrees, with the coverage matrix and the LLP index merged only by the coordinator; (3) one audit per family of same-lemma instances, with a separate different-model audit for each new argument; (4) a burndown of remaining obligations with exit criteria and an ETA; the optional Q61 renderer read-syntax lifts stay frozen. No decided Q is reopened. |
| Q67 | <a id="q67"></a>Phil, 2026-12-09 12:09 GMT, answer: "Prose proofs must become TLAPS or models". | Audited prose proofs (for example the LLP 0156/0162 B-item "S" arguments) do not count as proof under Q58/Q60. Each one must become a model-checked property or a TLAPS proof checked by tla-ts or tlapm (Q59). A model-checked property must have a recorded bound justification (Q60), such as a cutoff, data independence, symmetry, or an inductive invariant checked at the bound. TLAPS is used only where no justified bound exists (Q60). LLP prose stays as explanation and justification; it cites the TLA module or proof that carries the guarantee. Existing prose-only items count as open until they are converted. Refines Q58/Q60; nothing is reopened. |
| Q68 | <a id="q68"></a>Phil, 2026-12-09 12:31 GMT, verbatim (t78u): "Note that these learnings will now have to become part of the review plans, as prior steps may have gone down the same paths and made the same mistakes. LLPs are guidance not proofs". | LLPs are guidance, not proofs: an LLP explains and justifies, and the guarantee lives only in a TLA property (justified-bound model per Q60, or TLAPS per Q59). The Q66/Q67 learnings become required checks in every review, and above all in the independent review-pass phases that revisit and reopen the full repo (Plan 12, Plan 14, and any later full-repo review phase). Phil, 12:31 GMT, verbatim (t79u): "Not just the end of each plan but the independent review pass phases that readdress/reopen the full repo". Those phases get one explicit step for this sweep. Each plan's post-completion pass runs the same sweep only over that plan's own work, never over the full repo. Phil, 12:33 GMT, verbatim (t80u): "Plan 9 shouldn't cover the full repo, as this bloats this ongoing plan and is redundant given the later review". Each full-repo review re-sweeps all earlier plans (Plans 1 to 9 onward) for (a) guarantees that rest only on LLP prose or audited prose proofs; these count as open until converted (Q67); (b) per-cell enumeration of a cross-product where a general lemma (data independence, composition, noninterference, symmetry) would do; these are replaced by the lemma plus mutants; and (c) optional or speculative lifts that grew the corpus without adding a guarantee. Findings reopen the affected plan's own design choices, but not decided Qs. Extends Q58/Q67; nothing is reopened. |

### Q69 model-checking evidence

Decided by Phil Pluckthun on 2026-12-11 at 09:26 GMT.

> Q69: drop TLAPS project-wide; use TLA+ model checking with Q60 justified bounds, and record the checked bound as a ruling where no cutoff exists

This supersedes the TLAPS requirements in Q59, Q60, Q62 and Q67.
For Plan 9, use everystate for Q60-justified checks or, where no
cutoff argument holds, check a meaningful finite bound and explicitly
rule the checked scope. Existing TLAPS files remain untouched for now.
### Q70 Plan 9 landing

Decided by Phil Pluckthun on 2026-12-12. The Q69 checked-bound rulings
and the enrolled React bugs under Q64 and Q65 satisfy the Q62 landing bar
for Round 3. R-108–R-110 are final at their recorded Q69 bounds.
R-103–R-107, including Row 70 under R-104, are temporary rulings to
revisit in Plans 12 and 14. Row 70 runtime verification remains blocked.
The general arrival-order claim remains open.

### Q71 Push completed work in the private repository

Phil, 2026-12-12 15:31 GMT:

> That shouldn't be a hard stop. Pushing is currently always fine. This isn't a public repos but a private one. The main ruling was to push when a step is complete to avoid unnecessary conflicts

This supersedes the Driver push hard stop for completed work in private
`react-tla`. Normal fast-forwards to the plan branch and `main` are
permitted. Plan 10a lands the reviewed and strictly verified exact commit
on both branches atomically. Routine Q69 bound rulings without open bugs
or correspondence gaps can proceed under Q69/Q70. The other hard stops
still apply. The next free question is Q72.

### Q72 Plan 14 split and follow-on work

Phil, 2026-12-12 18:04 GMT:

> Fold these into the existing phases, plans, or a new plan, then continue

Plan 14a covers the core React backlog, the four DOM and reconciler
export tables, and legacy roots. Plan 14b sweeps remaining React
packages and completes the Q58/Q69 bounds audit. Plan 14c refreshes
the React pin and checks releases. Plan 15 remains optional under Q57.
Plan 16 validates at least two realistic downstream library patterns
against the public contracts. Plan 17 prepares the rulings digest and
upstream drafts for Phil's review under Q4 and Q23.

### Q73 Common Flight and RSC surface

Phil, 2026-12-12 18:05 GMT:

> Bundler-specific bindings are likely not needed as there's a common surface that can be checked for RSC

Q18's exclusion still applies. The common Flight/RSC surface is in
scope. The next free question is Q74.
