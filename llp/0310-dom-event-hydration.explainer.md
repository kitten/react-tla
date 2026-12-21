# DOM event admission and hydration replay

**Type:** Explainer
**Status:** Active
**Systems:** React DOM, selective hydration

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

`BlockedDiscrete` checks that every logged click is native and its input
disposition was `deliver` or `sync`. This rules out logging a stopped
click. For each available input, both synchronous outcomes must be
admissible through `Next`, including the native log append on success
and no append on a blocked attempt. A stopped click leaves the host
unchanged. Only synchronous success combines commitment and the finish
notification. The check abstracts the synchronous attempt's result as an input.
The source rechecks the blocker after attempting hydration and can handle
another blocker outside this profile.

TLA tree/l3/dom/events/DOMHydrationEvents.tla#BlockedDiscrete

<a id="b2"></a>
### B2: Replay the current mouse slot after notification

A blocked mouseover occupies the slot. A new blocked mouseover
replaces it. Mouseout clears the slot. Replay dispatches a clone
after the hydration completion notification and consumes the slot
in this single-container profile. A blocked mousemove does not
occupy the slot.

`ReplayAfterNotice` requires every replay log entry to refer to a queued
input and a closed boundary. Every delivery retains its input kind and
occurs at most once per ID. Commitment alone must preserve the open
notification window even with no queued input. The contract's
`Notified` predicate must agree with the closed set at every step,
including when the slot's waiting flag alone prevents replay. `LatestMouse`
checks both directions of slot ownership. A queued mouseover must
occupy the slot until a later mouseover, mouseout or replay supersedes
it, and no other input may occupy it. The slot waits until notification.
Each eligible mouse input must be admitted for both values of the
unused synchronous flag. Commitment, notification and replay must
also be possible through `Next`. Replay must append the slot ID and clear it.
The successor check covers every transition, including alternatives
beside a correct one. A queued event cannot replay as the original
native object. Unblocked moves deliver regardless of the unused
synchronous flag. With no new input, commitment, notification and
replay each have a separate permitted effect. Clone identity is
observed in the runtime replay.

TLA tree/l3/dom/events/DOMHydrationEvents.tla#ReplayAfterNotice
TLA tree/l3/dom/events/DOMHydrationEvents.tla#LatestMouse

<a id="b3"></a>
### B3: Exercise the hydration handoff without explorer operations

A fixed caller can supply blocked mouseover, boundary commitment,
notification and replay without using an exploration budget. `CallerAvailable`
checks that each step can advance with its expected effect. The mouseover
waits through commitment, becomes eligible at notification and produces
one replay delivery that clears the slot.

Every successor must realize the designated turn. Commitment and
notification preserve the log. Replay alone delivers the queued input,
without changing host state. No further turn is admitted at the end.

TLA tree/l3/dom/events/DOMHydrationEventsCaller.tla#CallerAvailable

## Boundary contract

The hydration host owns the committed and closed boundary sets. The
successful boundary callback adds a closed target, as in
DOMHydration's finish operations. Event admission sees commitment
separately from notification. Replay owns its blocker and pending
slot. A native event can deliver after commitment, while an older
queued mouse event still awaits the completion notification.

## Sources

See the [DOM event source index](../conformance/dom-event-source-index.md)
for ReactDOMEventListener.js, ReactDOMEventReplaying.js and
ReactFiberConfigDOM.js.

## Invariants

A stopped click is not replayed, and a replayed mouse event is the
unblocked, undelivered slot entry.

## Model

`Receive` uses membership in `host.committed` to choose the disposition.
`Hydrate` supplies commitment for the retained marker. `Notify` imports
the host's `commitHydratedSuspenseInstance` step for an existing committed
marker in search phase and clears `slot.waiting`. Successful synchronous
capture supplies commitment and applies that finish step together. `Replay`
requires a nonempty slot, no waiting blocker and membership in `host.closed`.
The model has one possible blocker and ordinary managed handlers. In the
source, repeated deliveries of the same native `mouseover` can accumulate
container information. The modeled inputs have fresh IDs and one container.
Explicit targets, focus and pointer slots, form actions, and retries that
encounter a second blocker are outside the profile.

