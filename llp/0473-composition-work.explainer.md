# Work selection, memo and identity in a retained component

**Type:** Explainer
**Status:** Active
**Systems:** Context, effects, refs, memo, external store, hook queue and root publication

## Intent and status

Discharge the pair obligations from the [assessment](0459-composition-assessment.guide.md) and its
[pair inventory](composition/pairs.tsv) for the mappings below. The arguments
are proofs about the stated action projections. The joint checks explore one
abstract caller under two finite configurations. A consumer must establish
its own mapping from React events to the projected actions.

| Pair | Method | Conditional result |
|---|---|---|
| EM | argument | For one retained effect owner, a memo skip produces no new body packet, so the effect dispatcher preserves the installed dependency list. [B7](#b7) |
| FM | argument | The mutation/layout projection tracks the published target and held host. Memo compares the transported ref input separately. With same-host retargeting the joint observation is at settled endpoints. [B8](#b8) |
| JN | joint | CompositionWork#ContextStoreFrame binds the provider reading and store observation to one sealed ticket, records every deferred body review and rejects stale reads before publication. [B1](#b1) |
| JQ | joint | CompositionWork#ContextQueueFrame checks that the sealed cut survives intervening inputs and binds the captured class union, provider revision and exact queue receipts to the same publication. [B2](#b2) |
| LM | argument | A binding change at the same host invalidates memo eligibility, and a handle replacement can leave the ref input unchanged. The ref dispatcher maintains attachment and cleanup state. [B9](#b9) |
| MN | joint | CompositionWork#StoreMemoCut checks selected owner notification work and authentic samples on rendered body visits. [B3](#b3) |
| MQ | joint | CompositionWork#QueueMemoCut uses unacknowledged hook IDs in the selected prefix together with selected context and store work to check Memo. [B4](#b4) |
| MR | argument | A retained child lifetime identifies the old memo row. The applied request supplies the incoming row and ref identity even when the root attachment name is unchanged. [B10](#b10) |
| NQ | joint | CompositionWork#NoticeRouting routes a changed delivery or failed review to a separate sync marker, preserves hook calls and keeps post-cut notification work pending. [B5](#b5) |

## Boundary contract

The [joint caller](../tree/l2/composition-work/CompositionWork.tla) has one
root, one retained default-memo consumer and its hook, one provider of its
context and one already installed listener for its store. The input props
and ref token are constant. The root can also receive a sync parent visit
with no work for the memo owner. Context values are complete provider
inputs on the fixed two-position forest. The stable getter returns the single
live store token, and the installed comparison token is the last sample
published by the body. There is no sampling on a body skip. A no-change
check or delivery to the other listener creates no work for this owner.
The store can change without a delivery. This permits a skipped visit to
retain the prior published snapshot even if the getter would now differ.

| Shared observation | Owner, atomicity and interference |
|---|---|
| Root demand | Queue dispatch appends one ordered call with an ID from the input serial. Provider offers replace the one pending provider value in its fixed class. A parent visit requests sync at the root. A changed active delivery increments the store marker in sync. The class union can collapse equal classes while the separate source markers preserve provenance. |
| Sealed render cut | One reserve action chooses the leader and links from the union of pending classes, records the exclusive input boundary and captures the generations to serve. This action also reads the live getter on a body visit. Once sealed, inputs can append calls or replace offered markers while the captured record stays fixed. Blocking cuts exclude store writes through publication. Deferred cuts review the registered sample against the live getter on resolution. |
| Visible frame | Resolution publishes Context, the ordered hook value and its receipts, and the store token in one action with one publication ordinal. A failed review only requests sync retry and releases the cut. A successful resolution advances the served markers to captured generations. A later offer therefore remains pending even if it has the same class or value. |

The caller uses [ContextContract](../tree/l0/context/ContextContract.tla),
[ExternalStoreContract](../public/contracts/ExternalStoreContract.tla),
[UpdateQueueContract](../public/contracts/UpdateQueueContract.tla),
[MemoContract](../public/contracts/MemoContract.tla) and the
[selector's admissibility predicate](../public/environments/UpdateQueueClassSelection.tla).
The selector instance independently checks class admissibility on the whole root.
The lane policy supplies the task lane and render set used by the caller.
The joint caller owns the reservation because the selector's standalone
queue-pending computation sees hook entries alone. Queue publication uses
the frozen classes and boundary directly. The use of a sealed cut follows
the post-seal distinction in [LLP 0456 B2](0456-scheduler-environment.explainer.md#b2).
Here reserve and seal are a single action, so there is no paused or
pre-seal preemption. There are no adjustments, no eager acknowledgements,
no separate durable transfer or reentrant callbacks, and no getter
throw, subscription churn or hydration. The store projection observes a
single successful live reader and its installed comparison token.

The React-side inputs to this projection are the pending hook calls
and selected render lanes at the hook read, the actual provider value
on the consumer's context dependency, the active listener's comparison
with its saved snapshot and any registered precommit review sample.
The winning finished render supplies the committed values. A consumer
adapter needs to establish ordered receipt IDs, ownership of each
pending signal and agreement of those observations at that cut.
The [pinned profiles](#pinned-lanes) supply the selection correspondence
for these class sets. The installed comparison token represents the interval after the sample has been installed. A
write in a publication-to-refresh gap requires another projection.
[Context placement and reads](0018-context.explainer.md),
[store delivery and review](0019-external-store.explainer.md) and
[concurrent work](0041-concurrent-updates.explainer.md).

## Behaviour

<a id="b1"></a>
### B1: Publish context and store from the same accepted cut

The fixed placement gives consumer 2 the reading of provider 1. A cut
selects the offered provider value only when its generation is outstanding
and its class is selected. A body visit reads the real model getter. A
deferred body visit registers that read and resolves against the same
getter. Both outcomes record the registered sample, the current token
and the review decision. A difference causes a retry before any frame
or hook receipts change. An input between reserve and close preserves
the entire sealed ticket. Store-only work can publish with no context
revision. Context-only work can sample even without a notice. A permitted skip retains the
published store token. The assertion couples the provider reading and
store token at each successful frame and frames both on failed reviews.
The B6 service argument covers the review and the later sync cut.

TLA tree/l2/composition-work/CompositionWork.tla#ContextStoreFrame

<a id="b2"></a>
### B2: Choose a root and links before taking the receipts

At reserve, union the classes of unacknowledged hook calls, the pending
provider class and sync when a parent or store marker is outstanding.
Sync leads alone if present. Otherwise the selection is the deferred
leader plus an explicitly linked subset of the other pending deferred
classes. Only calls below the cut are eligible. Already acknowledged
calls remain in the ordered rebase, while fresh receipts require a class
intersection. A selected provider revision requires the body even if the
hook receipt set is empty. Context and queue publish together. A call
or provider offer arriving after reserve leaves the sealed ticket
unchanged and waits for another cut even if it belongs to the selected
class. The parent marker obeys the same boundary. A sync cut records
the offered parent generation, and a publication serves exactly the
recorded generation. Dropping the selected parent or serving a newer
parent that arrived during the cut violates this check. B6 covers
eventual service of that outstanding work.

TLA tree/l2/composition-work/CompositionWork.tla#ContextQueueFrame

<a id="b3"></a>
### B3: Use the selected store marker for the memo owner

The cut carries the generation captured for the owner only if sync is
selected. The store contributes memo work when this generation exceeds
the previously served one. A changed delivery after the cut does not
retroactively change its body decision or its sample. A selected store
marker prevents a skip. A body visit records the current getter token,
including a visit caused by another source. A skipped visit leaves the
store observation unchanged. Eventual service of the routed marker is
conditional on delivery and the B6 service premises.

TLA tree/l2/composition-work/CompositionWork.tla#StoreMemoCut

<a id="b4"></a>
### B4: Compute memo work from the selected hook prefix

The hook contributes work if the captured prefix contains at least one
unacknowledged call matching the selected classes. The previously
acknowledged portion can be replayed in the queue value without
contributing new work. Use the disjunction of that predicate, the selected
provider revision and the selected owner store marker in Memo's
`Props` relation. Prior and incoming props and ref are equal in this
caller. In particular a sync parent visit may skip while deferred hook
work waits. A later cut can serve the deferred work under B6. Memo
eligibility itself is a safety predicate.

TLA tree/l2/composition-work/CompositionWork.tla#QueueMemoCut

<a id="b5"></a>
### B5: Route deliveries without manufacturing a hook receipt

An owner delivery compares the saved token with the current getter
token. The comparison agrees with ExternalStore's request predicate.
Only a change advances that listener's sync marker. Multiple changed
deliveries before capture are represented by the highest generation,
with no individual notification completion receipt. Wrong-listener
deliveries stutter on the owner projection. Neither delivery writes the
hook ledger. Review rejection routes retry to the same marker without
publishing, and a later notification remains outstanding when the old
ticket settles. B6 covers the service and drain of routed work. Delivery
of a store write is a separate premise.

TLA tree/l2/composition-work/CompositionWork.tla#NoticeRouting

<a id="b6"></a>
### B6: Check available service separately from safety

`EnabledTurns` checks the pending class set against all three kinds
of owner demand and the parent visit. With input budget left after
placement, it also checks each dispatch class and its next serial,
both provider tokens, the parent visit and both listener destinations.
These choices must survive an open ticket. A store write must change
the live token and remain available except during a sync ticket.
The checks use `Next` with the expected change for each actor. Removing
all inputs otherwise leaves only placement and makes every reservation
check vacuous. Controls omit dispatch, substitute a provider token,
block a late parent, omit foreign delivery or allow a sync-window write.

The service check also covers placement, a closing
step for every captured cut and an opening step for every leader and
render set selected by the current allocation order through `Next`. `BailoutOffered` checks that `Next`
can open a skipped sync parent visit, including with deferred hook work
pending.

The checked specification admits stuttering. Progress is conditional on
weak fairness of placement, reservation and resolution while enabled,
immediate turns without a clock gate or suspension, finite input arrivals,
delivery of any store change for which work is promised and eventual
getter stability. After the last external input, an already sealed
deferred cut can fail review once. It leaves a sync retry and, with a
stable getter, every later resolution succeeds. The sum of outstanding
hook IDs and the generation gaps for provider, parent and store then
decreases on each success. Its decrease follows from the nonempty leader
and the captured prefix. Finite arrivals and the serial resolve rule
prevent an enabled service turn from being revoked by another ticket.
The argument drains the modeled demand, with coalesced provider and store
generations served by the latest captured generation. JN and MN inherit
only this service for selected or routed work. JQ and MQ drain actual hook
IDs, and NQ drains them separately from the store marker. The two profile
checks test enabledness and safety. The fairness conclusion is a rank
argument under the stated premises.

TLA tree/l2/composition-work/CompositionWork.tla#EnabledTurns
TLA tree/l2/composition-work/CompositionWork.tla#BailoutOffered

<a id="b7"></a>
### B7: Dispatch effects from the winning body packet

Prose-only. For EM, start from Effects' `Init`, place fixed slot kinds,
and settle the mount of the owner before its first memo comparison. Key
the effect list and the previous memo row by that same lifetime. The
caller attributes each completed body packet to its render attempt and
hands only the winning packet to the dispatcher. A skip supplies no new
packet for the owner. The dispatcher receives only packets produced by
an actual body visit.

Induct over turns. An eligible skip has the old props row by Memo and
provides no packet for `Update`. The dispatcher has no independent
writer for that installed list. The retained Effects projection stutters,
including its prior dependencies and installation state. A rendered
commit supplies a full vector from that packet and takes
`Effects!Update` from settled. The action computes layout cleanup/setup
from the earlier dependency list, and the later `Passive` computes its
own work from the saved pair of lists. A body discarded before publication
writes neither committed row nor effect list. Unmount is a lifecycle
action outside the retained comparison and a fresh lifetime takes a new
initializer. Serialize committed effects through their passive turn and
exclude callback reentry, Strict Mode replay and writes from another owner.
For eventual passive effects, require weakly fair host service of the owed
passive turn while the window stays available and the callbacks terminate.
There is no bound on the number of retained updates in this argument.
The caller supplies complete, well-typed vectors and fixed kinds. The
effect event rules apply slotwise with the caller's configured size.
[Effects actions](../tree/l0/effects/EffectsContract.tla#L43) and
[Memo props](../public/contracts/MemoContract.tla).

Worked control for EM. Mount one layout slot with dependency 0 and
settle it. Discard a body packet with dependency 1, then take a memo
skip with unchanged props and ref and no owner work. The legal skip
leaves the layout slot installed at 0. Dispatching the discarded packet
on the skip would take `Update(<<1>>)` and record cleanup and setup.
The Effects leaf can accept that update in isolation. The joint
dispatcher rejects it because the winning skip supplies no packet.

<a id="b8"></a>
### B8: Compare the ref input independently of its host target

Prose-only. For FM, the caller maps the winning output to one host target
(or `"clear"`) and transports the memo ref input through a fixed object
or callback binding to the observed host slot. Name the input ref as its
object or callback identity, independently of the `published` and
`refValue` host tokens.
On a retained skip the caller reuses the prior output and binding.
Memo supplies equality of the incoming ref token for that skip. A body
visit can choose a new output with the same target and a new input ref.

Start from clear and settled. If the target changes at mutation, clear the
old binding when present and publish the new target together. Layout
attaches the target of that publication and finishes the window. For an
unchanged target with a stable binding the held host survives mutation.
These are the cases of `EffectsRefs!Publish` followed by `Finish`.
Rendering, discarded attempts and all actions independent of the slot
frame the projected fields. The next mutation waits for Finish. For a
same-host retarget that detaches and reattaches, compare the actual
settled host observations before mutation and after layout. Both carry
the same host and admit the corresponding settled endpoints of
`Publish` followed by `Finish`. The intermediate detach of that binding is visible
to a window observer and is outside this endpoint projection. Distinct
callback inputs at those endpoints still forbid a memo skip. Deletion
uses clear and ends the retained comparison. Use stable equality and
disjoint clear/host tokens, one writer per binding, and no callback
interference. Require weakly fair layout service and terminating attach
work to promise Finish. Induction uses equality and the clear sentinel
at each well-typed publication, with no numeric identity or history
cutoff inferred from the EffectsRefs explorer.
[EffectsRefs actions](../tree/l1/effects-refs/EffectsRefsContract.tla).

Worked control for FM. Mount host `h` with callback `a` and finish layout.
With the same props and no owner work, offer callback `b` for that same
host. The legal body visit commits the changed binding and layout
settles with `h` held again. A skip justified by the two equal held host
tokens fails because Memo compares `a` with `b` at the cut.

<a id="b9"></a>
### B9: Keep the ref ledger and memo row on their own coordinates

Prose-only. For LM, an attach plan takes the winning ref prop token and
its mode as inputs together with the host and optional handle tokens.
The caller preserves equality in each namespace and uses distinct host,
handle and clear alphabets for the Ref contract. Init is detached with
zero cleanup debt. Every fresh attach uses a well-typed instance
and mode. A fresh imperative attach must expose the configured
`InitialHandle` at that attach observation. A later winning body
visit can request a different token in `Handles` through
`ReplaceHandle`. A caller that exposes a different token on the
fresh attach needs a matching initialization mapping. After mount,
Memo compares old and incoming ref identity at the render cut.
A skip uses the prior plan and changes none of the
attachment state. A render can retarget the same instance to a different
callback with the same `held` host. Such a change is a callback
`Retarget` on settlement, with the caller running the old cleanup
before the new attach. If the Retarget guard does not admit the mode
change, such as object-to-object, represent the mutation/layout steps
as `Detach` then `Attach`. Handle replacement on a visited body
can change `held` at the same instance and same ref input. Changing
the host uses a detach and fresh attach. An independent removal detaches
and retires the row.

This induction consumes legal Ref actions in commit order and preserves
Memo's decision independently of the resulting held value. The caller
owns the actual callback invocations and cleanup-before-attach ordering.
The debt bit tracks owed work. The caller supplies invocation order.
Other effects and abandoned renders frame the attachment ledger
and memo row. Keep callbacks terminating and exclude reentry and other
binding writers. The pair's settled safety claim requires only the
finite prefix through the observation. There is no automatic cleanup or
attach progress claim. If reporting both mutation and layout, include
the two actions. A settled observation can hide their intermediate
state. The induction applies to arbitrary finite sequences of legal
actions with the caller's lifetime allocation.
[Ref actions](../tree/l0/refs/RefsContract.tla#L20).

Worked control for LM. Attach callback `a` to host `h`, which leaves one
cleanup owed. A winning visit changes the ref to callback `b` on the
same host. Run `a`'s cleanup, then attach `b`, settling with `h` held and
one cleanup owed for `b`. Attaching `b` before running `a`'s cleanup can
produce the same settled fields. The caller's invocation-order premise
rejects that order even though the leaf's final debt bit matches.

<a id="b10"></a>
### B10: Bind Memo to the retained name in the applied frame

Prose-only. For MR, start with Reconciler's empty root and no memo rows.
At a cut the caller supplies an eligible applied root request set and a
sidecar indexed by the same request ordinal and canonical child
description (key and type under one retained parent). The last applied
request supplies the described children and each child's incoming
props/ref tokens. Name resolution uses distinct descriptions and
retains the old lifetime for matching descriptions. Give new
descriptions fresh names outside live and retired names. Bind the
Memo comparison only for a named lifetime present on both sides.
Derive selected owner work from inputs at this cut, using its
unacknowledged selected hook calls and context dependencies when
applying B2–B4. Supply the root frame's actual coherent two context
and two store reader positions and the actual cleanup/setup and passive
debt for the stated phases.

Induct over root steps. Requests append without changing visible or
committed memo rows. At publication, the supplied cut and deterministic
name map establish `Continues` and the applied request relation.
At a retained name, the caller's default comparison can authorize reuse
only when the prior and incoming prop keys and tokens and the transported
ref match and owner work is absent. Reuse keeps the old row and a body
visit supplies the incoming row. This gives `Memo!Props` from the
winning decision. Update the visible frame and the corresponding rows in one
publication, allocate rows for new names and drop rows for retired
names. Layout projects the attachment-name set and frames those rows,
as do passive and paint. The attachment-name set tracks the root
lifetime projection. In the mutation window it is a membership
observation and gives no evidence about an individual ref binding's
detach/reattach. Even after layout, equal names admit different
incoming ref props and require Memo's independent comparison.
All row writes come from winning publications and layout/paint
service is serialized through the observed frame if progress is claimed.
Weak fairness of layout, owed passive service and paint, with immediate
host turns and terminating callbacks, then gives those observations
for that frame. The safety induction uses the `Publication` operator
and arbitrary finite request prefixes with legal input. The reader
width of two per kind is fixed by that operator. There is no transfer
of the root explorer's one-publication or small request budget to a
general React trace.
[Reconciler actions](../public/contracts/ReconcilerContract.tla#L17).

Worked control for MR. Publish and lay out request 1 with one child
named `n`, ref `a` and props `{label: 0}`. Submit request 2 with label 1
and request 3 with label 2 for the same description and ref. At the cut
with applied ordinals `{1, 2}`, keep `n` and publish the winning
render's label 1. A render using the sidecar for request 3 could
retain the same child and attachment and satisfy Memo on its own row.
The binding rejects label 2 because request 3 was outside the applied cut.

## Sources

- [Composition rule and lane inclusion](0005-composition-contracts.explainer.md).
- [Default memo row](0317-memoization.explainer.md#b4), [public external-store premises](0444-external-store-environment.explainer.md) and [scheduler cut and fairness](0456-scheduler-environment.explainer.md).
- [Retained child lifetime](0442-child-lifetime.explainer.md) and [root commit observations](0451-commit-observations.explainer.md).

## Invariants

The five action properties check accepted cuts, resolutions and
deliveries. B6 checks the independent state predicates `EnabledTurns`
and `BailoutOffered` for the advertised turns. This catches both bad
results and a missing service transition that would leave the safety
checks vacuously true.

## Model

| Profile | External inputs | Deferred classes | Provider class | Generated | Distinct |
|---|---:|---|---|---:|---:|
| [CompositionWork](../tree/l2/composition-work/CompositionWork.cfg) | 3 | `d` | `sync` | 6,742 | 4,463 |
| [CompositionWork.alt](../tree/l2/composition-work/CompositionWork.alt.cfg) | 4 | `d`, `linked` | `linked` | 171,413 | 106,532 |

Each budget charges queue dispatch, provider offer, parent visit, store
write and either kind of listener delivery. It bounds calls and generation
increments from inputs separately from service steps. Retries are
additional increments, with at most one rejected resolution per
intervening write because cuts are serial. Every successful resolution
consumes at least one previously outstanding input or retry marker,
so there are at most twice the input budget successful publications.
This uses reachable actions and no state-space pruning.

The Context placement and values are fixed independently of its wider
explorer. Store snapshots are two successful equality tokens, with one
active listener and one registered sample per review. The store operators
can accept other alphabets and review sets. Queue has at most the input
budget in ordered calls with gaps in their ordinal IDs. The raw
Publish operator accepts other prefixes, class sets and adjustments.
The bound belongs to this caller. Memo's predicates accept varying rows
and ref tokens. The work check holds those coordinates fixed
and B7–B10 reason about the identity and phase cases separately.
A transfer to longer histories, more owners, different lane policies or
other getter/phase mappings requires a new refinement argument or run at
the requisite bounds. The two profiles give no cutoff.

## Rulings

Pair assessment applies at these
mappings. The existing [joint profiles and exact matching](0458-joint-profiles.guide.md)
profile and audit rules still apply. Neither profile changes the public
surface or waives a consumer's composition notice.

## Verification and completion

```sh
output=$(mktemp -d)
printf 'Results in %s\n' "$output"
react-tla check --only CompositionWork --only CompositionWork.alt --timings-json "$output/composition-work.json"
```

The [declared controls](../tree/l2/composition-work/composition-work.mutants.mjs)
are run by those selectors. Each row gives a reachable triggering
prefix after placement. Reserve and resolve steps do not spend
the external input budget.

| Property | Reachable control |
|---|---|
| ContextStoreFrame | Offer context 1, write the store and deliver to the owner, then publish both selected sources. Retaining the old store token fails. Reserve a deferred hook visit and write before closing to test publishing a failed review. Resolve such a visit without the write to test suppressing a successful review. Reserve a sync parent skip, then offer provider value 1 to test rewriting the ticket. |
| ContextQueueFrame | Reserve a sync cut with one sync hook call, append another sync call and publish. Extending the old cut includes the late call. Reserve a sync parent skip, then offer provider value 1 to test rewriting the ticket. In the alternate, offer provider work and a deferred hook call, choose the hook's class with `linked` as a link and drop the link from the captured selection. |
| StoreMemoCut | Write and deliver a changed snapshot, then select the store's sync work with equal props and ref. Allowing a skip by omitting store work fails. |
| QueueMemoCut | Submit a hook call, select its class and omit its work contribution on reserve. The receipt belongs to the selected prefix and the missing work fails. |
| NoticeRouting | Deliver to the other listener, or write and deliver to the owner while turning its notice into a hook submit. Also write before a sync parent cut, then deliver after reserve and settle the earlier cut. Clearing the late notice on that settlement fails. |
| EnabledTurns | Offer provider work alone and omit its root demand. Offer a parent visit with the reserve route removed from `Next`, or capture that visit with the resolve route removed from `Next`. Also capture and publish a parent cut, then capture another and block the second resolution. |
| BailoutOffered | Submit a deferred hook call and offer a sync parent visit. Treating the unselected call as work makes the eligible skip unavailable. With an eligible parent visit, keeping only rendered reservations in `Next` also removes the skip. |

## Pinned lanes

<a id="pinned-lanes"></a>

The production work selector takes one task lane from the pending union
using the priority order described in [LLP 0461](0461-composition-queue.explainer.md#pinned-lanes).
A deferred task can render alone or with its other pending transition
lane under a supplied entanglement. Entanglement is an input to this
cut. The model does not infer how a provider and a hook acquire that
relationship. Both root orders are checked for the two deferred
classes, with one fixed order per execution. One order represents
ordinary allocation and the other the wrap. The old unconstrained
leader envelope allowed the relative priority of the same class pair
to change between cuts. The original envelope remains a separate check with all prior
transitions and the same state counts. Each feasible leader and link choice still has its own enabled opening
check in its corresponding order. The caller seals immediately and
passes an empty in-progress task selection into the lane policy.

TLA tree/l2/composition-work/CompositionWork.tla#PinnedLaneTurns

Generated and distinct state counts are 6742 / 4463 in the primary profile,
171413 / 106532 in the ordinary alternate and 175731 / 109143 in the wrapped
alternate. The original alternate envelope reaches 203906 generated and 124017 distinct states.
All four checks drain. Run `pnpm test conformance/observations/joint-lanes`.
