# DOM event listener installation

**Type:** Explainer
**Status:** Active
**Systems:** React DOM
**Date:** 2026-12-12

## Intent and status

Describe the listener topology of a React DOM root or portal. This
extends the host boundary of @ref LLP 0070. The contract uses physical
container and owner document identities. A later routing model chooses
the logical handler path when a native listener receives an event.

## Behaviour

<a id="b1"></a>
### B1: Register at the container

Mounting a container installs capture listeners for delegated and
non-delegated kinds, except selectionchange. It installs container
bubble listeners for delegated kinds.

TLA tree/l3/dom/events/DOMListeners.tla#ContainerTopology

<a id="b2"></a>
### B2: Register selectionchange once per document

Containers that share an owner document share one native
selectionchange registration on that document.

TLA tree/l3/dom/events/DOMListeners.tla#DocumentTopology

<a id="b3"></a>
### B3: Trap non-delegated events on their target

A host target that needs a non-delegated event installs that kind's
bubble listener on the target.

TLA tree/l3/dom/events/DOMListeners.tla#DirectTopology

<a id="b4"></a>
### B4: Let the caller supply its own installations

A caller can install a root, its portal, and a direct target without
using the explorer's operation budget.

TLA tree/l3/dom/events/DOMListenersCaller.tla#CallerReady
TLA tree/l3/dom/events/DOMListenersCaller.tla#CallerDocument

## Sources

See the [DOM event source index](../docs/support/dom-event-source-index.md)
for DOMPluginEventSystem.js, ReactDOMRoot.js and ReactFiberConfigDOM.js.

## Invariants

The model checks capture and bubble topology, direct target attachment
and shared-document deduplication.

## Model

DOMListenerContract defines observable registrations. DOMListeners
checks explorer-controlled installation on distinct element containers
and host targets. DOMListenersCaller supplies a fixed installation word.

## Rulings

[R-115](../docs/support/rulings.md#r-115) records the checked bound.

## Verification and completion

The primary profile includes containers both sharing and crossing an
owner document. The alternate reduces the event alphabet and uses one
document. The caller uses zero explorer budget.