## Rulings

[R-119](0310-dom-event-hydration.explainer.md#r-119) records the checked profiles.

## Verification and completion

The four observed programs cover replacement, clearing, stopped click
followed by a dropped move, and synchronous click. Require their distinct
input sequences and hydration modes even when the final logs agree.
Count each case only after checking the complete everystate trace
for that input. Capturing a case without replaying it gives no coverage.

The callback log omits blocked and dropped inputs. Match each input
identifier, event kind and disposition to the requested run, including
the post-hydration click. Check the queued replacement, clearing and
notification states separately and require the final slot to be empty.
Even when no callback is queued, the marker must enter the committed
set on hydration and the closed set on notification.

The accepted path must advance from zero through every recorded operation
in order, even when the last operation leaves the callback log unchanged.
Every checkpoint compares the complete log prefix. The replacement
control appends an early delivery during commitment and erases it on
notification. Both the final log and the slot sequence match, but the
early delivery must invalidate the witness.

Run `react-tla check --only DOMHydrationEvents --only DOMHydrationEvents.alt --only DOMHydrationEventsCaller`.
The primary allows three inputs over `click`, `mouseover`, `mouseout` and
`mousemove`. The alternate allows two inputs and omits `mousemove`. Both
can reach each blocked click result by choosing the corresponding synchronous
success flag. `mouseover`, `mouseover`, `Hydrate`, `Notify`, `Replay` reaches
replay of the replacement. `mouseover` followed by `mouseout` reaches the
clear branch. A click between `Hydrate` and `Notify` can deliver natively
while `Replay` remains disabled. The caller bypasses the input limit with
its fixed `Receive`, `Hydrate`, `Notify`, `Replay` word. All profiles permit
stuttering without fairness. Eventual notification and scheduler service
remain external obligations.

The source replay `pnpm exec node tree/l3/dom/events/hydration-events-conformance.mjs`
uses the pinned React DOM build. The fixture compares
the managed handler log with a fixed input and host-action word for four
retained Suspense runs. The synchronous case has renderable content and
dispatches before shell or boundary layout. It checks that the original
event reaches the target and boundary layout completes within dispatch.
In the blocked cases the fixture keeps the root mounted through a
normal-priority scheduler callback after hydration, including when no
replay is expected. Native object identity distinguishes replay from the
original delivery, and substituting the first mouseover ID in the
replacement replay is rejected. The fixture uses layout and retained node
identity as host evidence and supplies `Hydrate` and `Notify` in the replay
word. [LLP 0417 B2](0417-browser-events.explainer.md#b2) adds
a runtime observation in that interval and checks both eager and
queued service against this handoff.

<!-- Ruling records -->

## R-119

FINITE DOM HYDRATION EVENT HANDOFF. Everystate 0.4.13
exhausted 886 primary, 98 alternate and five fixed caller states
for LLP 0310. The primary checks up to three events in the mouse
and click profile for one committed Suspense target and one container.
The alternate checks two events and omits mousemove. The fixed
caller uses zero event budget and checks both availability and every
enabled successor, including the replay log and slot. The handoff uses
the hydration host finish action. The explorer and caller start with a blocked boundary and no
event history. Starting the caller at the final cursor used to pass in one
state. The checks rejected eighteen primary, one alternate and five
caller mutants.

Pinned and release development and production each replay four
cases: replacing the mouse slot, clearing it, a blocked click
without deferred delivery, and synchronous capture hydration with
original-event delivery. Substituting a stale mouse replay identity
is rejected. The scope includes successful retained boundaries. It
does not establish a cutoff for multiple blockers, portal replay,
other replay families or replaced server markup.
