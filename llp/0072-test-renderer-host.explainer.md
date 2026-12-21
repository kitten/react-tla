# Test renderer host

**Type:** Explainer
**Status:** Active
**Systems:** L3 test renderer, mutation

## Intent and status

Model the ordinary tree operations of one test renderer container. The
renderer supports mutation, not persistence. LLP 0070 B1–B2 supply the
commit window and settled-snapshot rules. This contract does not cover
portals, optional animation or gesture operations, or scheduling. It
specifies a permitted call sequence, not how to generate one.

## Behaviour

### B1: Build and move ordered children

Allocate either an empty element with a label and payload or a text leaf.
An initial append attaches an unowned branch to a detached element
outside a commit. A live insertion attaches an unowned branch to the
container or a live element, or moves a child within its current parent.
Insertion before a sibling requires that sibling to be present and
distinct. No child has two owners, and no branch contains a cycle. A
container clear removes all the roots.

TLA tree/l3/test/TestHostContract.tla#WellFormed

### B2: Only live objects can be edited or removed

Allocation uses a fresh identity. Only a live object of the corresponding
kind can receive a payload or visibility edit. Removal requires the correct
parent and retires the whole disconnected branch. No later insertion,
mutation, removal or allocation may use a retired identity. A deletion
notification for a retired object does not read or write its contents.
Canceling unpublished work makes no edit or publication. The contract may
retain such construction records without making them visible or requiring
the renderer to retain the objects physically.

TLA tree/l3/test/TestHostContract.tla#Lifetime
TLA tree/l3/test/TestHostCaller.tla#RejectInvalid

### B3: Visibility does not change identity, order or payload

Elements and text have separate visibility writes. Hide and reveal set
the corresponding bit without removing the object or changing its
payload. A visible JSON read omits hidden branches. The stable snapshot
retains them and their visibility bits, so revealing a branch does not
allocate a new object.

The caller compares both complete allocation records after each call,
including the outer element's label, visibility and sole child. Hiding
the text leaves the parent visible. The hidden write changes the raw
value before reset publishes the revealed value. The last removal
retires both records and preserves the previous snapshot until reset.

TLA tree/l3/test/TestHostCaller.tla#Visibility

### B4: Callers supply their own domains

Import `Start`, the call constructors, `Allows` and `Offer`. Evaluate
`Result` only for a permitted call. The empty identity denotes the
container or absent anchor. The settled tree is `published` and the
raw tree is `Image` of the current nodes and roots. `Objects`, `Values`
and `MaxCalls` limit only the example explorer, not callers. The direct
caller constructs, mounts, hides, updates, reveals and removes using
empty explorer domains and zero call budget.

The 16-call test renderer word must start at position zero with the
untouched receipt host and zero calls. Starting after the first create
used to pass through 16 states without ever exercising that call.
The word updates text while it is still hidden.
Removal retires the branch, then the last reset must publish an empty
container. The retirement step alone cannot close this word.
Each nonterminal position must admit the next call. Every driver step
must apply that call, advance once and preserve the zero explorer budget.

The caller uses `ReceivingStart` to enable a receipt. At each call
`Result` records its argument in `host.received` for comparison with the
script. Removing the sole remaining branch and clearing the container
retire the same objects. Only the requested removal exercises the
parent-child operation. The receipt stays outside the published tree
and the ordinary explorer.

At the detached-tree prefix, a separate probe allocates a sibling,
inserts it before the outer element and moves that element ahead of it.
The nested text is not a root anchor, and self-anchors are forbidden.

TLA tree/l3/test/TestHostCaller.tla#CallerIndependent

### B5: A replay must match the complete observed call sequence

A replay accepts only a nonempty sequence that includes a reset and
ends with the window closed. After every call it compares the ordered
roots, the set of known identities, and each listed record's kind, label,
payload, visibility, and ordered child edges. The set includes unpublished
construction and retired records. A repeated identity with the same
record can satisfy these comparisons. Refuting `NeverAccepted` witnesses
that the supplied word meets those checks through the closing window.

