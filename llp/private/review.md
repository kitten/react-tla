# Internal review records



**Flight delivery and identity**

- [Q64 — Flight’s third iterator read can reject or complete depending on delivery](../../docs/support/react-bug-q64-draft.md)
- [Q65 — Changing Flight pipe timing can replace a null item with a rejection](../../docs/support/react-bug-q65-draft.md)
- [R-092 — Flight can leave a cyclic Map entry pointing to null after the stream ends](../../docs/support/react-bug-r092-draft.md)
- [R-093 — Flight splits a shared Map or Set when the bare promise settles first](../../docs/support/react-bug-r093-draft.md)
- [R-096 — Early demand can replace repeated Blob and FormData values with null in Flight](../../docs/support/react-bug-r096-draft.md)
- [R-100 — Flight Node client can detach a sibling Uint8Array while decoding a byte stream](../../docs/support/react-bug-r100-draft.md)

**Renderer identity and selectors**

- [R-207 — Formatting an unmatched :has test selector exhausts the stack](../../docs/support/react-bug-r207-draft.md)
- [R-237 — An optimistic list row loses its state when its canonical key moves](../../docs/support/react-bug-r237-draft.md)
- [R-250 — Fragment position reports containment through an unrelated portal target](../../docs/support/react-bug-r250-draft.md)

**Experimental scheduling, JSX and server behavior**

- [R-039 — A queued root callback escapes cancellation during a suspended gesture commit](../../docs/support/react-bug-r039-draft.md)
- [R-217 — Experimental server startTransition throws before calling its scope](../../docs/support/react-bug-r217-draft.md)
- [R-236 — Production JSX tests the separate key while processing a spread key](../../docs/support/react-bug-r236-draft.md)
- [R-242 — Flight emits the taint error but leaves the Node output open](../../docs/support/react-bug-r242-draft.md)

**Published tools and compiler behavior**

- [R-291 — jest-react 0.18.0 imports a missing internal test utility](../../docs/support/react-bug-r291-draft.md)
- [R-334 — Compiler healthcheck omits a component with a Hook error](../../docs/support/react-bug-r334-draft.md)
- [R-336 — React MCP server rejects compile requests with the locked SDK](../../docs/support/react-bug-r336-draft.md)
- [R-348 — The JavaScript compiler still emits a cache with noEmit enabled](../../docs/support/react-bug-r348-draft.md)
- [R-351 — The first compiler guard cannot read the React 19 dispatcher](../../docs/support/react-bug-r351-draft.md)
- [R-352 — A mounted component disappears from the compiler render counter registry](../../docs/support/react-bug-r352-draft.md)

**Release regression tests already passing on the pin**

- [R-157 — React 19.3.1 Flight changes a lone surrogate at the end of a long string](../../docs/support/react-bug-r157-draft.md)
- [R-158 — An interrupted identity update can repeat a useState publication in 19.3.1](../../docs/support/react-bug-r158-draft.md)

**Documentation clarifications**

- [R-001 — Spell out the notification premise for external store consistency](../../docs/support/react-docs-r001-draft.md)
- [R-002 — Clarify how render-time state adjustments interact with deferred updates](../../docs/support/react-docs-r002-draft.md)
- [R-072 — Clarify which host values a layout cleanup can observe](../../docs/support/react-docs-r072-draft.md)
- [R-412 — Clarify which effects still run when setup or cleanup throws](../../docs/support/react-docs-r412-draft.md)

