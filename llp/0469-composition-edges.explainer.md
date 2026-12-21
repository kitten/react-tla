# Retained visibility and hook follow-up composition

**Type:** Explainer
**Status:** Active
**Systems:** Activity, effects, refs, commit phases, update queues and reducer dispatch

## Intent and status

These conditional closures cover ten pairs in the [pair assessment](0459-composition-assessment.guide.md) and its [pair inventory](composition/pairs.tsv). A frame means one publication, even while a retained child is hidden. A drained callback log belongs to that same frame. Applying these abstract caller checks to a React trace requires the frame, identity, callback and input bindings below and the applicable leaf correspondence. Joint profiles and exact matching retain their exact-group scope.

| Pair | Closure | Evidence |
|---|---|---|
| AE | joint | `VisibilityCommit#EffectSegments` checks installed layout and passive slots across disconnection and reconnection. A hide ends an effect segment while the child survives. |
| AF | joint | `VisibilityCommit#RefRetention` checks that a retained host becomes a clear attachment target on hide and is reattached to the same host at reveal layout. |
| AI | joint | `VisibilityCommit#VisibilityDebt` fixes debt at Begin using the effective visibility edge. Both unchanged-visibility cases still complete layout. |
| AK | joint | `VisibilityCommit#ReplaySeparated` binds the completed initial visible mount's Strict Mode trace to the same ordinary slot log and checks distinct replay on admitted reconnects. |
| AQ | argument | B12 derives the Activity increment word from newly chosen request IDs in the queue cut. Previously acknowledged increments stay in the queue's recomputation and contribute zero additional change to Activity. |
| AW | joint | `VisibilityCommit#OrdinaryCommit` checks one retained publication, complete phase-specific ordinary logs and the paint boundary for the same ticket. |
| FU | joint | `HookFollowupCommit#AttachedHookSite` checks the ref sampled by the issuing callback after the attachment substep. `HookFollowupCommit#TicketHookBatch` checks the resulting batch. |
| IU | joint | `HookFollowupCommit#PhaseHookSite` checks that each issuing callback belongs to layout or the owed passive flush as declared. `HookFollowupCommit#TicketHookBatch` checks the serviced result. |
| RU | joint | `HookFollowupCommit#RootHookFrame` binds the issuing frame and surviving root child. `HookFollowupCommit#TicketHookBatch` requires a completed batch and checks that the root gains a follow-up frame exactly when the reducer result changes. |
| UW | joint | `HookFollowupCommit#TicketHookBatch` binds the dispatch to the source ticket's callback and requires a completed run for the ordered batch, with either a consumed follow-up ticket or an equal-value bailout. |

## Visibility caller

The caller owns the enclosing mode word, prior effective visibility and scalar in the frozen draft. It supplies a completed one-node tree with a fixed parent, type, key and lifetime token. The same token is present when hidden. There is one layout and one passive slot, both with unchanged complete dependencies, and one attachable host identity. Each completed ticket admits one increment of one, also on unchanged visibility and while hidden. The model excludes deletions, other effect producers, dependency changes, writes from callbacks, store writes, abandoned attempts and replacement hosts. A caller with additional work needs a projection that accounts for interference on these fields.

Begin binds the draft and finished node list to one commit number. Mutation publishes the draft value, sets the ref target and publishes the RenderCommit ticket in the same modeled action. Layout finishes the ref window, completes CommitPhase layout and appends ordinary setups. An owed flush drains the passive callbacks for this ticket before another Begin. Paint follows ordinary work and any admitted replay. This lock explains why an unrelated commit cannot satisfy pending layout or flush. A React adapter must project any finer host or callback steps to these observations or to stutters.

## Hook caller

One ordinary mount creates a single reducer owner under a stable key, type and parent. Plain mount stores the argument one, while the pure lazy initializer adds two. The caller records the initializer call word. Small exact integers serve as equality tokens. There is one mount layout setup at `(1,1)` and one mount passive setup at `(1,2)`. One of them supplies a nonempty ordered batch which can have a preceding dispatch in that same callback. The measured boundary includes its full payload and the one body evaluation of the later service. The reducer supports pure increment, decrement, doubling and identity. The model excludes other hook owners, reentry, unmodeled dispatches, root changes, store writes, render-phase restarts, replay and intervening publications.

