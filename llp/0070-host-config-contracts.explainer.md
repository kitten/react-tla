# Host config contracts

**Type:** Explainer
**Status:** Active
**Systems:** L3 host config boundary
**Date:** 2026-12-04

## Intent and status

Specify what a renderer may assume of calls it receives and what a library
may assume of the published tree. The boundary is the supplied host config,
not the reconciler's internal work representation. The shared checks here
use noop. LLPs 0071–0073 define the renderer-specific call grammars.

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

L3 checks the shared rules against the noop machine. Test renderer and DOM
check the same publication boundary with their own mutation grammars and
projections in LLPs 0072 and 0073.

A library that promises a settled tree can use the contract's `published`
value at reset or at a closed boundary. A library that reads during a
mutation cleanup must account for the raw tree under R-072. The host
checker does not establish when a particular library callback executes.

To compare a rewrite at this boundary, fix the host capability and map
each implementation's object identities consistently through moves,
clones and removals. Match projected calls with `Offer` from `Start` and
compare ordered raw views at the observed calls and settled snapshots at
reset. Include allocation, retirement and pending child-set state in the
mapping wherever they determine whether a later call is legal. Two runs
can share an end tree while disagreeing about an intermediate publication
or which identities remain usable. The checked fixture words establish
conformance for those observations under R-129. A general refinement
needs a step simulation over the rewrite's supported inputs.

## Rulings

R-072 qualifies mutation-window reads. R-003 remains the L1 qualification
for later inherited adjustments, not a direct publication by the
discarded attempt. No new ruling.

## Verification and completion

The noop explorers check the window and settled snapshot together. The named
mutants `write-live-value-before-prepare` and
`reset-publishes-old-snapshot` violate them respectively. See LLP 0071
for concrete conformance, including the cleanup and superseded attempt.
LLPs 0071–0073 give the exact explorer settings and direct caller words.
The [bound audit](0004-conformance-and-verification.explainer.md#bound-audit) records their
profile evidence under R-127 and the separate finite replay evidence
under R-129.

<!-- Ruling records -->

## R-139

Plan 14a, Q56/Q72. RENDERER EXPORT CORRESPONDENCE. The four
[export tables](../tree/l5/api-coverage/renderer-api-coverage.md) make claims only for the
specified contract projections. Build markers, factory interop
markers and private internals carry no library contract. Client and
SSR entry modules reject the react-server condition at the pin.
The source and NPM wrapper names agree for each Node, browser,
edge and Bun server entry. The installed pin fixture builds the
modern Node SSR bundle. Other transports, legacy serialization
and the public SSR option surface are outside Fizz's checked stream
and hydration profiles.

DOM resource ownership does not specify each resource hint's
normalization, deduplication, or environment dispatch. Existing event
and host models cover portal routing, hydration and priorities at their
recorded bounds. The public root/container validators, portal record
construction, DOM wrapper error behavior, and imperative reset and
status APIs have additional unchecked inputs. See
`ReactDOMFloat.js`, `ReactDOMFlushSync.js`, `ReactDOMRoot.js`,
`ReactDOMFormActions.js` and `ReactDOMClientFB.js`.

The returned reconciler interface is host-config dependent.
LLPs 0013, 0040, 0060, 0073 and 0076 capture the stated
schedule, publication and hydration projections. Explicitly
open are host lookup and selector semantics, build/debug hooks,
error logger callbacks, host transition admission beyond the action
contract, and the root factory and scheduling wrapper details
listed in the table. Inspect `ReactFiberReconciler.js`,
`ReactTestSelectors.js` and `ReactFiberErrorLogger.js` at the pin.
No new cutoff or positive correspondence is claimed for those gaps.
