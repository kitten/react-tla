# View-transition commit and gesture admission

**Type:** Explainer
**Status:** Active
**Systems:** React DOM transition commits and gesture entry at the pin

## Intent and status

This slice checks a single DOM boundary from an empty container and
back, against a controlled view-transition host. The gesture entry
checks a missing timeline and a scope that schedules no work.
Scheduled gesture work and lane selection use the existing LLP 0013.

## Behaviour

### B1: Keep transition types in first-admission order

Within the checked transition scope a repeated type name does not
create another entry. The host sees the admitted types in order.

TLA tree/l3/view-transition/ViewTransitionCommit.tla#TypeOrder

### B2: Capture around the mutation

The checked transition commit passes its mutation to the host
view-transition update. The old content is visible before that
update, and the destination content is visible after it. The
sync mount in the fixture does not invoke the host transition.

TLA tree/l3/view-transition/ViewTransitionCommit.tla#PublishedCapture

### B3: Report enter and exit when the boundary changes presence

Mounting the boundary in the checked transition reports enter.
Removing it reports exit. The simulated host completes capture
before delivering the callbacks.

TLA tree/l3/view-transition/ViewTransitionCommit.tla#CallbackPhase

### B4: Reject a missing gesture timeline and permit a no-work scope

When the gesture entry is exported, it rejects a null timeline.
A valid no-work scope runs once and returns a cancellation callback
that produces no host capture. The graded release lacks that API.

TLA tree/l3/view-transition/ViewTransitionCommit.tla#GestureAdmission

### B5: Admit a caller's transition word

An explicit caller supplies one view-transition entry and both
gesture admission cases with zero explorer budget.

TLA tree/l3/view-transition/ViewTransitionCommitCaller.tla#CallerProgress
TLA tree/l3/view-transition/ViewTransitionCommitCaller.tla#CallerOutcome

## Sources

- COMMENTED B1, `Source packages/react/src/ReactTransitionType.js:19@f732f2ad70f3`.
- COMMENTED B2, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:2181@f732f2ad70f3`.
- TESTED B3, `Test packages/react-dom/src/__tests__/ReactDOMViewTransition-test.js "fires onEnter when a ViewTransition mounts"`.
- COMMENTED B4, `Source packages/react/src/ReactStartTransition.js:120@f732f2ad70f3`.
- DERIVED B5 from the caller actions.

## Invariants

The capture uses the existing render/commit publication windows.

## Model

`ViewTransitionCommit` uses `RenderCommitContract` at mutation
and layout. The runtime drives the DOM public entry and captures
its calls to a deterministic view-transition host.

## Rulings

R-144 records the finite profiles. LLP 0013 and R-127 describe
the separately checked scheduled gesture work. CSS animation
timing and multi-boundary captures remain outside these profiles.

## Verification and completion

Check the main, alternate and zero-budget caller models and the
mutants. Replay the three public DOM modes in the fixture on the pin
and release in development and production. The replay rejects a
duplicate type at the host boundary.