The host owns ref steps, debt and callback windows. The issuing callback owns an immutable record of ticket ID, site, slot log, sampled ref and ordered calls. It records demand while the callback is in scope. Service runs once after the predecessor's passive work drains. It evaluates against the predecessor's current stored value and can complete with an equal result or seal a successor ticket. One atomic mutation publishes a changed ticket and advances the root frame, performs ref Publish and installs the new scalar. A follow-up retains all dependencies and introduces no further callback debt. Paint can interleave after the predecessor layout, during the waiting turn or after the last layout. It reads the current frame and frames the issue record, receipts and reducer value.

## Behaviour

### B1: An effect segment can end while the child survives

A visible run starts a local Effects segment with the fixed slot vector. `Mount` supplies layout setup and `Passive` supplies passive setup. Hiding uses `Unmount` to disconnect layout at mutation and `Passive` to finish disconnection. After paint the private effect machine is rearmed at its initial state and placed before another segment can start. This reset leaves the committed tree, enclosing visibility and scalar intact. Unchanged visibility stutters on the effect machine. The invariant checks installed slots at each phase and maps the current drained segment's callback codes to Activity's two words. An unchanged visibility ticket contributes empty words even if the effect machine retains the prior segment's log.

TLA tree/l2/composition-edges/VisibilityCommit.tla#EffectSegments

### B2: The ref target is the attachable view of retained identity

The retained tree node `1` maps to `"host"` when shown and to the distinguished `"clear"` target while hidden. `EffectsRefs.Publish` consumes this target at mutation. A target change clears the attachment. A reveal has no attached ref until `Finish` at layout, and a hide clears it before layout. With unchanged visible identity the existing attachment survives mutation. The invariant evaluates Activity visibility from the committed mode word and uses the prior visibility and layout window to check the target and the held ref independently of the publishing helper. An empty attachable view carries no retirement evidence. This profile observes the ref at these boundaries and coalesces transient replay operations.

TLA tree/l2/composition-edges/VisibilityCommit.tla#RefRetention

### B3: Freeze passive debt with the visibility ticket

The caller supplies the completed distinct tree and stable callback inventory. It derives the debt bit from the effective visibility edge because each edge changes one passive slot's connection and this caller has no other passive work. Begin records this bit, mutation opens the layout window, layout finishes the commit and flush pays the bit. Unchanged visibility still has a publication and layout. The invariant compares the actual debt and phase counters to the visibility ticket and the RenderCommit publication ID, including the interval after Begin advances the commit counter and before mutation publishes.

TLA tree/l2/composition-edges/VisibilityCommit.tla#VisibilityDebt

### B4: RenderCommit consumes the ordinary slot log

Effects supplies callback codes that the caller decodes into `(node, slot, kind)` events. Slot 1 at node 1 supplies layout cleanup at mutation or setup at layout. Slot 2 supplies passive cleanup or setup at flush. The invariant compares the cumulative actual log to the word independently derived from the prior and current visibility and the phase reached. The retained chain has no insertion or suffix deletion. The same invariant checks the published payload and lifetime. It requires the paint counter to lag the current ticket during layout, passive, replay and the paint turn, then equal the current screen ID at `ready`, including after the final ticket. Hidden commits still carry a logical scalar.

TLA tree/l2/composition-edges/VisibilityCommit.tla#OrdinaryCommit

### B5: Replay follows the ordinary activation and has its own log

Both development and Strict Mode flags are required for the extra cycle in this caller. On initial visible mount the Strict Mode event reads the actual ordinary slot logs and the separately recorded render, publication and replay trace. The initial mount has one publication. Its replay follows the ordinary passive setup and stutters on the commit, ref and ordinary effects projections. The same replay action reconnects those slots on an admitted later reveal without creating another logical lifetime or publication. The invariant derives the replay obligation from the prior visibility, committed mode word and flags independently of the scheduling helper, then uses the ordinary setup slot identities to validate the replay word. Strict Mode's `Allows` is used only for the initial visible mount. A retained reveal remains the same Activity lifetime. `NoWindow` is supplied because the callbacks have no subscription writes or follow-ups. There is no pending `seen` successor obligation in this profile. A renderer with replay at different boundaries, transient ref observers or replay-triggered dispatches needs its own mapping.

TLA tree/l2/composition-edges/VisibilityCommit.tla#ReplaySeparated

### B6: Every outstanding visibility turn has a successor

