# Reconciler composition

**Type:** Explainer
**Status:** Active
**Systems:** L2 reconciler, one root

## Intent and status

This bounded L2 check composes the shared public contracts on one
published tree and one in-progress attempt. Each renderer has its
own contract.

The checked tree has a fixed provider with two nested readers and an ordered
keyed list under the same root. The model includes a removable two-node
effect branch under one keyed lifetime. A background request may yield,
be preempted, or wait behind a Suspense boundary that has already revealed
content. The model does not cover first-mount or urgent fallback publication,
hidden subtree effects, or arbitrary provider relocation. The individual
child contracts retain those parts of their own scope. An input is a whole
replacement of the requested sibling descriptions and provider value.
Acknowledging requests in submission order is observable even when the last
replacement leaves the same visible values.

## Behaviour

<a id="b1"></a>
### B1: Public observations are complete and caller-sized

A request is recorded in submission order only if its sibling keys are
unique, as required by [LLP 0025](0025-child-reconcile.explainer.md).
Two descriptions with the same key are rejected even when their kinds
differ. This domain restriction does not depend on explorer bounds.
A publication exposes the
requested sibling order and provider value of the latest acknowledged
request. Each publication has one context and one store observation per
ordered reader position on the two-reader spine, even when the keyed list
is empty. Both context observations equal the published provider value and
both store observations agree. Only the initial, unpublished frame has no
readings. Reader positions are part of the interface, not an explorer bound.

A key and kind retained from the adjacent frame keep their lifetime token.
Publication retires every token removed from the visible frame, and no later
publication can use a retired token. An empty frame and settlement do not
erase retirement. The composition continues to mint new tokens from the
publication generation and sibling position.

Old refs are cleared before
the new layout attachments. Setup does not precede publication. A paint
opportunity does not precede the completion of layout. Passive callbacks
for one frame finish before the next publication.

The public contract has
no scheduling, host-operation, or fiber representation. Examples and request
counts limit only standalone enumeration. A direct caller can submit five
descriptions and complete the publication with an empty sample alphabet and
zero explorer requests. The caller checks that the first publication rejects
empty reading vectors, publishes five children including `a` with token
`t`, removes them and settles, then tests remounting `a` with retired
`t` and with a fresh token. `CallerEnabled` checks for an enabled next
script step up to the final paint. The public explorer separately checks
that each example request is enabled below its cap.

For library safety, compose the public request, publication, layout,
passive and paint actions. Publication requires a settled phase, the
next generation, a set of submitted receipt IDs that includes all prior acknowledgements,
and a coherent frame and lifetime assignment. The caller supplies receipt
eligibility and callback obligations. The public action relation allows
stuttering, so eventual settlement requires a progress premise.
`RefinesPublic` checks the projected actions taken by the composition.
Check choice availability and liveness separately when comparing a rewrite.

TLA tree/l2/reconciler/Reconciler.tla#RefinesPublic
TLA public/contracts/ReconcilerContract.tla#ExplorerOffers
TLA public/contracts/ReconcilerContract.tla#PublicCoherence
TLA public/contracts/ReconcilerContract.tla#PublicProjection
The caller must present the five-child request, remove its children and
remount the original first key with a new token. Each step must be the
next request, publication, layout, passive flush or final paint. The
driver stops after painting the third frame. The empty middle frame
must retain every retired token. The caller compares the retired set to
its own five submitted tokens after removal and again after remount.
This check needs only the public state and the caller's inputs.

TLA tree/l2/reconciler/ReconcilerCaller.tla#CallerEnabled
TLA tree/l2/reconciler/ReconcilerCaller.tla#RejectsDuplicateRequestKeys
TLA tree/l2/reconciler/ReconcilerCaller.tla#RejectsMissingReads
TLA tree/l2/reconciler/ReconcilerCaller.tla#RejectsRetiredToken

### B2: Capture an immutable request prefix

Dispatch appends one payload and one request receipt identity in the same
action. Start freezes a prefix length and one selected class. A later
dispatch cannot change that attempt's prefix. A sync dispatch preempts a
background attempt. A stale or blocked attempt is released without advancing
the receipt ledger. The next start can then capture a fresh prefix.

The root explorer checks each sampled offer below the cap and outside the
sealed mutation window. This availability check complements the public
refinement, which can still hold if an input is lost.

TLA tree/l2/reconciler/Reconciler.tla#ExplorerOffers
TLA tree/l2/reconciler/Reconciler.tla#Handoff
TLA tree/l2/reconciler/Reconciler.tla#Frozen

### B3: Discharge child assumptions at the handoffs

