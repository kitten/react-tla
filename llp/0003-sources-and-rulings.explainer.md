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

`react-tla` is an independent third-party model, not an official React
specification. Under [B1](#b1-grade-by-source), `COMMENTED`, `OBSERVED`, and
`DERIVED` mismatches are not automatically React bugs: they record
discrepancies against source comments, pinned-build observations, or
independent model invariants that may reflect a model error, intended
behaviour, or undocumented details. Every discrepancy must be minimized and
triaged by hand under [B2](#b2-rule-on-backwards-failures) and [Q23](#q23)
rather than auto-filed upstream.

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

Classify each backwards failure by its cause. The categories include MODEL-CORRECTION, CALLER-CONTRACT-BREACH,
REACT-BUG, INTENDED, or UNDOCUMENTED. Record the counterexample, replay,
sources, verdict, decision maker and affected LLP rules and TLA properties
in the owning LLP or TLA annotation. See the [rulings](0003-sources-and-rulings.explainer.md#category-counts). Rule during the work and leave
owner review until the end. Draft upstream reports under `docs/support/`
and keep them local. Keep new scope questions separate and start their
numbering at the next free number in [Decisions](#decisions).

R-001 is UNDOCUMENTED. Qualify the no-tearing invariant to stores that
notify subscribers and record the overstatement in
[docs gaps](0003-sources-and-rulings.explainer.md#documentation-gaps).

R-002 and R-003 are UNDOCUMENTED. A render adjustment can disappear after
publication when an earlier request was deferred, and a later request can
carry an adjustment from a value that never published. See @ref LLP 0010#b2.

## Verification and completion

Every backwards failure has a trace, evidence and one recorded verdict.

## Decisions

The instruction to empty the documentation directory supersedes earlier
locations. The decision text retains its scope and supersession history.
Under [Q23](#q23), upstream drafts stay local and unfiled pending owner
approval. [Q24](#q24) still requires indexed citations. References to
the next free number describe the point of each decision.

Section numbers in the effect column refer to the original plan at
react-tla commit `99ba4edb24b21db27b7eb7ccc4a4962eeaf5e408`.
The leaf LLPs and [ruling index](#category-counts) also record the
later decisions on Q32 through Q46.

### Target and observation

| # | Decision | Effect |
|---|---|---|
| Q1 | <a id="q1"></a>Grade React main from the start. | The graded build is facebook/react main, built from a checkout; reports are keyed by SHA. Plan sections 5, 8, 9; brief requirement 8. |
| Q1a | <a id="q1a"></a>Pinned main SHA, bumped deliberately. | The pin starts at `f732f2ad70f3334c7631b4cf7da413b0471521ea` (the SHA the source anchors cite). A bump is its own change, with the report diff and any rulings it triggers. |
| Q2 | <a id="q2"></a>Grey-box from the start. | Algorithm models (lanes, work loop, update queue) are trace-validated against internal events from the first slice; there is no black-box-only phase. |
| Q2b | <a id="q2b"></a>Also black-box check published releases. | A second report kind: the same contracts against unmodified npm builds of each release (19.3.1 / reconciler 0.34.0 first). |
| Q2a | <a id="q2a"></a>Bundle probe injection by function name (rebuilt per run, never committed) + DevTools global hook for root state + 2g as event collector/schema (typegen -> TLA trace types; seq numbers) + local patches/ only as last resort. | Instrumentation is a committed probe manifest; probed bundles, raw traces and per-case trace modules are derived per run and never committed. Every event carries a harness sequence number. Evidence: [Q2a instrumentation study](../conformance/source-index.md#q2a-instrumentation). |
| Q2c | <a id="q2c"></a>yarn 1 via corepack allowed only inside the React checkout; react-tla itself pnpm-only. | React is built with its own toolchain inside its checkout; nothing in the react-tla repository uses yarn. |
| Q2d | <a id="q2d"></a>Re-enable React's profiling markers in the main build via a one-line flag patch; probes fill gaps. | `patches/` starts with one patch (`enableComponentPerformanceTrack` off so `enableSchedulingProfiler` is on, `shared/ReactFeatureFlags.js:242-252`); name-based probes cover what the markers do not. |

### Grading and rulings

| # | Decision | Effect |
|---|---|---|
| Q3 | <a id="q3"></a>As recommended: `DOCUMENTED`/`TESTED` fail; `COMMENTED` fails under `--strict`; `OBSERVED` info; `DERIVED` must hold, failures block until ruled. | Plan section 2, "Source tags". |
| Q4 | <a id="q4"></a>All rulings (including `REACT-BUG`/`INTENDED`/`UNDOCUMENTED`) made during the work with evidence recorded; the owner reviews at the end. | Rulings do not wait for the owner; each records its evidence and the ruling authority; owner review happens at the end of the run. Filing upstream still waits (Q23). |
| Q5 | <a id="q5"></a>Invariants may be added freely, no mutant requirement. | New INV entries need no mutant. The mutant rule for model properties stated from LLP rules is unchanged. |
| Q6 | <a id="q6"></a>R-001 (uSES tearing) ruled `UNDOCUMENTED` React behaviour. | R-001 is closed as `UNDOCUMENTED`; INV-TEAR is qualified to stores that notify subscribers; the R-001 note records that the docs over-state the check. |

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
| Q12 | <a id="q12"></a>tla-ts + TLC fallback (superseded by Q118). | No Apalache, Quint or P. |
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
| Q22 | <a id="q22"></a>Skip React-tRace. | No differential run; it stays in [prior art](../conformance/source-index.md#prior-art) as background only. |
| Q23 | <a id="q23"></a>Keep upstream drafts local and unfiled pending owner approval. | Q118 keeps all local drafts together under `docs/support/`. |
| Q24 | <a id="q24"></a>Citation rule via indexes. | LLPs cite `Docs <page>#<anchor>`, `Test <file> "<title>"`, `Source <file>:<line>@<sha>` through [indexes](0002-using-llp-in-react-tla.guide.md#behaviour-explainers) in `conformance/`; no external URLs in LLPs. |
| Q25 | <a id="q25"></a>Copy graphql-tla patterns, shared package only for a third project. | |
| Q26 | <a id="q26"></a>Seed a dedicated repository with private access from the brief and LLP corpus, with project setup as its first goal. | Do not record machine-local checkout paths in the repository. |
| Q27 | <a id="q27"></a>Name react-tla. | No longer a placeholder. |
| Driver | <a id="driver"></a>A dedicated automation driver coordinates the work. Push, PR, merge and publish are hard stops. | The driver can make rulings and continue under Q4. |
| NS | <a id="ns"></a>North star: (a) formally verify React to capture bugs; (b) be able to prove and model the behaviour of libraries that use React correct. | Brief "North star" and message 6; plan "North star". (b) makes public-contract modules a deliverable that library models can assume. |

### Public-contract timing

| # | Decision | Effect |
|---|---|---|
| Q28 | <a id="q28"></a>Depends on if there's observable logic we should capture now. It can also be added on later, but I suspect, we'll have to also model the scheduler package then. Just check when it's best to do this. Driver call: add an abstract included-class or skip-set parameter to UpdateQueueContract in the next Plan 2 round, after the in-flight fix-up settles, not mid-run. The hook update queue already exhibits skip-and-rebase. The scheduler is not required for that parameter; it only maps task priorities to lanes in root-schedule. | Plan 2 contract and LLP 0010; numeric lanes, expiration and the scheduler stay Plan 3 leaves; Plan 4 still composes the queue with lanes and the render phase. No decided Q is reopened. |
| Q29 | <a id="q29"></a>Q29: yes, add bounded sequence generation to the kit in Plan 2. Driver call: add it in the current Plan 2 thread, as a strict-gate check. The kit enumerates sequences up to a bound N over the update-queue alphabet, drives them through real React and the model, shrinks and fixes or rules every mismatch, and allow-lists generated mismatch classes by ruling id. Deterministic seeds; no committed traces; reports record N and counts. Mutants and the mutated build must still be rejected, and the generator should catch existing mutants on its own. The rule lives in an LLP (the kit/conformance LLP, or 0010). | Plan 2 kit and gate; LLP 0010 or the kit/conformance LLP. |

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
| Q31 | <a id="q31"></a>Q31: add the calculation action and contract variable to UpdateQueueContract. Option B of review 3 of Plan 2. The contract gains a calculation action and a contract variable so a library model cannot under-supply `prepared`. Update LLP 0010, the conformance and refinement checks, the generator and the strict gate in the same change. Option A (leave the record with the library model and only document the obligations) is rejected. | Plan 2 public contract and strict replay. |

Evidence, 2026-12-01 (Q31). Review 3 of Plan 2 found that two obligations of a library model using `UpdateQueueContract` were not written down: class labels must be as fine as React's classes (R-008), and `prepared` must contain every calculation that was not published. The sequences are the same-component adjustments that may have contributed to a previously calculated value, including calculations that were never published. The contract could not check the second obligation. Option A kept that record with the library model. Option B, the chosen option, moves it into the contract through a calculation action and a contract variable, so a library model cannot supply too little. The Plan 2 decision row above is the authoritative statement. This paragraph restores the evidence that row was shortened from. The contract is not reopened.

### Plan 3 questions closed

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
| Q47 | <a id="q47"></a>Withdrawn. Gesture behaviour is a regular testable property, modelled forwards from the pin, and it stays in RootScheduleContract. The over-wide rule that every microtask flushes sync work only is replaced by what the pin does. | LLP 0013. R-031 stays the observation. R-032 named the over-wide rule. |
| Q48 | <a id="q48"></a>A. Every public contract takes its bounds as CONSTANTS, and the checked values go in the `.cfg`. This covers every `*Contract.tla`, including `UpdateQueueContract`. A library model instantiates a contract at its own bounds. The checked values stay the values already checked. No bound, alphabet, position, or configuration shrinks. | Every `*Contract.tla`, its `.cfg`, and each refinement or trace module that instantiates it. |
| Q49 | <a id="q49"></a>A. When the pinned experimental build and React 19.3.1 differ, parameterize the public contract with a boolean cutoff CONSTANT. Model-check both values and grade both sources through that contract. The pin uses TRUE and 19.3.1 uses FALSE for `enableDefaultTransitionIndicator` / `__EXPERIMENTAL__` (R-034). | Document the flag, source and reason for each value in the TLA header and an LLP rule. If one general behavior explains both builds, use it instead and record the argument and traces from both sources in the LLP. Pin-only with allow-listed release failures (B) and a hand-written passing release signature (C) are rejected. Q2b already forbids C. |
| Q50 | <a id="q50"></a>A. With `ExperimentalCutoff = FALSE`, `RootScheduleContract` does not accept gesture updates. No graded build has gesture updates without the cutoff. Option B (admit gestures under FALSE and document that rule as derived and unobserved) is not taken. | The contract header and LLP 0013 state the domain. Grade the pin with TRUE (gesture updates allowed) and 19.3.1 with FALSE (gesture updates excluded) through the same contract, and model-check both values. |
| Q51 | <a id="q51"></a>A. Within `RootScheduleContract`, name gesture admission `GestureTransitions` and the scheduling effect of `enableDefaultTransitionIndicator` `FlushOrdinaryOnClaim`. Both are operators equal to `ExperimentalCutoff`, and the latter drives `ClaimedCutoff`. | Keep `ExperimentalCutoff` as the single public graded input. The two profiles remain TRUE and FALSE. See the contract header and LLP 0013 B7. |
| Q52 | <a id="q52"></a>Q52: INV-WIRE may ignore backing-buffer identity; record the aliasing loss as a ruling and state it in the public contract. | R-082 records the loss. The round-trip comparison omits only view-to-backing-buffer identity. Legal arrival-order independence is unchanged. |
| Q53 | <a id="q53"></a>Q53: INV-WIRE may also ignore ordinary record identity; record R-083 as a ruling and state it in the public contract. Generally, match what React does in these identity cases. | R-083 qualifies round-trip equivalence. For further identity-only differences, match the pin, check the release black-box, record the evidence and ruling with its public caveat, and continue without a new question. This does not authorize ignoring non-identity differences or weakening arrival-order independence. |
| Q54 | <a id="q54"></a>Q54: Match React (prod ignores redacted Error content, dev keeps full round-trip), and treat any intentional, source-documented React wire loss the same way with a ruling and caveat, without a new question. | R-084 qualifies Error-as-data equivalence by mode. For each other intentional, source-documented loss, record independent equivalence, a public caveat and an executable control. R-087 applies this to own undefined fields of plain records only. Other differences follow Q4 without a separate stop. The legal arrival-order clause is unchanged. |
| Q55 | <a id="q55"></a>Q55: event systems are renderer scope; Fabric events go in Plan 10, and a DOM event-system leaf is added under the DOM renderer node after Plan 10. Context: renderers were scoped only by host-config contract, so the event code in `react-dom-bindings/src/events` and the Fabric renderer's event emitter fell outside every plan. | Each renderer's event system is part of that renderer's scope. Plan 10 adds the Fabric event system alongside native event priorities. A new plan, 10a, adds a DOM event-system leaf under the DOM renderer node (L3) after Plan 10 and before Plan 11. Each gets conformance traces against the pin and a contract for how an event becomes an update at a given priority. Plan 11 API coverage also checks that the event surfaces are mapped. No decided Q is reopened. |
| Q56 | <a id="q56"></a>The last plan should also be a full review and expansion. As said, we're aiming to cover all of React with TLA+ hence the last plan should be a full review and expansion. The coordination setup changes for Plan 14, and the exit reviewer uses a different model. The historical assignment is recorded at react-tla commit `1a41df10a89ddde26777898639dc76d01fe8f4f6`. | Plan 14 is the last plan: a full review of every package and surface of facebook/react at the pin against the coverage tree, then expansion to close every gap found. That includes the areas the original plan lists as lower priority (DevTools, React Compiler runtime contract, view transitions and gestures, legacy roots) and anything Plans 1-13 missed. Anything left uncovered must be recorded with a ruling or a decided question. Plan 14 runs after Plans 10, 10a, 11, 12 and 13. The existing coordination setup stays in place for Plans 9-13. No decided Q is reopened. |
| Q57 | <a id="q57"></a>Devtools are potentially negligible as a separate optional plan, if it's structured like an add-on. | DevTools moves out of Plan 14's required scope into Plan 15, an optional add-on plan after Plan 14. It models the DevTools side only against the existing global-hook seam, and no core model depends on it. Plan 14 lists DevTools as deferred to Plan 15, not as a gap. Using `__REACT_DEVTOOLS_GLOBAL_HOOK__` as instrumentation (Q2a) is unchanged. Refines Q56; nothing else is reopened. |
| Q58 | <a id="q58"></a>Ensure that as part of the completion/review plan we don't have artificial bounded checks in place, as the ones you described before. | Changes Q20: unbounded results are now required, not optional. By the end of Plan 14, no invariant or contract property may rest only on an arbitrary model-checking bound (such as the original plan's section 6 limits of 4 updates, 3 fibers or a few lanes). Each one needs either (a) an unbounded proof (TLAPS checked by tla-ts first, then Lean 4, per Q20) or (b) a bound with a recorded justification proving it is enough, such as a cutoff or small-model theorem, data independence, symmetry, or an inductive invariant checked at the bound. Bounded TLC and tla-ts runs stay as fast regression checks and for finite conformance traces. Plan 12 stops being optional and feeds Plan 14, which audits every bound and lists each property with its proof or justification. Where neither is reachable, the property is ruled with evidence and listed for end review (Q4) instead of being reported as covered. |
| Q59 | <a id="q59"></a>Q59: TLAPS only; drop Lean 4, and rule anything TLAPS can't prove. Context: the question was whether Lean 4 integrates well with TLA+; a Lean proof would be about a separate copy of the model, not the TLA+ spec the conformance traces check. | Changes Q20 and Q58: unbounded proofs use TLAPS only, on the same TLA+ specs, checked by tla-ts (TLC and tla-ts stay as the model checkers). Lean 4 is dropped from the plan. A property TLAPS cannot prove, and whose bound has no recorded justification (Q58 b), is ruled with evidence and listed for end review, not reported as covered. Driver call after checking graphql-tla at `638d3f9` (4 Dec 2026), which has no TLAPS proofs and states that its bounded fixtures prove nothing about all schemas (README "Bounded fixtures", docs/spec-comparison.md): react-tla is the first in this line of work to use TLAPS, and tla-ts's TLAPS checking is only a README claim. Plan 12 therefore starts with a spike that proves one small leaf lemma (the rebase lemma) with tla-ts. If tla-ts cannot check it, the generated TLA+ is proved with tlapm, the standard TLAPS prover, which is still TLAPS only. |
| Q60 | <a id="q60"></a>We only however need to use TLAPS when we cannot otherwise assume that a bound number of states converges on the same results. | Refines Q58 and Q59 and sets the order. First, every property gets a justified bound: a recorded argument that checking up to that bound gives the same result as any size (a cutoff or small-model argument, data independence, symmetry, or showing that the reachable states or verdicts stop changing as the bound grows). TLAPS is used only for properties where no such argument holds. Plan 12 proves only those properties, not every property, and opens with the tla-ts/tlapm spike once the first such property is found. Plan 14's bound audit records, for each property, its bound with the argument or its TLAPS proof, or a ruling. |
| Q61 | <a id="q61"></a>Driver ruling subject to owner override. INV-WIRE requires convergence of the completed decoded model. For fixed render inputs it also requires the same final rendered tree when the renderer does not retain delivery history. | Plan 9 public contract and LLPs 0090 and 0093. R-088 records the render-domain boundary, not a round-trip waiver. |
| Q62 | <a id="q62"></a>Driver ruling subject to owner override. No qualified pass; Plan 9 round 3 may land only once every allowed arrival order is proved or has a Q60 justified bound. Q61 did not relax decoded-model convergence. | [Plan 9 round 3 schedule proof and evidence limits](0090-flight.explainer.md#wire-schedule-obligations). A finite check needs a justification that it represents every size. Neither bounded evidence alone nor deferral to Plan 12 qualifies. |
| Q63 | <a id="q63"></a>Driver ruling subject to owner override. Include serviced next() calls beyond each reader’s first rejection in INV-WIRE completed decoded equality. They are part of consuming the decoded iterable, so the current rejecting-iterable pair disagrees and round 3 must not land. Do not shrink the observation to get a pass. | Plan 9 public contract and [LLP 0130 B6–B8](0130-flight-repeatable-iterator.explainer.md#b6-ordinary-rejecting-x-has-one-same-handle-terminal) at `611ff304f94876e3c34baeb3b531fc3b7190278b`. See the [coverage and sealed evidence](0093-flight-wire.explainer.md#q63-rejecting-repeatable-iterable). |
| Q64 | <a id="q64"></a>REACT-BUG at the existing pin. The audited Ordinary Rejecting X pair differs on the serviced surplus `next()` outcome. Retain the failed check and allow-list that case only. Draft an upstream report locally without filing. | [Draft and sealed evidence](../docs/support/react-bug-q64-draft.md). No change to the Q63 observation, Q62 coverage requirement, Q1–Q63, R-088, the pin or its fidelity model. |
| Q65 | <a id="q65"></a>Late and prompt `pipe()` are both in-scope INV-WIRE schedules. REACT-BUG at the existing pin: the authored-item disagreement in audited [LLP 0138](0138-flight-late-pipe-owed-item.explainer.md) B6 is a React bug. Allow-list only that exact case as a counted failure. Draft an upstream report locally without filing. | [Draft and evidence](../docs/support/react-bug-q65-draft.md). No change to the pin or its fidelity model, Q1–Q64, R-088 or the Q62 coverage requirement. |
| Q66 | <a id="q66"></a>Keep round 3 in Plan 9, just apply the speedups. The question was whether Plan 9's scope was flawed or blowing up. The driver's scope analysis found the explosion was in proof obligations: round 3 used 572 of 585 children, with no new ruling since Q65, because it walked every combination one cell at a time. | Round 3 (wire / INV-WIRE) stays in Plan 9; there is no checkpoint and no carry-over to Plan 12. Speedups the driver adopted within Q58/Q60: (1) general lemmas instead of per-cell proofs: data independence for scalar leaf types, composition lemmas per leaf class, and one dev-vs-prod noninterference lemma; a new cell cites a lemma unless it adds a new wait or readiness class; (2) parallel children in separate worktrees, with the coverage matrix and the LLP index merged only by the driver; (3) one audit per family of same-lemma instances, with a separate different-model audit for each new argument; (4) a burndown of remaining obligations with exit criteria and an ETA; the optional Q61 renderer read-syntax lifts stay frozen. No decided Q is reopened. |
| Q67 | <a id="q67"></a>Prose proofs must become TLAPS or models. | Audited prose proofs (for example the LLP 0156/0162 B-item "S" arguments) do not count as proof under Q58/Q60. Each one must become a model-checked property or a TLAPS proof checked by tla-ts or tlapm (Q59). A model-checked property must have a recorded bound justification (Q60), such as a cutoff, data independence, symmetry, or an inductive invariant checked at the bound. TLAPS is used only where no justified bound exists (Q60). LLP prose stays as explanation and justification; it cites the TLA module or proof that carries the guarantee. Existing prose-only items count as open until they are converted. Refines Q58/Q60; nothing is reopened. |
| Q68 | <a id="q68"></a>Note that these learnings will now have to become part of the review plans, as prior steps may have gone down the same paths and made the same mistakes. LLPs are guidance not proofs. | LLPs are guidance, not proofs: an LLP explains and justifies, and the guarantee lives only in a TLA property (justified-bound model per Q60, or TLAPS per Q59). The Q66/Q67 learnings become required checks in every review, and above all in the independent review-pass phases that revisit and reopen the full repo (Plan 12, Plan 14, and any later full-repo review phase). Not just the end of each plan but the independent review pass phases that readdress/reopen the full repo. Those phases get one explicit step for this sweep. Each plan's post-completion pass runs the same sweep only over that plan's own work, never over the full repo. Plan 9 shouldn't cover the full repo, as this bloats this ongoing plan and is redundant given the later review. Each full-repo review re-sweeps all earlier plans (Plans 1 to 9 onward) for (a) guarantees that rest only on LLP prose or audited prose proofs; these count as open until converted (Q67); (b) per-cell enumeration of a cross-product where a general lemma (data independence, composition, noninterference, symmetry) would do; these are replaced by the lemma plus mutants; and (c) optional or speculative lifts that grew the corpus without adding a guarantee. Findings reopen the affected plan's own design choices, but not decided Qs. Extends Q58/Q67; nothing is reopened. |

### Q69 model-checking evidence

Q69: drop TLAPS project-wide; use TLA+ model checking with Q60 justified bounds, and record the checked bound as a ruling where no cutoff exists.

This supersedes the TLAPS requirements in Q59, Q60, Q62 and Q67.
For Plan 9, use everystate for Q60-justified checks or, where no
cutoff argument holds, check a meaningful finite bound and explicitly
rule the checked scope. Existing TLAPS files remain untouched as historical artifacts.

### Q70 Plan 9 landing

The Q69 checked-bound rulings
and the enrolled React bugs under Q64 and Q65 satisfy the Q62 landing bar
for Round 3. [R-153](0090-flight.explainer.md#r-153) records the final
Q69 disposition of R-103–R-107: each landed finite profile earns credit
only within its stated premises, and Row 70 earns no positive model or
public correspondence credit. R-108–R-110 are final at their recorded
Q69 bounds. The general arrival-order claim is outside the credited scope.

### Q71 Push completed work

That shouldn't be a hard stop. Pushing is currently always fine. This isn't a public repos but a private one. The main ruling was to push when a step is complete to avoid unnecessary conflicts.

This supersedes the Driver push hard stop for completed work in private
`react-tla`. Normal fast-forwards to the plan branch and `main` are
permitted. Plan 10a lands the reviewed and strictly verified exact commit
on both branches atomically. Routine Q69 bound rulings without open bugs
or correspondence gaps can proceed under Q69/Q70. The other hard stops
still apply. The next free question is Q72.

### Q72 Plan 14 split and follow-on work

Fold these into the existing phases, plans, or a new plan, then continue.

Plan 14a covers the core React backlog, the four DOM and reconciler
export tables, and legacy roots. Plan 14b sweeps remaining React
packages and completes the Q58/Q69 bounds audit. Plan 14c refreshes
the React pin and checks releases. Plan 15 remains optional under Q57.
Plan 16 validates at least two realistic downstream library patterns
against the public contracts. Plan 17 prepares the rulings digest and
upstream drafts for owner review under Q4 and Q23.

### Q73 Common Flight and RSC surface

Bundler-specific bindings are likely not needed as there's a common surface that can be checked for RSC.

Q18's exclusion still applies. The common Flight/RSC surface is in
scope. The next free question is Q74.

### Cleanup, usability and use-case decisions

| # | Decision | Effect |
|---|---|---|
| Q74 | <a id="q74"></a>Approves one new read-only verb, pnpm check explain, registered in the existing scripts/check-suite.mjs dispatcher (no fifth package script, no new flags). It takes an LLP behaviour anchor such as '0329#b1' and a reverse lookup by exact module/property or Flight case ID, and is derived from the existing LLP, pairing, specs and bound-inventory readers. Reading never builds React, uses the network or runs proofs. The reverse-lookup argument grammar is settled in A2 under gate G and review. A10's optional target description is not covered and still needs its own approval. | Read-only lookup in scripts/check-suite.mjs and scripts/reference/explain.mjs. Extended by Q85; A10 closed by Q86. |
| Q75 | <a id="q75"></a>Makes UpdateQueueContract, StrictModeContract, RenderCommitContract and ReconcilerContract public library interfaces. The usability-review package exports of the render-commit and reconciler contracts are covered by this decision. Later cleanup threads may add the admitted relations to the allow-list and make the package exports map agree with it. This does not implement the change, and it does not authorize publishing. | Public allow-list in public/public-contracts.mjs, package.json exports, LLP 0329, and LLP 0331. |
| Q76 | <a id="q76"></a>Approves Plan 4 as specification work: a standard React environment for UpdateQueueContract, a consumer class-selection relation, and a check of Apply independence. If no sound class-selection premise rejects the tampered frame, record that selection stays open as a negative result. This does not implement the change, and it does not authorize publishing. | LLP 0010 B7–B9 and specification modules under tree/l0/update-queue/ and tree/l1/concurrent-updates/. |
| Q77 | <a id="q77"></a>Plan 6 is not approved. The scratch history hook and subscription hook stay out of the repo. This does not decide Plan 7. | Scratch history and subscription hooks remain excluded from the repository. |
| Q78 | <a id="q78"></a>Plan 7 is not approved for lanes. Local adapters stay on the release adapter areas already opened on the usability branch. | Local adapter leaves exclude lanes in kit/replay/run.mjs and kit/adapter-protocol.schema.json. |
| Q79 | <a id="q79"></a>No security assessment of the unfiled bug drafts is required before release. The drafts stay unfiled. Filing upstream stays a hard stop (Q23). This does not authorize publishing or a visibility change. | Q23 keeps the drafts local in `docs/support/`. |
| Q80 | <a id="q80"></a>The licence stays undecided. Do not add a licence file. This does not authorize publishing or a visibility change. | No licence file added to the repository. |
| Q81 | <a id="q81"></a>The docs cleanup resolves the 218 disclosure-review matches as part of emptying docs, rather than leaving them pending until a distribution review. This does not authorize publishing, a visibility change, or filing upstream. | Resolved during docs cleanup when docs/ was emptied. |
| Q82 | <a id="q82"></a>Do not rewrite Git history now. Decide whether to rewrite private references in Git history when release is considered. This does not authorize publishing or a visibility change. | Git history remains unrewritten. |
| Q83 | <a id="q83"></a>Keep the decided wording. Drop the personal attribution and dated quotes when docs/ is emptied. This does not reopen any decided question, and it does not authorize publishing or a visibility change. | Decision records in LLP 0003 retain decided wording without personal attribution or dated quotes. |
| Q84 | <a id="q84"></a>Add a bin named react-tla and a language-neutral NDJSON adapter protocol with a schema. The protocol stays limited to the release adapter areas already opened (Q78). Keep the current rule that a different React version is not treated as a match. This records the decision and does not itself implement it. It does not authorize publishing or a visibility change. | bin/react-tla.mjs, package.json bin entry, kit/adapter-protocol.mjs, and kit/adapter-protocol.schema.json. |
| Q85 | <a id="q85"></a>Let pnpm check explain also accept an API name, a ruling ID, a decision ID and Module#Operator, as read-only lookups, with no new flags. Reject a key that matches more than one kind. This extends the accepted keys beyond Q74 and does not add flags. This records the decision and does not itself implement it. | Extends scripts/reference/explain.mjs, scripts/check-suite.mjs, and bin/react-tla.mjs. |
| Q86 | <a id="q86"></a>Leave out A10's optional read-only build-target description. Do not add a command, flag or public file for it. | Closes A10 left open by Q74. |
| Q87 | <a id="q87"></a>Approves composing Activity, ErrorBoundaries, RootSchedule and StrictMode upward, and adding the L3/L4 and Flight bridges, as specification work. New module names are allowed. Do not change the checked behaviour of existing models. If a seam can only be linked by changing checked behaviour, leave it and record why. This records the decision and does not itself implement it. It does not authorize publishing. | Specification modules under tree/l1/lanes-scheduler-work-loop/, tree/l2/reconciler/, tree/l3/host-config/, and tree/l4/flight-client/; LLPs 0013, 0022, 0023, 0024, 0070, and 0092. |
| Q88 | <a id="q88"></a>Use HostConfigContract, ReconcilerHostBridge and FlightSuspenseBridge for the L3/L4 and Flight bridges. Leave names for the four upward spine compositions (Activity, ErrorBoundaries, RootSchedule and StrictMode) to the specification work, provided they are new and existing checked behaviour stays unchanged. This records the decision and does not itself implement it. It does not authorize publishing. | Names the Q87 bridge modules under tree/l3/host-config/ and tree/l4/flight-client/. |

The next free question is Q89.

### Standard consumer environments

| # | Decision | Effect |
|---|---|---|
| Q89 | <a id="q89"></a>Approves standard environments for SuspenseContract, SuspenseTransitionsContract and ReconcilerContract as specification work, without changing checked behaviour of existing models, and without promoting other contracts. | Standard consumer environment modules, checks, mutants, LLP rules, and bound rows under tree/l0/suspense/, tree/l1/suspense-transitions/, and tree/l2/reconciler/. |

The next free question is Q90.

### Public package exports

| # | Decision | Effect |
|---|---|---|
| Q90 | <a id="q90"></a>Adding or altering package.json export names is approved; consumer usability is the goal and packaging export changes are approved. This lifts the earlier exclusion on exporting the Q76 and Q89 standard consumer environments (`UpdateQueueEnvironment`, `UpdateQueueClassSelection`, `SuspenseEnvironment`, `SuspenseTransitionsEnvironment`, `RootEnvironment`) and public consumer helpers. Chosen export names: `.` (`public/api.mjs`, unified consumer API), `./public-contracts` (`public/public-contracts.mjs`), `./explain` (`scripts/reference/explain.mjs`), `./adapter-protocol` (`kit/adapter-protocol.mjs`), `./contract-catalogue.json` (`public/contract-catalogue.json`), `./SKILL.md` (`skills/react-tla/SKILL.md`), and five kebab-case `./environments/*.tla` exports (`update-queue.tla`, `update-queue-class-selection.tla`, `suspense.tla`, `suspense-transitions.tla`, `root.tla`) mirroring `./contracts/*.tla`, plus TypeScript `.d.ts` declarations on all JavaScript exports while preserving existing semantic and legacy subpaths. No additional contract is promoted to a Q75 public library interface. This does not authorize publishing, a visibility change, a licence choice, or upstream filing. | Updates `package.json` `exports` and `files`, adds `public/api.mjs` and `.d.ts` declarations, ships `skills/react-tla/SKILL.md`, and updates LLP 0331 and LLP 0002. |
| Q91 | <a id="q91"></a>Driver ruling subject to owner override. Carry the react-tla commit in `git archive` using an `export-subst` stamp. Replay checks the Git checkout first, then `package.json`'s `gitHead`, then the stamp. Q80 stands. No `version` is added. This does not authorize publishing or a visibility change. | `kit/host-replay.mjs` reads `react-tla.sha`. [Q106](#q106) supersedes the unexpanded `pnpm pack` clause. |
| Q92 | <a id="q92"></a>Driver ruling subject to owner override. With `modelFiles`, `consumerVerdict` enforces audited required premises. Using only `Drain` for publication in `UpdateQueueEnvironment` requires `drainedProjectionOnly` and the drained projection. `alternates` and `replay` stay optional. The original ruling allowed callers to bypass the audit by omitting `modelFiles`. [Q100](#q100) supersedes that clause. Omission now fails unless the caller sets `skipBoundaryAudit: true`. A single profile or model-only evidence can still pass. Verdicts remain `checked at bounds` and `failed`. No contract guarantee changes. This does not authorize publishing or a visibility change. | Consumer claims record premises, notices, caveats, projection, evidence, profile count, non-guarantees, React pin, react-tla revision and supplied property statements. |
| Q93 | <a id="q93"></a>Driver ruling subject to owner override. Export `captureReleaseTrace` for release commits and bounded drains, `replay` for queue witnesses, `positionsFor` for transition counter positions and `react-tla/allowed.json` for the full witness lists. `sequentialQueueAdapterPath` locates a non-React example for `update-queue` fixtures only. Q78 and Q84 stand. Protocol 1 is unchanged. Q77 stands. History and subscription hooks stay out. No contract guarantee changes. This does not authorize publishing or a visibility change. | [LLP 0002](0002-using-llp-in-react-tla.guide.md#capture-release-commits) shows the package routes. `replayWordTrace` adds the advisory `permissiveReplayEnvironment` notice for `UpdateQueueEnvironment` and directs callers to `UpdateQueueClassSelection` with the [Q76 limitation](0010-update-queue.explainer.md#b9). |
| Q94 | <a id="q94"></a>Driver ruling subject to owner override. Q85 stands. Nearby keys and conformance check or fixture hints appear only on the unknown-key error path. They add no key kind or flag. See [Q99](#q99) for full conformance check IDs. No source tag, ruling, classification or guarantee changes. This does not authorize publishing or a visibility change. | Unexpected `FAIL` rows carry an owning LLP and rule key. The `useEffect` and `useLayoutEffect` rows cite [0040#b4](0040-render-commit-cycle.explainer.md#b4-effect-order-follows-the-commit-window-and-traversal). `explain` summarizes API evidence at checked bounds, separates operator source tags from contract tags and states that this project assigns source tags and ruling categories. |
| Q95 | <a id="q95"></a>Driver ruling subject to owner override. Run the [LLP 0329 walkthrough](0329-library-selector-store.explainer.md#check-a-caller-outside-the-workspace) from the consumer project or checkout root using the Q90 package exports. Keep pnpm in the caller's project to avoid installing a second workspace inside the package. | The caller copies four exported contracts into a scratch directory and runs `checkModule` from `react-tla/checker`, preserving the checker exit status. No public name or contract guarantee changes. |
| Q96 | <a id="q96"></a>Driver ruling subject to owner override. [LLP 0000 B4](0000-boundaries.explainer.md#b4-read-input-claims-at-the-checked-bounds) states the models' input scope from a survey of the LLPs. This statement of scope makes no security assessment. | Q23 and Q79 stand. No ruling, classification or guarantee changes. This does not authorize publishing or a visibility change. |
| Q97 | <a id="q97"></a>Driver ruling subject to owner override. For the state-dependent no-ops observed in [LLP 0010 B2](0010-update-queue.explainer.md#b2), keep the action's own kind and allow a value-preserving publication without a trace row in every-frame replay. | `AcknowledgeNoops` stays identity-only. No contract change. [R-166](0010-update-queue.explainer.md#r-166) records the `useReducer` result as INTENDED at the pin. |
| Q98 | <a id="q98"></a>Driver ruling subject to owner override. [LLP 0000 B4](0000-boundaries.explainer.md#b4-read-input-claims-at-the-checked-bounds) states the input and observation scope of R-092, R-093 and R-096. | No security assessment. Q79 and Q96 stand. |
| Q99 | <a id="q99"></a>Driver ruling subject to owner override. Extend [Q85](#q85) with one key kind for `explain`, a full conformance check ID with an owning rule. Keep ambiguity rejection and add no flags. | Show the area, ID and run command before the owning rule’s proof. Bare fixture names remain hints under [Q94](#q94). |
| Q100 | <a id="q100"></a>Driver ruling subject to owner override. Supersede only the implicit audit bypass in [Q92](#q92). Require `modelFiles` or an explicit `skipBoundaryAudit: true` for `consumerVerdict`. | A skip adds the `boundary not audited` caveat. Combining a skip with files or passing a non-boolean fails. `alternates` and `replay` stay optional. |
| Q101 | <a id="q101"></a>Driver ruling subject to owner override. Record `traceOrigin` on replays and claims. Recognize only an original kit replay result for unchanged rows from `captureReleaseTrace` in the same process. | Other accepted replay evidence carries `trace origin not verified` without changing the evidence label or verdict. See [LLP 0002 Rule 8](0002-using-llp-in-react-tla.guide.md#check-your-own-library-model). |
| Q102 | <a id="q102"></a>“Proposal 1: A, add PublishAny and have the audit require it” Add `PublishAny` to `UpdateQueueEnvironment` and `ReserveAny` to `UpdateQueueClassSelection`. Fixing the choices can hide a counterexample to an every-frame claim. | Require the corresponding operator or a declared premise for caller-chosen publications or reservations in the boundary audit. See [LLP 0010 B7](0010-update-queue.explainer.md#b7) and [B9](0010-update-queue.explainer.md#b9). |
| Q103 | <a id="q103"></a>“Proposal 2: A, let StartTransition start while a transition is pending” Relax the guard of `SuspenseTransitionsEnvironment!StartTransition`. | A new transition can replace a pending one in `public/environments/SuspenseTransitionsEnvironment.tla`. See [LLP 0044 B7](0044-suspense-transitions.explainer.md#b7). |
| Q104 | <a id="q104"></a>“Proposal 4: leave the texts as they are” Preserve the existing licence texts and instructions. | Leave `AGENTS.md` line 10, `llp/0001-project-setup.guide.md` line 200, [Q80](#q80) and `LICENSE` unchanged. |
| Q105 | <a id="q105"></a>“Proposal 3: new field on StrictModeContract” Change the [Q75](#q75) public interface to distinguish a missed effect subscription write from a snapshot seen by `useSyncExternalStore` during development Strict Mode mount replay. Qualify [Q77](#q77) only for a minimal store and reader in the strict-mode fixtures and tests. The scratch hooks stay excluded. | `Event` gains the eighth field `replayWindow`. `Allows` and `Offer` each gain a conjunct. Add three public relations (`NoWindow`, `Window`, `Follows`) and one required premise (`noReplayWindowWrites` when omitting `Window`). See [LLP 0024 B5](0024-strict-mode.explainer.md#b5-account-for-store-writes-between-cleanup-and-the-second-setup). |
| Q106 | <a id="q106"></a>Driver ruling subject to owner override. Leave `version` absent. [Q80](#q80) and the no-version clause of [Q91](#q91) stand. `pnpm pack` on the repository manifest fails with `ERR_PNPM_PACKAGE_VERSION_NOT_FOUND` because pnpm requires that field. Do not add or choose a `version` to satisfy the failure. A caller may pack a staged copy only by putting a transient version on that copy, never in the repository. That string is not a package version and is not recorded here. Supersede only Q91's unexpanded-stamp clause: before `pnpm pack`, write the 40-character `HEAD` into the staged `react-tla.sha`. The tarball then carries the revision with no `version` in the repository. `git archive` and `export-subst` stay as in Q91. This does not authorize publishing, a tag, or a visibility change. | [`scripts/pack-stamp.mjs`](../scripts/pack-stamp.mjs) writes the staged stamp. Replay reads it when the install has no checkout and no valid `gitHead`. |
| Q107 | <a id="q107"></a>Driver ruling under [Q75](#q75) and [Q90](#q90), subject to owner override. Admit Activity visibility, effect edges, retained state and keyed lifetimes, default memo bailout eligibility and published props, ordinary reducer initialization and single-batch dispatch equivalence, and deferred-value publication. Keep internal explorers and comparator-specific observations outside the allow-list. A caller combining interfaces still supplies the joint scheduling premise. | [R-357](0022-activity.explainer.md#r-357), [R-358](0317-memoization.explainer.md#r-358), [R-359](0333-usereducer-bailout.explainer.md#r-359), [R-360](0021-transitions.explainer.md#r-360) and [LLP 0331](0331-contract-catalogue.guide.md) list the interfaces and limits. |
| Q108 | <a id="q108"></a>Phil authorized widening the library surface on 18 Dec 2026 at 01:29 GMT (t206u). Extend store and transition observations, Suspense outcomes, Strict Mode replay and release capture. Admit context, refs, effects, error boundaries, hydration, render phase and child reconciliation. Supply checked compositions, conditional progress and tighter queue replay. Q107 remains in force for its original scope. | [LLP 0331](0331-contract-catalogue.guide.md) lists callable relations. [LLP 0446](0446-store-boundary.explainer.md) specifies the joint observations. |
| Q109 | <a id="q109"></a>Phil, 18 Dec 2026, 08:21–08:29 GMT. “Q109: keep the new capture events opt-in globally and only require them when a specific profile or replay asks for them”. | [Required event names and missing observations](0457-trace-capture.guide.md). |
| Q110 | <a id="q110"></a>Phil, 18 Dec 2026, 08:21–08:29 GMT. “Q110: promote dependency reuse, discard/restore, committed ref cells, and comparator-specific behaviour as bounded public guarantees”. “Q110a: frame dependency reuse and discard/restore as bounded observational guarantees on the checked React pin and release, explicitly noting React may evict caches outside the checked conditions” and “Q110b: require custom comparators to be pure and total on the bounded prop domain, with throwing modelled only in an explicit fault branch”. | [This supersedes the comparator exclusion in Q107 only at the named bounds](0455-cache-observations.explainer.md). |
| Q111 | <a id="q111"></a>Phil, 18 Dec 2026, 08:21–08:29 GMT. “Q111: promote root choice, transfer, preemption, scheduler, and progress obligations publicly as conditional guarantees gated by explicit fairness, clock, cancellation, arrival, delivery, and settlement premises”. “Q111a: default to weak fairness on scheduler and host steps, and require strong fairness only for the specific obligations that need it, named per profile”. | [The caller supplies the listed premises for each observation](0456-scheduler-environment.explainer.md). |
| Q112 | <a id="q112"></a>Phil, 18 Dec 2026, 08:21–08:29 GMT. “Q112: keep correspondence warnings advisory, leaving the label, caveats, profile count and verdict unchanged”. | [Read the correspondence warnings even when the grade passes](0450-evidence.guide.md). |
| Q113 | <a id="q113"></a>Phil, 18 Dec 2026, 08:21–08:29 GMT. “Q113: standardise a versioned, injective trace value codec for new traces; keep reading legacy words, and reject a legacy word only where it is ambiguous for the property being checked”. | [Versioned payloads and property-specific legacy checks](0457-trace-capture.guide.md). |
| Q114 | <a id="q114"></a>Phil, 18 Dec 2026, 08:21–08:29 GMT. “Q114: promote all six groups to joint public guarantees, each conditional on its listed premises, matching how Q110 and Q111 widened the surface”. | [Bounded joint profiles and their component projections](0458-joint-profiles.guide.md). |
| Q115 | <a id="q115"></a>Phil, 18 Dec 2026, 08:21–08:29 GMT. “Q115: the audit may discharge a joint premise only when a composition exactly matches one of the six promoted groups and every listed premise is supplied; anything else keeps the notice”. | [This replaces the earlier two environment exemptions](0458-joint-profiles.guide.md). |
| Q116 | <a id="q116"></a>Phil, 18 Dec 2026, 09:03–09:07 GMT. Close the [measured gaps](0459-composition-assessment.guide.md) across 253 contract pairs. Start with the eight pilot families and re-estimate after commit and queue. | Prove the composition premises or provide a bounded joint check. Rule any residuals. Preserve Q111, Q111a, Q114 and Q115. See the [pair register and strict gate](0476-composition-coverage.guide.md). |
| Q117 | <a id="q117"></a>Phil, 18 Dec 2026. Show every allowed failure class, its ruling or question, witnesses per configuration and totals in gate summaries and final or round reports citing the gate. | [Gate reporting](0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report) preserves grading, allowances and model bounds. Step 2 retains [queue and root](0462-composition-root.explainer.md#runtime-correspondence), [registration](0019-external-store.explainer.md#b5), [reader](0463-composition-store.explainer.md#b4) and [write fence](0464-composition-resource.explainer.md#r-408) correspondence. Further sweeps and wider model bounds await the tla-ts upgrade. |
| Q118 | <a id="q118"></a>Phil, 18 Dec 2026. Keep the React pin and 19.3.1. Retire Java checking. | [Decision and addenda](0478-checker-choice.explainer.md#decision-record) and [checker comparison](0478-checker-choice.explainer.md#decision-under-q118). |
| Q119 | <a id="q119"></a>Phil, 18 Dec 2026, 16:49 GMT. Rename the two failure categories and show resolution separately. | Use MODEL-CORRECTION and CALLER-CONTRACT-BREACH. [One status per ruling](#resolution-status) and a filterable ledger. Assess peer ranges without changing the reference pins. |
| Q121 | <a id="q121"></a>Phil, 18 Dec 2026, 16:58 GMT. Use a required TypeScript peer range for the compiler API. | Allow `^6.0.3` in installed projects, keep 6.0.3 for development and leave the React reference stack pinned. See [installed dependencies](0001-project-setup.guide.md#installed-dependencies). |
| Q122 | <a id="q122"></a>Phil, 18 Dec 2026, 17:10 GMT. Use the MIT licence from gqqql. Review the release scan outside the React bug drafts, assess the original R-371 evidence and evaluate formatting and linting. | [LICENSE](../LICENSE) replaces the unrelated attribution in e0f75690. This supersedes the licence instructions in [Q80](#q80) and [Q104](#q104). The package remains private and unversioned. |

The next free question is Q123. Q120 is already allocated.

<!-- Ruling records -->

## Q4 review sign-off

- [R-039](0013-root-schedule.explainer.md#r-039) remains REACT-BUG. The owner confirmed the classification.
- [R-158](0010-update-queue.explainer.md#r-158) remains REACT-BUG. The owner signed off the React 19.3.1
  publication difference as previously a bug and unintended. The exact
  release allowance still applies.
- [Row 70 under R-104](0090-flight.explainer.md#r-104) is accepted for end review under Q70.
  The owner accepted it as a reasonable boundary and an assumption of data
  ownership in JavaScript state. The historical correspondence evidence
  retains its recorded scope.

See the [end-review evidence digest](0003-sources-and-rulings.explainer.md#end-review-evidence)
for the cross-checks and broader-check follow-up.

The [category tables](#category-counts) link each numbered ruling to its
owning LLP. The historical reference to the former ledger in Decisions
refers to these records. See [LLP 0002](0002-using-llp-in-react-tla.guide.md#pairing-review-rulings)
for the separate pairing dispositions.

[R-092 in LLP 0093](0093-flight-wire.explainer.md#r-092) is the Map bug.
The [historical R-092 in LLP 0133](0133-flight-date-symbol.explainer.md#authored-date-round-trip-historical-r-092)
qualifies only the authored Date round trip.

## Plan 17 end-of-run rulings digest

The [category ledger](#category-counts) indexes each of 314 ruling headings
once. The six primary categories account for 281 entries. The other 33
record qualifications, observation boundaries, correspondence gaps,
coverage and refresh evidence. Q64 and Q65 are separate bug decisions.
The [local drafts](#existing-drafts-and-notes) cover all 15 bug rulings,
both decisions and four documentation topics. Nothing has been filed.

The Q4 review baseline is react-tla `620569a417a34ccce65dd339d9140e47921e1727`.
All 125 distinct IDs in its reference scan had matching headings. The original
inventory is archived at `1a41df10a89ddde26777898639dc76d01fe8f4f6`.
Historical observations at `f732f2ad70f3334c7631b4cf7da413b0471521ea` retain
their original scope. [Q118](0478-checker-choice.explainer.md#decision-under-q118)
keeps React at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and the black-box
release at 19.3.1. The R-157 and R-158 release witnesses are already
corrected on the pin. R-407 separately records intermediate observations.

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
  fail. R-379's warnings remain advisory under Q112.
- [CALLER-CONTRACT-BREACH](#caller-contract-breach) identifies a caller, adapter
  or trace outside a named obligation. The seven cases have different
  owners. The following table distinguishes their outcomes. No entry
  calls for weakening a check to admit the failing input.

| Case | What is resolved here | Continuing limit |
| --- | --- | --- |
| [R-361](0040-render-commit-cycle.explainer.md#r-361) | The checker rejects reordered passive callbacks. | The faulty adapter was planted. |
| [R-364](0443-release-capture.guide.md#r-364) | Stable schedules pass, changed hook lists and stale projections fail. Retry reporting distinguishes recovery. | These are small fixture implementations. |
| [R-371](0446-store-boundary.explainer.md#r-371) | The hook and settled-resource obligations and failing schedules are identified. | The external Legend-State binding at `2b808d1a47ab` violated them. No external fix is established. A passing selector batch does not settle these schedules. |
| [R-374](0447-store-attempt.explainer.md#r-374) | The leak control fails and the clean fixture disposes its last registration. | The separate shared-process listener observation remains UNDOCUMENTED. |
| [R-381](0450-evidence.guide.md#r-381) | Exceptions, diagnostic-only results and silent listener leaks are distinguished. | Conditional hook fixtures intentionally break the premise. |
| [R-408](0464-composition-resource.explainer.md#r-408) | The caller must fence writes through publication. The post-seal write is excluded. | A coherent first frame can be stale without that fence. |
| [R-414](0477-commit-errors.explainer.md#r-414) | Both public examples use admitted relations and pass the audit. | The internal commit-error profile still uses private helpers. |

### Q4 review sign-off (digest)

- R-039 remains REACT-BUG. The owner confirmed the classification.
- R-158 remains REACT-BUG. The owner signed off the React 19.3.1 difference as
  previously a bug and unintended. The exact release allowance still applies.
- Row 70 is accepted for end review under R-104 and Q70. The owner accepted
  the boundary and the assumption of data ownership in JavaScript state.
  The historical correspondence evidence retains its recorded scope.

See the [ledger sign-off](0003-sources-and-rulings.explainer.md#q4-review-sign-off).

### End-review evidence

- **Row 70.** R-104 gives finite credit in its recorded scope and keeps
  a public delivery correspondence gap under R-100 and R-153. The archive
  has two 156-byte words, 105 abstract default-reader orders and a
  historical 243,750-state check. That executable profile is outside
  landed ancestry. The public parser path can pass a view whose backing
  allocation is still retained elsewhere, and enqueue may detach that
  allocation. The missing evidence is a supported public delivery path
  with exclusive storage and both completed default drains of the same
  reader program. The owner accepted the boundary for Q70 end review. See the
  [Plan 14b Row 70 review](0090-flight.explainer.md#r-104-row-70-plan-14b) and
  [LLP 0259](0259-flight-paired-stream-isolation.explainer.md).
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
  R-158. The owner resolved both questions in the sign-off above.

### React bug evidence check

This is a check of the existing findings and their stated premises.
Replay used existing fixtures and build artifacts where available. The
archived public Node observations cover the original common Flight
behavior at the binding in those captures. No additional binding
coverage is claimed.

| Recorded finding | Cross-check | Review disposition |
| --- | --- | --- |
| R-039 | At the refreshed pin the archived `gesture-ordinary-keeps-detached-transition-task` fixture still reaches a null root callback with one pending callback, then logs the transition and gesture during an otherwise idle flush and leaves lane 64. Replayed in development and production with both hosts. | The symptom still reproduces. The ledger labels the violated suspension boundary COMMENTED and the replay OBSERVED. The owner confirmed the bug classification at Q4 end review. The rerun checks the named first trigger. |
| R-092 | The original word loses the Map alias in both modes on the pin and 19.3.1. Eight of 24 delivery orders preserve it after drain in each run. | The result changes a Map into null, outside the ordinary identity waiver. See the [replay](0093-flight-wire.explainer.md#r-092). |
| R-093 | The collection admission audit holds the authored iteration fixed and changes only the two admitted delivery orders. The partition splits or stays shared. R-156 records the refreshed pin replay and the strict report retains two exact FAILs. | The completed Map and Set partition remains observable under Q53. Refreshed-pin evidence is the recorded Plan 14c replay. |
| R-096 | React 19.3.1 production replay reproduced positions 1 and 4 as null under early demand and shared under late demand. The 243-byte word digest, surviving bytes and FormData order match. R-156 records refreshed-pin corroboration. | A missing completed value exceeds the qualified identity and metadata observations. The exact combined pair remains enrolled. |
| R-157 | React 19.3.1 replay in both modes replaces only the long lone surrogate in the configured cases. The archived refreshed pin retains U+D800 through the JSON route. | The release changes the actual code unit on round trip. Main already corrects this witness. |
| R-158 | Each generated `useState` release/host/mode row records 382 exact extra trailing copies of the final publication. The corresponding main rows pass. The strict allowance verifies the shape. | The release discrepancy is real and the main fix is recorded. The ledger supplies a queue publication requirement; no independent public promise of a precise publish count was found in the cited evidence. The owner signed off the release behavior as a historical bug. |
| Q64 and Q65, confirmed by R-156 | The existing pin-refresh runner in React 19.3.1 production reproduces the A3 terminal outcome split and A2 item versus rejection split under their respective audited schedules. The refreshed-pin production results are archived in Plan 14c. | These affect serviced outcomes, so the Q63 comparison keeps each difference. The exact decisions and allowances stand. |

The Q118 production replays on both builds reproduced Q64, Q65 and
R-096. The text control for R-157 also ran in development. Use
`pnpm flight pin-refresh --mode production -- main .react` and
`pnpm flight pin-refresh --mode production -- release .react`.
The command name refers to the [original refresh](0090-flight.explainer.md#pin-refresh-evidence).
It reads the prepared bundles without advancing the pin.

### Existing drafts and notes

**Flight delivery and identity**

- [Q64 — Flight’s third iterator read can reject or complete depending on delivery](../docs/support/react-bug-q64-draft.md)
- [Q65 — Changing Flight pipe timing can replace a null item with a rejection](../docs/support/react-bug-q65-draft.md)
- [R-092 — Flight can leave a cyclic Map entry pointing to null after the stream ends](../docs/support/react-bug-r092-draft.md)
- [R-093 — Flight splits a shared Map or Set when the bare promise settles first](../docs/support/react-bug-r093-draft.md)
- [R-096 — Early demand can replace repeated Blob and FormData values with null in Flight](../docs/support/react-bug-r096-draft.md)

**Experimental scheduling, JSX and server behavior**

- [R-039 — A queued root callback escapes cancellation during a suspended gesture commit](../docs/support/react-bug-r039-draft.md)
- [R-217 — Experimental server startTransition throws before calling its scope](../docs/support/react-bug-r217-draft.md)
- [R-236 — Production JSX tests the separate key while processing a spread key](../docs/support/react-bug-r236-draft.md)
- [R-242 — Flight emits the taint error but leaves the Node output open](../docs/support/react-bug-r242-draft.md)

**Published tools and compiler behavior**

- [R-291 — jest-react 0.18.0 imports a missing internal test utility](../docs/support/react-bug-r291-draft.md)
- [R-334 — Compiler healthcheck omits a component with a Hook error](../docs/support/react-bug-r334-draft.md)
- [R-336 — React MCP server rejects compile requests with the locked SDK](../docs/support/react-bug-r336-draft.md)
- [R-348 — The JavaScript compiler still emits a cache with noEmit enabled](../docs/support/react-bug-r348-draft.md)
- [R-351 — The first compiler guard cannot read the React 19 dispatcher](../docs/support/react-bug-r351-draft.md)
- [R-352 — A mounted component disappears from the compiler render counter registry](../docs/support/react-bug-r352-draft.md)

**Release regression tests already passing on the pin**

- [R-157 — React 19.3.1 Flight changes a lone surrogate at the end of a long string](../docs/support/react-bug-r157-draft.md)
- [R-158 — An interrupted identity update can repeat a useState publication in 19.3.1](../docs/support/react-bug-r158-draft.md)

**Documentation clarifications**

- [R-001 — Spell out the notification premise for external store consistency](../docs/support/react-docs-r001-draft.md)
- [R-002 — Clarify how render-time state adjustments interact with deferred updates](../docs/support/react-docs-r002-draft.md)
- [R-072 — Clarify which host values a layout cleanup can observe](../docs/support/react-docs-r072-draft.md)
- [R-412 — Clarify which effects still run when setup or cleanup throws](../docs/support/react-docs-r412-draft.md)

Q54 superseded the [R-087 undefined-field draft](0093-flight-wire.explainer.md#undefined-record-fields).

### Documentation gaps

- [R-001](0019-external-store.explainer.md#r-001) qualifies the Transition caveat.
- [R-002](0010-update-queue.explainer.md#r-002) and [R-003](0010-update-queue.explainer.md#r-003) cover render adjustments.
- [R-072](0040-render-commit-cycle.explainer.md#r-072) and [R-073](0040-render-commit-cycle.explainer.md#r-073) cover layout cleanup.

### Q118 verification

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
passed, 2,120 skipped and 17 matched the [allow-list](../conformance/allowed.json).
Neither the allow-list nor the report snapshots changed.

| Ruling | Class | Witnesses per configuration | Allowed rows | Witnesses |
| --- | --- | --- | ---: | ---: |
| Q64 | rejecting-repeatable-surplus-next | 1 on pin production mutation | 1 | 1 |
| Q65 | late-pipe-owed-item | 1 on pin production mutation | 1 | 1 |
| R-002 | retain-render-adjustments | 1 on each build × mode × host | 8 | 8 |
| R-093 | map-bare-field-alias | 1 on pin production mutation | 1 | 1 |
| R-093 | set-bare-field-alias | 1 on pin production mutation | 1 | 1 |
| R-096 | blob-formdata-root-alias | 1 on pin production mutation | 1 | 1 |
| R-158 | generated queue | 382 on each release mode × host | 4 | 1,528 |
| **Total** | | | **17** | **1,541** |

### Resolution status

Every R-number below has exactly one status. It applies to the primary
ruling, even when the evidence describes multiple controls or historical
drafts. For instance R-087 retains the accepted projection after the draft
was withdrawn. R-371 concerns a particular external binding. R-408 limits
the caller's write window. No status describes a new conformance run.

| Status | Count | Meaning |
| --- | ---: | --- |
| CORRECTED | 63 | The model, observer, evidence or caller was corrected locally. |
| SUPERSEDED | 2 | A later decision or ruling replaces the earlier rule or scope. |
| EXPECTED-REJECTION | 4 | A deliberately invalid caller or adapter exercises the stated obligation. |
| EXTERNAL-FINDING | 14 | The named external build or binding showed the finding. An external fix remains unverified here. |
| FIXED-ON-PIN | 2 | The witness persists on the named release and is corrected on the React pin. |
| ACCEPTED | 73 | The recorded interpretation is retained under its stated assumptions. |
| RECORDED | 21 | The observation or replay stands. It supplies no new guarantee or fix. |
| BOUNDED | 102 | The result is limited to the checked profiles or the stated cutoff argument. |
| SCOPED | 30 | A qualification, observation boundary or coverage decision limits the claim. |
| EVIDENCE-GAP | 3 | The stated correspondence lacks a concrete witness even where the limit is accepted. |

Use `pnpm exec react-tla explain rulings` for JSON. Each object has an
`id`, `category`, `status`, `scope`, `disposition`, `evidence` (package-relative
LLP anchor) and `line` (ledger location). The two former category names
are accepted as filter and lookup aliases under Q119. Q-number decisions
remain separate. Use `explain R-371` to inspect the supporting text.

### Category counts

| Recorded category | Count |
| --- | ---: |
| REACT-BUG | 15 |
| UNDOCUMENTED | 20 |
| INTENDED | 74 |
| Q69 checked bound | 102 |
| MODEL-CORRECTION | 63 |
| CALLER-CONTRACT-BREACH | 7 |
| Contract qualification | 4 |
| Observation boundary | 9 |
| Correspondence gap | 3 |
| Coverage ruling | 16 |
| Refresh confirmation | 1 |
| **Total** | **314** |

### REACT-BUG

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-039](0013-root-schedule.explainer.md#r-039) | A queued task can restart a suspended gesture commit without a new update. | Historical experimental-pin finding. Refresh confirmation is separate from the old capture. | EXTERNAL-FINDING |
| [R-092](0093-flight-wire.explainer.md#r-092) | A nested Map alias can remain null after all rows and handlers drain. | Both modes reproduce on bd1b10d8245d and 19.3.1. Eight of 24 orders preserve the alias. | EXTERNAL-FINDING |
| [R-093](0096-flight-wire-collections.explainer.md#r-093) | Bare-result-first Map or Set delivery can split an alias that field-first delivery preserves. | Two exact pinned failures stay enrolled and were rechecked at refresh. | EXTERNAL-FINDING |
| [R-096](0245-flight-native-constructor-row.explainer.md#r-096) | Early demand can leave repeated Blob and FormData destinations null after clean EOF. | Exact combined pinned failure stays enrolled and was rechecked at refresh. | EXTERNAL-FINDING |
| [R-157](0327-flight-lone-surrogate.explainer.md#r-157) | React 19.3.1 replaces a lone surrogate in outlined text with the replacement character. | Fixed on the refreshed main pin. | FIXED-ON-PIN |
| [R-158](0010-update-queue.explainer.md#r-158) | React 19.3.1 can publish a trailing duplicate after an interrupted identity-only render. | Corrected for `useState` on refreshed main. See [R-166](0010-update-queue.explainer.md#r-166) for `useReducer`. Exact generated release difference stays enrolled. | FIXED-ON-PIN |
| [R-217](0405-request-cache.explainer.md#r-217) | The experimental server startTransition throws before entering an empty callback. | Both pinned modes read types on an undefined transition. Release omits the server export. | EXTERNAL-FINDING |
| [R-236](0410-element-inputs.explainer.md#r-236) | Production JSX checks the separate argument while selecting a spread optimistic key. | The pinned client and server either throw or keep the wrong key. Development honors config precedence. | EXTERNAL-FINDING |
| [R-242](0411-flight-observations.explainer.md#r-242) | A tainted one-byte view rejects the client root but leaves an unpaid definition. | The pinned Writable remains open through eight immediate turns, abort and a further turn. | EXTERNAL-FINDING |
| [R-291](0426-test-output.explainer.md#r-291) | Published jest-react 0.18.0 imports an unavailable internal console mock. | Both modes fail before the controlled run supplies just that dependency. | EXTERNAL-FINDING |
| [R-334](0437-compiler-health.explainer.md#r-334) | Compiler healthcheck omits a Hooks error from the component total. | The stale severity switch throws and the file catch suppresses that diagnostic. | EXTERNAL-FINDING |
| [R-336](0438-compiler-tools.explainer.md#r-336) | Locked MCP SDK rejects compile arguments before the handler runs. | The Zod 3 validator expects a method missing on the Zod 4 arguments. The aligned schema control reaches the handler. | EXTERNAL-FINDING |
| [R-348](0440-plugin-entry.explainer.md#r-348) | The JavaScript plugin emits a cache despite noEmit on the annotated array function. | Both backends suppress the import with explicit lint mode. Rust also suppresses it under noEmit. | EXTERNAL-FINDING |
| [R-351](0441-compiler-helpers.explainer.md#r-351) | The first compiler guard frame reads the former dispatcher shape. | Both tested React runtimes throw before frame installation. | EXTERNAL-FINDING |
| [R-352](0441-compiler-helpers.explainer.md#r-352) | An updated component drops out of the render counter registry. | The retained ref prevents registration after cleanup and clearing misses the live cell. | EXTERNAL-FINDING |

### UNDOCUMENTED

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-001](0019-external-store.explainer.md#r-001) | Silent mid-render external store writes can tear. | Q6 qualifies the invariant to notifying stores. | RECORDED |
| [R-002](0010-update-queue.explainer.md#r-002) | A render adjustment disappears when an earlier deferred request finally applies. | Exact unqualified retention failures stay enrolled. | RECORDED |
| [R-003](0010-update-queue.explainer.md#r-003) | An eager setter can carry a render adjustment from an attempt that never published. | The updated contract includes inherited calculations. | RECORDED |
| [R-031](0013-root-schedule.explainer.md#r-031) | The gesture's own scheduling microtask can leave a gesture callback pending. | Q47 and R-033 narrow follow-up scheduling. Stable 19.3.1 lacks the entry. | RECORDED |
| [R-097](0245-flight-native-constructor-row.explainer.md#r-097) | FormData File decoding can lose authored names and regenerate timestamps. | B3 and R-182 check the receiver fields for two authored pairs. Q54 still gives no equivalence waiver. | RECORDED |
| [R-183](0133-flight-date-symbol.explainer.md#r-183) | A nonfinite Date is null in a nested slot and a nonfinite Date when bare. | Primary 7 distinct states and alternate 4. Pin and React 19.3.1 agree in both modes. | RECORDED |
| [R-202](0401-dom-hints.explainer.md#r-202) | A null second argument to prefetchDNS throws in development. | Production emits a DNS link. Both builds agree on this unsupported call. | RECORDED |
| [R-206](0402-test-selectors.explainer.md#r-206) | A test name and substring can match on one node while the diagnostic reports a missing substring. | Both builds distinguish the diagnostic from the query. | RECORDED |
| [R-207](0402-test-selectors.explainer.md#r-207) | Describing an unmatched descendant selector can exhaust the stack. | The named custom host query observes RangeError on both builds. | RECORDED |
| [R-208](0402-test-selectors.explainer.md#r-208) | Observer updates compare against the setup targets on each development commit. | The production builds skip commit updates in the checked trace. | RECORDED |
| [R-218](0405-request-cache.explainer.md#r-218) | Flight use on null reaches the client-reference brand check. | Both builds distinguish that TypeError from the unsupported-number diagnostic. | RECORDED |
| [R-223](0406-reconciler-entry.explainer.md#r-223) | A missing form marker during hydration can produce two recoverable error reports. | Both sources give one development report and two production reports. | RECORDED |
| [R-230](0408-dom-forms.explainer.md#r-230) | A null idle host status fails on reading then after the pending layout. | Both builds reproduce the failure. The non-null idle control settles. | RECORDED |
| [R-237](0410-element-inputs.explainer.md#r-237) | An optimistic slot in a pair retains state after a second replacement. | The single child saves the new key and remounts on the next change. | RECORDED |
| [R-250](0414-hydration-entry.explainer.md#r-250) | The Fragment containment helper accepts an unrelated sibling as its second argument. | All four builds reproduce the result. The reverse helper excludes the sibling. | RECORDED |
| [R-322](0434-memo-attempts.explainer.md#r-322) | Invalid length changes reuse equal prefixes. | Adding a list warns in development while removing it is silent. | RECORDED |
| [R-327](0435-act-continuations.explainer.md#r-327) | A rejected development act can leave work for the next successful scope. | An empty scope drains the outstanding mount and effect on both builds. | RECORDED |
| [R-349](0440-plugin-entry.explainer.md#r-349) | The unannotated input with target 30 throws only in the JavaScript plugin. | The Rust plugin passes this program through unchanged. | RECORDED |
| [R-412](0477-commit-errors.explainer.md#r-412) | Throwing layout and passive callbacks. | Stop only the failed setup list and consume each installed destroy once. [Documentation draft and repro](../docs/support/react-docs-r412-draft.md). | RECORDED |
| [R-407](0010-update-queue.explainer.md#r-407) | Release and pin can select different intermediate updates. | Keep all 32 nonduplicate differences outside the four-operation gate. | RECORDED |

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
| [R-084](0093-flight-wire.explainer.md#r-084) | Production omits Error content, while development keeps the configured content. | Q54 permits the documented redaction. | ACCEPTED |
| [R-085](0093-flight-wire.explainer.md#r-085) | Development Error stack projection filters selected frames. | Q54 permits the documented stack projection. | ACCEPTED |
| [R-086](0093-flight-wire.explainer.md#r-086) | Development supplies a diagnostic for an empty Error message. | Q54 records the documented receiver projection. | ACCEPTED |
| [R-087](0093-flight-wire.explainer.md#r-087) | Plain records lose enumerable own fields whose value is undefined. | Q54 supersedes the draft. The accepted field projection still preserves array positions. | ACCEPTED |
| [R-089](0094-flight-ordered-terminal.explainer.md#r-089) | Byte-stream writes may be split or merged into different reader chunks. | Ordered bytes and the serviced terminal are the observation. | ACCEPTED |
| [R-166](0010-update-queue.explainer.md#r-166) | The interrupted `useReducer` words still publish a trailing duplicate on the pin and React 19.3.1. | A later render may use a different reducer. The R-158 correction is specific to `useState`. | ACCEPTED |
| [R-203](0401-dom-hints.explainer.md#r-203) | Development diagnoses invalid hint inputs. | The production calls omit diagnostics. The DOM checks distinguish ignored and forwarded inputs. | ACCEPTED |
| [R-210](0403-ledger-aggregation.explainer.md#r-210) | Ledger availability depends on the server entry. | The pin exposes all seven exports and React 19.3.1 omits them in both modes. | ACCEPTED |
| [R-214](0404-client-wrappers.explainer.md#r-214) | The prefixed optimistic export warns on every development invocation at the pin. | React 19.3.1 omits the alias and exposes the ordinary hook. | ACCEPTED |
| [R-216](0405-request-cache.explainer.md#r-216) | Experimental cache lookups and server transition exports differ by release channel. | Release omits those exports and diagnoses an unsupported refresh seed in development. | ACCEPTED |
| [R-222](0406-reconciler-entry.explainer.md#r-222) | Key, error and strict lookup diagnostics depend on mode. | Production omits development advice and environment binding. | ACCEPTED |
| [R-227](0407-dom-entry.explainer.md#r-227) | Mode diagnostics, strict render count, comment validator and FB error dialog defaults. | The WWW validator admits the mount marker. Both public clients reject it. | ACCEPTED |
| [R-229](0408-dom-forms.explainer.md#r-229) | Reset request outside a transition and invalid form targets. | Development warns on the synchronous request. Invalid targets fail in both modes. | ACCEPTED |
| [R-232](0408-dom-forms.explainer.md#r-232) | Empty-manifest action decoding with two unknown IDs. | Both reject. The application uses decoded fields and a local handler table under Q18. | ACCEPTED |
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
| [R-383](0451-commit-observations.explainer.md#r-383) | Original group evidence. | Scope superseded by [R-394](0458-joint-profiles.guide.md#r-394) under Q114 and Q115. | SUPERSEDED |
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

### Q69 checked bound

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-098](0093-flight-wire.explainer.md#r-098) | Five captured cyclic authors have bounded ownership and completed-observation correspondence. | Credit only the audited cyclic scope. | BOUNDED |
| [R-099](0237-flight-evaluated-host.explainer.md#r-099) | Evaluated host and lazy author profiles cover synchronous and suspended cases. | Credit exactly the checked source and receiver profiles. | BOUNDED |
| [R-103](0090-flight.explainer.md#r-103) | Five reservation and lifecycle rows have exact finite witnesses and named gaps. | Q70 accepted for landing, with remaining correspondence in R-153. | BOUNDED |
| [R-104](0090-flight.explainer.md#r-104) | Four stream-drain and terminal rows have finite credit with named gaps. | Q70 accepted for landing. The owner accepted the Row 70 ownership boundary on 13 Dec. | BOUNDED |
| [R-105](0090-flight.explainer.md#r-105) | Async sequence and rejecting iterator results apply only to listed programs and cuts. | Q64 and Q65 remain failed. The other named cells stay open. | BOUNDED |
| [R-106](0098-flight-wire-constructors.explainer.md#r-106) | Four producer dispositions bound native definitions, constructors and joint production. | Only checked scopes have credit. Correspondence gaps remain. | BOUNDED |
| [R-107](0090-flight.explainer.md#r-107) | Ordinary replies, action invocation and form state have finite coverage. | Respect the transport and entry-point boundaries. | BOUNDED |
| [R-108](0090-flight.explainer.md#r-108) | Configured Flight observation, hint, rejecting-iterator and scalar-return profiles have finite credit. | Accepted as final bounded dispositions under Q70. | BOUNDED |
| [R-109](0090-flight.explainer.md#r-109) | Configured publication, re-split, return and surplus profiles have finite credit. | Accepted as final bounded dispositions under Q70. | BOUNDED |
| [R-110](0090-flight.explainer.md#r-110) | Flight entry transport and transport steps have exact finite checks. | Accepted as final bounded dispositions under Q70. | BOUNDED |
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
| [R-153](0090-flight.explainer.md#r-153) | Plan 14b preserves finite credit and named Flight correspondence gaps. | The owner accepted the Row 70 ownership boundary at Q4 end review. | BOUNDED |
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
| [R-010](0010-update-queue.explainer.md#r-010) | A generated two-group transition trace can lose a required allocation distinction. | Q29 regression and group-order controls recorded. | CORRECTED |
| [R-011](0011-lanes.explainer.md#r-011) | One render can clear all lanes in an entangled queue. | Both retained and drained queue cases are checked. | CORRECTED |
| [R-012](0011-lanes.explainer.md#r-012) | Disappeared lanes alone cannot prove an arbitrary entanglement. | Trace check uses the actual queue evidence. | CORRECTED |
| [R-021](0012-scheduler.explainer.md#r-021) | Equal scheduler expirations break ties by scheduling order. | Scheduling counter and mutation control enrolled. | CORRECTED |
| [R-022](0012-scheduler.explainer.md#r-022) | A running Scheduler callback can schedule another task. | The model admits child callbacks. | CORRECTED |
| [R-023](0012-scheduler.explainer.md#r-023) | Generated scheduler logs were compared against themselves. | Corrected oracle compares independent observations. | CORRECTED |
| [R-032](0013-root-schedule.explainer.md#r-032) | The earlier sync-only microtask rule missed gesture work selected in a follow-up walk. | Withdrawn under Q47 and superseded by R-033. | SUPERSEDED |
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
| [R-155](0000-boundaries.explainer.md#r-155) | Corrected the projected element record and the package inventory. | The Plan 14b replay and inventory record the corrections. | CORRECTED |
| [R-160](0328-devtools-hook.explainer.md#r-160) | Deletion can trigger a post-commit callback even without a user passive effect. | The initial replay expectation was corrected. | CORRECTED |
| [R-161](0329-library-selector-store.explainer.md#r-161) | The selector embedding compared numeric values with a string sentinel. | The adapter preserves equality and uses the leaf contract for differing selectors. | CORRECTED |
| [R-162](0330-library-cache-router.explainer.md#r-162) | The router invariant demanded pending immediately at navigation rather than at publication. | The replay distinguishes the old view from the next publication. | CORRECTED |
| [R-164](0330-library-cache-router.explainer.md#r-164) | The initial router model admitted navigation before mount. | The guarded model rejects a premature reveal that its scratch mutant accepts. | CORRECTED |
| [R-165](0329-library-selector-store.explainer.md#r-165) | A stale repeated selector frame could stutter past the initial checker. | Each observed frame now checks the publication rule. | CORRECTED |
| [R-167](0044-suspense-transitions.explainer.md#r-167) | A fallback preserves the committed primary fields or the empty fields before first reveal. | Corrected `SuspenseTransitionsEnvironment!PublishFallback` to change only the view. The contract already admitted React's frame. | CORRECTED |
| [R-173](0333-usereducer-bailout.explainer.md#r-173) | The reducer trace lost initializer inputs and Strict Mode order. | Check the argument, stored result and interleaved calls. Primary 121 distinct states and alternate 9. | CORRECTED |
| [R-174](0334-usedeferredvalue-objectis.explainer.md#r-174) | A deferred render could be counted without its host publication. | Compare complete committed sequences and reject the dropped background frame. | CORRECTED |
| [R-175](0335-useoptimistic-passthrough.explainer.md#r-175) | A parent bailout hid equal passthroughs and draining could retire the identity action. | Offer props directly, check both reducer inputs and observe completion. | CORRECTED |
| [R-176](0336-context-objectis.explainer.md#r-176) | Parent and child renders masked the context comparison. | Update the provider around a stable child and check the committed reading under Q35. | CORRECTED |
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
| [R-371](0446-store-boundary.explainer.md#r-371) | Legend-State binding schedules observed outside the model. | At Legend-State 2b808d1a47ab, a single selector call changed hook order. Falsy and rejected cases retained fallback through the observed retries under the caller’s settlement requirement. An external fix is unverified. | EXTERNAL-FINDING |
| [R-374](0447-store-attempt.explainer.md#r-374) | Planted hydration listener leak. | Reject abandoned tracking after recovery. | EXPECTED-REJECTION |
| [R-381](0450-evidence.guide.md#r-381) | Conditional hook schedules. | Separate diagnostics, exceptions and listener leaks. | EXPECTED-REJECTION |
| [R-408](0464-composition-resource.explainer.md#r-408) | Renderer writes during commit preparation. | Enforce the caller write fence through publication. | SCOPED |
| [R-414](0477-commit-errors.explainer.md#r-414) | Boundary caller examples used private relations. | Keep the render examples auditable and identify the internal commit-error check. | CORRECTED |

### Contract qualification

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-082](0093-flight-wire.explainer.md#r-082) | An ArrayBuffer and its view can lose shared backing storage across Flight. | Q52 ignores backing-buffer identity in the specified domain. | SCOPED |
| [R-083](0093-flight-wire.explainer.md#r-083) | Two ordinary fields can decode as distinct wrappers for one authored record. | Q53 qualifies ordinary record identity. | SCOPED |
| [R-088](0112-flight-ordinary-end-to-end.explainer.md#r-088) | Completed decode can agree while a reveal-history renderer ends with a different tree. | Q61 restricts final-tree convergence to history-independent renderers. | SCOPED |
| [R-090](0093-flight-wire.explainer.md#r-090) | Repeated authored arrays in separately ordered stream items may decode as distinct arrays. | Q53 applies to the checked occurrence pair. | SCOPED |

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
| [R-100](0259-flight-paired-stream-isolation.explainer.md#r-100) | The public byte-stream isolation check for Row 70 is blocked. | R-104 and R-153 preserve the correspondence evidence. The owner accepted the ownership boundary at Q4 end review. | EVIDENCE-GAP |
| [R-101](0263-flight-object-stream-development-bound.explainer.md#r-101) | Zero-length owned-view header cuts lack all required concrete readiness correspondences. | Still open alongside R-104 Row 65. | EVIDENCE-GAP |
| [R-102](0093-flight-wire.explainer.md#r-102) | The fulfilled-byte offset at producer error lacks a same-program concrete comparison. | Still open alongside R-104 Row 69. | EVIDENCE-GAP |

### Coverage ruling

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-120](0000-boundaries.explainer.md#r-120) | Class lifecycle, state, updater and shallow comparison were referred to Plan 13. | See Plan 13 finite dispositions R-130–R-133. | SCOPED |
| [R-121](0000-boundaries.explainer.md#r-121) | ViewTransition, gestures and compiler memo cache were referred to Plan 14. | See R-143 and R-144 for selected profiles. | SCOPED |
| [R-122](0000-boundaries.explainer.md#r-122) | Plan 11 inventoried unmodeled API families for expansion. | Use the current API map and R-154 for residual scope. | SCOPED |
| [R-123](0000-boundaries.explainer.md#r-123) | Partly covered APIs retain their original finite behavior and missing facets. | Use the current coverage map rather than treating assignment as coverage. | SCOPED |
| [R-124](0000-boundaries.explainer.md#r-124) | Version and private internals are build surface entries. | Consult Plan 14 dispositions for the separately named APIs. | SCOPED |
| [R-125](0000-boundaries.explainer.md#r-125) | Flow aliases in the literal index are erased from the runtime entry points. | Inventory only. | SCOPED |
| [R-126](0000-boundaries.explainer.md#r-126) | DOM and Fabric event maps credit the existing bounded renderer profiles. | Broader coverage requires its own evidence. | SCOPED |
| [R-138](0073-dom-mutation-host.explainer.md#r-138) | Legacy root entry points are absent from the inspected React DOM builds. | API-absence evidence, separate from legacy behavior. | SCOPED |
| [R-139](0070-host-config-contracts.explainer.md#r-139) | Renderer export tables credit specified contract projections. | Private and build markers remain separate. | SCOPED |
| [R-148](0000-boundaries.explainer.md#r-148) | Static compiler tooling and compatibility surfaces were inventoried. | Uncovered facets remain identified in the package map. | SCOPED |
| [R-149](0000-boundaries.explainer.md#r-149) | Test and inspection helpers have uncovered observation surfaces. | Review coverage, separate from runtime behavior claims. | SCOPED |
| [R-150](0000-boundaries.explainer.md#r-150) | Alternate hosts and platform adapters have uncovered behavior. | Preserve the pinned package scope and exclusions. | SCOPED |
| [R-151](0000-boundaries.explainer.md#r-151) | Element inspection, Refresh and cache helpers have residual coverage gaps. | Use the package coverage map. | SCOPED |
| [R-152](0000-boundaries.explainer.md#r-152) | The selector package and compatibility shim variants remain uncovered. | Plan 16 checks a library pattern at the core hook boundary. | SCOPED |
| [R-154](0000-boundaries.explainer.md#r-154) | Core runtime packages have the residual facets listed in the current API map. | Review only the named uncovered facets. | SCOPED |
| [R-185](0019-external-store.explainer.md#r-185) | Server snapshot selection, DOM hydration recovery and live subscription. | Primary 50 distinct states and alternate 20. Pin and React 19.3.1 agree in both modes. | SCOPED |

### Refresh confirmation

| Ruling and evidence | Observation or scope | Recorded disposition | Status |
| --- | --- | --- | --- |
| [R-156](0090-flight.explainer.md#r-156) | Q64, Q65, R-093 and R-096 retain the same enrolled failures at the refreshed pin. | Runtime replays corroborate the named profiles. | RECORDED |