The enabledness invariant covers the workflow through paint, including rearming after passive cleanup when another ticket remains. Weak fairness of nonstuttering `Next` suffices for this finite caller if completion is required. The rank first counts remaining Begin actions. At fixed commit count, mutation, layout, optional passive and replay, paint, optional rearm and place move forward in that order. The checked enabledness and decreasing rank give a terminal fair extension and rule out an endlessly stalled suffix under that premise. No fairness selects a future mode word or forces a reveal. For AE, AF, AI and AW, this services an admitted edge, attachment, phase and log respectively. For AK it services an admitted replay and carries no next-operation or external-store liveness claim.

At a ready turn the check requires the actual rearm, placement or
each possible next mode word as appropriate. Other pending turns must
change stage. `VisibilityProgress` checks every changing edge against
a bounded increasing rank of eight positions per commit. It binds the
draft to the prior visible value and selected modes, preserves that
draft until the next Begin and installs its mode word at mutation.

TLA tree/l2/composition-edges/VisibilityCommit.tla#VisibilityTurnEnabled

TLA tree/l2/composition-edges/VisibilityCommit.tla#VisibilityProgress

### B7: The issuing layout callback samples the already attached ref

The modeled order is mutation, attachment substep, then the layout callback and layout completion. Mutation gives `EffectsRefs.Publish` the host target. Attachment runs `Finish` before the callback samples `held`. A passive issue also follows attachment. The consumer must identify the layout callback's position relative to the same host's attachment. The follow-up uses the retained target and preserves the stable ref.

TLA tree/l2/composition-edges/HookFollowupCommit.tla#AttachedHookSite

### B8: A site refers to a phase of the issuing frame

A layout issue is recorded in the action completing the first layout, after attachment. In a passive case the issue is absent after layout and is recorded during the owed flush. CommitPhase Begin holds the passive debt for this inventory, and the model pays that debt before servicing either batch. A layout-origin call therefore cannot reuse the issuing ticket as a new publication. The phase check independently checks the source tag and when the issue becomes available.

TLA tree/l2/composition-edges/HookFollowupCommit.tla#PhaseHookSite

### B9: The root identifies the owner and counts the same publications

One root request admits the named child with lifetime token 1. Both the mount and any later reducer publication carry receipt `{1}` and the same child. The pure reducer observes its own scalar, while the root frame carries the bound child and shared publication ID. The observed frame has zero context and two context reads and two store reads of zero, supplied by the frozen observations of this caller. The root contract checks coherence of these records. Actual getter provenance remains a caller premise. Root layout and callback logs advance with RenderCommit and there is no retirement. At follow-up, the same root frame remains on an equal result and a changed result advances it once. The measured count follows from the shared IDs and B10, independently of whether paint sampled the predecessor.

TLA tree/l2/composition-edges/HookFollowupCommit.tla#RootHookFrame

### B10: A measured batch belongs to the next service of the same owner

Layout and passive pass the issuing slot log and screen ID into the captured batch. The callback word must occur in the actual predecessor log, and the capture survives the switch to the later ticket. The runner reduces the prefix before its last action. Independently, the UseReducer contract folds the word from its head and checks the input, stored value, one entry and number of frames. At service the ticket, if any, is issued at the next ID. The predecessor stays visible until mutation. Equal results consume the batch with zero additional host frames. The check reads the actual final frame count relative to the issuing ID. Plain and lazy mount, a singleton no-op, restoration within a batch, and different orders of noncommuting updates have concrete cells in the two profiles.

The `done` turn requires both the captured issue and a completed run with that issue's ID. The dispatch predicate is checked at completion even if the mount was already painted and the final frame count did not change. A changed result therefore needs the successor publication, and an equal result still needs a record of evaluation and consumption.

TLA tree/l2/composition-edges/HookFollowupCommit.tla#TicketHookBatch

### B11: A captured batch can complete without another producer

The enabledness invariant covers attachment, layout, flush, service, a changed batch's publication and layout, and the final eligible paint. Under weak fairness of nonstuttering `Next` the finite pipeline terminates. The mount and follow-up stages advance in order, the equal case bypasses the second commit, and each paint increases the paint counter without repeating a stage. There is no reachable cycle of changing states. For FU and IU this services the attachment and named callback for the admitted operation. For RU and UW it services the captured batch and any changed publication, with eventual final paint under the same premise. A successor can supersede an unpainted frame. Intermittent readiness and repeated external work are outside this profile.

