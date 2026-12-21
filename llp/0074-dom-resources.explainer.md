# DOM resources and hoistables

**Type:** Explainer
**Status:** Active
**Systems:** L3 DOM, resources and hoistables

## Intent and status

The reconciler uses the DOM host config through the renderer substitution in
`ReactFiberConfig.js`. The absence of the resource capability selects the
no-resources shim, not mutation or persistence as a resource fallback.
This module is a separate projection beside the ordinary mutation contract
in LLP 0073. Use LLP 0070 for commit vocabulary and LLP 0073 for the
ordinary container tree, including content normalization. Neither module
changes. This slice does not model singletons, hydration, server rendering,
or React Native.

## Behaviour

### B1: A shared resource outlives its last owner

Classification and root selection precede lookup. In the client's HTML
path, qualified inline styles and precedence stylesheets share a style-key
space, qualified async scripts use a separate space, and ordinary hoisted
metadata has no shared resource handle. SVG and `itemProp` opt out. Link
handlers, disabled stylesheets and unqualified scripts may opt out. The
caller supplies the abstract cache identity for the selected scope and
key, plus the kind chosen when that key first entered the cache. A void
handle has ownership but never installs a node.

Lookup can repeat without acquiring ownership. The first acquisition
materializes and installs a non-void resource if needed, or reuses one
already prepared or installed. Every acquisition adds one claim. Release
requires a claim and consumes one. The final release does not detach,
destroy or recycle the resource. A later user can acquire it again.
Activity visibility is not deletion and does not release claims. The
model tracks claims as a count, not individual consumers or ref callbacks.

For a matching stylesheet, discovery can emit a preload hint before any
commit. During a readiness attempt the host may prepare a detached node
and later install it without an owner. An abandoned attempt can leave a
hint or prepared node without publishing ownership. `beginWait`,
`stage`, `install` and `endWait` project the readiness conversation.
Completion or cancellation closes the attempt. Neither consumes nor
adds a claim. Browser load, error, media matching and timeout determine
when the caller can take the next projected step, not whether a previously
installed node is owned. This is safety, not a guarantee of eventual
readiness.

TLA tree/l3/dom/DOMResourcesContract.tla#Lifetime
TLA tree/l3/dom/DOMResourcesCaller.tla#BalanceAndRetention

### B2: An individual hoistable can have several attachment intervals

Allocate a fresh identity detached. Mount attaches that identity to its
document head once per interval. Unmount ends the interval, not necessarily
the object's lifetime. An Activity disappearance can detach it and reveal
can attach it again. A property update can target a known detached
instance while hidden. Permanent deletion ends ownership and forbids
future use. The caller's `retire` denotes this loss of ownership after
detach, or deletion while already detached. There is no separate
resource-specific host callback for retirement. Neither visibility
reattachment nor retirement is the ordinary subtree removal in LLP 0073.

TLA tree/l3/dom/DOMResourcesContract.tla#Placement
TLA tree/l3/dom/DOMResourcesCaller.tla#RejectInvalid

### B3: Settle the whole ownership and metadata projection after layout

Prepare opens mutation. Acquire, release, metadata updates and detach
belong to mutation. Attach can occur in mutation or on reappearance in
layout after the underlying mutation reset. Retain the previous stable
snapshot until the post-layout boundary, then publish the entire
ownership map and attached metadata payload projection together, including
empty results. Raw head observations are not this snapshot. They can
include preload hints, CSS inserted before mutation, and metadata not yet
reattached in layout. LLPs 0070 and 0073 still govern ordinary mutation
and R-072's cleanup reads. See R-076 for the resource boundary.

TLA tree/l3/dom/DOMResourcesContract.tla#Settled
The second settlement publishes an empty owners map with the title
still attached. That pair stays visible through the next layout window.

TLA tree/l3/dom/DOMResourcesCaller.tla#Window

### B4: Callers choose their own alphabets and bounds

