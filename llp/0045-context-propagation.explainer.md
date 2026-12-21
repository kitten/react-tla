# Context propagation across work-loop publications

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, context, work loop

## Intent and status

This L1 composition models one root and a fixed tree with two providers and
four consumers. The inner provider either shadows the outer one or provides
an unrelated context. Provider replacements can be synchronous or deferred.
A render can be discarded and retried, and each consumer is observed at a
complete host publication. This does not model dynamic tree edits, hidden
trees, cross-root agreement, scheduling progress or the complete L2
reconciler. LLPs 0018, 0040 and 0041 own the child behaviour.

Use ContextPropagationContract through the [audited consumer table](0331-contract-catalogue.guide.md)
for Consistent and Publish. Other helper definitions belong to
the internal refinement unless the table admits them.

## Behaviour

<a id="b1"></a>
### B1: Capture a fixed update prefix

Dispatch appends a provider and version at the same index as its lane
receipt entry. The render captures a cut and lane set. Later dispatches
append outside that cut. Abort drops only the capture, not the journal or
any acknowledged work. On retry, combine the eligible prefix and prior
receipts, then take the last acknowledged replacement per provider by
submission order, not render time.

TLA tree/l1/context-propagation/ContextPropagation.tla#CapturedPrefix
TLA tree/l1/context-propagation/ContextPropagation.tla#FrozenPrefix

<a id="b2"></a>
### B2: Admit one context snapshot from that selection

The admitted ticket holds the selected provider versions and all consumer
readings produced by the context contract for those versions. A consumer
below an unchanged provider of an unrelated context can still depend on
the outer provider. A shadowing provider, by contrast, owns the readings
beneath it. Context publication must agree with the host ticket on the
mutation step.

The model checks topology placement, each bounded provider offer,
capture of outstanding lanes and admission of a mount or captured
update. The driver can also abort a captured update before sealing.

Every sealed ticket admits a step that publishes that ticket and opens
layout. Layout can then finish. The check establishes enabledness.
Eventual service requires a scheduling premise.

TLA tree/l1/context-propagation/ContextPropagation.tla#ContextHandoff
Each placement must install the chosen provider topology. Offers append
the requested payload and lane, capture freezes the current cut for
that lane, and abort releases the capture. Removing abort alone leaves
all 585 primary states reachable by other routes.

TLA tree/l1/context-propagation/ContextPropagation.tla#PublicationEnabled
TLA tree/l1/context-propagation/ContextPropagation.tla#ChildAgreement

<a id="b3"></a>
### B3: Publish the entire ticket only in mutation

Capture, abort, admission and layout cannot expose a partial screen.
Mutation publishes the entire admitted screen in one step.

TLA tree/l1/context-propagation/ContextPropagation.tla#Atomic

<a id="b4"></a>
### B4: Consumers of one provider agree within each commit

Compare actual host readings pairwise using nearest provider identities,
not just context names. Different providers of the same context may show
different versions. Numeric values stand for versions here. The finite
model includes distinct tokens and the witnesses use distinct tokens for
distinct replacements.

TLA tree/l1/context-propagation/ContextPropagation.tla#OneProviderOneVersion

<a id="b5"></a>
### B5: Refine a library-facing publication contract

A library may import just `ContextPropagationContract` and supply its own
frame shape and version domain. Each frame has a commit number, provider
versions, provider identity per consumer, and consumer readings. Mount
establishes the assignment. Each later publication keeps the assignment
and the provider domain, and reads each assigned provider's version.
Intervening private work stutters under this projection.
The contract checks frame consistency and successive commit numbers
starting from the empty frame at id 0. Queue order, lane priority and
the derivation of nearest-provider identities come from the producer.
When library properties depend on these facts, prove them in the client
composition alongside the frame contract.

TLA tree/l1/context-propagation/ContextPropagation.tla#RefinesPublic

<a id="b6"></a>
### B6: Replay the public screen at every observed boundary

Capture renders at the scheduler slice or at a flush, and project the
sync preemption as abort followed by a new capture. Only in the
same-provider rebase case, model the final acknowledgement as a same-view
publication. React makes no host publication on that retry. The black-box
witness checks an unchanged host and empty Scheduler after drain. Grey-box
also observes the final React commit and cleared pending lanes.
The kit consumes one ordered step window per input. Each mounted or
changed reader supplies its version before publication. A stable
reader may bail out. On resume the first reader retains the value
already observed at the slice. An aborted slice supplies no reading
to a later attempt.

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

`ContextPropagation` composes three public child contracts. Both ordinary
profiles enumerate the foreign and shadow topologies and singleton lane
captures for sync and deferred work. The primary supplies version 1 and
keeps at most two offers. The alternate supplies versions 1 and 2 and
keeps at most three offers. Version 0 is the initial value. The offer
budget constrains the explored state space. Direct replay calls
`Offer` with fixture values, even though its template sets `MaxOffers`
to zero. The library-facing `Publish` takes any consistent frame meeting
the domain and sequence rules in B5. The model
abstracts a captured render rather than replaying its entire fiber walk.
The trace driver observes a real partial render through a Scheduler yield
after the first consumer read.

## Rulings

None.

## Verification and completion

Run
`react-tla check --only ContextPropagation --only ContextPropagation.alt`
for both profiles and their mutants. Strict conformance stages
`TraceContextPropagation.trace.cfg` with projected host steps and checks
that a `NeverAccepted` counterexample consumes the full sequence.

The child contracts are `ContextContract`, `RenderCommitContract` and
`ConcurrentUpdatesContract`. Their refinement checks support the child
assumptions. At composition level, `CapturedPrefix` and
`ContextHandoff` inspect the current state. `FrozenPrefix` checks
successive states with a live capture. `ChildAgreement` checks initial
context state and compares the publication's projected readings with
the child's post-state. `Atomic` ties changes of screen to the admitted
ticket, and `RefinesPublic` checks initialization and publication or
stutter in the library projection.

The archived conformance reports name React main
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The
development ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/grey-box-bd1b10d8245d-development.json`)
and production ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/grey-box-bd1b10d8245d-production.json`)
reports at `bd1b10d8245d` also record these fixtures. Both main revisions
and React 19.3.1 with react-reconciler 0.34.0 and scheduler 0.28.0 have
rows in both build modes on mutation and persistence hosts. The fixtures distinguish
resumption, same-provider rebase, an unrelated inner provider, and a
shadowing inner provider. The named mutants cover lost payloads, a moving
cut, stale admission, a stale context publication, early host publication,
skipping a consumer, and an invalid library-visible commit number.
