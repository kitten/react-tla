# Error boundary composition

**Type:** Explainer
**Status:** Active
**Systems:** Error boundaries, lifetime, commit observations, reducer and Action state

## Intent and status

The ten pair dispositions cover rows in the [assessment](0459-composition-assessment.guide.md) and [pair inventory](composition/pairs.tsv). The unit is one root, one failed primary region and its replacement or later remount. The claims concern completed operations and the explicitly identified commit windows. Each argument below is conditional on an adapter that supplies the stated inputs and faithfully projects those operations. The joint checks give evidence at the stated configurations for abstract callers. React evidence remains scoped to the linked component replays and source observations.

| Pair | Discharge | Shared observation |
| --- | --- | --- |
| AB | argument | On a visibility edge of a retained owner, bind the Activity path and state to that owner's current epoch. A fallback or empty cut removes the primary, and a fresh reset starts a separate Activity lifetime. See [B5](#b5-activity-retention-ends-at-removal). |
| BC | argument | Reconcile keyed children against the prior list in the same parent epoch. Diff against empty on birth and to empty on removal, with both deltas taken from the same boundary cut. See [B6](#b6-child-lists-belong-to-one-parent-epoch). |
| BE | argument | Retire the failed primary's installed layout slots in mutation and carry its passive obligations to the later flush. Start fresh effect storage for replacement owners. See [B7](#b7-effects-follow-installed-owners-through-the-cut). |
| BF | argument | Error output provides the selected host target for `EffectsRefsContract!Publish`, including `clear` for empty. Preserve the mutation/layout observation window through `Finish`. See [B8](#b8-ref-publication-and-attachment-have-distinct-windows). |
| BK | argument | Slice the completed operation by owner and accepted attempt. Separate fault retries from Strict Mode replay and bind any seen replay write to the next successful operation of that owner. See [B9](#b9-strict-mode-observes-completed-operations). |
| BL | argument | Detach the removed owner's host ref in mutation, consume its cleanup, and attach the replacement in layout if it has a host. See [B10](#b10-ref-cleanup-belongs-to-the-detached-host). |
| BM | argument | A retained default-memo component reads its own previous props, ref and selected work. A reset or later remount starts a body observation with no retained memo row. See [B11](#b11-memo-rows-are-indexed-by-lifetime). |
| BR | joint | `ErrorBoundariesReconcilerComposition#BoundaryPublicationAgrees`, `ErrorBoundariesReconcilerComposition#ErrorBoundaryContractAgrees`, `ErrorBoundariesReconcilerComposition#ReplacementRetiresFailedSubtree` and `ErrorBoundariesReconcilerComposition#RefinesRenderCommitAndReconciler` bind the committed boundary view and report to the same root publication and retirement delta. See [B12](#b12-root-publication-retires-the-replaced-subtree). |
| BT | joint | `BoundaryActionRoute#ActionCohort`, `BoundaryActionRoute#ReadBeforeSearch`, `BoundaryActionRoute#RoutedFault` and `BoundaryActionRoute#PublicationCut` tie rejection and cancellation to a later render throw and one matching fault publication. See [B4](#b4-a-rejected-action-is-routed-when-render-reads-it). |
| BU | joint | `BoundaryEpochReducer#BoundaryOutcome`, `BoundaryEpochReducer#RetiresAtCut`, `BoundaryEpochReducer#FreshReducer`, `BoundaryEpochReducer#DispatchReceipts` and `BoundaryEpochReducer#OwnedDispatch` bind reset and remount to a fresh reducer and keep old dispatches out of its batch. See [B2](#b2-a-replacement-publishes-one-boundary-cut) and [B3](#b3-a-reducer-fold-consumes-only-its-own-entries). |

## Behaviour

### B1: Bind the same operation and its owner

Prose-only. Read a nearest-first ancestor path from the region of the actual failed attempt, distinguishing pass-through, handling and fallback-throwing positions. Use the result of the completed capture or retry to choose the visible primary, fallback at the selected position, or empty root, and route the corresponding report. A successful retry without a published fault can retain a live primary only if its parent, normalized description and installed token still match. A caught commit in this projection removes its primary region and may install a separate fallback owner. A same-key reset offer against that fallback keeps its epoch and latch. A successful changed-key reset replaces that parent epoch, while a later explicit request after an empty root creates a new epoch even if it reuses a prior key.

Use one serial allocator per root or an injective root-tagged allocation. Start from empty live and retired sets, or supply the allocator high-water mark and the actual prior inventory. Allocate with a serial above that mark for every birth. The mutation cut moves the removed live tokens into a monotonically growing retired set, preserves retained tokens, and installs all new ones under their owner. A reset creates a new parent epoch at the same cut as the installation, with no intervening settled screen. This allocation makes disjointness follow by induction: all live or retired tokens have serial below the next allocation, and a removal never reintroduces a token. A later return to the same key and type uses new tokens if the previous component left the live set in the meantime.

For the arguments below, establish this ledger from the root/parent operations first, independently of the observer. Supply the successful render and actual old/new target topology, plus the stated local inputs for the observer. Hidden capture, unsuccessful attempts and retry steps preserve the committed observer projections. Only the named region's publication operates on the tracked owner, and its callbacks cannot publish reentrantly within the projected mutation/layout cut. Disjoint work may interleave if it frames these fields. Retain callback and dispatch origin while servicing any already recorded obligation. A callback throwing a new fault, externally replacing the root, simultaneous publications from another writer, or a caller changing the topology during capture needs its own mapping.

### B2: A replacement publishes one boundary cut

`BoundaryEpochReducer` begins empty. `Fault` receives one of two fixed path cases for an installed primary. It publishes a fallback under the current epoch for a catch, or empties the root for an uncaught error. `SameKey` records the latched observation, while `Mount` can claim an empty root or replace a fallback with a different key. The fault and reset report rows are compared to `ErrorBoundariesContract!Allows` and to the pre- and post-cut screen. `BoundaryOutcome` compares the reset's freshness bit to the two keys. A cut from empty or a key change at a latched fallback triggers the mount obligations from the prior view and keys. `RetiresAtCut` requires that cut to take the next serial as both owner and epoch, register the new handle, and retire the old fallback owner if present. The check derives the expected retirement from the cut and the allocator. It also checks allocation for caught replacement and retirement at an uncaught cut. Fault, latch and remount all leave delivery receipts intact. The caught path in this module is a single working handler. B4 and B12 supply separate routing evidence.

`BoundaryChoices` checks every eligible caller input against `Next` at
the same successor. This includes each mount key, argument and initializer
mode, the same-key latch, both fault outcomes and all saved handles and
actions through the send bound. A nonempty mailbox must admit a complete
drain even after retirement. `BoundaryOutcome` checks that a catch keeps
the prior boundary key and an uncaught fault leaves the empty screen.
The controls change the caught key, remove the uncaught branch, same-key
cut, lazy mounts or stale sends, and disable drains outside a live child.

TLA tree/l2/composition-boundary/BoundaryEpochReducer.tla#BoundaryChoices

TLA tree/l2/composition-boundary/BoundaryEpochReducer.tla#BoundaryOutcome

TLA tree/l2/composition-boundary/BoundaryEpochReducer.tla#RetiresAtCut

### B3: A reducer fold consumes only its own entries

`BoundaryEpochReducer` gives each primary a saved dispatch handle named by its lifetime token. A message can be sent before retirement or through a saved handle afterwards. The input turn records the invoked handle and action independently of the receipt that `Send` appends. `DispatchReceipts` matches the receipt to that invocation and checks that cuts preserve the delivery ledger. `Drain` observes a single event-site batch and selects only the messages for the installed primary, in arrival order. It can also discard an entirely stale batch. The mail sequence represents external delivery with logical ownership. The driver increments the drain counter in the same turn as the mailbox and reducer updates, independently of how those updates change the mailbox. `FreshReducer` checks the actual initializer argument, flag, observed calls and stored state whenever B2 identifies a mount cut, even if the resulting owner was reused. `OwnedDispatch` triggers on that recorded turn, requires the whole prior mailbox to be consumed, and derives the expected word from its prior entries and owner. It uses `UseReducerContract!Dispatch` for the value, body-entry and frame deltas. All stale messages stutter on the screen and the two dispatch counts. Mount and boundary frames use a separate cut, so they are never counted as reducer dispatch frames. The sampled pure functions are `Initialize(a) = 2*a + 1` and `Reduce(v, a) = IF a = 0 THEN v ELSE 10*v + a`.

TLA tree/l2/composition-boundary/BoundaryEpochReducer.tla#FreshReducer

TLA tree/l2/composition-boundary/BoundaryEpochReducer.tla#DispatchReceipts

TLA tree/l2/composition-boundary/BoundaryEpochReducer.tla#OwnedDispatch

### B4: A rejected Action is routed when render reads it

`BoundaryActionRoute` starts with one admitted FIFO cohort for a single mounted `useActionState` owner. Every start reads the head and current result, with the running request as the only settlement owner. A success adds that request's identifier to the internal result. Entry to the rejected stage must record the prior running request as the first failure and cancel the prior waiting suffix, including the case of an empty suffix. The failure remains recorded through render and publication. `ActionCohort` uses `TransitionsContract!ActionStart` and `ActionFailure` to check starts, cancellation, internal result framing and suppression of success frames after rejection. The whole admitted cohort is one scope. Its admission and the choice of whether the running request succeeds or fails are inputs.

An explicit later render must read the rejected node or a canceled successor to start the modeled fault. `ReadRejection(node)` takes the selected node as input and records its ID and the observed reason. `ReadBeforeSearch` requires entry to search from the already rejected stage, verifies that the selected node is the failed request or a member of its canceled suffix, and binds the reason to the request that failed. Search preserves the read record while it walks the fixed real path, skips plain ancestors, replaces the pending reason when a fallback throws, and stops at the first working handler or exits to the root. `RoutedFault` checks the committed output and report against `ErrorBoundariesContract!Allows` and independently selects the last throwing fallback before the working handler or root exit to check the payload. `PublicationCut` confines the visible record to the terminal fault commit or all-success publication, distinguishing queue settlement, the render throw, capture and the eventual commit. This projection excludes intermediate pending publications, render retries and multiple concurrent cohorts. It covers the specified `useActionState` render-read path. A rejected promise without that render read, an event handler throw and a generic transition rejection need their own origin evidence.

At each turn `RoutedFault` also checks for a common successor of the
selected action and `Next`. Both outcomes of each running request, each
read from the failed ID through the last canceled ID, every search step
and both terminal publications must remain available where eligible.
`ActionCohort` checks the running request's increment and preserves the
path. `ReadBeforeSearch` checks cursor advancement and error replacement
at each ancestor. The controls remove the last rejection, all successes,
canceled reads or either publication, overcount a success and skip a
search position. No fairness premise forces a caller to make a choice.

TLA tree/l2/composition-boundary/BoundaryActionRoute.tla#ActionCohort

TLA tree/l2/composition-boundary/BoundaryActionRoute.tla#ReadBeforeSearch

TLA tree/l2/composition-boundary/BoundaryActionRoute.tla#RoutedFault

TLA tree/l2/composition-boundary/BoundaryActionRoute.tla#PublicationCut

### B5: Activity retention ends at removal

Prose-only. For AB, map the primary's screen to the tagged child output plus its effective enclosing Activity modes. A hidden primary is still a live token. It is distinct from both a fallback outside that primary and an empty screen. On a retained turn, the observer receives the old state by token, the current mode vector, fixed slot identities and the ordered updates selected for that token. Visibility comes from testing every enclosing mode. At the matched visibility edge, the previous and next effective visibility determine the same setup/cleanup direction for the supplied layout and passive lists. `Retain` folds the old token's changes, and `Lifetime` is applied only in the mapped same-parent/type comparison, with retirement from B1. At removal stop projecting primary Activity rows. The removed subtree's callbacks are governed by its installed inventory, so a previously disconnected hidden slot does not get an extra Activity hide cleanup. A new epoch installs its own visibility and initial value from the new mount. This proves that retained visibility work preserves identity while a fault cut or replacement cannot transfer that identity or value. Root lifecycle steps frame other Activity scopes. [Activity relation](../public/contracts/ActivityContract.tla) · [Visibility and lifetime premises](0022-activity.explainer.md).

The primary/alternate Activity explorers use mode depth 2/3 and change length 1/3 with independent values. Those caps do not constrain the imported predicates. The conditional step argument uses arbitrary finite supplied visibility and update words, while leaf testing credit stays with the actual words explored or replayed. Eventual reveal or retry would need eligible work, continued service and a successful render on the same live owner.

### B6: Child lists belong to one parent epoch

Prose-only. For BC, supply the actual unique keyed before and requested sibling lists, their normalized kinds, and the begin/end notices for this commit. Use B1's parent epoch as part of the origin everywhere. Within a retained parent, reuse the old token iff the requested description matches, and allocate otherwise. The resulting descriptions equal the requested order. Injective fresh allocation and unique keys give uniqueness and the adjacent equivalence in `Continuity`. Births and removals computed by the ledger give the differences in `Continuity` and `Removal`. With a new parent, project two observations in parent-local scopes: old list to empty and empty to new list. At an uncaught cut only the removal is needed. Sequential observer offers may record the two views of one mutation with no public intermediate sibling frame. Comparing same keys across the two parent epochs in a single `Allows` row would require false continuity. [Child reconciliation relation](../tree/l0/child-reconcile/ChildReconcileContract.tla) · [Normalized origin and history](../public/environments/LifetimeEnvironment.tla).

Adjacent bounded lists (3 keys × 2 kinds, length 3 / 4 × 1, length 4) cannot measure repeated reuse across removed parents. The argument uses any finite unique keyed lists with the stated normalization and the allocator invariant, with no bounded-token cutoff. It excludes fragments, holes and unkeyed moves unless independently normalized. A retry or remount still needs a supplied successful commit.

### B7: Effects follow installed owners through the cut

Prose-only. For a checked specialization with partial setup lists and throwing cleanups, see [LLP 0477 B2](0477-commit-errors.explainer.md#b2). For BE, supply the fixed slot kinds and complete dependency vectors for one ordinarily mounted component in the replaced region, together with the actual commit/flush observations. Bind `EffectsContract` to that component's ledger, and establish `Place`, `Mount` and the passive turn before treating its installed slots as settled. At a failed-primary deletion, mutation removes the old owner and takes the layout-clean list from its installed layout slots via `Unmount`. `EffectsContract` keeps `mounted` while that local unmount is staged, so the retiring owner then lives only in the saved passive debt. `Passive` uses the same owner and inventory, clears installed passive slots and moves it to `gone`. Any new owner begins at `Init` with its own `Place` and mount input. Same-key fallback updates or retained successful-primary updates use `Update` only for the corresponding live owner, with dependencies compared within that epoch. Thus every cleanup refers to installed old storage and every setup to the correct mounted lifetime. The model does not require all callback code to see the final view during mutation. [Effects contract](../tree/l0/effects/EffectsContract.tla) · [Effect and phase premises](0016-effects.explainer.md).

Unlike the wrapper explorers, the configured slot count defines the direct relation's indexing, padding and event codes. Supply the entire vector at one selected `MaxSlots` (3/4 in the sampled profiles) and well-typed dependency tokens for `MaxDep` (2/1 for those profiles). The argument uses the equations for any fixed such typed vector, with no transfer of sampled dependency coverage. The observer sees the old layout cleanup during mutation and passive cleanup only on a supplied flush. Assuming explicit passive service, or weak fairness for a continuously enabled owed flush with no superseder, gives that cleanup turn. The safety induction does not require it.

### B8: Ref publication and attachment have distinct windows

Prose-only. For BF, project the actual attachable host for the selected primary or fallback to its instance token, and absence to `clear`. The adapter supplies one tracked host with stable ref identity on retained-target turns. Start the ref observer at `Init`. Capture and retry preserve all three projected fields. The mutation cut chooses one host, publishes it and preserves the old ref only for the same host. New or empty targets clear the ref in this cut. With the peer window settled before mutation, this is exactly `EffectsRefsContract!Publish(target)`. Layout sees the published target from that same cut and sets the ref to it with `Finish`. Retirement forbids aliasing an old removed host with a new instance. No second commit or reference retargeting can intervene within that layout window. This maps each visible phase separately, including the changed-host window with the new target published and the ref still clear. [EffectsRefs contract](../tree/l1/effects-refs/EffectsRefsContract.tla) · [Ref phase mapping](0042-effects-refs.explainer.md).

The 2/3 host and 3/4 commit profiles belong to the work explorer. Direct `Publish` uses the supplied target and has no host alphabet or commit cap. The proof can iterate at arbitrary finite length with the same single-target mapping. Settling the ref needs the layout turn, whose weak fairness suffices under weak fairness while that turn stays enabled. Retry is a separate service premise.

### B9: Strict Mode observes completed operations

Prose-only. For BK, use one visible function component, its owner epoch, the dev and strict-root flags, and independently tagged successful body entries, ordinary callback lists and publication. Recover the stream from accepted attempt and commit identifiers. Failed attempts frame the Strict Mode observation. For deletion take the tracked component's unmount row, with no successful render entries and the observer's publication marker for that removal. A replacement contributes a separate mount row for the new owner. The local Strict Mode result supplies the call, publication, callback and ordering word of each completed operation, using the actual flags and ordinary lists. The boundary supplies the accepted owner and frame only. Diagnostic renders from abandoned attempts do not count as either successful body entries or a replay; replay cleans up and reinstalls the committed mount's effect slots without advancing the owner epoch or publication. This separates the two producers even if their raw log callback names agree. [Strict Mode relation](../public/contracts/StrictModeContract.tla) · [Strict Mode evidence](0024-strict-mode.explainer.md).

A no-window projection requires an observer with no relevant store reader/write in that window. For an observed `seen` write, use the measured snapshot token, a subscribed same-owner reader, and a subsequent selected ordinary update that reads the stable written snapshot before any competing publication or disposal. In that scope the store input gives the measured value and the ordinary update publishes it, discharging `Follows` for the next offered row independently of the fault predicate. If a fault cuts off that owner before the update, the two rows do not establish this linked history. The conclusion covers only completed operations and next-offer safety. The standalone 1/3 callbacks per phase and 1/2 values are explorer caps. A changed-snapshot follow uses the two-value alternate or independent trace evidence, since the singleton primary cannot measure it. Larger logs require the same complete tagging and order, with no transfer of sampled trace evidence. Eventual next update requires subscription delivery, live ownership, scheduler and host service, and successful publication. In particular a fault can invalidate the live-ownership premise.

### B10: Ref cleanup belongs to the detached host

Prose-only. For BL, identify object or callback refs with a returned cleanup on a single tracked host. Read the authentic old host, held token and outstanding cleanup from its attachment. B1's removal decision, independent of the ref state, invokes `Detach` for the removed attached host in mutation. It consumes the owned callback cleanup or clears the object ref, and the post-detach projection has the clear sentinel and zero debt. The later layout turn attaches the actual replacement host if present, using its legal mode and identity, which creates new debt only for the cleanup-returning callback. Uncaught empty output has no layout attach. A same-key latched cut retaining the same host and ref stutters at both points. Without reentrant writes and with stable ref identity for retained hosts, the old cleanup cannot clear a new attachment. The actual emitted cleanup/attach calls and phase binding are required observations, since the ref contract's debt invariant alone does not derive their order. [Refs contract](../tree/l0/refs/RefsContract.tla) · [Ref cleanup and phase evidence](0017-refs.explainer.md).

The small explorer samples 1/2 instances and 2/3 handles. Direct `Attach` requires the adapter to supply legal modes and a token in `Instances`, distinct from `clear` and `Handles`, even in a host-only projection. The proof uses these domains for each action and retires ownership separately from raw keys. Larger or reused physical token alphabets need an injective lifetime representation over the observed histories. Retargeting on a retained host and imperative handle replacement are outside this claim. Layout service for a replacement uses the same weak-fairness premise as BF if eventual attachment is required.

### B11: Memo rows are indexed by lifetime

Prose-only. For BM, bind the default-memo eligibility query to a live token at the same parent and description. Read previous props from that token's last committed row and supply incoming enumerable own props, the two ref tokens and actual selected own/context work. At a retained successful turn, the local `Props` result ensures a skip can retain only that row with equal domains/values and ref and no selected work. If the body ran, the incoming row is published instead. An abandoned attempt does not advance the committed row. On removal drop the old entry as a usable origin, and initialize a new entry only from the new mount's body and incoming props. No retained-case query can consult the old entry on a reset or same-key remount because the B1 token never reappears. Interference by other owners frames this map, and a supplied changed ref or work bit is tested before accepting a skip. [Memo relation](../public/contracts/MemoContract.tla) · [Default memo evidence](0317-memoization.explainer.md).

The one-step witness uses two tokens, two prop shapes and sampled work/ref inputs. Direct `Props` compares caller-supplied finite domains without that enumerator. The induction needs faithful `Object.is` classes and work selection, with no generalization of measured one-step coverage. This is safety about eligible observation, with no guarantee of a skip or of a successful retry or remount.

### B12: Root publication retires the replaced subtree

Prose-only here. Reuse the properties paired under [LLP 0023 B6](0023-error-boundaries.explainer.md#b6). In `ErrorBoundariesReconcilerComposition`, one completed capture or successful retry makes a ticket and appends a request. `Publish` installs the ticket in `screen` and one visible root frame atomically with `view`, `report` and the boundary row. The model uses the nonempty `<<tag, payload>>` output as its child description, and draws the lifetime from `tokenGen` when that description changes. At every adjacent nonempty publication the adapter must preserve and reflect equality. Two outputs are equal exactly when the actual parent identity including epoch, normalized child key and type identify the same child description. A change from `<<"child", 1>>` to `<<"child", 2>>` for the same parent, key and type would retire a token in the model that the caller retains. Such a caller needs a model with a separately supplied description. The caller binds `pendingFresh` to the actual key change of the latched parent. The false reset flag keeps the fallback description and token. The true flag changes the description from fallback to child even if it returns to a formerly seen child value. Uncaught output is the zero-length child list. Layout and passive have their own turns, clear or install attachment records and service the issued logs. Paint uses the root publication id after layout. Earlier capture and the optional fresh-root retry leave the publication fields unchanged. `ReplacementRetiresFailedSubtree` checks the old lifetime membership and `RefinesRenderCommitAndReconciler` checks the frame transition, including freshness and the retirement update. `ErrorBoundaryContractAgrees` checks the error row. `BoundaryPublicationAgrees` checks that the render-commit screen and root frame publish the same ticket, the root child descriptions project the committed view, and that view and its report match both the ticket and the error row. [Joint model](../tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla).

The exact profile assumes one new eligible request per episode, an empty or singleton affected child list, two fixed context readings equal to the supplied context, two constant store observations, and the modeled one-position layout/passive log. Bind the same receipts, child list, snapshots and logs if applying it to a caller. Actual receipt eligibility, getter behavior and callback effects remain outside this witness. The public `ReconcilerContract` standalone explorer allows one publication, even in its alternate, whereas the joint model calls the operators with `MaxRequests = 0` and makes up to two requests and publications. The `ErrorBoundariesContract` enumeration is likewise unused. The two joint configurations have depth 2/3 and value count 1/2 with two episodes each. They exercise both supplied reset-flag cases after a caught frame, and can retire an installed child on either a caught or uncaught commit. A mount/fault/reset word with three publications exceeds the episode bound. Safety is checked independently of capture, retry, layout, passive or paint service. Eventual commitment requires the eligible captured/retried episode and subsequent commit windows to be serviced. Paint additionally needs the host signal for that frame before any superseding publication. See conditional progress and weak fairness and [scheduler premises](0456-scheduler-environment.explainer.md).

## Sources

- [Error routing, root recovery, and key-reset replay](0023-error-boundaries.explainer.md#sources)
- [Action queue, rejection and boundary observation](0021-transitions.explainer.md#sources)
- [Reducer mount and measured dispatch](0333-usereducer-bailout.explainer.md)
- [Fault fixtures for nearest catch, throwing fallback, uncaught remount and successful retry](../tree/l0/error-boundaries/drive.mjs)

## Boundary contract

| Shared field | Writer | Readers and framing |
| --- | --- | --- |
| Path, pending capture and reason | Fault attempt and boundary search | The observer uses the real path at the throw. Searching leaves the previous committed view intact. A throwing fallback changes the pending reason with a known ancestor position. |
| Key, parent epoch, owner, retired set and screen | Root publication | Local observers use the pre-cut owner for removals and post-cut owner for installations. The same mutation cuts the old lifetime and publishes the replacement. |
| Layout attachment and passive debt | Commit windows | Mutation decides removal/target and layout installs the attachment. Passive service uses the recorded retiring owner. Paint can be later. |
| Dispatch handles, mailbox and reducer state | The caller records the invocation, dispatch appends its receipt, drain services its live owner and mount initializes | Cuts preserve the mailbox. A recorded drain consumes the entire prior mailbox and folds only the active owner's ordered entries. |
| Action FIFO, result, failed request and read node | The single queue settles. Render records which node it reads and the observed rejection. | Settlement frames the previous screen. The selected read authorizes search and remains recorded through publication of the routed outcome. |

## Invariants

B2–B4 check boundary-local safety. B12 reuses the paired BR evidence. The conditional arguments rely on the root's publication and framing at the named observations, including the restricted publication invariant in [LLP 0005](0005-composition-contracts.explainer.md#invariants). The models use stuttering specs. Neither model checks an eventuality. For the finite BU delivery ledger, persistent enabledness of a drain for a surviving owner and weak host fairness can service that batch; retirement cancels that owner's claim to service. For BT, settlement and selection of an owned rejected node are external premises. After its read, a frozen finite path decreases the number of ancestors left at each search turn and ends at a selection; weak fairness for continuously enabled search and commit suffices in that restricted protocol. No strong fairness or service deadline is inferred. A broader scheduler with changing eligibility would need individually stated service premises.

## Model

The two new modules call the existing public observation relations with empty standalone explorer alphabets. `BoundaryEpochReducer` uses its own complete bound on lifecycle cuts and delivery receipts, with no pruning constraint. Its calls to `UseReducerContract` use the stated pure sampled functions. The primary has three cuts and two sends with initializer arguments `{0}`, actions `{0,1}`, two keys and both initializer modes. The alternate has five cuts and two sends with arguments `{0,1}` and actions `{0,1,2}`. Each cut allocates at most one token, so the serial high-water mark is at most `Turns + 1`. The two-send limit gives a mailbox of at most two receipts and at most two drain turns. Caught, uncaught, same-key and new-key cases are present in both profiles. The longer profile can close two caught/reset cycles and return to the original key. A send before a fault and another after remount can share the same drain. Only the active owner's entries contribute. Stale sends via saved handles after remount are also included.

`BoundaryActionRoute` admits one fixed FIFO word of width 2/3 and every nearest-first path of length 0–2/0–4. It explores failure after any successful prefix, or a fully successful cohort. The waiting suffix, active request and cancellation belong to that cohort. The alternate reaches selection at position four and multiple throwing ancestors. The error leaf's two explorer tuples use lengths 0–2/0–4 and sampled values, and the transition leaf's queue samples and callbacks are independent of the joint module. No direct operator checks those enumerators. In particular the three-entry alternate word gets its coverage from this joint model, independent of the transition explorer's fixed two waiting positions. These bounds do not give a cutoff for other queues, roots, numeric operations or histories.

## Rulings

The [audit](0458-joint-profiles.guide.md) requires an actual group, private product or directional binding. The ten pair dispositions add no public operators or automatic exemptions. The claims here are for the specified adapter projections and bounded join witnesses. React correspondence for a combined trace outside those witnesses, including a seen replay write whose owner faults before the linked update and generic rejection-to-boundary routes, needs additional evidence or a narrower caller claim.

## Verification and completion

Run both profiles of each model and their declared mutants.

```sh
output=$(mktemp -d)
printf 'Results in %s\n' "$output"
react-tla check --only BoundaryEpochReducer --only BoundaryEpochReducer.alt \
  --only BoundaryActionRoute --only BoundaryActionRoute.alt \
  --only ErrorBoundariesReconcilerComposition --only ErrorBoundariesReconcilerComposition.alt \
  --timings-json "$output/composition-boundary-publication-follow-up.json"
```

Native everystate 0.4.13 exhausted all six profiles with one worker and
caught all 64 controls on the named properties. The BR profiles come
from LLP 0023 B6. Their [control inventory](composition/controls.tsv)
includes twelve local edits on the primary, one on the alternate and
ten publication controls on each.

| Profile | Generated | Distinct | Checked controls |
| --- | ---: | ---: | ---: |
| `BoundaryEpochReducer` | 1,793 | 1,005 | 15 |
| `BoundaryEpochReducer.alt` | 60,365 | 20,781 | 1 |
| `BoundaryActionRoute` | 257 | 257 | 14 |
| `BoundaryActionRoute.alt` | 4,589 | 4,589 | 1 |
| `ErrorBoundariesReconcilerComposition` | 10,801 | 6,589 | 22 |
| `ErrorBoundariesReconcilerComposition.alt` | 121,237 | 67,213 | 11 |

The BU primary reaches `Mount(0, 0, FALSE)`, `Fault(TRUE)` and `SameKey` as a three-cut word. Choosing `Mount(1, 0, TRUE)` on the third cut installs owner and epoch 3, retires the fallback owner 2 and initializes the value to 1. Reusing the fallback owner and epoch violates `RetiresAtCut`. Reusing them and storing the raw argument 0 also violates `FreshReducer`. A receipt from handle 1 can already be queued at that reset. Clearing it early violates `DispatchReceipts`, as does stamping a later invocation of handle 1 with the replacement owner 3. A send through handle 3 can share the next drain with the old receipt. `OwnedDispatch` accepts only the handle-3 entry in the fold. Choosing `Fault(FALSE)` instead lets an explicit remount reuse key 0 with a new owner. With value 0 and two live receipts carrying action 1, a drain must clear both and reach 11. A control consumes only the head and keeps the old state and the second receipt, which violates `OwnedDispatch` on the recorded drain turn. In the alternate, send actions 1 and 2 to the new owner after a fresh plain mount and drain them together. From 0 the two orders yield 12 and 21. The other controls clear the same-key latch, drop retirement, use the raw argument on a lazy reset with fresh ownership, admit a stale dispatch at drain and reverse the alternate batch.

In BT, reject request 1 with request 2 waiting. This reaches cancellation of a nonempty suffix before any read. On the empty path, `ReadRejection(1)` and `ReadRejection(2)` each lead to an uncaught publication with request 1's reason. Entering search in the rejection turn with an invented read, or using request 2's own ID as its error, violates `ReadBeforeSearch`. A second word fulfills request 1 and rejects request 2 with an empty waiting suffix. Recording 0 instead of request 2 violates `ActionCohort` on entry to the rejected stage. Reading fulfilled request 1 as a rejection violates `ReadBeforeSearch`. With `<<"throws", "handles">>` the catch is at position 2 and reports the fallback's error, while `<<"plain", "throws", "plain", "handles">>` selects position 4 in the alternate. The other controls start a successor on rejection, corrupt the reason passed to search, report during the read and stop short of the fourth ancestor. Each declared control was rejected by the property it names.

In BR, commit a caught fault and publish a reset. The reset ticket and error row carry an empty report. The stale-report control advances the render-commit screen and root frame and records the valid reset row, but leaves the previous caught report in the boundary projection. `BoundaryPublicationAgrees` rejects that publication.

### Worked coupling examples and negative controls

These are hand-evaluated words for the argument rows. Each control changes the binding while keeping the rest of the word fixed.

| Pair | Legal word and result | Negative control and rejection |
| --- | --- | --- |
| AB | The visible primary with token 1 and value 7 receives `+2` as its enclosing modes change to `<<"visible", "hidden">>`. Both lifecycle lists contain one cleanup, the token stays 1, and `Retain(7, <<2>>, 9)` holds. A later caught fault retires token 1. Reset under the new parent mounts token 3 with initial value 7. | Use token 1 and value 9 for that reset because the inner key is unchanged. The advertised live token is in `{1}`, the cut's retired set, so B1 and the Activity lifetime check reject the binding even though folding against the old value would succeed. |
| BC | The parent at epoch 10 reorders `a:item@4, b:item@5` to `b:item@5, a:item@4`. `Continuity` gives no births. A fault then yields an epoch-10 removal row ending `{4,5}`. A keyed reset under epoch 11 starts `b:item@6, a:item@7` from an empty prior list, beginning `{6,7}`. | Give epoch 11 token 5 for `b`. A birth row against the empty list alone accepts 5. The joined ledger already retired 5 in epoch 10 and requires a token from its new allocation, so the replacement fails. |
| BE | The removed primary owns installed layout slot 1 and passive slot 2 with `MaxSlots = 2`. The caught mutation emits cleanup code 1 for the old owner. The next passive flush emits cleanup code 2 for that same owner and clears its installed bit. A replacement of the same slot shape uses setup codes 3 and 4, with a different owner. | Record the old passive cleanup against the replacement owner. The retired primary still has passive slot 2 installed after settlement, contrary to its debt and `Passive` transition. The code alone is identical and cannot identify the owner. |
| BF | Start settled with published host `h1` and ref `h1`. A caught fallback targets `h2`. `Publish(h2)` sets `(published, refValue, window)` to `(h2, clear, await-layout)` at mutation. `Finish` then sets `(h2, h2, settled)`. | Keep `h1` in the ref until layout even though the mutation publishes `h2`. `Publish` requires `clear` for the changed target. The boundary's caught output still agrees. |
| BK | An accepted dev/strict mount of token 1 at value 7 contributes two `render(7)` entries and one `publish(7)`. A measured replay-window store write of 11 is seen. The next selected ordinary update of token 1 publishes 11. A later failed attempt contributes no entries to that completed update. | End the lifetime with the fault first and offer a value-11 update of replacement token 3 as the successor. The value and operation can satisfy `Follows`, but token 3 has no lineage to token 1's replay write. The same-owner binding rejects the offered successor. |
| BL | The caught mutation removes host `h1`, whose callback ref is attached with debt 1. `Detach` consumes that cleanup and sets `currentInstance` and `held` to `clear` and `owed` to 0. Layout attaches fallback host `h2` as an object ref, leaving `held = h2` and debt 0. | Let fallback layout attach `h2` without the mutation detach. The prior `currentInstance` is still `h1` and `owed = 1`, so the `Attach` guard fails for this shared host change. |
| BM | Token 1 with props `{label: 8}` and ref `r` can skip an equal incoming row with no selected work. A caught deletion removes token 1. The reset mounts token 3, runs its body with `{label: 8}`, and installs that as its first memo row. | Reuse token 1's previous row to report a bailout on token 3. `Props` could accept the fabricated equal inputs, but B1's ledger has no prior committed row for token 3 and token 1 is retired. The retained-row offer has no origin. |
