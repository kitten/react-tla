# DOM singleton host

**Type:** Explainer
**Status:** Active
**Systems:** L3 DOM, singletons

## Intent and status

Specify the client mutation host config for one HTML document with existing
html, head and body nodes. Renderers without singleton support do not call
these operations. Ordinary managed descendants retain the construction,
placement and lifetime obligations of LLP 0073. Hoisted metadata and
resources retain LLP 0074, including its distinct ownership rules. This is
not a persistence or hydration contract.

## Behaviour

### B1: Resolve existing document identities

Singleton types are exactly html, head and body. Only head supplies the
singleton child scope. The others are not scoped insertion parents by
virtue of being singletons. Resolve selects the existing node in the
root container's owner document. A missing document node is an error, not
a request to create one. Resolution does not acquire, insert or write the
node and can be repeated before a commit. The nodes remain attached at
their original document identities through all cycles. In the ordinary
child path, unrelated children are not owned or removed by singleton
resolution, acquisition or release.

TLA tree/l3/dom/DOMSingletonsContract.tla#Lifetime
TLA tree/l3/dom/DOMSingletonsCaller.tla#Classification

### B2: Acquire, update and release associations, not nodes

A caller resolves before first use and provides at most one live logical
owner per kind per document. Acquire clears existing attributes, applies
the new props and establishes the association. A normal update diffs props
without reacquiring. Release clears the departing props and detaches the
association, preserving unrelated attributes added during ownership.
Reacquisition has the same clearing semantics as first acquisition. Keyed
replacement releases the old association before acquiring the new one
on the same node. Managed descendants are removed separately.

Activity can release on hide, update a resolved but unassociated node
with changed props, and reacquire on reveal; unchanged props do not write
the released attribute. Deletion can release an already hidden node again.
The host sees the same node and props for a hide or a deletion. It does
not receive a logical owner retirement action. A caller must not use a
retired logical owner, and the host must not retain its association.
This replaces the create/insert/remove-once lifetime for singleton nodes
only. Ordinary descendants still follow LLP 0073 and LLP 0074.

The checked surface projects a nonempty string data attribute (empty
string denotes absence), one initial unmanaged attribute and one disjoint
imperative attribute added after acquisition, either during layout or
between commits. Release at the pin also
clears prop-backed state and React's installed click handler, and clears
content when the departing props own raw HTML. Raw HTML explicitly
replaces children and is not part of the ordinary-child preservation
claim. CSS, listeners, raw HTML updates and competing writes to the same
property are outside this projection.

The body starts with an existing attribute. The caller checks the live
attribute, outside edit, ownership and value separately from the last
settled snapshot through release and reacquisition.

TLA tree/l3/dom/DOMSingletonsCaller.tla#Use

### B3: Publish the singleton projection after layout

Use LLP 0070's commit window and value snapshot, with the same distinction
between reset and settlement as LLP 0074. Prepare opens mutation, where
updates and releases run. Reset ends mutation and opens layout, where new
or returning associations are acquired. Publish the complete singleton
projection at settlement after layout. This is a logical snapshot of
settled state, not a separate DOM API. Early sibling layout readers can see
an unacquired node even though a later read sees it acquired. A layout
reader below the singleton sees the acquisition. A disjoint attribute write
during layout after acquisition changes the live node without changing the
published snapshot. The write is included at settlement and survives
release. An external write between commits is a separate environment step
that updates the live and published projections immediately.

TLA tree/l3/dom/DOMSingletonsContract.tla#Settled
TLA tree/l3/dom/DOMSingletonsCaller.tla#Window

### B4: Import without exploration limits

Internal renderer models may use one instance per owner document. Import `Initial` for
existing attributes and retained children, `IsSingleton` and `IsScope`
for queries, and `Call`, `Edit`, `Control` and `Offer` for calls.
`Allows` is the precondition and `Step` gives the result of an allowed
operation. The state carries resolved kinds, current associations, live
projected surfaces, commit phase and the last published snapshot. The
published snapshot is `state.published` while `Snapshot(state)` reads
the live surfaces and associations.
The alphabet and budget constants only limit the finite explorer, not an
imported call. The caller configuration uses empty alphabets and budget
zero while running the same public relation.

