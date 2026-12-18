# Private source record

Source revision `40c2a7c8`. Historical wording, including superseded decisions, is preserved for traceability.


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
| Q121 | <a id="q121"></a>Phil, 18 Dec 2026, 16:58 GMT. Use a required TypeScript peer range for the compiler API. | Allow `^6.0.3` in installed projects, keep 6.0.3 for development and leave the React reference stack pinned. See [installed dependencies](../0001-project-setup.guide.md#installed-dependencies). |
| Q122 | <a id="q122"></a>Phil, 18 Dec 2026, 17:10 GMT. Use the MIT licence from gqqql. Review the release scan outside the React bug drafts, review the scope of external findings and evaluate formatting and linting. | [LICENSE](../../LICENSE) replaces the unrelated attribution in e0f75690. This supersedes the licence instructions in [Q80](#q80) and [Q104](#q104). The package remains private and unversioned. |

The next free question is Q123. Q120 is already allocated.


## Passage map

[passages.tsv](passages.tsv) records one row per affected line of the package at
`40c2a7c85f0a06f4f2ee26e764e1ece8820903b8`. The final two columns identify
the exact source file and line. The public location points to the
replacement section at cleanup or the nearest remaining passage for a
retired instruction. Several original passages may share a summary.
The decisions column lists IDs once per passage. The references column
counts each appearance, including link targets, code citations and Flight
schedule labels. Capture units, serialized Map tokens, symbol payloads
and variable names are data and do not count as decision references.

The source record above preserves historical paths relative to the owning
files. See [internal notes](review.md) for the draft index and estimates.

## Public documentation decisions

Decided by Phil, 18 December 2026.

- Q123 changes the status of the 13 remaining React findings to UPSTREAM-BUG. No ID or classification changes.
- Q124 publishes rationale in place of decision numbers and internal planning material. Keep the MIT copyright unchanged.
- Q125 keeps the source record and passage map in this directory, excluded from packages and public LLP checks.

## Checker history



## Q118 — tla-ts pass scope (Phil, 18 Dec 2026, 14:40 GMT)
Phil, widget answers to Lane, verbatim: "Portability: Drop the portability check entirely" and "Everything in one coordinator, ending with the rulings digest". Raised after Phil asked (14:36 GMT, t235u) what to do alongside the tla-ts upgrade, with the goal of being "done" with react-tla afterwards, and (14:39 GMT, t237u) whether TLC and tla-ts/everystate had ever disagreed. Record: the 10–11 Dec everystate switch matched 51/52 check.mjs cases and 796/816 shell cases exactly, with 10 ruled stop-point differences and 10 unfinished liveness cases; later Java TLC cross-checks agreed.
Decision: drop the Java TLC/SANY portability check from the Q117 held list. One warm Astra coordinator runs the whole final pass in this order: tla-ts upgrade and alignment (including model generation off 0.0.10); the remaining Q117 held items (companion-property register, general composition proofs and cutoff arguments, historical-limit and advisory triage); Plan 14c final React pin refresh and release re-check with a single strict gate; lifetime and replay coverage (P2); the 18 Dec loose ends (unclassified sweep discrepancies, the five-operation queue sweep and wider joint queue bounds partial work, unused R-406/R-407, joint-lanes.test.mjs:76 and LLP 0462:362, support drafts split between docs/support and conformance/); emptying docs into LLPs and TLA (t148u) and the usability and model-linking review (t151u); and ends with Plan 17, the rulings digest and polished docs/support drafts for Phil's end review. One Sol 6.2 read-only review at the end, not per step. Hard stops unchanged: publishing, licence, visibility, the 218-match scan and upstream filing stay with Phil. Next free Q is Q119 (Q120 already used).
Q118 addendum (Phil, 14:40 GMT, t238u, verbatim): "Ideally, we use everystate because it's fast and expose (and upgrade tla-ts). Java TLC/SANY probably just slows us down." Lane's reading: everystate becomes the sole model checker and is the checker exposed to consumers (package, CLI and docs); tla-ts is upgraded for model generation and proofs; Java TLC/SANY are removed as cross-checks and fallbacks, replacing the plan.md "TLC fallback" (Q12) for checking. Exposure changes stay local; publishing remains a hard stop.
Q118 addendum 2 (Phil, 14:41 GMT, t239u/t240u): "We should hence also check if we need to bump everystate?" / "Are there other dependencies to drop or upgrade?" Lane's call: the pass opens with a dependency audit of every pin in the repo and lockfile; upgrade each to its latest release where checks hold (everystate 0.4.13 and tla-ts 0.0.22 were latest on npm at 14:41 GMT; React 19.3.1 and react-reconciler 0.34.0 unchanged), drop anything only Java TLC/SANY or dropped work needed, and rule any verdict or state-count change from a checker bump. pnpm-only and the React-checkout yarn exception stay.
Q118 addendum 3 (Phil, 14:42 GMT, t241u, verbatim): "Is everystate@0.4.13 actually faster than tla-ts@0.0.22? Maybe we can drop everystate to simplify". Lane's call: the dependency audit opens with a head-to-head of everystate 0.4.13 and tla-ts 0.0.22's checker on react-tla's own profiles (verdicts, distinct-state counts, wall time on the same worker count, and support for liveness, fairness, symmetry and VIEW). If tla-ts matches every verdict and state count, and its suite time is not materially slower, drop everystate and use tla-ts alone; otherwise keep everystate as the checker. The comparison and the choice are recorded before any migration. Published benchmarks (everystate README, run 14 Dec on everystate 0.4.12) are its author's own numbers and do not decide this.
Q118 addendum 4 (Phil, 14:43 GMT, t242u, verbatim): "Keep in mind, we don't live in abundance. We should optimise for efficiency (ideally without affecting consumers of react-tla of course), but we need to ensure that we can perform this large pass efficiently". Lane's rules for the pass: the checker head-to-head runs on a representative sample (one or two profiles per model family plus the slowest and the liveness/refinement ones), not the whole suite; the checker and dependency choice is made before any migration, so the suite is migrated once; during steps only the affected models and tests run; the full suite and the strict gate run once, at the end, after the React pin refresh; work stays in the one warm coordinator with its own sub-agents, with no child T3 threads unless parallel work clearly saves time; one Sol 6.2 review at the end. Consumer-facing behaviour, public contracts and the package interface must not regress.
Q118 addendum 5 (Phil, 15:06 GMT, t244u, verbatim): "Let's defer this. react's repo will move all the time. We can stay on our pin". Plan 14c (final React pin refresh) is deferred and dropped from the final pass; react-tla stays on pin bd1b10d8245dafb4aa78bd459ea546464fd0faa0, with black-box checks on 19.3.1. The single full suite and strict gate at the end run on that pin.

## Historical release scan at 99b1cf30

Under [Q122](0003-sources-and-rulings.explainer.md#q122), repeat the P13
expressions over tracked regular files outside the upstream draft
directory. Count each expression independently. At c7c90e6c, 213 of the
218 flagged hits came from six retired planning and support files. The
five flagged passages in LLPs 0001, 0003 and 0138 have since changed.
Review the replacement records as well, since attribution moved with
the decisions. The new scan counts 2,000 hits in 110 files at 1,974
distinct starting positions.

| Group | Hits | Examples | Disposition |
| --- | ---: | --- | --- |
| Reference links and source fetch | 1,718 | React source index, build script | Retain citations and the pinned checkout location. |
| Schema, namespace and fixture URLs | 19 | Adapter schema identifier, Flight hint literals | Retain protocol identifiers and test inputs. |
| Technical and project roles | 200 | Fabric coordination, offline checkout arguments | Keep the terms and decision provenance. |
| Loopback and dummy addresses | 10 | DevTools socket, Git fixture author | Keep the eight local endpoints and two synthetic addresses. |
| Attribution and repository references | 53 | MIT notice, Q118 quotations | Two expressions overlap at 26 of the 27 locations. Keep the notice. Review consent for the quoted decisions and project references before distribution. |

The original expressions found no personal-root or temporary paths.
A separate check removed 25 relative scratch references from examples
and a compiler fixture. No credential signatures were found in the
supplemental pattern check. The three model-name mentions in the
[verbatim Q118 record](0478-checker-choice.explainer.md#decision-record)
remain for the same disclosure review. These checks cover the snapshot
only. They do not clear history or third-party rights.

## Release fixes passage map

The release-fixes brief groups the planning decisions Q129–Q132. The
crosswalk below preserves that group without assigning a narrower decision
number to a passage. It supplements the historical line map above.

| Public location | Decision record | Rationale |
| --- | --- | --- |
| [Installed dependencies](../0001-project-setup.guide.md#installed-dependencies), [registry installation](../0002-using-llp-in-react-tla.guide.md#install-the-checker) | Q129–Q132 | Use exact React host peers and keep the development fixture pinned. |
| [Report citations](../0001-project-setup.guide.md#report-citations) | Q125, Q129–Q132 | Source and package reports default to the same public keys. Historical identifiers require explicit selection. |
| [Rulings digest](../0003-sources-and-rulings.explainer.md#rulings-digest) | Q123, Q124, Q129–Q132 | Keep the approved classifications and record the additional experimental and DOM evidence. |
| [Flight scope](../0090-flight.explainer.md#r-104) | Q129–Q132 | Separate adapter evidence, owned views and producer-error observations from unrestricted delivery. |
| [Store publication](../0464-composition-resource.explainer.md#r-408) and [queue comparison](../0010-update-queue.explainer.md#r-423) | Q129–Q132 | Record the publication fence and five-operation difference without expanding strict allowances. |
| [Paired Flight delivery](../0259-flight-paired-stream-isolation.explainer.md#r-100) and [Row 70](../0090-flight.explainer.md#r-104) | Q134 | Replace the open evidence gap with a minimized four-configuration witness. Credit only the checked isolation contract and paired schedules. |
