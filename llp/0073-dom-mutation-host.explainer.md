# DOM mutation host

**Type:** Explainer
**Status:** Active
**Systems:** L3 DOM, mutation

## Intent and status

Specify ordinary mutations in one HTML element container. The reconciler
uses the host config and its capability shims. The DOM advertises mutation.
There is no persistence branch in this contract.
Resources, singletons, hydration, portals, special root containers and
optional animation and gesture operations are outside this projection.

## Behaviour

### B1: Build detached branches and edit ordered live children

Allocate a fresh empty element or a text leaf. Append unowned children to
an unfinished detached element, then finish each element once. Insertion
attaches a complete branch to the container or to a live element. It can
also move a child within the same parent, without ending its lifetime.
A sibling anchor must already belong to that parent and cannot be the
moving child. No branch contains a cycle or has two owners. Container
clear empties the ordinary container.

TLA tree/l3/dom/DOMHostContract.tla#WellFormed

### B2: Live use requires insertion and ends on removal

Only live nodes may receive live edits. Removal requires the correct
owner, ends the lifetime of the entire branch and cannot be repeated.
Clear ends the lifetimes of all managed roots and descendants. No edit,
new allocation, mount effect or insertion may use a retired identity.
Deletion housekeeping for a retired node can clear bookkeeping metadata,
not edit the tree or projected payload. A post-insertion mount effect such
as focus targets a live element after reset and is not a tree edit.
Abandoning detached work does not change the live tree.

TLA tree/l3/dom/DOMHostContract.tla#Lifetime
TLA tree/l3/dom/DOMHostCaller.tla#RejectInvalid

### B3: Distinguish inline content and managed text

An element can hold inline text without a separately managed node. Clear
inline text before inserting managed children, and remove managed children
before writing nonempty inline text. A managed text update preserves its
identity. Hiding an element sets its display to none while leaving its
children in place. Hiding a managed text node empties its visible value
without removing it. Reveal restores the supplied display or text on the
same node. An unrelated attribute update is not a display write.

TLA tree/l3/dom/DOMHostCaller.tla#ContentAndVisibility

### B4: The caller chooses its own domains

Import `Start`, the call constructors, `Allows` and `Offer`. Only the
internal explorer evaluates `Result` directly for permitted calls.
Identities are nonempty strings and the empty string denotes the container
or absent anchor. Values are strings in the projected surface. The
contract keeps ordered edges, identity history, completed construction,
the live edit window and a settled snapshot. The imported actions are
defined apart from the explorer's identity alphabet, values and step
budget. The caller checks one fixed word.
Display arguments describe the projected write, not the raw React prop.
The adapter trims display strings from props for finish, surface updates
and reveal, matching React's style assignment and reveal. It reads
`node.style.display` independently and without normalization for the
observed frame. Replay still compares the two sides exactly.

The 20-call word must update the hidden text before showing it. Checking
the reveal alone would miss a second hide followed by a show that writes
the expected text. The last reset publishes the empty container.
Each nonterminal position must admit the next call. Every driver step
must apply that call, advance once and preserve the zero explorer budget.

Before hiding, the first reset must show the display set by finish and
the initial managed text. Later reveal writes both fields again and
cannot establish that the first publication contained them.

The caller uses `ReceivingStart` to enable a receipt. At each call
`Result` records its argument in `host.received` for comparison with the
script. Removing the sole remaining branch and clearing the container
retire the same objects. Only the requested removal exercises the
parent-child operation. The receipt stays outside the published tree
and the ordinary explorer.

TLA tree/l3/dom/DOMHostCaller.tla#CallerIndependent

### B5: Replay the complete projected call sequence

For every call, match exact ordered roots and the projected records of
all observed identities, including detached construction and removed
branches. IDs in a frame are unique. A witness must be nonempty, include
a reset, and end closed. Only a complete matching witness refutes the
negative acceptance invariant.

TLA tree/l3/dom/TraceDOMHost.tla#NeverAccepted

### B6: Live tree edits occur inside the mutation window

Apply LLP 0070 B1 to the DOM projection. Preparing opens the window and
reset closes it. Constructing detached branches is not a live edit.
Focus and deletion housekeeping do not edit the projected tree.

TLA tree/l3/dom/DOMHostContract.tla#Window

### B7: Reset settles the entire projected tree

Apply LLP 0070 B2. The raw DOM can expose intermediate writes, but the
settled snapshot is a value of the whole ordered tree at reset, not a
second DOM tree and not a cache of mutable references.

TLA tree/l3/dom/DOMHostContract.tla#Settled
TLA tree/l3/dom/DOMHostLibrary.tla#ResetOutput

## Sources

- `Source packages/react-reconciler/src/ReactFiberConfig.js:12@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberConfigWithNoMutation.js:21@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberConfigWithNoPersistence.js:21@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:354@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3988@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/CSSPropertyOperations.js:68@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:420@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:530@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:690@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:739@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:884@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:994@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:1027@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:1402@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:3964@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactDOMComponentTree.js:71@f732f2ad70f3`

## Invariants

