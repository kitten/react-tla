# Noop host

**Type:** Explainer
**Status:** Active
**Systems:** L3 noop mutation and persistence

## Intent and status

Check the noop host in both modes as a standalone boundary. LLP 0070 states
the shared rules. This model covers one ordinary container, nested ordered
host objects, text and value changes, and one pending root child set at a
time. It does not model portals, host-suspension subscriptions, feature
forks, or the reconciler that generates the calls.

## Behaviour

### B1: Edges are ordered and have unique ownership in the live tree

Each configured mode must admit only the untouched host with zero
calls. An extra start with its call budget spent can leave every
distinct state count unchanged.
Starting the primary profile in persistence alone used to leave 4,825
distinct states while dropping the entire mutation branch.

Create returns an empty object. Initial append assembles a detached
parent before publication. During the mutation window, append and insert
place a new object, or move an existing same-parent child without
duplication. Insert-before requires a distinct existing sibling. Removing
a child removes its subtree. Clear removes the whole container tree.
No live tree may repeat an object, including by constructing a cycle.
Mutation uses one owner per available child, even in preparation.

TLA tree/l3/noop/NoopContract.tla#WellFormed

### B2: An object has one lifetime

Allocate a fresh object identity; text and instance allocation use the
same rule. In persistence, allocating a clone gives a different object
identity even when the renderer's logical ID is unchanged. A clone may
reuse existing children without modifying the old tree; published values and
edges never change in a persistence object. A hidden clone has its own
identity and keeps its source and that source's subtree available without
publishing the source. React appends the hidden copy without replacing
the Fiber's stored object, so reveal can publish the original without
allocating again. Only hidden clones retain their source. Replacement
retires identities no longer reachable from the new roots through either
child edges or hidden-source links. Discarding a candidate does not retire
a published object or its retained source.

In mutation, value, text and visibility writes require a live target.
Removing an edge retires every object that leaves the live tree. Retired
identities cannot be recreated, removed again, inserted, or used for
writes. A no-op deletion notification is not a write to, or a reuse of,
the object. Each hide must allocate a copy, which must retain its source
identity until replacement. The original and the current hidden copy remain
available while building and sealing the next candidate. Only the first
copy retires on reveal, and the original retires with the second copy
when the empty candidate replaces the live tree.

At the first reset the caller also probes an ordinary clone. It must
allocate a fresh record with the requested value, no hidden-source link
and no change to the original. At every closed building or sealed prefix
a discard must clear only the pending set and stage, leaving all lifetimes,
hidden links and published records intact.

TLA tree/l3/noop/NoopContract.tla#Lifetime
TLA tree/l3/noop/NoopCaller.tla#RejectInvalid

### B3: A persistence candidate replaces the container whole

Outside the window, start an empty child set, append available children
in order, and seal it. Appending does not edit live state. The sealed
candidate is immutable, can be abandoned, and may contain retained
subtrees. Inside the window, replace the container's children with the
complete sealed set and consume it. Empty replacement removes all prior
children. Discard clears the pending candidate without a live write.
There is no persistence-mode in-place write.

TLA tree/l3/noop/NoopContract.tla#WholeReplacement

### B4: The contract is not limited by its example alphabet

Import `Start`, `Call`, `Allows`, `Result` or `Offer`. Pass the selected
mode to `Allows` and `Offer`. Only `"mutation"` and `"persistence"` are
valid, including for construction calls common to both modes. Use `Result` only after `Allows` accepts the
call for that mode and state. Reserve the
empty string as the container identity and absent anchor. The stable
view is `published` in the state returned by a call. `Modes`,
`Objects`, `Values` and `MaxCalls` limit only the checked explorer.
The direct caller exercises three objects, commits and removal in mutation,
and hide, reveal and unmount in persistence even with all explorer alphabets
empty and `MaxCalls = 0`. The checked caller property covers those fixed
words.

Both words must start at position zero on the untouched host with
zero calls. Restricting the caller to persistence used to leave 33
states and omit every mutation check. The complete caller has 45 states.
The 11 mutation calls and 32 persistence calls advance one at a time,
preserving mode and the zero call counter. At each position the caller
checks the open window, live root order and complete published image,
including values and children. Each persistence candidate must pass
through building and sealing before replacement consumes it, including
the empty candidate. The first mutation reset must
show all three roots in order. The last hidden publication uses the third
object before the final empty replacement. Both words end with reset.

At the three-root mutation prefix, a separate probe moves the third
root before the second, checks the entire resulting state, and rejects
missing and self anchors.

