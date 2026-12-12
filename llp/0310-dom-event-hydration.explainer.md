# DOM event admission and hydration replay

**Type:** Explainer
**Status:** Active
**Systems:** React DOM, selective hydration
**Date:** 2026-12-12

## Intent and status

Join DOM event admission to the successful retained Suspense boundary
handoff in @ref LLP 0076. This profile has one target container and one
mouse replay slot.

## Behaviour

<a id="b1"></a>
### B1: Try to unblock a discrete capture delivery

A blocked click takes the synchronous hydration path at capture. If
the boundary becomes ready, dispatch uses the original event. If it
stays blocked, React stops native propagation and does not queue the
click for replay.

TLA tree/l3/dom/events/DOMHydrationEvents.tla#BlockedDiscrete

<a id="b2"></a>
### B2: Replay the current mouse slot after notification

A blocked mouseover occupies the slot. A new blocked mouseover
replaces it. Mouseout clears the slot. Replay dispatches a clone
after the hydration completion notification and consumes the slot
in this single-container profile. A blocked mousemove does not
occupy the slot.

TLA tree/l3/dom/events/DOMHydrationEvents.tla#ReplayAfterNotice
TLA tree/l3/dom/events/DOMHydrationEvents.tla#LatestMouse

<a id="b3"></a>
### B3: Exercise the hydration handoff without explorer operations

A fixed caller can supply blocked mouseover, boundary commitment,
notification and replay without using an exploration budget.

TLA tree/l3/dom/events/DOMHydrationEventsCaller.tla#CallerAvailable

## Boundary contract

The hydration host owns the committed and closed boundary sets. The
successful boundary callback adds a closed target, as in
DOMHydration's finish operations. Event admission sees commitment
separately from notification. Replay owns its blocker and pending
slot. A native event can deliver after commitment, while an older
queued mouse event still awaits the completion notification.

## Sources

See the [DOM event source index](../docs/support/dom-event-source-index.md)
for ReactDOMEventListener.js, ReactDOMEventReplaying.js and
ReactFiberConfigDOM.js.

## Invariants

A stopped click is not replayed, and a replayed mouse event is the
unblocked, undelivered slot entry.

## Model

DOMHydrationEvents models the retained boundary handoff with one
possible blocker and ordinary managed handlers. Explicit targets,
focus and pointer slots, form actions, and retries that encounter a
second blocker are outside this profile.

## Rulings

[R-119](../docs/support/rulings.md#r-119) records the checked profiles.