The fixed discharge order is input and work, candidate evaluation, then
publication and callbacks. First establish root input agreement and
work-prefix stability from the append/capture/read actions alone (B2).
Root submission enforces the same unique sibling-key domain as the public
request, before a payload can be captured or passed to child reconciliation.
Next read the captured provider value and the current store version at each
reader. Accept the candidate only when both reads still match the current
store and the selected work can complete. Construct ordered siblings and
fresh lifetime names from the retained tree and the selected payload.
This step does not assume a consumer action executed. It supplies the
candidate, exact scope of work, and lifetime changes together. Finally,
hand the same candidate and receipt delta to the render/commit, update,
context, store, Suspense, progress, and ref interfaces. Layout and passive
consume obligations fixed in that batch. No child needs to assume the
success of a later consumer of its output. The feedback through the visible
tree is a read of a previously published value, not mutual assumptions
about the same step.

The checked child agreement uses each child's public action with the
projected prestate and poststate, including agreement between the two request
and receipt views, increasing publication ids for context and store,
fixed provider assignment, readiness for content, and per-lifetime ref
publication and settlement. Child reconciliation consumes the observations
derived from publication, not an edit script. The render/commit child
validates effect traversal on the spine and the removable suffix, not the
relative order of all keyed siblings.

TLA tree/l2/reconciler/Reconciler.tla#RejectsDuplicateRootKeys
TLA tree/l2/reconciler/Reconciler.tla#ChildAgreement

### B4: Resume is equivalent to uninterrupted evaluation

In the sealed mutation window, `ResumeEquivalent` compares the entire
ticket, including callback obligations, to a fresh evaluation of the same
admitted prefix and class from the last visible tree, with both readers
using the admitted context and current store version. The invariant
applies to every sealed ticket, including those reached after a yield.
Discard and a new capture clear attempt-local reads. B11 supplies the
paired resumed and uninterrupted runtime comparison.

TLA tree/l2/reconciler/Reconciler.tla#ResumeEquivalent

### B5: Acknowledgements survive interruption

The published acknowledgement set and the receipt ledger agree. Set
difference at a publication is exactly the eligible unacknowledged work.
The visible application order is the submission order, not the
order in which classes were serviced. With no outstanding work, the result
acknowledges every request exactly once.

TLA tree/l2/reconciler/Reconciler.tla#UpdatesExactlyOnce
TLA tree/l2/reconciler/Reconciler.tla#NoLostReceipt

### B6: Only a sealed attempt can publish

Publication installs the complete batch in one step. Attempt-local work
does not change visible output, callback history, or refs. A paint of the
previously committed output can occur without publishing the attempt.
R-072 and R-003 qualify what this means for mutation-window observers and
inherited render adjustments. They are not additional host or hook models.

TLA tree/l2/reconciler/Reconciler.tla#Atomic

### B7: A batch owns its callbacks

Mutation cleanup precedes layout setup. Layout precedes paint. Obligations
are fixed with the candidate and the passive batch cannot be overtaken.
Live effects run child first. The deleted branch cleans parent first,
before the surviving spine in this tree. A batch where only receipts change
does not rerun effects with unchanged dependencies. Before mutation
the check derives the full callback lists from the two trees. Presence
of the keyed item controls branch nodes 5 and 6. Initial mount or a
changed context schedules spine setups 4 and 3, with prior cleanups on
a change. Checking these lists independently of the plan constructor
catches missing callbacks even if the published log matches the plan.

TLA tree/l2/reconciler/Reconciler.tla#EffectsOrdered
TLA tree/l2/reconciler/Reconciler.tla#EffectWindows

### B8: Runnable expiring work cannot yield forever

The model abstracts the relevant deadline crossing to a monotone clock
event during an outstanding expiring-work interval. Weak fairness of
servicing and strong fairness of the eligible clock event prevent an
expiring update from time-slicing forever. The temporal check assumes
finitely many new requests, content that is eventually always ready, and
an eventually stable store snapshot. Idle work additionally requires that
`Yield` eventually stays disabled. Only the alternate input alphabet can
exercise a pending idle receipt. Weak fairness applies to the union of
service actions and strong fairness to the expiry step. R-075 excludes an
unresolved wakeable. Readiness can change and a blocked render retains the
previous publication.
Each admitted store or readiness change and each eligible clock, walk,
commit or paint turn must be possible in the driver. Each change spends
exactly one input and installs the requested value. Each work turn must
reach its next stage, including the paused and resumed states, and the
paint turn records the current publication. Serviced work must
also be possible through the same transition in the fair group. This
checks that fairness cannot exclude a stalled suffix solely because the
missing turn remains enabled outside the driver.

TLA tree/l2/reconciler/Reconciler.tla#ReconcilerEnabled


TLA tree/l2/reconciler/Reconciler.tla#Starvation

### B9: Readers of each shared source agree

Readings are acquired separately. The provider assignment is fixed by the
tree and both consumers must show its admitted value. The subscription
environment delivers store notification/version changes before sealing.
The store reads published in the same frame must agree. Under R-001 and
Store notification premise, this does not require React to detect silent store changes.

