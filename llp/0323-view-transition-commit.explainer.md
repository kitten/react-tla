# View-transition commit and gesture admission

**Type:** Explainer
**Status:** Active
**Systems:** React DOM transition commits and gesture entry at the pin

## Intent and status

The profile follows a single DOM boundary with a controlled
view-transition host. Presence is projected to nonempty text.
Gesture entry is exercised with a missing timeline and with a valid
scope that schedules no work. Scheduled gesture work uses
[LLP 0013](0013-root-schedule.explainer.md).

## Behaviour

### B1: Keep transition types in first-admission order

Within the checked transition scope, `Add` appends a type on its first
occurrence. `TypeOrder` compares the transported and collected lists.
For each allowed input, `Next` must permit a step that keeps an
existing type in place or appends a new type once.
In the fixture, the DOM host receives `forward, selected` after calls with
`forward, forward, selected`.

TLA tree/l3/view-transition/ViewTransitionCommit.tla#TypeOrder

### B2: Capture around the mutation

`PublishedCapture` requires a blank capture before mutation and in
the layout window of a sync commit. For transition layout it compares
the captured destination with the published screen and the captured
types with the collected sequence. The transition mutation must
be able to capture the current screen as the old value.
The replay independently samples before and
after the host's update callback and checks no capture on sync mount.

When a scope can start, each mode and destination is available. Every
open scope can seal independently of further type additions.

Every sealed ticket admits a step that publishes that ticket and opens
layout. Layout can then finish. The check establishes enabledness.
Eventual service requires a scheduling premise.

TLA tree/l3/view-transition/ViewTransitionCommit.tla#PublishedCapture
TLA tree/l3/view-transition/ViewTransitionCommit.tla#PublicationEnabled

### B3: Report enter and exit when the boundary changes presence

`Finish` produces enter on an empty-to-nonempty transition and exit
on a nonempty-to-empty transition. `CallbackPhase` forbids callbacks
before completion. At idle it requires the matching callback for
each direction of presence change and checks the published value.
The replay polls for both callbacks with the mock host; it covers an
unpaired boundary in the viewport with default transition classes.

TLA tree/l3/view-transition/ViewTransitionCommit.tla#CallbackPhase

### B4: Reject a missing gesture timeline and permit a no-work scope

`GestureAdmission` checks each timeline input through the driver, including
while a transition is active. With support, a missing timeline rejects and
a valid no-work scope returns a no-op. Without support either input reports
a missing entry. These calls preserve the transition and commit state.
The caller also checks the two supported outcomes in sequence. The live pin rejects null
before invoking the scope and invokes a valid no-work scope once.
Calling the returned cancellation callback leaves the capture count
unchanged at the observed boundary. React 19.3.1 lacks the gesture entry.

TLA tree/l3/view-transition/ViewTransitionCommit.tla#GestureAdmission

### B5: Admit a caller's transition word

The zero-budget caller sets up one enter transition with a repeated
type and calls both gesture cases. `CallerProgress` requires enabled
steps through position 8. `CallerOutcome` checks enter and the
deduplicated sequence at 7, rejection at 8 and no-op at 9, with the
published content retained in both gesture cases.

Check the type list after each addition. Adding the second type early
and repeating it would yield the right final list while missing the
repeated first type. The captured frame, callback and gesture verdicts
must match their individual steps.
The cursor advances once per call and stops at the last position.

The caller also records each type supplied before deduplication. Its
second addition must append another forward entry to that record, even
though the captured types stay the same. Neither subsequent gesture may
change the published frame, ticket or any other commit state.

TLA tree/l3/view-transition/ViewTransitionCommitCaller.tla#CallerProgress
TLA tree/l3/view-transition/ViewTransitionCommitCaller.tla#CallerOutcome

## Sources

- COMMENTED B1, `Source packages/react/src/ReactTransitionType.js:19@f732f2ad70f3`.
- COMMENTED B2, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:2181@f732f2ad70f3`.
- TESTED B3, `Test packages/react-dom/src/__tests__/ReactDOMViewTransition-test.js "fires onEnter when a ViewTransition mounts"`.
- COMMENTED B4, `Source packages/react/src/ReactStartTransition.js:120@f732f2ad70f3`.
- DERIVED B5 from the caller actions.

## Invariants

The capture and callback checks use the mutation and layout windows
of `RenderCommitContract`.

## Model

Both profiles can set up a transition, add an allowed type twice,
seal, mutate a nonempty destination and finish to enter. Either can
also drive a sync commit and the missing or supported gesture branch
selected by its support constant. The primary can follow enter with
a transition to empty content to exercise exit. The alternate has
one commit and only nonempty destination `alt`.

The specs admit stuttering without fairness. These properties constrain
a library observing the ordered type list and published destination in
the checked host. A library that relies on every callback, cancellation
of scheduled gestures or native animation progression needs a
correspondence for those observations. The host's synchronous update
and resolved promises give a replay fixture for one schedule.

## Rulings

[R-144](0323-view-transition-commit.explainer.md#r-144) records 417 primary states
(two commits, types `forward` and `selected`, contents empty or
`next`, gesture support on), 26 alternate states (one commit,
type `selected`, content `alt`, gesture support off) and ten caller
states. LLP 0013 and R-127 cover scheduled gesture work separately.
Native animation timing, nested capture and animation-driven gesture
commits have a separate [Chromium profile](0418-animated-host.explainer.md#b1).

## Verification and completion

Replay requires consecutive positions from zero through the complete
transition program, including the gesture action when available.

```sh
react-tla check --only ViewTransitionCommit --only ViewTransitionCommit.alt --only ViewTransitionCommitCaller
NODE_ENV=development node kit/replay/core-api.mjs view-transition main development mutation
```

The selectors include publication refusals and mutants for duplicate types, sync
capture, callback direction, missing support and caller faults. With
the [pinned build](0485-reading-evidence.guide.md#build-provenance), replay `main` and
`release`, `development` and `production` (matching `NODE_ENV`),
using the DOM `mutation` host. The replay drives two sync commits
(mount and clear), then enter and exit transitions. It drives the
actions with zero budget independently of the explorer's two-commit
cap. The adapter supplies computed style, deterministic rectangles and
resolved transition promises. The replay rejects a duplicate host type.

<!-- Ruling records -->

## R-144

correspondence, finite verification. VIEW TRANSITION CAPTURE AND GESTURE ENTRY. Everystate
exhausted 417 primary, 26 alternate and 10 zero-budget caller states.
The primary permits two commits, two types and two host contents with
gesture support. The alternate permits one commit with a different
host content and gesture support off. The named mutants were rejected.
A mock DOM host observes no capture on sync mount and two transitions
with old/new host content, type deduplication and enter/exit delivery
at the pin and release in both modes. A valid no-work gesture and
null rejection replay in both pinned modes. React 19.3.1 lacks the
gesture entry. A missing jsdom style adapter originally let the host
error path settle the update without the captured callbacks. The
fixture installs the window's computed-style implementation to
exercise the intended host path. The regular gesture-lane wait and
flush profile is still LLP 0013. Native/browser animation behavior,
nested capture, and gesture timelines with animation-driven commits
are outside these bounds.
