# External stores and the work loop

**Type:** Explainer
**Status:** Active
**Systems:** External-store readers and the client work loop

## Intent and status

This L1 node composes the public contracts of LLPs 0019, 0040 and 0041.
It covers one client root with two readers mounted together, stable getter
and subscription identities, and readable, cached snapshots of one store.
Tokens represent Object.is equivalence classes and can recur. Hydration,
exceptions, subscription replacement, mixed reader lifetimes, multiple
roots and context are outside this composition.

Use ExternalStoresContract through the [audited consumer table](0331-contract-catalogue.guide.md)
for Coherent and Publish. Other helper definitions belong to
the internal refinement unless the table admits them.

## Behaviour

### B1: Request sync work for a changed snapshot

A store write calls all active listeners before control returns to the
work loop. A difference from the published snapshot requests sync work.
The composition coalesces the two callbacks to one receipt. A write before
the first passive subscription has no listeners, so activation also
checks for a missed write and sends the same request. Equal snapshots
do not request work.

TLA tree/l1/external-stores/ExternalStores.tla#StoreHandoff  
TLA tree/l1/external-stores/ExternalStores.tla#SyncHandoff

### B2: Cover reads omitted from the consistency list

A deferred attempt reads each slot through the store contract. First-mount
and changed reads register. An unregistered read equals its published
value. If a notifying write makes it stale, a sync receipt is outstanding
until a blocking attempt replaces the candidate. This follows from B1 and
receipt bookkeeping, not from assuming a coherent publication.

TLA tree/l1/external-stores/ExternalStores.tla#UntrackedCovered

### B3: Admit a ready candidate and publish it once

Deferred work records its receipt cut on start. Pending sync work replaces
the candidate, rereads both slots without yielding, and takes the current
cut but acknowledges only sync receipts. Otherwise a complete deferred
candidate reviews its registered samples. A mismatch forces a no-yield
retry at the deferred cut. The model co-selects the configured deferred lanes.
Each saved read appends its value and registration to the existing
sequence. A write changes the source without refreshing that sequence.
Admission checks the actual review against those registered positions.
Blocking work clears the samples. An accepted pair stays fixed through
admission and clears on publication.

Admission freezes the ticket, store version and receipt cut until
mutation. A deferred submission may append to the ledger during this
window. It falls beyond the frozen cut and remains pending. Mutation
consumes the ticket and acknowledges the selected ledger prefix in one step. A
write after publication but before first subscription can require repair
without changing what was already committed.

The driver admits each snapshot write outside mutation while there
is room for a notification. The check also covers deferred dispatch,
start and reads of the current version. A pending sync request or a
completed pair of deferred reads can open a commit in the idle window.

Every sealed ticket admits a step that publishes that ticket and opens
layout. Layout can then finish. An owed passive step can return to idle.
The check establishes enabledness. Eventual service requires a
scheduling premise.

TLA tree/l1/external-stores/ExternalStores.tla#PublicationReady
A write must leave the requested version installed, including an
equal-value write. Dispatch appends that lane, start captures the cut
and each read adds a sample of the current version.

TLA tree/l1/external-stores/ExternalStores.tla#PublicationEnabled
TLA tree/l1/external-stores/ExternalStores.tla#AdmissionCut

### B4: Within a commit, same-store readers agree

An admitted deferred candidate matches the store on registered reads by
review and on unregistered reads by B2. A blocking candidate gets both
values in one no-yield read window. Mutation publishes the ticket as a unit.

TLA tree/l1/external-stores/ExternalStores.tla#NoTear

### B5: Expose coherent publications

A library can assume an initially empty observation followed by stutter
or a nonempty coherent observation at the next local commit ordinal.
The ordinal is not a React API. There is no promise of progress,
cross-root consistency, or that an already-published screen stays current.

TLA tree/l1/external-stores/ExternalStores.tla#RefinesPublic

### B6: Replay runtime observations

Replay the observed reads, notifying writes and host publications through
the composition. Check listener observations in order. Use the same
[input checks](0019-external-store.explainer.md) as the store leaf,
including one observed write for each consecutive bump. Unobserved
work-loop steps are witnesses, not release observations. The pinned
runs also check render and commit lanes, sync scheduling, root pending
lanes and the review between the candidate's second read and the
first-mount retry or the accepted publication. The sentinel must
be reached after consuming the entire trace with zero explorer budgets.

TLA tree/l1/external-stores/TraceExternalStores.tla#NeverAccepted

## Boundary contract

| Field | Owner | Writer | Reader | Clearer |
|---|---|---|---|---|
| version | External store | Store write with synchronous delivery to active listeners | Snapshot reads, notification, refresh and review | None |
| listening | Subscription pair | Passive activation after first publication | Notification delivery and commit work that schedules the initial passive flush | None in this topology |
| samples | Render attempt | Store read saves value and registration flag | Work-loop consistency review and admission | Work loop on start, blocking replacement and publication |

StoreWorkBoundary.tla defines these shared fields. Ticket and publication
are owned by the render/commit contract. Submissions and receipts are
owned by concurrent updates. Store checks take only current inputs.
Dispatch establishes outstanding sync work before admission tests it.
Review uses saved samples and current version, not a future publication.
Mutation consumes the result and cannot affect admission (shared interfaces, assume–guarantee reasoning).

## Sources

- Source packages/react-reconciler/src/ReactFiberHooks.js:1636@f732f2ad70f3
- Source packages/react-reconciler/src/ReactFiberHooks.js:1823@f732f2ad70f3
- Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1175@f732f2ad70f3
- Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1664@f732f2ad70f3

## Invariants

- INV-TEAR — Within one commit all readers of one contract-keeping external store show the same snapshot version. TLA tree/l1/external-stores/ExternalStores.tla#NoTear

## Model

The three child imports are public contracts. The initial render/commit
screen equals the public empty observation by inspection of the two
initializers. `RefinesPublic` checks the step part of the mapping
`published <- screen`, with each step a public `Publish` or a stutter.
The public relation accepts any nonempty coherent tuple at the next
ordinal. The two-reader topology and correspondence to a store read
come from B1–B4.

The primary profile uses snapshots `{"0", "1"}`, starts at `"0"` and
checks at most four submissions and three commits. The alternate uses
`{"1", "2", "3"}`, starts at `"2"` and checks three submissions and two
commits. Both use one subscriber pair and a single deferred lane token.
The submission and commit limits constrain explored states. Explicit
replay actions can exceed those limits.

## Rulings

[R-001](0019-external-store.explainer.md#r-001) classifies the leaf's observed
silent-store tear as UNDOCUMENTED. B4 requires notification of
active readers and the synchronous-work handoff in B1.

## Verification and completion

Check child refinements, B1–B3 for boundary discharge, B5 for public
refinement, B4 for INV-TEAR and the imports for contract-only composition.
Run both exploration configurations and the named plants. Replay a
notifying write during a mounted transition, during first mount, in the
subscription gap, after an unchanged notification, and two writes in one
yielded transition. A complete trace witnesses one modeled path through
the observed interleaving. [R-129](0487-conformance-results.explainer.md#r-129)

The committed reports cover `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and the React 19.3.1 / reconciler 0.34.0 / scheduler 0.28.0 release in
development and production on both hosts.
