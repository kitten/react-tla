# Host config contracts

**Type:** Explainer
**Status:** Active
**Systems:** L3 host config boundary
**Date:** 2026-12-04

## Intent and status

Specify what a renderer may assume of calls it receives and what a library
may assume of the published tree. The boundary is the supplied host config,
not the reconciler's internal work representation. This round checks the
shared rules on noop only. Renderer-specific construction and lifetime
details are in LLP 0071.

## Behaviour

### B1: The commit window gates edits to the live tree

The host starts closed. Preparing a commit opens the window and reset closes
it. Constructing an unpublished tree or a persistence candidate is not a
live edit. Mutation hosts may change live edges and payloads only in the
window. Persistence hosts prepare candidates without editing the live tree
and swap a whole candidate in the window. Abandoning an attempt does not
edit the live tree or publish a snapshot. The host may keep detached
construction data invisible to a published-tree reader.

TLA tree/l3/noop/NoopContract.tla#Window

### B2: Publish the whole settled tree

The host keeps ordered live edges and values, and a separate stable published
snapshot. Reset publishes the entire resulting tree, including an empty
tree. The snapshot has values and topology, not mutable references.
The stable view and the raw tree agree outside the window. R-072 permits a
raw read during mutation cleanup to see an intermediate tree. It does not
permit partial publication. Effect delivery itself is checked at L1/L2,
not inferred from this host-only state machine.

TLA tree/l3/noop/NoopContract.tla#Settled

### B3: Capability and lifetime boundaries

Prose-only shared vocabulary. Select the renderer's capabilities first.
Unsupported mutation or persistence calls are not a fallback. For
INV-HOST, a new object receives a fresh identity. Detached construction
may assemble children before their subtree first becomes live. Live
operations require an insertion into that tree. Same-parent moves do not
detach a subtree. Removal that ends an object lifetime retires the
identity, and subsequent live operations cannot use it. Absence from a
published persistence tree need not end a lifetime. A persistence child set is a tree
candidate, not a list of incremental splice instructions. Concrete
lifetimes and grammar are checked in LLP 0071.

## Sources

- `Source packages/react-reconciler/src/ReactFiberConfig.js:12@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberConfigWithNoMutation.js:21@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberConfigWithNoPersistence.js:21@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:354@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3988@f732f2ad70f3`

## Invariants

- INV-ATOMIC window TLA tree/l3/noop/NoopContract.tla#Window
- INV-ATOMIC settled snapshot TLA tree/l3/noop/NoopContract.tla#Settled

## Model

L3 starts at `tree/l3/noop/`. The shared rules are stated here and
checked against the noop machine, not duplicated as a second generic
renderer model. LLP 0071 defines the host actions and importer interface.
Test renderer and DOM may implement different capability-specific parts
of the grammar. Neither is modeled in this round.

## Rulings

R-072 qualifies mutation-window reads. R-003 remains the L1 qualification
for later inherited adjustments, not a direct publication by the
discarded attempt. No new ruling.

## Verification and completion

The noop explorers check the window and settled snapshot together. The named
mutants `write-live-value-before-prepare` and
`reset-publishes-old-snapshot` violate them respectively. See LLP 0071
for concrete conformance, including the cleanup and superseded attempt.
