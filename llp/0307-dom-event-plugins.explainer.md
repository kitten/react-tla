# DOM event extraction

**Type:** Explainer
**Status:** Active
**Systems:** React DOM
**Date:** 2026-12-12

## Intent and status

Describe which synthetic event types can be extracted from a native
wrapper delivery. The initial profile represents simple click, focus,
scroll and input, and a changed text control which can extract change.

## Behaviour

<a id="b1"></a>
### B1: Filter and normalize simple events

An eligible delivery with a matching handler extracts a simple event.
Focusin maps to focus. Right-button click and unmapped events are
filtered.

TLA tree/l3/dom/events/DOMPlugins.tla#SimpleTypes

<a id="b2"></a>
### B2: Add change on an eligible bubble delivery

For a managed text control whose tracked value changed on input, an
eligible bubble delivery can add a change event after any simple input
event. It does not add a change event on the native capture delivery.
The change event can itself have listeners for both synthetic phases.

TLA tree/l3/dom/events/DOMPlugins.tla#ChangeOnBubble
TLA tree/l3/dom/events/DOMPlugins.tla#SimpleBeforeChange

## Sources

See the [source index](../docs/support/dom-event-source-index.md) for
DOMPluginEventSystem.js, SimpleEventPlugin.js and ChangeEventPlugin.js.

## Invariants

A delivery emits only the applicable types, in extraction order.

## Model

DOMPluginContract consumes listener eligibility and the tracked-value
comparison as inputs. DOMPlugins varies them independently within a
finite event alphabet. Its capture and bubble deliveries represent the
managed delegated path.

## Rulings

[R-116](../docs/support/rulings.md#r-116) records the extraction profile.

## Verification and completion

The model checks a representative event alphabet. The plugin-specific
machines for selection, composition, enter/leave and form actions
require separate coverage.
