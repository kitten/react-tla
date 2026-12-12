# DOM event update priority and flush boundaries

**Type:** Explainer
**Status:** Active
**Systems:** React DOM, root lanes
**Date:** 2026-12-12

## Intent and status

Describe ordinary state requests in DOM event handlers. The boundary
composes with the symbolic lane selection of @ref LLP 0011.

## Behaviour

<a id="b1"></a>
### B1: Admit an ordinary update at the effective event priority

The primary checks click for synchronous requests and mousemove for
continuous requests. The alternate uses input and scroll respectively.
Both profiles include load for default delivery. Keydown and pointermove
remain outside the checked alphabets.
These wrappers scope the event priority during dispatch. A default
delivery preserves an explicit ambient update priority and otherwise
resolves from the event kind. The profile excludes render-phase
updates and transition requests initiated in the handler.

TLA tree/l3/dom/events/DOMEventPriority.tla#PriorityAdmission

<a id="b2"></a>
### B2: Separate event admission from flushing

A synchronous checkpoint can service synchronous work. Controlled
state restoration can request a synchronous flush at event-batch exit.
Both leave deferred lanes for later scheduler work. Pending synchronous
work takes precedence when choosing a lane for this single root.
The model takes checkpoint, restoration requirement and task
opportunity as separate inputs.

TLA tree/l3/dom/events/DOMEventPriority.tla#FlushBoundary

<a id="b3"></a>
### B3: Exercise admission with a caller-supplied word

A fixed caller can supply a continuous and a discrete request and
service them at their respective boundaries with zero explorer budget.

TLA tree/l3/dom/events/DOMEventPriorityCaller.tla#CallerCanAdvance

## Boundary contract

Dispatch provides an ordinary request class. LaneSelection owns the
pending and selected lanes. The event environment supplies a reason
for each flush opportunity. The caller can observe committed work
separately from a queued request.

## Sources

See the [DOM event source index](../docs/support/dom-event-source-index.md)
for ReactDOMEventListener, ReactDOMUpdatePriority, ReactDOMUpdateBatching
and the root scheduler.

## Invariants

Synchronous boundaries select the synchronous lane, and the task
profile preserves pending synchronous work precedence.

## Model

DOMEventPriority composes event classification and the LaneSelection
request/selection actions for one root. It abstracts lane sets,
omits event-handler reentrancy and does not schedule browser tasks.

## Rulings

[R-118](../docs/support/rulings.md#r-118) records the checked profiles.