TLA tree/l3/noop/NoopCaller.tla#CallerIndependent

### B5: Conformance requires a complete matching execution

Every supplied call must step through `Offer`, and every frame must match
the raw rooted tree by identity, order, children and value. Detached
objects and retained hidden sources affect which later calls are legal.
The frame lists roots and their descendants in preorder. `NeverAccepted`
is refuted when a nonempty word is fully consumed with the window closed.
The replay predicate also accepts a matching closed construction-only word.
The fixture grader separately checks the prepare/reset sequence against
the observed commit endpoints.

TLA tree/l3/noop/TraceNoop.tla#NeverAccepted

## Sources

- `Source packages/react-noop-renderer/package.json:4@f732f2ad70f3`
- `Source packages/react-noop-renderer/src/createReactNoop.js:116@f732f2ad70f3`
- `Source packages/react-noop-renderer/src/createReactNoop.js:254@f732f2ad70f3`
- `Source packages/react-noop-renderer/src/createReactNoop.js:414@f732f2ad70f3`
- `Source packages/react-noop-renderer/src/createReactNoop.js:561@f732f2ad70f3`
- `Source packages/react-noop-renderer/src/createReactNoop.js:610@f732f2ad70f3`
- `Source packages/react-noop-renderer/src/createReactNoop.js:715@f732f2ad70f3`
- `Source packages/react-noop-renderer/src/createReactNoop.js:912@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCompleteWork.js:358@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCompleteWork.js:423@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:619@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1317@f732f2ad70f3`

## Invariants

- INV-HOST shape TLA tree/l3/noop/NoopContract.tla#WellFormed
- INV-HOST lifetime TLA tree/l3/noop/NoopContract.tla#Lifetime and TLA tree/l3/noop/NoopCaller.tla#RejectInvalid
- INV-HOST INV-ATOMIC whole replacement TLA tree/l3/noop/NoopContract.tla#WholeReplacement

## Model

`NoopContract` is a hand-written functional state machine. The state
contains an ordered tree, available and retired object identities, a commit
window, a building or sealed child set and the last settled snapshot.
Object payloads are opaque. The adapter combines kind, value, text and
visibility in a payload. Context queries, initialization predicates,
priority/scheduling, public instance retrieval and no-op cleanup are
not tree edits. The real noop initial-finalization callback returns
false, so there is no commit-time mount effect to model.

The projection maps initial append, normal insertion, removal, clear,
writes, ordinary and hidden clone, prepare/reset and the persistence set operations to
their matching actions. Discard is a projected cancellation, not a host
callback. Fresh object identity is observed independently of the
logical ID. Persistence replacement additionally checks that the
container adopts the actual finalized array. Stable snapshots are
modeled at reset, not at the first in-window write.

## Rulings

R-072 applies to cleanup reads. No new ruling.

## Verification and completion

Under R-127, `NoopContract.cfg` explores mutation and persistence with
objects `{"a","b"}`, values `{"zero","one"}` and at most 10 calls.
`NoopContract.alt.cfg` explores persistence with objects `{"a","b","c"}`,
values `{"zero"}` and at most 9 calls. The call budget counts every
explorer transition, including preparation and reset.
`NoopCaller.cfg` follows an 11-call mutation word and a 32-call
persistence word. The direct caller checks duplicate allocation,
use before insertion, repeated removal and use after retirement. The
persistence caller republishes the original after hiding, then unmounts
while hidden and rejects reuse of the source and both hidden copies.

Run `react-tla check --only NoopContract --only NoopContract.alt --only NoopCaller`
for the explorers, direct caller and the named model mutants in
`noop.mutants.mjs`. Run `pnpm exec node tree/l3/noop/self-test.mjs`
for the replay and planted-build checks.
The replay self-test rejects corrupted frames and truncated, extended and
empty words. A planted pinned reconciler passes a partial instead of a whole
child set in both builds and is rejected by the real-host observation.

The committed reports cover 28 rows. Three fixtures cover both modes,
with an additional persistence fixture for Activity hide and reveal.
Each runs in both builds at the [React pin](../react.sha) and on the
release stack. The pinned rows use grey-box render and commit probes.
The black-box rows use the uninstrumented published React 19.3.1,
reconciler 0.34.0 and scheduler 0.28.0 with the private noop factory built
from pinned source. There is no published noop release artifact. The
observations check keyed moves, replacement, subtree retirement, text
and remounting, a discarded render with allocation, and the R-072
mutation versus persistence cleanup views. The Activity fixture checks
that the host publishes the visible original, a distinct hidden clone,
and the same visible original again without allocating on reveal.