At passive and ready turns the enabledness check requires flush and
service respectively, even when a paint is available. Every eligible
paint remains possible. `HookProgress` checks that paint advances its
counter and frames the turn, issue and run. Every other changing step
advances a bounded rank of frame ID and pipeline stage. Admitted inputs
and a recorded issue remain immutable.

TLA tree/l2/composition-edges/HookFollowupCommit.tla#HookTurnEnabled

TLA tree/l2/composition-edges/HookFollowupCommit.tla#HookProgress

### B12: A retained scalar consumes the newly selected additive increments

Prose-only. Use `UpdateQueueContract` and Activity over the same retained scalar with a fixed initial value. Submissions have unique increasing IDs and pure actions that only add exact integers. Identity requests increment by zero. Supply the same child lifetime, an authentic ordered submission list, class selection and publication boundary, and a single owner of the queue and scalar installation. There are no calculated adjustment words, replacements, cancellation or other writes to the scalar. Publications use empty adjustments. All previously acknowledged IDs must be below the boundary. The caller separately establishes that the selected classes and boundary describe the actual render. Hidden-lane admission is an input to this argument.

Induct on the actual queue prefix. Initially the request and receipt sets are empty and the stored value is the initial value. With empty preparations, Submit appends one request with no adjustments and changes neither receipts nor value. An empty Calculate preserves that shape. If `AcknowledgeNoops` runs, its new receipts designate identity calls and their sum is zero. The queue value is the initial value plus the sum of acknowledged increments. At Publish, the queue independently computes `chosen` from the eligible cut, retaining every prior receipt. Its `Effects` recursion visits each chosen entry's call once in request order because every entry has no adjustments. Applying the additive reducer from the initial value gives the initial value plus the chosen sum. The cut can admit a previously skipped earlier request. Since exact integer addition is associative and commutative, subtracting the previous acknowledged contribution gives precisely the sum of the new receipts. A replacement or a noncommutative fold invalidates that step.

Bind the Activity `changes` word to the increments in request order for `chosen \ acknowledged`, `before` to the prior scalar, and `after` to the queue's result installed at that same publication. Applying the ordered word gives `Activity.Retain` by the induction. Hidden or visible mode changes without queue publication carry the old scalar and the empty word. Submit, Calculate and identity acknowledgement also stutter on the scalar. The proof derives the retained sum without assuming it, and Activity supplies no queue guard. Under admissible inputs the prior-receipt condition and ordered submission word leave Publish enabled with empty adjustments.

Start with value 0. Submit deferred request 1 for +2 and sync request 2 for +1, with empty preparations and the same retained child. Take boundary 3 and empty adjustments at both publications.

| Publication | Queue result | Activity result on the same frame |
|---|---|---|
| Sync while hidden | The chosen IDs are `{2}` and the queue value is 1. | The new IDs are `{2}`, so `Retain(0, <<1>>, 1)` holds. |
| Deferred on reveal | The chosen IDs are `{1, 2}`, including acknowledged ID 2. Recomputing from 0 gives 3. | The new IDs are `{1}`, so `Retain(1, <<2>>, 3)` holds. |

For the rejected adapter, keep the same legal queue trace but pass the full chosen word `<<2, 1>>` to Activity on reveal. ID 2 has already contributed to `before`. The adapter fails `Retain(1, <<2, 1>>, 3)`. Reporting 4 would satisfy Activity in isolation and violate the binding to the queue's actual publication of 3. The shared frame and receipt subtraction are what distinguish the rejected adapter.

This is safety over finite prefixes of arbitrary length in this restricted operator domain. It leaves class selection, deferred draining and reveal scheduling to the host. For a finite caller that stops arrivals and continuously enables a reserved publication selecting all remaining request IDs with a sufficient boundary, weak fairness of that nonstuttering queue service pays the remaining receipts in one publication. A separate host premise is needed for reveal. The argument uses no cutoff and does not transfer the queue explorer's generated IDs, standalone class selections or Activity's short change words to a larger React execution.

## Bounds and interference

