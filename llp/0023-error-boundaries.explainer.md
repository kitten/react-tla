# Error boundaries

**Type:** Explainer
**Status:** Active
**Systems:** Render errors, class error boundaries and root recovery

## Intent and status

Client rendering with ordinary thrown errors and class boundaries that
derive fallback state. The observations describe a settled render of one
failing subtree, or an entire root when no boundary handles it. A root
retry is not a boundary reset. [CommitErrors](0477-commit-errors.explainer.md)
shares the capture search and settled fault relation for commit-phase
errors. This render leaf excludes legacy catch-only boundaries, hydration,
hidden work, simultaneous independent faults, or a retry that suspends.
Unlike Suspense (LLP 0020),
the error replaces the failed subtree rather than hiding it for a wakeup.

Use the [recovery eligibility table](0477-commit-errors.explainer.md#recovery-eligibility)
for one synchronous commit or cleanup fault. The render retry rules do
not establish capture of an [event handler](0308-dom-event-dispatch.explainer.md#model)
or an async rejection.

## Behaviour

<a id="b1"></a>
### B1: The nearest boundary that can show a fallback handles the failure

Plain ancestors do not catch. If a boundary's fallback throws, an outer
boundary must handle the new error. A completed failure shows only the
handling boundary's fallback for this subtree and notifies that boundary.
Without a handler the affected root becomes empty and reports an uncaught
error. This contract covers the isolated single-failure episode and does
not specify how errors from independent subtrees are grouped.

TLA tree/l0/error-boundaries/ErrorBoundariesContract.tla#PublicFault

TLA tree/l0/error-boundaries/ErrorBoundaries.tla#FailureRefines

### B2: A successful second attempt does not show abandoned fallback

For the isolated ordinary update that throws once but succeeds when tried
again before anything is shown, the new view is the successful child view.
The root reports recovery, not a handled or uncaught failure. A library
may rely on the outcome once a successful recovery is observed, not on a
promise that every error will be retried or that retry succeeds.

TLA tree/l0/error-boundaries/ErrorBoundariesContract.tla#PublicRecovery

TLA tree/l0/error-boundaries/ErrorBoundaries.tla#RecoveryRefines

### B3: A latched fallback needs an explicit reset in this fixture

The sample boundary latches its error state. Fixing child input with
the same boundary identity does not clear that state. Replacing the
boundary by changing its key with healthy child input starts the child
from its initial value. Neither of these healthy updates reports a new
error. This is not a restriction on boundaries with their own reset logic.

TLA tree/l0/error-boundaries/ErrorBoundariesContract.tla#PublicReset

### B4: Capture walks outward from the throw site

The model uses nearest-first positions and reserves zero for the root.
Capture selects the first eligible class ancestor, letting it re-render
with the captured error. If its fallback render throws, search resumes
outside that boundary. A root capture prepares an empty tree.

TLA tree/l0/error-boundaries/ErrorBoundaries.tla#NearestCapture

TLA tree/l0/error-boundaries/ErrorBoundaries.tla#EscapeStartsOutside

### B5: Eligible root recovery discards the failed attempt

For the modeled single pending selection, an errored attempt that qualifies
for recovery starts a fresh synchronous pass before publishing a failed
tree. It does not reuse the capture target or search position. Neither
capture nor retry updates the published view or notifies the error
observer. If the second pass also errors, it supplies the result, without
a third pass in the same episode.

TLA tree/l0/error-boundaries/ErrorBoundaries.tla#RetryFromStart

TLA tree/l0/error-boundaries/ErrorBoundaries.tla#NoEarlyPublication

TLA tree/l0/error-boundaries/ErrorBoundaries.tla#RetryBeforePublication

TLA tree/l0/error-boundaries/ErrorBoundaries.tla#RetryOnlyOnce

<a id="b6"></a>
### B6: Upward error-boundary composition with RenderCommitContract and ReconcilerContract

`ErrorBoundariesReconcilerComposition.tla` composes `ErrorBoundariesContract`
upward with `RenderCommitContract` (L1) and `ReconcilerContract` (L2). Capture walks, throwing-fallback escapes, and the
optional single root retry run before publication without changing `screen`,
`visible`, `view`, or `report`. Fault commits, recovery commits, and latched
fallback resets refine `ErrorBoundariesContract!Allows`, `RenderCommitContract`,
and `ReconcilerContract`; replacing a failed subtree or resetting a latched
fallback with a fresh key retires the replaced lifetime token in
`ReconcilerContract!retired`, while same-key updates keep the fallback latched.

`BoundaryPublicationAgrees` binds the completed commit to the pre-cut ticket.
The render-commit screen and visible root frame use the same ticket id. The
root child descriptions project the committed boundary view, and the boundary
view and report agree with both the ticket and the observation row on that
step. Other steps preserve the boundary projection. The stale-report control
first commits a caught fault and then publishes a reset with a valid reset
row while leaving the caught report in `report`. The root frame and leaf row
still advance, but the joint publication property fails.

Checked profiles:
- `ErrorBoundariesReconcilerComposition.cfg` (`MaxDepth = 2`, `MaxEpisodes = 2`, `Values = {1}`): 10,801 generated, 6,589 distinct states.
- `ErrorBoundariesReconcilerComposition.alt.cfg` (`MaxDepth = 3`, `MaxEpisodes = 2`, `Values = {1, 2}`): 121,237 generated, 67,213 distinct states.

The model checks each fault input, the capture and retry steps, and
admission of the resulting failure or recovery. An idle fallback below
the episode limit can take either reset choice with each configured
value.

Every sealed ticket admits a step that publishes that ticket and opens
layout. Layout can then finish. An owed passive step can return to idle.
The check establishes enabledness. Eventual service requires a
scheduling premise.

TLA tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla#ErrorBoundaryContractAgrees
The fault must record the chosen path and retry policy. Both capture
steps must advance the search. A retry enters capture or recovery
according to its outcome. Recovery and reset must reach mutation
with the selected value and reset choice.

TLA tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla#PublicationEnabled
TLA tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla#BoundaryPublicationAgrees
TLA tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla#RetryBeforeFailureCommit
TLA tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla#NoEarlyPublicationBeforeCommit
TLA tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla#ReplacementRetiresFailedSubtree
TLA tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla#RefinesRenderCommitAndReconciler

## Sources

- `Source packages/react-reconciler/src/ReactFiberThrow.js:79@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberThrow.js:106@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberThrow.js:485@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberBeginWork.js:1738@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberLane.js:590@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1198@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1276@f732f2ad70f3`
- `Test ReactIncrementalErrorHandling-test.internal.js "retries one more time before handling error"`
- `Test ErrorBoundaryReconciliation-test.internal.js "getDerivedStateFromError can recover by rendering an element of the same type"`

## Invariants

The paired properties check capture, non-publication and retry, and that
completed failure or recovery agrees with the public relation. They do not
require future work to finish or assert an L1 invariant.

## Model

`ErrorBoundaries` is an isolated state machine. Its environment chooses
the ancestor path, whether recovery is available and whether the retry
also fails. It projects completed failure and recovery to the public
contract. `ErrorBoundariesContract` models settled observations, including
a caller replacing a latched boundary. An enclosing model can apply
`Allows(Event(kind, args))` as a pure relation or record a witness with
`Offer`. For a fault, supply the nearest-first ancestor path, published
child list and report. For recovery, supply the expected successful child
value, the list and the report. For reset, supply the key-change flag,
prior fallback, fresh initial value, resulting view and report. The
caller establishes the path, successful value and prior fallback.

The work profile uses exactly two ancestor positions with three roles per
position. It explores optional recovery and success or failure of the
single retry. Its failure and recovery checks compare completed observations
with the public relation. The key-reset rule is checked by the public
contract and host replay. The contract profiles sample path lengths zero
through two with values `{0, 1}`, and zero through four with
`{3, 7, 11}` (R-127).

## Rulings

No new ruling or exception. The recovery and routing cases are restricted
to the behaviors described above.

## Verification and completion

Named model mutants cover bad handler selection, fallback recapture,
stale retry state, premature publication, skipped and repeated retry,
wrong report routing and permissive public checks. Separate host replays
cover nearest capture and key reset, a throwing fallback, an uncaught
error followed by remount, and recovery without a visible fallback.
Replay checks each projected fault, recovery and reset with
`ENABLED Offer` at zero explorer depth and with an empty value alphabet.
Every leaf observation belongs to one fixture step. Reports and boundary
notifications follow publication. The pin additionally checks both reads
before the single commit, plus render-pass markers in development.
The React bundle mutant bypasses class capture. Both hosts and both
builds must reject it.
