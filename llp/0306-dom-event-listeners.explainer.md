# DOM event listener installation

**Type:** Explainer
**Status:** Active
**Systems:** React DOM

## Intent and status

Describe the listener topology of a React DOM root or portal. This
extends the host boundary of @ref LLP 0070. The contract uses physical
container and owner document identities. A later routing model chooses
the logical handler path when a native listener receives an event.

## Behaviour

<a id="b1"></a>
### B1: Register at the container

Mounting an element container installs capture listeners for the modeled
delegated and non-delegated kinds, and bubble listeners for the delegated
kinds. React handles `selectionchange` separately under B2. `ContainerTopology`
compares registration membership to the mounted set for every configured
container and kind in the two classes.

TLA tree/l3/dom/events/DOMListeners.tla#ContainerTopology

<a id="b2"></a>
### B2: Register selectionchange once per document

Containers that share an owner document share one native
`selectionchange` bubble registration on that document. `DocumentTopology`
checks the exact set of these document registrations and requires `repeated`
to be empty for every modeled registration.

TLA tree/l3/dom/events/DOMListeners.tla#DocumentTopology

<a id="b3"></a>
### B3: Trap non-delegated events on their target

A host target that needs a non-delegated event installs that kind's
bubble listener on the target. `DirectTopology` compares the registrations
on configured targets to the target registrations recorded by `Attach`.
Whether a given host element needs a listener is an input to this check.

TLA tree/l3/dom/events/DOMListeners.tla#DirectTopology

<a id="b4"></a>
### B4: Let the caller supply its own installations

In the fixed word, `CallerReady` requires `Advance` to be enabled at each
unfinished position with the root and portal mounted in order on the same
document before the target listener is installed. At position 3, `CallerDocument` requires the shared
document listener, the child's direct `scroll` listener, and no repeated
registrations. The word uses zero explorer budget.

Every successor must install exactly the expected containers, document
and targets for that position. The attachment check includes the capture
and bubble registrations for each mounted container at each prefix, so
recording only the container name cannot satisfy the fixed word.

TLA tree/l3/dom/events/DOMListenersCaller.tla#CallerReady
TLA tree/l3/dom/events/DOMListenersCaller.tla#CallerDocument

## Sources

See the [DOM event source index](../conformance/dom-event-source-index.md)
for DOMPluginEventSystem.js, ReactDOMRoot.js and ReactFiberConfigDOM.js.

## Invariants

The model checks capture and bubble topology, direct target attachment
and shared-document deduplication.

## Model

`DOMListenerContract` defines the registration tuples. Initially all sets are
empty. `Mount` adds the chosen container and its listener set. It adds the
document listener only if that document is new. `Attach` adds a single target
tuple. Because containers, documents and direct targets are disjoint in these
fixtures, `Record` can detect repeated tuples by intersecting the incoming set
with `attached`. `Mount` excludes already mounted containers, and `Attach`
excludes an already recorded target tuple. Repeated installation calls,
document containers, unmount, and listener callback identity or options beyond
the capture flag are outside the model. In React, the same-target entry guards
use a listening marker on containers and documents and a listener set on host
targets.

## Rulings

[R-115](0306-dom-event-listeners.explainer.md#r-115) records the checked bound.

## Verification and completion

The fixed setup assigns the root and portal to the same document and
the other container to the second document. Check the model's container
and document sets at each setup step. The final registrations alone
cannot distinguish a portal assigned to the wrong document. The runtime
comparison still ignores the order of individual registrations.

Replay must advance from zero through all four setup actions. The
registration set and its multiplicity are checked on the fourth action.

Run `react-tla check --only DOMListeners --only DOMListeners.alt --only DOMListenersCaller`.
The primary has three containers over two documents, one direct target,
`click` and `mousemove` delegated, `scroll` and `load` direct, and a budget
of five operations. The alternate has two containers sharing one document,
one direct target, `click` delegated, `scroll` direct, and budget three.
Both profiles can mount `root` then `portal` to enter the shared-document
case and can trap `scroll` on `child`. The primary can also mount `other`
to add a second document. The caller uses the alternate sets and invokes
`Mount(root)`, `Mount(portal)`, then `Attach(child, scroll)` directly, so its
terminal check is reachable even with budget zero. The specifications allow
stuttering and impose no fairness. Enabledness asserts availability of a
step when the caller chooses it.

The source replay `pnpm exec node tree/l3/dom/events/listener-conformance.mjs`
uses the pinned React DOM build. The fixture intercepts `addEventListener`
and projects the calls to `(target, kind, phase)` on the five configured kinds
and the modeled nodes. A fixed four-step model word matches the final set
and the number of calls, so a second call for the same document is rejected
even if the browser would deduplicate it. This comparison leaves registration
order, other kinds, and callback identity outside the observation.

<!-- Ruling records -->

## R-115

FINITE DOM LISTENER INSTALLATION. Everystate 0.4.13
exhausted 32 primary states, 8 alternate states and 4 fixed caller
states for LLP 0306. The primary includes three element containers
over two documents, one distinct direct target, two delegated and
two non-delegated event kinds and five installation operations. The
alternate uses two containers sharing a document, one kind in each
class and three operations. The fixed caller performs three explicit
installations at zero explorer budget. The checks rejected three primary,
one alternate and six caller mutants.

The pinned development and production and packaged release
development and production replay each accepted 21 observed
registrations across a root, a portal, a root in a second document
and the portal's direct scroll target. Adding a duplicate document
registration was rejected. This bound does not establish a cutoff
for all container types, listener options or event kinds.