Both final release calls belong to the 22-call word. Leaving the
disconnected node unchanged at the second release gives the same surface
but does not exercise release during deletion. The final settlement must
publish the disconnected node.
Each nonterminal position must admit the next call. Every driver step
must apply that call, advance once and preserve the zero explorer budget.

The caller uses `ReceivingStart` to enable a receipt. At each call
`Step` records the argument it receives in `host.received`. Compare that
record with the script, including the second release. Recording the
intended argument before dispatch would miss a substitution in transit.
The receipt stays outside the published surface and the ordinary explorer.

TLA tree/l3/dom/DOMSingletonsCaller.tla#CallerIndependent

### B5: Replay calls against independently observed frames

Infer action arguments from host-call inputs and read actual attributes,
identity, retained children and association presence separately. Replay
checks all three nodes at every observed step. The jsdom fixtures start
with existing nodes and end unmounted. Negative acceptance is refuted
only by a nonempty matching word ending with settlement and no association.

TLA tree/l3/dom/TraceDOMSingletons.tla#NeverAccepted

## Sources

- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:1172@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4936@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5000@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:1486@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberConfigWithNoSingletons.js:22@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCompleteWork.js:1275@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:642@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1490@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2182@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:3044@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:3253@f732f2ad70f3`

## Invariants

- INV-HOST document lifetime TLA tree/l3/dom/DOMSingletonsContract.tla#Lifetime
- INV-HOST classification and resolution TLA tree/l3/dom/DOMSingletonsCaller.tla#Classification
- INV-HOST association and release TLA tree/l3/dom/DOMSingletonsCaller.tla#Use
- INV-ATOMIC commit window TLA tree/l3/dom/DOMSingletonsCaller.tla#Window
- INV-ATOMIC settled snapshot TLA tree/l3/dom/DOMSingletonsContract.tla#Settled

## Model

The hand-written contract is isolated from ordinary child and resource
mechanics. The pin's observer verifies which concrete document node each
resolution returned, tracks bindings separately from call arguments and
replays the singleton surface including the layout tail. It compares the
set of true binding entries to the model's acquired set. Missing or
extra false entries leave that set unchanged. jsdom also checks actual scoped children,
retained unmanaged children, attribute
cleanup and effect reads.

## Rulings

Apply R-072 to raw mutation cleanup reads and reuse LLP 0074's settlement
boundary. R-077 records singleton-specific Activity and layout behavior.
Neither ruling changes ordinary mutation or authorizes an expected FAIL.

## Verification and completion

The primary configuration explores tag `"body"` and attribute values
`""` and `"a"` for up to 15 calls. The alternate explores tags
`"html"`, `"head"`, `"body"` and `"div"` and values `""`, `"a"` and
`"b"` for up to nine calls. Commit controls also spend one call per step.
The zero-budget caller drives a fixed 22-call word. Named mutants
exercise wrong scope, repeated acquire, lost node or child,
incorrect attribute release, stale or premature
publication and a budget guard on an imported call. The replay self-test
also rejects malformed frames and a pinned build that leaves a binding
on release. Run it with
`pnpm exec node tree/l3/dom/singletons-self-test.mjs`.

The strict reports cover four jsdom fixtures in each of development
and production at the [workspace pin](../react.sha) and react-dom 19.3.1
with React 19.3.1, react-reconciler 0.34.0 and scheduler
0.28.0 installed. jsdom is 26.1.0. The release client embeds its
reconciler and exposes no host hooks. All fixtures run against its
public DOM/effect surface; only the pin replays host calls and bindings.

<!-- Ruling records -->

## R-077

INTENDED. Singleton release ends the
association, not the document node's lifetime. An Activity hide releases
its singleton, a reveal reacquires it in layout, and deleting a hidden
singleton may release it again. A reveal may also update the attributes
in mutation before the association is restored. An earlier sibling
layout effect can read the cleared attribute during an unchanged reveal.
The later settled state has the restored attribute on the same node.
The raw read is not atomic publication. The public read holds on the pin
and react-dom 19.3.1 in development and production, and the pin's host
calls agree with LLP 0075.
`Source packages/react-reconciler/src/ReactFiberCommitWork.js:3044@f732f2ad70f3`
and
`Source packages/react-reconciler/src/ReactFiberCommitWork.js:3253@f732f2ad70f3`
supply the hide and reveal paths. No gate allowance.