TLA tree/l3/test/TraceTestHost.tla#NeverAccepted

### B6: Live edits use the mutation window

Apply LLP 0070 B1 to the raw tree, including its visibility bits.

TLA tree/l3/test/TestHostContract.tla#Window

### B7: Reset settles the complete resulting tree

Apply LLP 0070 B2 to the structural snapshot, including hidden nodes.

TLA tree/l3/test/TestHostContract.tla#Settled

## Sources

- `Source packages/react-test-renderer/src/ReactFiberConfigTestHost.js:59@f732f2ad70f3`
- `Source packages/react-test-renderer/src/ReactFiberConfigTestHost.js:90@f732f2ad70f3`
- `Source packages/react-test-renderer/src/ReactFiberConfigTestHost.js:149@f732f2ad70f3`
- `Source packages/react-test-renderer/src/ReactFiberConfigTestHost.js:191@f732f2ad70f3`
- `Source packages/react-test-renderer/src/ReactFiberConfigTestHost.js:216@f732f2ad70f3`
- `Source packages/react-test-renderer/src/ReactFiberConfigTestHost.js:278@f732f2ad70f3`
- `Source packages/react-test-renderer/src/ReactFiberConfigTestHost.js:316@f732f2ad70f3`
- `Source packages/react-test-renderer/src/ReactFiberConfigTestHost.js:540@f732f2ad70f3`
- `Source packages/react-test-renderer/src/ReactTestRenderer.js:101@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:354@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1317@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3988@f732f2ad70f3`

## Invariants

- INV-HOST shape TLA tree/l3/test/TestHostContract.tla#WellFormed
- INV-HOST lifetime TLA tree/l3/test/TestHostContract.tla#Lifetime and TLA tree/l3/test/TestHostCaller.tla#RejectInvalid
- INV-ATOMIC window TLA tree/l3/test/TestHostContract.tla#Window
- INV-ATOMIC settled snapshot TLA tree/l3/test/TestHostContract.tla#Settled

## Model

The two commit callbacks are no-ops on the real host. The stable
snapshot is a contract-level value, not a second tree stored by the
renderer. It changes at reset and contains no mutable references.
The public `toJSON()` read walks the raw tree and filters hidden
branches. The model treats element props as opaque values and does not
model `createNodeMock`, ref delivery, or public test-instance wrappers.
Queries, priority, and context do not edit the tree. Initial finalization
returns false, so it requests no mount effect. The observer projects
host enum values into element and text, and encodes fixture props
without the `children` field, whose rendered structure is checked
through the observed ordered edges.

## Rulings

R-072 applies to the raw read during mutation cleanup. It sees
`[0,1]` on a parent and child update from `[0,0]` to `[1,1]`. The
settled read is `[1,1]`. No new ruling.

## Verification and completion

Under R-127, `TestHostContract.cfg` explores mutation with objects
`{"a","b"}`, values `{"zero","one"}` and at most 10 calls.
`TestHostContract.alt.cfg` uses objects `{"a","b","c"}`, values
`{"other"}` and at most 9 calls. Both use the explorer's kind-derived
labels and count all calls, including prepare and reset.
`TestHostCaller.cfg` checks a fixed 16-call word for invalid lifetime
operations, text visibility and caller independence. The Activity fixture
also exercises element visibility.

Run `react-tla check --only TestHostContract --only TestHostContract.alt --only TestHostCaller`
for those profiles and the named model mutants. Run
`pnpm exec node tree/l3/test/self-test.mjs` for malformed replay controls,
and the pinned build mutant that
leaves text hidden on reveal.

The reports contain three fixtures in dev and prod on the
[React pin](../react.sha) and on the published
`react-test-renderer@19.3.1` with React 19.3.1 and Scheduler 0.28.0.
The pinned build has passive host-call/frame probes. The published
renderer embeds its own reconciler, so the separately resolved release
`react-reconciler@0.34.0` is verified but not injected into it. The release
checks the public ordered JSON tree, Activity hide/reveal, and commit-time
reads. It cannot replay private host calls.
