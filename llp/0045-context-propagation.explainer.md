# Context propagation across work-loop publications

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, context, work loop
**Date:** 2026-12-04

## Intent and status

This L1 composition models one root and a fixed tree with two providers and
four consumers. The inner provider either shadows the outer one or provides
an unrelated context. Provider replacements can be synchronous or deferred.
A render can be discarded and retried, and each consumer is observed at a
complete host publication. This does not model dynamic tree edits, hidden
trees, cross-root agreement, scheduling progress or the complete L2
reconciler. LLPs 0018, 0040 and 0041 own the child behaviour.

## Behaviour

### B1: Capture an update prefix, not a moving end of the queue

Dispatch appends a provider and version at the same index as its lane
receipt entry. The render captures a cut and lane set. Later dispatches
append outside that cut. Abort drops only the capture, not the journal or
any acknowledged work. On retry, combine the eligible prefix and prior
receipts, then take the last acknowledged replacement per provider by
submission order, not render time.

TLA tree/l1/context-propagation/ContextPropagation.tla#CapturedPrefix
TLA tree/l1/context-propagation/ContextPropagation.tla#FrozenPrefix

### B2: Admit one context snapshot from that selection

The admitted ticket holds the selected provider versions and all consumer
readings produced by the context contract for those versions. A consumer
below an unchanged provider of an unrelated context can still depend on
the outer provider. A shadowing provider, by contrast, owns the readings
beneath it. Context publication must agree with the host ticket on the
mutation step.

TLA tree/l1/context-propagation/ContextPropagation.tla#ContextHandoff
TLA tree/l1/context-propagation/ContextPropagation.tla#ChildAgreement

### B3: Publish the entire ticket only in mutation

Capture, abort, admission and layout cannot expose a partial screen.
Mutation publishes the entire admitted screen in one step.

TLA tree/l1/context-propagation/ContextPropagation.tla#Atomic

### B4: Consumers of one provider agree within each commit

Compare actual host readings pairwise using nearest provider identities,
not just context names. Different providers of the same context may show
different versions. Numeric values stand for versions here. The finite
model includes distinct tokens and the witnesses use distinct tokens for
distinct replacements.

TLA tree/l1/context-propagation/ContextPropagation.tla#OneProviderOneVersion

### B5: Refine a library-facing publication contract

A library may import just `ContextPropagationContract` and supply its own
frame shape and version domain. Each frame has a commit number, provider
versions, provider identity per consumer, and consumer readings. Mount
establishes the assignment. Each later publication keeps the assignment
and the provider domain, and reads each assigned provider's version.
Intervening private work stutters under this projection.

TLA tree/l1/context-propagation/ContextPropagation.tla#RefinesPublic

### B6: Replay the public screen at every observed boundary

Capture renders at the scheduler slice or at a flush, and project the
sync preemption as abort followed by a new capture. Only in the
same-provider rebase case, model the final acknowledgement as a same-view
publication. React makes no host publication on that retry. The black-box
witness checks an unchanged host and empty Scheduler after drain. Grey-box
also observes the final React commit and cleared pending lanes.

TLA tree/l1/context-propagation/TraceContextPropagation.tla#NeverAccepted

## Boundary contract

`ContextPropagationBoundary` owns the payload journal and capture.
The existing concurrent-updates and render/commit contracts retain
ownership of their respective ledgers and commit state.

| Field | Owner | Readers and window | Writers and clearers | Outside the window |
|---|---|---|---|---|
| `payloads` | Dispatch boundary | Context admission and mutation read entries selected by the captured prefix or earlier receipts | Dispatch appends alongside `submitted`. No clearing in this fixed-root model. | Indices match `submitted` and existing entries never move. |
| `work.cut`, `work.lanes` | Render boundary | Admission, context publication and concurrent receipt publication | Capture writes while commit is idle. Abort clears while idle, or mutation consumes and clears. | A live capture never changes. A late dispatch does not extend it. |
| `submitted`, `receipts`, `acknowledged` | Concurrent updates | Capture inspects submissions and receipts. Admission and mutation use receipts and the captured prefix. The acknowledgement sequence is internal to the child. | Dispatch appends submissions. Mutation advances receipts and acknowledgement through `Publication`. No deletion. | Earlier receipts remain acknowledged, even when a render aborts. |
| `ticket`, `window`, `screen` | Render/commit | Admission and abort check the window. Mutation consumes the ticket. External readers see only the screen. | `Begin` arms, `Mutation` publishes, `Layout` closes. The next `Begin` replaces the old ticket. | No ticket is live outside the mutation window. The screen stays fixed until mutation. |
| `kind`, `ctx`, `above`, context publication state | Context | Admission reads ownership and computes readings. Mutation uses the same selection. | Placement fixes the topology. Context `Publish` changes the context publication state at mutation. Neither clears it. | Speculative work cannot alter the committed context projection. |

The discharge is non-circular. First, dispatch establishes index alignment
without inspecting any context result. Inductively capture fixes the
eligible prefix and its input payloads. While it is live, dispatch can
extend the journal but cannot change that prefix or the receipts.
Abort has no consumer-side obligation. Admission uses the fixed inputs to
establish provider versions and reads, without assuming publication.
Finally both context and host mutation consume that same selection, and the
concurrent child acknowledges it in the same step. Layout changes neither
the receipts nor the published screen.

## Sources

- B1 and B6. DERIVED from LLP 0041 and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3023@f732f2ad70f3`.
- B2 and B4. DERIVED from LLP 0018 and
  `Source packages/react-reconciler/src/ReactFiberBeginWork.js:3638@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberNewContext.js:585@f732f2ad70f3`.
- B3 and B5. DERIVED from LLP 0040 and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3980@f732f2ad70f3`.

## Invariants

- INV-ATOMIC — TLA tree/l1/context-propagation/ContextPropagation.tla#Atomic
- INV-TEAR — TLA tree/l1/context-propagation/ContextPropagation.tla#OneProviderOneVersion (L1 fixed-root provider context only, not the L2 catalogue close-out).

## Model

`ContextPropagation` imports three public contracts only. Its finite
explorer sets `Versions`, `Topologies` and `MaxOffers` in the configs.
The offer budget is a TLC state constraint. No explorer bound guards the
imported actions or the library-facing `Publish` relation. The model
abstracts a captured render rather than replaying its entire fiber walk.
The trace driver observes a real partial render through a Scheduler yield
after the first consumer read.

## Rulings

None.

## Verification and completion

1. Check `ContextRefinement`, `RenderCommit` and `ConcurrentUpdates` against their published contracts.
2. Check prefix alignment and freezing, context handoff and agreement at mutation.
3. Check the screen projection against `ContextPropagationContract`.
4. Check INV-ATOMIC and the L1 provider instance of INV-TEAR on both configurations.
5. The executable imports are `ContextContract`, `RenderCommitContract`
   and `ConcurrentUpdatesContract`, with no full child models.

The conformance reports name React main
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and React 19.3.1 /
react-reconciler 0.34.0 / scheduler 0.28.0. Both run development and
production on mutation and persistence hosts. The fixtures distinguish
resumption, same-provider rebase, an unrelated inner provider, and a
shadowing inner provider. The named mutants cover lost payloads, a moving
cut, stale admission, a stale context publication, early host publication,
skipping a consumer, and an invalid library-visible commit number.