TLA tree/l2/reconciler/Reconciler.tla#Coherent

### B10: Ref lifetimes follow the keyed tree

Projection into the ref contract is per opaque lifetime. Publication
removes old attachments before the new frame is visible. Layout attaches
every newly active lifetime and keeps survivors attached. No detached
lifetime remains in the settled ref view.

TLA tree/l2/reconciler/Reconciler.tla#LiveRefs

### B11: Replay observed interactions together

Replay host publications, ref identity and actual callback logs on the
same model actions. Allocation names are renamed only on first observation,
never on reordering. Each observed child pairs its description with an
opaque lifetime name (a safe integer or nonempty string). Each attached
name occurs only once before conversion to a set.
Check the uninterrupted and resumed move against one
another. Exercise a deferred render preempted by a sync update and a
notifying store write, replacement at the same key, and late receipt
acknowledgement without extra effects. Exercise a blocked transition and
a later wakeup. Pinned grey-box runs also require the expected commit order,
class split, and final drained root. Release runs use only host and
public-facing observations, not internal lane or root records.

Each input owns one consecutive start-to-end block. Before a commit,
match each recorded reader to its node, provider value and store
version. A slice reads node 3. Resume reads only node 4. A fresh render
or preemption reads both in order. A blocked drain must suspend on
the deferred request ID before either reader runs.

The driver requires a `NeverAccepted` invariant violation at the end of
the projected word. Each publication must match the frame, attached names
and callback list. Layout and passive match their respective log additions.
Each step ends with an idle commit window. A render may still be paused,
but even the last view must account for all owed passive work.
The uninterrupted control also compares the publication observations after
dropping fixture step indices, so matching the endpoint alone would miss
a different intermediate publication.

TLA tree/l2/reconciler/TraceReconciler.tla#NeverAccepted

<a id="b12"></a>
### B12: Standard React consumer environment for ReconcilerContract

`RootEnvironment.tla` packages a reusable React root consumer
environment over `ReconcilerContract` with explicit finite bounds
(`Payloads`, `StoreValues`, `MaxRequests`, and `MaxPublishes`, standard environments). It
handles request submission, keyed lifetime continuity and fresh
generation token minting (`<<visible.id + 1, i>>`), coherent two-reader
context and store observations, partial or batched acknowledgement
supersets, layout/passive effect phases, and paint opportunities through
`ReconcilerContract`'s admitted public relations (`Init`, `Request`,
`Publication`, `Layout`, `Passive`, `Paint`, and `Behavior`). The module
name avoids internal vocabulary so it passes `checkPublicBoundary`
without modifying `public-contracts.mjs`.

`RootEnvironmentCheck.tla` checks that published frames maintain
coherent two-reader context/store observations without reusing retired
lifetime tokens, and that paint never precedes layout completion while
settled attachments match visible lifetimes. Checked profiles:

- `RootEnvironmentCheck.cfg` (`StoreValues = {0, 1}`,
  `MaxRequests = 2`, `MaxPublishes = 2`, `WidePayloads = FALSE`): 539
  generated states, 319 distinct states.
- `RootEnvironmentCheck.alt.cfg` (`StoreValues = {0, 1}`,
  `MaxRequests = 3`, `MaxPublishes = 3`, `WidePayloads = TRUE`): 22,738
  generated states, 10,432 distinct states.

As a negative control, a consumer invariant claiming that passive
effects always finish before paint (`PassiveBeforePaint`) passes under a
settled-only paint wrapper of `ReconcilerContract` but fails with a
multi-state counterexample under `RootEnvironment` when paint occurs
after layout while passive effects are still pending.

TLA tree/l2/reconciler/RootEnvironmentCheck.tla#CoherentAndRetiredNeverReused
TLA tree/l2/reconciler/RootEnvironmentCheck.tla#LayoutBeforePaintAndSettledAttachments

## Sources

The children and their refinement evidence are [LLP 0040](0040-render-commit-cycle.explainer.md)
(render/commit), [LLP 0041](0041-concurrent-updates.explainer.md) (updates),
[LLP 0042](0042-effects-refs.explainer.md) (refs),
[LLP 0043](0043-external-stores.explainer.md) (store),
[LLP 0044](0044-suspense-transitions.explainer.md) (Suspense/transition),
[LLP 0045](0045-context-propagation.explainer.md) (context),
[LLP 0046](0046-lanes-scheduler-work-loop.explainer.md) (progress),
and [LLP 0025](0025-child-reconcile.explainer.md) (keyed children).
The handoffs are DERIVED from these rules. The original joint observations
used `f732f2ad70f3334c7631b4cf7da413b0471521ea`. The
development ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/grey-box-bd1b10d8245d-development.json`)
and production ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/grey-box-bd1b10d8245d-production.json`)
reports at `bd1b10d8245d` also record the joint fixtures. Both main
revisions and React 19.3.1 with reconciler 0.34.0 and Scheduler 0.28.0
have rows in both build and host modes.