Compose via `Start`, `Allows`, `Offer` and `Snapshot`. Use
`Call(op, key, value)` for lookup, creation and updates, `Edit(op, key)`
for key-specific operations without a value, and `Control(op)` for
commit and wait boundaries. Check `Allows` before using a result.
A caller that needs the last settled view reads `state.published`.
`Snapshot(state)` computes a projection of the live state and can
include changes from the current commit.
A caller supplies names, payloads and a schedule independently of
`Keys`, `Values` and `MaxCalls`, even when the configured alphabets
are empty and the call budget is zero.

The caller checks the sequence of all 24 calls and the final settled
snapshot after retirement and reacquisition. Another resource lookup is
legal during layout but cannot replace that settlement.
Each nonterminal position must admit the next call. Every driver step
must apply that call, advance once and preserve the zero explorer budget.

The wait is pending after begin and stage. Only the staged prefix has the
stylesheet key in the waiting set. Ending the wait clears both fields
even though the resource remains prepared.

TLA tree/l3/dom/DOMResourcesCaller.tla#CallerIndependent

### B5: Replay must consume every declared frame and end settled

The pinned host-call word must be nonempty, include every projected
frame, and leave no open mutation, layout, or readiness interval.
Check actual resource kind, count and location, and actual attached
metadata identity and projected text/content at every replayed step.
Repeated frame keys are invalid. A private probe verifies concrete
identity across reuse, independently of the model's cache key.
Public fixture assertions test actual head markup and stable node identity
in both sources.

The observer projects payloads from input props, independently of the DOM
frame. For `meta.content`, React writes string, number and bigint values
as attribute text. Nullish and boolean values leave the attribute absent
(the reflected `content` property reads as an empty string). Boolean
`data-*` attributes instead stringify, but are checked in public markup,
not in the model payload. Hoisted title text writes accept strings, numbers
and bigints. A boolean child does not write text, so a title update retains
the previous projected text. Inline style resource text and data attributes
are also checked in public markup. Shared resources project cache identity,
ownership and location, not markup. Coercion does not relax the
string requirements for resource qualification and cache keys, and the
contract's caller-selected payload alphabet is unchanged.

TLA tree/l3/dom/TraceDOMResources.tla#NeverAccepted

## Sources

- `Source packages/react-reconciler/src/ReactFiberConfig.js:12@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberConfigWithNoResources.js:17@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberBeginWork.js:1983@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1465@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2089@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2170@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:3079@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:3301@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1572@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:460@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5096@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5631@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5845@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5945@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6325@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6552@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6653@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6765@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6858@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/DOMPropertyOperations.js:105@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:405@f732f2ad70f3`

## Invariants

- INV-HOST ownership and installation TLA tree/l3/dom/DOMResourcesContract.tla#Lifetime
- INV-HOST balanced reuse and retention TLA tree/l3/dom/DOMResourcesCaller.tla#BalanceAndRetention
- INV-HOST metadata identity TLA tree/l3/dom/DOMResourcesContract.tla#Placement
- INV-HOST invalid calls TLA tree/l3/dom/DOMResourcesCaller.tla#RejectInvalid
- INV-ATOMIC settled projection TLA tree/l3/dom/DOMResourcesContract.tla#Settled
- INV-ATOMIC commit corridor TLA tree/l3/dom/DOMResourcesCaller.tla#Window

## Model

The separate machine lives under `tree/l3/dom/`, alongside LLP 0073's
mutation machine. The caller chooses a document/cache scope and serializes
calls in this projection. Different concurrently pending roots, adoption
of pre-existing nodes, cross-root/shadow-root aliasing, browser script
execution, and CSS effects are outside the checked projection. The
model does not infer resource class from arbitrary DOM props or promise
that every speculative readiness attempt succeeds. Precedence order and
head markup are tested directly in jsdom rather than modeled as ordinary
container children. The contract snapshot tracks positive owner counts and
attached metadata text/content, not a transaction over browser head reads.

## Rulings

Apply R-072 as in LLP 0073 for ordinary mutation. R-076 records the two
resource-specific observations that delimit the projected publication.

## Verification and completion