| Profiles | Operator use and finite demand |
|---|---|
| [VisibilityCommit.cfg](../tree/l2/composition-edges/VisibilityCommit.cfg) and [alternate](../tree/l2/composition-edges/VisibilityCommit.alt.cfg) | Exact mode word depths 1 and 2, respectively, over visible and hidden. Three and four tickets, respectively, with all four flag assignments. Every ticket keeps one node and adds one unit. There is at most one pending ticket and one open segment, with two slots and dependency token zero. Each edge emits one ordinary layout callback and one ordinary passive callback. An admitted replay adds four callback entries without consuming another ticket or logical host ID. Shared tickets, debt and logical host identity count once across the projections. |
| [HookFollowupCommit.cfg](../tree/l2/composition-edges/HookFollowupCommit.cfg) and [alternate](../tree/l2/composition-edges/HookFollowupCommit.alt.cfg) | Both choose layout or passive. The primary models plain mount and singleton increment or identity. The alternate adds lazy mount and uses increment then double, double then increment, or increment then decrement. Each run has one owner, one request, one measured batch and at most two root frames. The root has exactly two ordered reader slots for each source. The single host and stable child token never retire. Additional callback or producer actions would add demand beyond this run. |

The mode words, callback inventory, ticket supply and capture and service schedules bound the actual caller `Next`. The CommitPhase `MaxTreeSize` only bounds its standalone `BeginAny`. The caller satisfies the `TreeOk` operator guard by supplying one valid node. Effects is specialized to two declared slots and dependency bound zero. Its actions use that slot representation and take the complete caller dependency word. EffectsRefs operators have no host or commit budget. RenderCommit operators require increasing ticket IDs and valid log order and take caller-provided values and logs independently of the standalone producer. Activity and Strict Mode instance constants for their unused explorers are empty or zero, while their predicates take actual caller paths, values and logs. The covered Strict Mode event has one callback per ordinary phase and one operation. Reconciler's `Examples` and `MaxRequests` control its explorer. Its publication operator still requires the exact two context and two store slots. UseReducer's predicate allows any nonempty caller word with a named site, while the checked callers supply the batches and sites above. Numeric fit alone is insufficient to lift a standalone search result.

The applicable leaf scope is recorded in [Activity](0022-activity.explainer.md), [Strict Mode](0024-strict-mode.explainer.md), [EffectsRefs](0042-effects-refs.explainer.md), [commit observations](0451-commit-observations.explainer.md) and [UseReducer](0333-usereducer-bailout.explainer.md). Transferring either caller to an actual execution requires checking initial projection, input admission, each action or stutter, and authentic observation binding. Longer words and nested chains, visibility with changing dependencies, replay side effects, and competing queue or callback producers have no cutoff here.

## Verification and completion

The bound table records the four successful visibility and follow-up
profiles below. The negative controls check that each profile detects
its declared fault and are counted separately.

```sh
output=$(mktemp -d)
printf 'Results in %s\n' "$output"
react-tla check --only VisibilityCommit --only VisibilityCommit.alt \
  --only HookFollowupCommit --only HookFollowupCommit.alt --jobs 2 --workers 1 \
  --timings-json "$output/composition-edges.json"
```

| Profile | Generated | Distinct |
|---|---:|---:|
| VisibilityCommit | 231 | 215 |
| VisibilityCommit.alt | 1,008 | 784 |
| HookFollowupCommit | 66 | 58 |
| HookFollowupCommit.alt | 212 | 188 |

Useful visibility witnesses include visible, hidden, visible, which disconnects and reattaches the host with scalar values 1, 2 and 3. The alternate can keep the outer mode visible while hiding the inner one, then reveal again with both modes visible. Development Strict Mode exercises an initial visible mount with an additional replay word and a later replay after reconnection. The [visibility controls](../tree/l2/composition-edges/visibility-commit.mutants.mjs) omit setup, preserve a hidden ref, always publish a clear ref target, drop hide debt, omit the layout log, reset state on hide, skip the final paint, insert a replay publication, restrict the replay scheduler to first mounts, ignore inner visibility, or block a later reveal's layout. The last three run on the alternate. Further controls replace paint by
stuttering, drop the outer-visible choice or rearm, or add a backwards
edge alongside a valid paint.

The layout singleton increment changes mount value 1 to 2 in a separate frame. Passive identity and alternate restoration complete without a second frame. On a plain mount, alternate increment then double reaches 4 and double then increment reaches 3. The [hook controls](../tree/l2/composition-edges/hook-followup-commit.mutants.mjs) omit ref attachment, mislabel a passive dispatch, stamp an old root frame, drop an alternate batch's prefix, reverse its order, publish an equal result, complete an already painted mount while its increment is still owed, erase the run record for an equal result, or strand an issued batch. Further controls replace service by stuttering, require an early paint
before service, omit a passive paint or introduce a backwards edge.
All twenty-eight controls across the two models violate their designated properties on reachable prefixes.
