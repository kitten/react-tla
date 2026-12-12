# DOM event dispatch paths and synthetic event lifetime

**Type:** Explainer
**Status:** Active
**Systems:** React DOM
**Date:** 2026-12-12

## Intent and status

Describe managed simple-event handlers with separate native wrapper
deliveries and logical listener paths. Applies the installations of
@ref LLP 0306 and the simple extraction of @ref LLP 0307.

## Behaviour

<a id="b1"></a>
### B1: Run listeners in logical phase order

A wrapper takes the logical path associated with its matched container.
Capture runs from the outermost handler to the target, and bubble
runs from the target outward. A non-delegated scroll bubble delivery
uses only the target. A same-tree portal wrapper can deliver handlers
from both sides of the portal, while the corresponding ancestor
container wrapper skips that path. An outer root containing a nested
root can deliver its own handlers via the related host ancestor.
A physically separate root does not participate.

TLA tree/l3/dom/events/DOMDispatch.tla#PhaseOrder
TLA tree/l3/dom/events/DOMDispatch.tla#RootIsolation
TLA tree/l3/dom/events/DOMDispatchCaller.tla#CallerProgress

<a id="b2"></a>
### B2: Distinguish native and synthetic propagation stops

Stopping the native event during a wrapper prevents subsequent native
wrappers on the observed path. Calling native stopPropagation directly
does not set the synthetic stopped flag, so the current handler list
can continue. Calling synthetic stopPropagation also stops traversal
to a different logical instance in that list.

TLA tree/l3/dom/events/DOMDispatch.tla#Stops

<a id="b3"></a>
### B3: Keep separate synthetic objects per extraction

Within one extraction, handlers share the synthetic object and each
invocation sets its currentTarget. On return, currentTarget is cleared.
A retained object keeps its native target and is not recycled for the
other phase.

TLA tree/l3/dom/events/DOMDispatch.tla#EventLifetime

## Sources

See the [DOM event source index](../docs/support/dom-event-source-index.md)
for DOMPluginEventSystem.js, SyntheticEvent.js and SimpleEventPlugin.js.

## Invariants

Listener order, stopping scope and retained object identity.

## Model

DOMDispatchContract selects the handler path from the listener and
target containers, same-tree portal ancestry and outer-root host
bridges. DOMDispatch supplies five finite topologies and one handler per instance
per phase. It models a normal callback return and can stop in the
first handler. Route inputs represent an ordinary tree, a same-tree
portal, nested and separate roots, and target-only scroll.

## Rulings

[R-117](../docs/support/rulings.md#r-117) records the checked profiles.

## Verification and completion

Check finite dispatch traces from managed React DOM events.