Q54 superseded the [R-087 undefined-field draft](../0093-flight-wire.explainer.md#undefined-record-fields).



The eight families are hypotheses about reusable caller models. They target edges with a concrete failure mode, including some where separate bounded callers already exist. The matrix assigns each target once. I prioritized the synchronization, identity, freshness, replay and progress edges tested by the six existing groups or exposed by the source review. The selection is engineering judgment, not an optimized cover. One model per family is the optimistic case. Split profiles if a single over-approximation cannot preserve the needed behavior. Require a positive reachability example and a negative control for every credited edge.

|Family|Targets|First distinguishing test|
|---|---:|---|
|Commit and attachment|8|Replacement versus retained target, with and without passive debt|
|Root and completed work|7|Aborted attempt cannot own a layout, paint or ref|
|Queue and lanes|6|Move sync arrival across seal and test partial receipts and rebase|
|Store and hydration|7|Write between sample and publish, then replace a listener|
|Resource and transition|7|Late wake, rejected promise and protected content|
|Identity and retirement|7|A–B–A replacement with a stale wake and a hidden child|
|Context and memo|6|Shadow provider change with stable props and changed work|
|Replay and effects|7|Replay cleanup causes a dispatch or write without a second host publish|

### Timing model and confidence

The assessment brief reports **six joint groups in about 40 minutes in round 3**. The [group inventory](../../scripts/group-evidence.mjs#L12) defines the unit of work used here, a bounded caller with named actions, two checked profiles, observer, projections and residual premises. Several pair targets can share a caller. The repository records those artifacts, but the brief and scratch logs do not establish the historical thread count or per-group effort. The observed aggregate rate is approximately nine groups per elapsed hour.

For budgeting, assume **six staffed threads** throughout every round, including design, controls and review, with six groups per build round. Use 40 minutes for the lower estimate and allow 60 for the upper estimate. The longer round is a planning allowance. Elapsed hours equal rounds × minutes ÷ 60. Budgeted thread-hours equal elapsed hours × 6. This counts all six slots even on a partially filled final round. Actual active effort may be lower.

|Scope|Bounded groups|Rounds|Elapsed time|Thread-hours at full staffing|
|---|---:|---:|---:|---:|
|First 55 priority pairs|8–16|4–5|2 h 40 min–5 h|16–30|
|All 206 overlaps under the reuse assumptions below, including pilots|20–28|8–9|5 h 20 min–9 h|32–54|

**First release.** Allow one round for ownership and bounds, two or three build rounds (ceiling of groups divided by six), and one round for controls, replay and review. Confidence is moderate for the eight pilot designs and low for elapsed time. This estimate excludes unbounded proofs and audit-policy changes.

**Broader bounded sweep.** After the 55 pilots, 151 overlaps remain. Assume the 61 single-event bindings share one rule, the 42 data reductions share six proofs, and the 48 protocol cases average four targets per caller. That adds 12 callers, two build rounds, and two rounds for the rule, data proofs and review. Confidence is low. Neither proof reuse nor four targets per caller is measured. If each of the 48 protocol cases takes its own caller, allow eight additional build rounds instead of two, or 32–48 thread-hours for those builds alone. If all 151 need separate callers, their builds alone take 26 rounds or 104–156 thread-hours at full staffing.

**Re-estimate after commit and queue pilots.** Measure active thread time, unique projection obligations discharged, reachable overflow, controls rejected, runtime and review effort. Even 253 pair checks would leave triples open. No finite ETA for universal closure follows from the reported rate.



The [original estimate](0459-composition-assessment.guide.md#effort-and-release-scope)
used an assumed six slots at 40–60 minutes per build round. At the
pilot checkpoint, two implementation runs took 585 and 504 seconds
from start to completion, including design, checks and writing. That
is 0.30 thread-hours together, excluding independent review and
integration. One solver worker per check gave the following replay.

| Family | Pair arguments | Joint rows | Models | Distinct primary / alternate | Solver seconds | Controls caught |
| --- | ---: | ---: | ---: | --- | --- | ---: |
| [Commit](0460-composition-commit.explainer.md) | 1 | 7 | 1 | 28,874 / 11,258 | 1.5 / 0.5 | 13 |
| [Queue](0461-composition-queue.explainer.md) | 1 | 5 | 1 | 3,160 / 3,448 | 0.2 / 0.2 | 15 |

The queue caller reaches three submissions and up to three attempts,
beyond the standalone samples. Commit reaches five commits and three
host names. Both check the larger histories directly. Neither relies
on saturation. The 14 pair assignments share these two models and
their enabledness and projection checks. The rate is per family.
Solver timings exclude staging the mutation copies.

For the other 151 overlaps after the eight pilots, the publication
proof handles 85. Seven more families cover the 66 data and protocol
rows. The revised plan is two overlapping implementation rounds
(eight and seven slots). Allow 10–20 minutes per implementation,
including splits such as the two store models. That is 2.5–5
thread-hours across 15 families. Allow two review rounds with
eight slots for 5–10 minutes each (1.33–2.67 thread-hours) and one
coordinator for 45–90 minutes including the common proof, controls,
suite and gate (0.75–1.5 thread-hours). Total budget 4.58–9.17
thread-hours for this conditional sweep. The coordinator overlaps
both rounds. Confidence is moderate for model reuse and low for
elapsed time given the two-family sample and possible review fixes.
This estimate does not cover unrestricted combinations or larger
runtime claims.