## Boundary contract

| Field group | Interface | Owner | Readers | Writers and clearers | Windows and invariant |
|---|---|---|---|---|---|
| Submitted payloads and matching work requests | RootTreeBoundary, ConcurrentUpdatesContract | Root input and update ledger | Capture, evaluator, progress | Root input appends payload and dispatch identity together. No clearer | Outside sealed mutation. Index and class agree, prefix never rewrites |
| Active prefix, class and the two reader observations | RootWorkBoundary | One root attempt | Evaluator, update admission, publication | Start captures, readers append, pause/resume changes stage, seal freezes, discard/publication clears | No active batch is overwritten. Cut and class stay frozen until release |
| Store version and readiness | RootTreeBoundary | Environment | Reader traversal and seal | Notifying change and readiness change only. Neither is cleared by publication | Outside sealed mutation. Seal checks current store equality and readiness |
| Candidate, visible batch and callbacks | RenderCommitContract with RootTreeBoundary projection | Root publication | Context, store, Suspense, keyed children, refs, public observation | Seal creates ticket, mutation installs, layout and passive append, next mutation replaces callback batch | Screen is one complete candidate. Layout and passive consume only the current ticket. Ref read during mutation is qualified by R-072 |
| Acknowledgements | ConcurrentUpdatesContract and StarvationContract projection | Update ledger | Root scheduling, future evaluation, public reader | Publication adds eligible ids, never clears | Until publication, attempts neither consume nor duplicate receipts |
| Retired lifetime tokens | ReconcilerContract | Root publication | Public publication guard | Publication adds removed tokens. No clearer | Retired tokens never become visible again |
| Attachments | EffectsRefsContract per lifetime and RootTreeBoundary identity projection | Root layout | Ref clients and public observation | Publication clears retired ids, layout adds new ids | Between publication and layout only retained attachments may be present. Once settled they match the visible lifetime set |

## Invariants

- INV-RESUME — TLA tree/l2/reconciler/Reconciler.tla#ResumeEquivalent
- INV-UPDATES — TLA tree/l2/reconciler/Reconciler.tla#UpdatesExactlyOnce, TLA tree/l2/reconciler/Reconciler.tla#NoLostReceipt
- INV-ATOMIC — TLA tree/l2/reconciler/Reconciler.tla#Atomic
- INV-EFFECTS — TLA tree/l2/reconciler/Reconciler.tla#EffectsOrdered, TLA tree/l2/reconciler/Reconciler.tla#EffectWindows
- INV-STARVE — TLA tree/l2/reconciler/Reconciler.tla#Starvation
- INV-TEAR — TLA tree/l2/reconciler/Reconciler.tla#Coherent
- INV-REFS — TLA tree/l2/reconciler/Reconciler.tla#LiveRefs

INV-HOST and INV-WIRE are out of scope (prose-only).

## Model

`Reconciler.tla` imports only the seven L1 public contract modules and the
keyed-child public contract, plus the two hand-written boundary modules.
The imports are relative symlinks to their single source. The sampled inputs
allow overtaking, store version changes between reads, readiness changes,
key moves, replacements, and deletion effects. The primary explorer offers
two request samples (sync and transition), up to two total submissions
and two combined store/readiness changes, with
versions 0 and 1. The alternate adds idle, permits three submissions and
one combined change, and uses versions 0 through 2. These limits guard the
environment branches of `Next`. Service steps use their own guards
independent of those counters. The public explorer separately enumerates two examples with at
most one request, or three examples with at most two requests in the
alternate. Its sample publication happens at most once per behavior.
`ReconcilerContract.tla` is independent of every implementation module.

## Rulings

R-001, R-003, R-072, R-073, and R-075 apply as described above. R-002 remains
the existing gate allowance. No new ruling, allow-list entry, or upstream
filing is needed.

## Verification and completion

1. Run the eight original configured child refinement checks, without
   replacing their interfaces or changing those models.
2. Check `Handoff`, `Frozen`, and `ChildAgreement` in both L2 configurations.
3. Check `RefinesPublic` in both configurations. Also check the public
   explorer at two sizes and the independent zero-budget caller.
4. Check all seven applicable invariant groups in both configurations,
   named mutants, and seeded random simulation of the larger fixture.
   The stale-store mutant targets seal-time equivalence with a store
   change between reads. The alternate offer-count mutant targets
   availability of a third offer, and the acknowledgement-order mutant
   targets servicing a later sync request before earlier deferred work.
5. Inspect the contract-only imports and replay the mixed React fixtures in
   the full strict gate. The checked modules and conformance rows are
   verification evidence, not an exit verdict.