- INV-HOST shape TLA tree/l3/dom/DOMHostContract.tla#WellFormed
- INV-HOST lifetime TLA tree/l3/dom/DOMHostContract.tla#Lifetime and TLA tree/l3/dom/DOMHostCaller.tla#RejectInvalid
- INV-ATOMIC edit window TLA tree/l3/dom/DOMHostContract.tla#Window
- INV-ATOMIC settled snapshot TLA tree/l3/dom/DOMHostContract.tla#Settled

## Model

For `dom-host`, declare `settledDOMContainer`. Supply one ordinary HTML
mutation container, fresh identities, finalized inserted branches and
the complete sequence of permitted calls. Construct calls with `Control`
(prepare, reset, clear, discard), `Edge` (initial, insert, remove),
`Create` (element or text), `Write` (update, emptyText, hide, show)
and `Surface` (finish or surface). Start at `Start`, check `Allows` and
step with `Offer`. Read only `published` after reset. This excludes
intermediate cleanup reads, hydration, document head, portals and
external writes. The bounds are two objects and eight calls or three
and seven. `DOMHostLibrary.cfg` checks insertion and hiding on two
resets in eight calls. Substituting show for hide fails `ResetOutput`.

`Call` bypasses the typed constructors. `Result`, `New`, `ApplySurface`,
`Change`, `Retire`, `Put` and `Without` bypass admission. `Items`,
`Unique`, `Walk`, `Image`, `Empty`, `Known`, `Available`, `Live`,
`Children`, `Owner`, `Branch`, `Elements` and `Parents` inspect or
construct internal state. `vars`, `Kinds`, `Actions`, `Init`, `Next`
and `Spec` belong to the explorer. `WellFormed`, `Lifetime`, `Window`
and `Settled` check that explorer's state and history.

The pin observer wraps tree-relevant host calls and reads each frame from
jsdom. Its element surface consists of the tag, a representative attribute
(`data-n`), inline text and inline display value. It does not model arbitrary
HTML parsing, CSS rendering, selection, event dispatch, form state or
external DOM writes. Focus and display priority are checked by the concrete
fixtures but not stored by the contract. Unmanaged initial container
content is outside managed lifetime tracking. The fixture starts with
such content and checks that the first mount clears it.

## Rulings

Apply R-072. Child layout cleanup sees the raw parent/child values
`[0,1]` during an update from `[0,0]` to `[1,1]`. Layout setup and the
post-commit DOM see `[1,1]`. No new ruling.

## Verification and completion

Under R-127, `DOMHostContract.cfg` explores mutation with objects
`{"a","b"}`, values `{"zero","one"}` and at most 8 calls.
`DOMHostContract.alt.cfg` uses objects `{"a","b","c"}`, values
`{"other"}` and at most 7 calls. In both, element creation uses the
label `"box"`, finish and surface writes vary inline text with a blank
attribute and no display write, and reveal takes an empty value.
`DOMHostCaller.cfg` checks a 20-call word with zero explorer budget and
empty identity and value alphabets. It uses a nonempty attribute and
display at finish, then restores a nonempty display and managed text.
The observed Activity trace also tests display projection on reveal.

Run `react-tla check --only DOMHostContract --only DOMHostContract.alt --only DOMHostCaller`
for those profiles and the named model mutants. Run
`pnpm exec node tree/l3/dom/self-test.mjs` for malformed replay controls
and the pinned React build mutant that leaves text empty on reveal.

Four fixtures run in dev and prod under jsdom 26.1.0 against the
[React pin](../react.sha) and the published
`react-dom@19.3.1` with React 19.3.1 and Scheduler 0.28.0. The release
checks public DOM snapshots, identity, focus and effect reads as applicable.
The Activity fixture supplies `' inline-block '` and checks the trimmed
display on mount and reveal. At the pin this is also a positive replay
control for both writes. The published DOM build uses its embedded
reconciler. The separately resolved `react-reconciler@0.34.0` is verified
alongside it. Release fixtures observe the public DOM surface.

<!-- Ruling records -->

## R-138

The coverage audit checks correspondence for legacy DOM root entry points.
The pinned `react-dom` and `react-dom/client` entries and published React DOM
19.3.1 lack `render`, `hydrate`, `unmountComponentAtNode` and
`findDOMNode` in both development and production. At the pin
`packages/react-dom/src/client/ReactDOMRootFB.js:172–194`
retains the FB `render` and `unmountComponentAtNode` names as
throwing stubs. Its `findDOMNode` is still an FB lookup utility.
The source flag `enableLegacyFBSupport` is event compatibility
and does not restore the old root API. At the pin the persisted
reconciler root tag is always `ConcurrentRoot` in
`ReactFiberRoot.js:59`. Passing the exported legacy tag 0 to
the pinned reconciler factory's `createContainer` returned tag 1
in both modes. Concurrent scheduling is covered by LLP 0013 and
DOM publication by LLP 0073. There is no enabled legacy DOM
root lifecycle at this pin to model. Earlier React releases
with a working legacy root fall outside the pinned scope.