The primary configuration explores key `"x"` for up to nine calls.
The alternate explores keys `"a"` and `"b"` for up to seven calls.
Both use metadata values `"old"` and `"new"`. Every explorer step
spends one call, including commit and readiness controls. The zero-budget
caller drives its own 24-call word and checks that each next call is
enabled. `dom-resources.mutants.mjs` maps each model property to
a named perturbation. The checkout control `tree/l3/dom/resources-self-test.mjs`
checks malformed replays and the `drop-resource-acquire-count` build.
This changes host ownership without changing the public head markup, so the
pinned replay must reject in development and production.

The strict gate runs seven jsdom 26.1.0 fixtures per source and mode.
Shared lifetime covers duplicate inline CSS and async script owners,
last release, identity reuse, precedence grouping and an ordinary inline
style control. Metadata covers allocation, update and removal with an
`itemProp` opt-out control. Scalar metadata covers numeric mount and update,
bigint writes, boolean attribute removal, retained title text and node
identity through removal. Scalar style covers numeric and bigint text,
omitted boolean text, boolean data attributes and retention of the first
materialization on reuse. Activity covers detach and layout reattachment
of the same title, plus retained CSS. Stylesheet wait checks preload,
pre-commit link insertion, deferred body publication and retention after
release. The node that receives the load event must remain the same
through publication and release. Replacing it with a clone can preserve
every serialized snapshot. Stylesheet cancel checks a replacement commit and a late preload
event. Grey-box uses the exact pin. Black-box uses React 19.3.1 and
react-dom 19.3.1 in both builds, with react-reconciler 0.34.0 and
scheduler 0.28.0 installed and validated. The published DOM client
embeds its reconciler and exposes neither resource counts nor host calls,
so release rows check public behavior only. DOM has no persistence rows.

<!-- Ruling records -->

## R-076

INTENDED. Raw document head is not an atomic
view of committed resource ownership and metadata placement. The
`dom-resources/stylesheet-wait` fixture observes a preload hint and
then an installed stylesheet while the previous body remains visible.
The replacement body appears only after the stylesheet load event.
`dom-resources/activity` reads an empty title in an earlier sibling's
layout effect during reveal, then observes the same title node restored
after layout. Both observations hold on the pin and react-dom 19.3.1 in
development and production.
`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6858@f732f2ad70f3`
installs pending links before resumption.
`Source packages/react-reconciler/src/ReactFiberCommitWork.js:3301@f732f2ad70f3`
explicitly reattaches metadata in layout. LLP 0074 B3 checks the whole
settled projection and does not treat raw head observations as publication.
This does not change LLP 0073's ordinary mutation window or add a gate
allowance.

## R-422

MODEL-CORRECTION in the stylesheet cancellation observer. The development
mutation-host report at the pin ended at the replacement's layout
settlement, before the residual transition ran. Its DOM, preload and
query snapshots matched. The pinned client starts a fresh suspension
check for an eligible transition even when there are no resources to
stage (ReactFiberWorkLoop.js:1596–1640 at bd1b10d8245d). A single five millisecond sleep could miss its beginWait and
endWait calls.

Holding the scheduled turn for 35 ms after replacement reproduces the
ten-call prefix on both development and production. Wait for the next
observed wait to open and close after cancelling the staged attempt.
The unchanged poll bound now yields the twelve-call word in both cases.
The source-checkout delayed-turn test ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `tree/l3/dom/stylesheet-cancel.test.mjs`)
requires the delay to run. The release still observes only the DOM.
All 28 resource rows agree with their recorded reports. The original
steps, snapshots and report comparison remain observable and no
allowance changes.

A second scheduling window precedes cancellation. In the production
mutation-host gate the fixture reported `Missing host operation stage`.
Forcing a yield at preload creation and holding the next turn for 35 ms
reproduced a nine-call word in both builds. The replacement ran after
lookup and before the suspension began. The pinned wait and cancel
fixtures now require the specific sheet in the staged set before acting
on its preload. The forced-yield cancellation test checks the entire
twelve-call word. Public release observations still use the preload
because that client does not expose host staging.
