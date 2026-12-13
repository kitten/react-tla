# Plan 17 end-of-run rulings digest

Ready for Phil’s Q4 review. The review baseline is react-tla
`620569a417a34ccce65dd339d9140e47921e1727`. The current React pin is
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. The original pin cited in
historical entries is `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

The baseline inventory is archived at react-tla commit `1a41df10a89ddde26777898639dc76d01fe8f4f6`.
The [ruling ledger](rulings.md) records the dispositions, and the
[allow-list](../../conformance/allowed.json) defines exact variants and
scoped allowances.

All 125 distinct ruling IDs in the baseline reference scan match ledger
headings. Gaps in the numbering are unused in the audited corpus.
The classifications below follow the ledger and group its informal
coverage, observation and correspondence dispositions by purpose. Q64
and Q65 are decision IDs and appear in the review notes below, outside
the 125 numbered ruling count. R-156 records their refresh evidence.
The existing drafts and docs-gap notes are preserved under Phil's
December 13 scope update.

## Phil’s Q4 review sign-off, 13 Dec 2026

- R-039 remains REACT-BUG. Phil confirmed the classification.
- R-158 remains REACT-BUG. Phil signed off the React 19.3.1 difference as
  previously a bug and unintended. The exact release allowance still applies.
- Row 70 is accepted for end review under R-104 and Q70. Phil accepted
  the boundary and the assumption of data ownership in JavaScript state.
  The historical correspondence evidence retains its recorded scope.

See the [ledger sign-off](rulings.md#phils-q4-review-sign-off-13-dec-2026).

## End-review evidence

- **Row 70.** R-104 gives finite credit in its recorded scope and keeps
  a public delivery correspondence gap under R-100 and R-153. The archive
  has two 156-byte words, 105 abstract default-reader orders and a
  historical 243,750-state check. That executable profile is outside
  landed ancestry. The public parser path can pass a view whose backing
  allocation is still retained elsewhere, and enqueue may detach that
  allocation. The missing evidence is a supported public delivery path
  with exclusive storage and both completed default drains of the same
  reader program. Phil accepted the boundary for Q70 end review. See the
  [Plan 14b Row 70 review](plan-14b-flight-review.md#r-104-row-70) and
  [LLP 0259](../../llp/0259-flight-paired-stream-isolation.explainer.md).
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
  R-158. Phil resolved both questions in the sign-off above.

## React bug evidence check

This is a check of the existing findings and their stated premises.
Replay used existing fixtures and build artifacts where available. The
archived public Node observations cover the original common Flight
behavior at the binding in those captures. No additional binding
coverage is claimed.

| Recorded finding | Cross-check | Review disposition |
| --- | --- | --- |
| R-039 | At the refreshed pin the archived `gesture-ordinary-keeps-detached-transition-task` fixture still reaches a null root callback with one pending callback, then logs the transition and gesture during an otherwise idle flush and leaves lane 64. Replayed in development and production with both hosts. | The symptom still reproduces. The ledger labels the violated suspension boundary COMMENTED and the replay OBSERVED. Phil confirmed the bug classification at Q4 end review. The rerun checks the named first trigger. |
| R-092 | React 19.3.1 production, `harness/flight-wire.mjs release forward`. The original word loses the Map alias; eight of 24 audited orders preserve it after drain. | The result changes a Map into null, outside the ordinary identity waiver. Historical main evidence is recorded; no refreshed main R-092 replay was available in this check. |
| R-093 | The collection admission audit holds the authored iteration fixed and changes only the two admitted delivery orders. The partition splits or stays shared. R-156 records the refreshed pin replay and the strict report retains two exact FAILs. | The completed Map and Set partition remains observable under Q53. Refreshed-pin evidence is the recorded Plan 14c replay. |
| R-096 | React 19.3.1 production replay reproduced positions 1 and 4 as null under early demand and shared under late demand. The 243-byte word digest, surviving bytes and FormData order match. R-156 records refreshed-pin corroboration. | A missing completed value exceeds the qualified identity and metadata observations. The exact combined pair remains enrolled. |
| R-157 | React 19.3.1 replay in both modes replaces only the long lone surrogate in the configured cases. The archived refreshed pin retains U+D800 through the JSON route. | The release changes the actual code unit on round trip. Main already corrects this witness. |
| R-158 | Each release/host/mode generated row records 382 exact extra trailing copies of the final publication. The corresponding main rows pass. The strict allowance verifies the shape. | The release discrepancy is real and the main fix is recorded. The ledger supplies a queue publication requirement; no independent public promise of a precise publish count was found in the cited evidence. Phil signed off the release behavior as a historical bug. |
| Q64 and Q65, confirmed by R-156 | The existing pin-refresh runner in React 19.3.1 production reproduces the A3 terminal outcome split and A2 item versus rejection split under their respective audited schedules. The refreshed-pin production results are archived in Plan 14c. | These affect serviced outcomes, so the Q63 comparison keeps each difference. The exact decisions and allowances stand. |

The release checks can be rerun with
`pnpm flight pin-refresh --mode production -- release`
and the development equivalent for the text case. The refreshed Flight
bundle was unavailable at the runner's expected path. Its confirmation
here relies on the [pin-refresh record](plan-14c-pin-refresh.md) and the
[committed conformance reports](../../conformance/reports/).

## Existing drafts and notes

- [Experimental gesture scheduling draft for R-039](react-bug-r039-draft.md)
- [Flight surplus read draft for Q64](react-bug-q64-draft.md)
- [Flight pipe-time draft for Q65](react-bug-q65-draft.md)
- [Superseded undefined-field draft for R-087](flight-wire-undefined-field.md)
- [Documentation gap notes](docs-gaps.md)

## Category counts

| Recorded category | Count |
| --- | ---: |
| REACT-BUG | 6 |
| UNDOCUMENTED | 5 |
| INTENDED | 14 |
| Q69 checked bound | 41 |
| MODEL-ERROR | 33 |
| CONTRACT-VIOLATION | 0 |
| Contract qualification | 4 |
| Observation boundary | 3 |
| Correspondence gap | 3 |
| Coverage ruling | 15 |
| Refresh confirmation | 1 |
| **Total** | **125** |

## REACT-BUG

| Ruling and evidence | Observation or scope | Recorded disposition |
| --- | --- | --- |
| [R-039](rulings.md#r-039) | A queued task can restart a suspended gesture commit without a new update. | Historical experimental-pin finding. Refresh confirmation is separate from the old capture. |
| [R-092](rulings.md#r-092) | A nested Map alias can remain null after all rows and handlers drain. | Historical pin and release observations. Current-pin replay not recorded by Plan 14c. |
| [R-093](rulings.md#r-093) | Bare-result-first Map or Set delivery can split an alias that field-first delivery preserves. | Two exact pinned failures stay enrolled and were rechecked at refresh. |
| [R-096](rulings.md#r-096) | Early demand can leave repeated Blob and FormData destinations null after clean EOF. | Exact combined pinned failure stays enrolled and was rechecked at refresh. |
| [R-157](rulings.md#r-157) | React 19.3.1 replaces a lone surrogate in outlined text with the replacement character. | Fixed on the refreshed main pin. |
| [R-158](rulings.md#r-158) | React 19.3.1 can publish a trailing duplicate after an interrupted identity-only render. | Fixed on refreshed main. Exact generated release difference stays enrolled. |

## UNDOCUMENTED

| Ruling and evidence | Observation or scope | Recorded disposition |
| --- | --- | --- |
| [R-001](rulings.md#r-001) | Silent mid-render external store writes can tear. | Q6 qualifies the invariant to notifying stores. |
| [R-002](rulings.md#r-002) | A render adjustment disappears when an earlier deferred request finally applies. | Exact unqualified retention failures stay enrolled. |
| [R-003](rulings.md#r-003) | An eager setter can carry a render adjustment from an attempt that never published. | The updated contract includes inherited calculations. |
| [R-031](rulings.md#r-031) | The gesture's own scheduling microtask can leave a gesture callback pending. | Q47 and R-033 narrow follow-up scheduling. Stable 19.3.1 lacks the entry. |
| [R-097](rulings.md#r-097) | FormData File decoding can lose authored names and regenerate timestamps. | Metadata correspondence remains open without a Q54 waiver. |

## INTENDED

| Ruling and evidence | Observation or scope | Recorded disposition |
| --- | --- | --- |
| [R-072](rulings.md#r-072) | A layout cleanup can see intermediate host writes in an otherwise atomic publication. | INV-ATOMIC is qualified at the observation boundary. |
| [R-073](rulings.md#r-073) | A deleted subtree uses a different layout cleanup order from a live update. | The deletion case has its own checked order. |
| [R-074](rulings.md#r-074) | Staged dispatch can precede updating ancestor child-lane summaries. | The ancestor obligation applies after staging drains. |
| [R-075](rulings.md#r-075) | Weak task fairness and finite updates alone do not imply progress for the suspended case. | Starvation guarantee uses a service premise. |
| [R-076](rulings.md#r-076) | Preloads and metadata make the raw document head a poor atomic resource view. | The resource model projects committed ownership. |
| [R-077](rulings.md#r-077) | Releasing ownership of a singleton can leave its document node alive. | Hide, reveal and deletion control the association. |
| [R-078](rulings.md#r-078) | An ordinary hydration attribute mismatch can leave the server value visible. | Development warns in the checked case. |
| [R-080](rulings.md#r-080) | Normal Flight end can retain a complete uninitialized model, while an absent strong reference fails. | End is separate from readiness and initialization. |
| [R-081](rulings.md#r-081) | Development debug rows may carry dependencies on other data rows. | The fixture comparison projects the supported debug boundary. |
| [R-084](rulings.md#r-084) | Production omits Error content, while development keeps the configured content. | Q54 permits the documented redaction. |
| [R-085](rulings.md#r-085) | Development Error stack projection filters selected frames. | Q54 permits the documented stack projection. |
| [R-086](rulings.md#r-086) | Development supplies a diagnostic for an empty Error message. | Q54 records the documented receiver projection. |
| [R-087](rulings.md#r-087) | Plain records lose enumerable own fields whose value is undefined. | Superseded bug draft. The qualified equivalence preserves array positions. |
| [R-089](rulings.md#r-089) | Byte-stream writes may be split or merged into different reader chunks. | Ordered bytes and the serviced terminal are the observation. |

## Q69 checked bound

| Ruling and evidence | Observation or scope | Recorded disposition |
| --- | --- | --- |
| [R-098](rulings.md#r-098) | Five captured cyclic authors have bounded ownership and completed-observation correspondence. | Credit only the audited cyclic scope. |
| [R-099](rulings.md#r-099) | Evaluated host and lazy author profiles cover synchronous and suspended cases. | Credit exactly the checked source and receiver profiles. |
| [R-103](rulings.md#r-103) | Five reservation and lifecycle rows have exact finite witnesses and named gaps. | Q70 accepted for landing, with remaining correspondence in R-153. |
| [R-104](rulings.md#r-104) | Four stream-drain and terminal rows have finite credit with named gaps. | Q70 accepted for landing. Phil accepted the Row 70 ownership boundary on 13 Dec. |
| [R-105](rulings.md#r-105) | Async sequence and rejecting iterator results apply only to listed programs and cuts. | Q64 and Q65 remain failed. The other named cells stay open. |
| [R-106](rulings.md#r-106) | Four producer dispositions bound native definitions, constructors and joint production. | Only checked scopes have credit. Correspondence gaps remain. |
| [R-107](rulings.md#r-107) | Ordinary replies, action invocation and form state have finite coverage. | Respect the transport and entry-point boundaries. |
| [R-108](rulings.md#r-108) | Configured Flight observation, hint, rejecting-iterator and scalar-return profiles have finite credit. | Accepted as final bounded dispositions under Q70. |
| [R-109](rulings.md#r-109) | Configured publication, re-split, return and surplus profiles have finite credit. | Accepted as final bounded dispositions under Q70. |
| [R-110](rulings.md#r-110) | Flight entry transport and transport steps have exact finite checks. | Accepted as final bounded dispositions under Q70. |
| [R-111](rulings.md#r-111) | Fabric publication and mounting checked across the named draft and mount profiles. | Exact configs only. |
| [R-112](rulings.md#r-112) | Fabric imperative prop overrides checked for ownership and publish-or-discard behavior. | Exact configs only. |
| [R-113](rulings.md#r-113) | Fabric event delivery, priority and gesture scope checked in finite profiles. | Exact configs only. |
| [R-114](rulings.md#r-114) | Fabric event coalescing and detached batch drainage checked. | Exact configs only. |
| [R-115](rulings.md#r-115) | DOM listener installation across two documents and three containers. | Primary, alternate and fixed caller only. |
| [R-116](rulings.md#r-116) | DOM event extraction across the enumerated delivery and input kinds. | Primary and alternate only. |
| [R-117](rulings.md#r-117) | DOM wrapper dispatch across the fixture routes and wrapper counts. | Primary, alternate and fixed caller only. |
| [R-118](rulings.md#r-118) | DOM event admission and flushing through finite requests and deliveries. | Primary, alternate and fixed caller only. |
| [R-119](rulings.md#r-119) | DOM hydration event handoff over the configured mouse and click histories. | Primary, alternate and fixed caller only. |
| [R-127](rulings.md#r-127) | Reconciler, renderers and Fizz receive exact configured checks. | Bound inventory records later additions and refreshed queue counts. |
| [R-128](rulings.md#r-128) | Flight receives exact passing configurations, with named excluded profiles. | Bound inventory controls the credit. |
| [R-129](rulings.md#r-129) | Trace templates receive credit for concrete checked words. | Use the trace runner inventory and listed evidence. |
| [R-130](rulings.md#r-130) | Class queue and updater cover primary and alternate command alphabets. | Finite configurations only. |
| [R-131](rulings.md#r-131) | Class lifecycle preparation, commit and follow-up cover one bounded lifetime. | Exact configurations only. |
| [R-132](rulings.md#r-132) | Pure class comparison covers the specified enumerable-property pairs. | Exact comparison profiles only. |
| [R-133](rulings.md#r-133) | Class queue and reconciler publication are composed under finite request bounds. | Primary, alternate and caller only. |
| [R-134](rulings.md#r-134) | Children traversal and identity mapping check four primary inputs. | Only the recorded profiles. |
| [R-135](rulings.md#r-135) | Fragment normalization checks the configured observation pairs. | Only the recorded profiles. |
| [R-136](rulings.md#r-136) | Memo decisions check the primary, alternate and fixed comparison profiles. | Only the recorded profiles. |
| [R-137](rulings.md#r-137) | Effect Event preparation and publication check finite implementation choices. | Only the recorded profiles. |
| [R-140](rulings.md#r-140) | useId hydration covers bounded prefixes, paths and occurrence pairs. | Only the recorded profiles. |
| [R-141](rulings.md#r-141) | Nested awaited act covers the configured depths and job counts. | Only the recorded profiles. |
| [R-142](rulings.md#r-142) | Profiler commit observations cover finite commits and durations. | Only the recorded profiles. |
| [R-143](rulings.md#r-143) | Compiler cache checks finite attempts and copy-on-write profiles. | Only the recorded profiles. |
| [R-144](rulings.md#r-144) | ViewTransition capture and gesture entry cover finite host and type combinations. | Only the recorded profiles. |
| [R-145](rulings.md#r-145) | DOM Fragment listeners check a finite child and operation alphabet. | Only the recorded profiles. |
| [R-146](rulings.md#r-146) | Children.map replacement checks finite mapper and path profiles. | Only the recorded profiles. |
| [R-147](rulings.md#r-147) | Element and JSX record construction check fixed input shapes. | Only the recorded profiles. |
| [R-153](rulings.md#r-153) | Plan 14b preserves finite credit and named Flight correspondence gaps. | Phil accepted the Row 70 ownership boundary at Q4 end review. |
| [R-159](rulings.md#r-159) | DevTools renderer registration and notifications check separate finite profiles. | Primary, alternate, caller and replay evidence are distinct. |
| [R-163](rulings.md#r-163) | Selector store and router clients pass bounded public-contract checks and replays. | Exact primary, alternate and zero-budget caller evidence only. |

## MODEL-ERROR

| Ruling and evidence | Observation or scope | Recorded disposition |
| --- | --- | --- |
| [R-004](rulings.md#r-004) | Identity updates and silent commits can look alike in a reduced queue trace. | The matcher now distinguishes the bounded witnesses. |
| [R-005](rulings.md#r-005) | Canceling the adjustment prop before the first render cannot leave a discarded adjustment. | No-yield control corrects the matcher. |
| [R-006](rulings.md#r-006) | An unchanged yielded adjustment must not be inferred again. | Fixed by the unchanged-yield control. |
| [R-007](rulings.md#r-007) | A deferred identity can change which base an eager setter observes. | Base-identity witness corrects the queue matcher. |
| [R-008](rulings.md#r-008) | Separate deferred classes cannot be collapsed when their selections differ. | The public contract requires enough class detail. |
| [R-009](rulings.md#r-009) | A single yield can follow a silent commit before deferred identity work. | The checker now keeps the silent boundary available. |
| [R-010](rulings.md#r-010) | A generated two-group transition trace can lose a required allocation distinction. | Q29 regression and group-order controls recorded. |
| [R-011](rulings.md#r-011) | One render can clear all lanes in an entangled queue. | Both retained and drained queue cases are checked. |
| [R-012](rulings.md#r-012) | Disappeared lanes alone cannot prove an arbitrary entanglement. | Trace check uses the actual queue evidence. |
| [R-021](rulings.md#r-021) | Equal scheduler expirations break ties by scheduling order. | Scheduling counter and mutation control enrolled. |
| [R-022](rulings.md#r-022) | A running Scheduler callback can schedule another task. | The model admits child callbacks. |
| [R-023](rulings.md#r-023) | Generated scheduler logs were compared against themselves. | Corrected oracle compares independent observations. |
| [R-032](rulings.md#r-032) | The earlier sync-only microtask rule missed gesture work selected in a follow-up walk. | Withdrawn under Q47 and superseded by R-033. |
| [R-033](rulings.md#r-033) | A gesture follow-up can arise from a claimed event and another scheduling walk. | The corrected model tracks the event claim. |
| [R-034](rulings.md#r-034) | An ordinary update on a second root changes which queued gesture callback remains runnable. | Multi-root scheduling regression retained. |
| [R-035](rulings.md#r-035) | Default and continuous work can change the root-schedule observation used by the previous model. | Corrected root-schedule trace and controls. |
| [R-036](rulings.md#r-036) | A gesture-eligible scheduling walk can differ from a Scheduler task flush. | Gesture scheduling witness and corrected rule recorded. |
| [R-037](rulings.md#r-037) | The previous trace projection lost distinctions between ordinary and gesture scheduling work. | Replay uses the finer scheduling boundaries. |
| [R-038](rulings.md#r-038) | A broad rule for keeping tasks across gesture and ordinary work failed on both pinned hosts. | Corrected root-schedule observation scope. |
| [R-040](rulings.md#r-040) | A null root callback does not establish that no runnable work remains. | Replay distinguishes tracked and detached callbacks. |
| [R-041](rulings.md#r-041) | Render trace acceptance omitted a yield and completion distinction. | Corrected projection and negative control. |
| [R-042](rulings.md#r-042) | Render boundaries and public observations can disagree if the matcher drops an interrupted attempt. | Pin and release controls qualify the trace. |
| [R-043](rulings.md#r-043) | Rendered gesture work and remaining callbacks need separate accounting. | LLP 0013 and HostSchedule controls retain that separation. |
| [R-051](rulings.md#r-051) | An empty or prepare-only commit trace incorrectly passed. | Trace now requires the applicable completion observations. |
| [R-061](rulings.md#r-061) | Discarding empty effect lists hid missing cleanup and setup observations. | The generated matcher and mutant retain empty lists. |
| [R-071](rulings.md#r-071) | An imperative handle update can replace the attached callback target. | Replacement is checked in both builds. |
| [R-079](rulings.md#r-079) | Abort entry counted a redundant call as another cancellation. | The probe now observes the effective transition. |
| [R-155](rulings.md#r-155) | Corrected the projected element record and the package inventory. | The Plan 14b replay and inventory record the corrections. |
| [R-160](rulings.md#r-160) | Deletion can trigger a post-commit callback even without a user passive effect. | The initial replay expectation was corrected. |
| [R-161](rulings.md#r-161) | The selector embedding compared numeric values with a string sentinel. | The adapter preserves equality and uses the leaf contract for differing selectors. |
| [R-162](rulings.md#r-162) | The router invariant demanded pending immediately at navigation rather than at publication. | The replay distinguishes the old view from the next publication. |
| [R-164](rulings.md#r-164) | The initial router model admitted navigation before mount. | The guarded model rejects a premature reveal that its scratch mutant accepts. |
| [R-165](rulings.md#r-165) | A stale repeated selector frame could stutter past the initial checker. | Each observed frame now checks the publication rule. |

## CONTRACT-VIOLATION

No separately recorded ruling uses this category.

## Contract qualification

| Ruling and evidence | Observation or scope | Recorded disposition |
| --- | --- | --- |
| [R-082](rulings.md#r-082) | An ArrayBuffer and its view can lose shared backing storage across Flight. | Q52 ignores backing-buffer identity in the specified domain. |
| [R-083](rulings.md#r-083) | Two ordinary fields can decode as distinct wrappers for one authored record. | Q53 qualifies ordinary record identity. |
| [R-088](rulings.md#r-088) | Completed decode can agree while a reveal-history renderer ends with a different tree. | Q61 restricts final-tree convergence to history-independent renderers. |
| [R-090](rulings.md#r-090) | Repeated authored arrays in separately ordered stream items may decode as distinct arrays. | Q53 applies to the checked occurrence pair. |

## Observation boundary

| Ruling and evidence | Observation or scope | Recorded disposition |
| --- | --- | --- |
| [R-091](rulings.md#r-091) | Root fulfillment alone can expose an incomplete reachable graph. | Compare completed drain separately from early observations. |
| [R-094](rulings.md#r-094) | A completed comparison keeps all outcomes serviced by the same designated program. | Partial cuts have credit only when they complete that program. |
| [R-095](rulings.md#r-095) | A fixed renderer program can submit its immutable return list after the root callback. | Requires the named serviced and retained runtime correspondence. |

## Correspondence gap

| Ruling and evidence | Observation or scope | Recorded disposition |
| --- | --- | --- |
| [R-100](rulings.md#r-100) | The public byte-stream isolation check for Row 70 is blocked. | R-104 and R-153 preserve the correspondence evidence. Phil accepted the ownership boundary at Q4 end review. |
| [R-101](rulings.md#r-101) | Zero-length owned-view header cuts lack all required concrete readiness correspondences. | Still open alongside R-104 Row 65. |
| [R-102](rulings.md#r-102) | The fulfilled-byte offset at producer error lacks a same-program concrete comparison. | Still open alongside R-104 Row 69. |

## Coverage ruling

| Ruling and evidence | Observation or scope | Recorded disposition |
| --- | --- | --- |
| [R-120](rulings.md#r-120) | Class lifecycle, state, updater and shallow comparison were referred to Plan 13. | See Plan 13 finite dispositions R-130–R-133. |
| [R-121](rulings.md#r-121) | ViewTransition, gestures and compiler memo cache were referred to Plan 14. | See R-143 and R-144 for selected profiles. |
| [R-122](rulings.md#r-122) | Plan 11 inventoried unmodeled API families for expansion. | Use the current API map and R-154 for residual scope. |
| [R-123](rulings.md#r-123) | Partly covered APIs retain their original finite behavior and missing facets. | Use the current coverage map rather than treating assignment as coverage. |
| [R-124](rulings.md#r-124) | Version and private internals are build surface entries. | Consult Plan 14 dispositions for the separately named APIs. |
| [R-125](rulings.md#r-125) | Flow aliases in the literal index are erased from the runtime entry points. | Inventory only. |
| [R-126](rulings.md#r-126) | DOM and Fabric event maps credit the existing bounded renderer profiles. | Broader coverage requires its own evidence. |
| [R-138](rulings.md#r-138) | Legacy root entry points are absent from the inspected React DOM builds. | API-absence evidence, separate from legacy behavior. |
| [R-139](rulings.md#r-139) | Renderer export tables credit specified contract projections. | Private and build markers remain separate. |
| [R-148](rulings.md#r-148) | Static compiler tooling and compatibility surfaces were inventoried. | Uncovered facets remain identified in the package map. |
| [R-149](rulings.md#r-149) | Test and inspection helpers have uncovered observation surfaces. | Review coverage, separate from runtime behavior claims. |
| [R-150](rulings.md#r-150) | Alternate hosts and platform adapters have uncovered behavior. | Preserve the pinned package scope and exclusions. |
| [R-151](rulings.md#r-151) | Element inspection, Refresh and cache helpers have residual coverage gaps. | Use the package coverage map. |
| [R-152](rulings.md#r-152) | The selector package and compatibility shim variants remain uncovered. | Plan 16 checks a library pattern at the core hook boundary. |
| [R-154](rulings.md#r-154) | Core runtime packages have the residual facets listed in the current API map. | Review only the named uncovered facets. |

## Refresh confirmation

| Ruling and evidence | Observation or scope | Recorded disposition |
| --- | --- | --- |
| [R-156](rulings.md#r-156) | Q64, Q65, R-093 and R-096 retain the same enrolled failures at the refreshed pin. | Runtime replays corroborate the named profiles. |
