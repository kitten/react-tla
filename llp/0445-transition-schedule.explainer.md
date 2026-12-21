# Transition frames, interruption and fair draining

**Type:** Explainer
**Status:** Active
**Systems:** Client transitions, Suspense, hook queues and external stores

## Intent and status

A notification sent inside `startTransition` can still schedule urgent
work. Check the requested classes, the pending indicator and the visible
boundary together. The public contract also includes the stronger publication check for a yielded reservation.
The progress result below assumes fair host service and separates
settlement from service.

## Behaviour

<a id="b1"></a>
### B1: Pair the dispatch classes with the pending and Suspense frames

For one request to a settled, visible primary, observe the root's pending
work immediately after dispatch, before flushing. Use the same original
`before` frame and dispatch classes for the suspended preview and the
completed frame. Project the visible view, the primary's state identity
and value (also while hidden) and the pending bit from the outer hook.
Here the boundary key stays fixed and there is no separate Action.

| Source | Classes at dispatch | Suspended preview | Completed publication |
| --- | --- | --- | --- |
| `transition` setter through `useTransition` | sync and transition | previous content with pending true | content, pending false |
| `urgent` discrete setter | sync | fallback, pending false | content, pending false |
| `store` changed snapshot notified through `startTransition` | sync | fallback, pending false | content, pending false |

`PendingFrame(before, after, source, outstanding, complete)` takes two
[Suspense transition frames](0044-suspense-transitions.explainer.md)
and the original set of class names. Supply `FALSE` at a suspended
preview and `TRUE` after ready content commits. The predicate calls
`TransitionsContract!Pending` for the one admitted hook participant
and `SuspenseTransitionsContract!Allows` for the same observation.
The caller checks the completed value against its own request.
In the finite schedule, `PendingLinked` requires the initial frame before
render, a preview at retry and value 1 at completion. Source and classes
remain fixed. Settlement remains available until taken and cannot be
reversed. A scheduled unresolved request admits a preview, and its retry
cannot publish while passive work remains. In this schedule both the
preview and the final publication leave one passive turn outstanding.
Only a separate turn that preserves the rest of the state can clear it.
In particular, settling the resource cannot flush the preview.
The public predicate does not infer which updates were dispatched from the frame.

[LLP 0021 B3](0021-transitions.explainer.md#b3) admits a caller's
two-argument fold, including a pure fold of ordered string updates into
a record. Apply the same changes to the current base each time. For
example, the two updates `"first"` and `"second"` overwrite a title
but leave the base's tag intact. Changing the base tag from 1 to 2
during the Action keeps the second title and shows tag 2. After
completion, applying the empty list gives the new base.

TLA tree/l0/transitions/TransitionScheduleCheck.tla#PendingLinked
TLA tree/l0/transitions/TransitionScheduleCheck.tla#PatchOrder

<a id="b2"></a>
### B2: A yielded deferred render must yield to an intervening sync request

For this replay, submissions before a service turn are available to that
turn. At one root, append 1 in a transition, yield during the render,
then append 2 synchronously before the first publication. After the
initial empty frame the first publication shows 2 and the second shows
12. The deferred reservation cannot publish while sync is pending.
Abort it, reserve sync, publish and then retry the deferred request.
Later replay of 2 after 1 respects submission order.

Use `UpdateQueueClassSelection!ReserveAny`, `Abort` and `Publish`.
Publish all pending sync requests together, with the boundary after
their IDs. Reserved classes must still have outstanding work.
`Resumable` checks the submission, reservation, interrupt and each
necessary service move through `Next`. The driver has to admit the same
step as the required action and advance to the next phase. Each request
must reach the ledger, reservation must change the held classes, and
publication must append a frame. Removing the interrupt alone used to leave
a passing three-state prefix. After arrival, abort cannot stand in for a
required publication. An adversarial caller can still abort repeatedly.

[LLP 0010 B9](0010-update-queue.explainer.md#b9) distinguishes this
extra work-loop premise from the original reservation refinement.
`replayWordTrace` rejects an instance or extension of
`UpdateQueueEnvironment` in the supplied replay module or a reachable
helper and rejects use of private `PublishReserved`. The notice
`permissiveReplayEnvironment` names the supported alternative. This
check identifies these specific unsafe routes. A custom caller still
owns the correspondence of the modeled submissions, yields and
publication boundaries to the trace.

TLA tree/l0/update-queue/InterruptSelection.tla#SyncFirst
TLA tree/l0/update-queue/InterruptSelection.tla#Resumable

<a id="b3"></a>
### B3: After settlement, fair turns drain this finite schedule

Use `Schedule == INSTANCE TransitionSchedule` with the public contracts
available on the module path. Conjoin `Schedule!FairDrain(vars, deliver,
publish, flush)` to the temporal specification. Supply the complete
variable tuple and actions for one queued notification, one enabled
render turn and one passive turn. Each continuously enabled action
must eventually take a non-stuttering step. Delivery schedules the
dirty store. An unsettled request can suspend once, with a passive
turn before its retry. Settlement stays true, enables any waiting retry
and admits a completed publication. That publication clears pending
work and leaves at most one more passive turn.

Check `Schedule!Progress(dirty, ready, pending, passive, drained)` as
a temporal property. A dirty notification eventually clears and an
outstanding passive turn eventually clears. If the request settles,
pending work eventually clears and the schedule reaches a drained
state. Count the initial queued notification and a suspended retry as
pending work, independently of the hook's displayed pending bit.
The model permits a permanently unresolved gate. It imposes no
fairness on settlement and no clock bound on delivery or publication.

TLA tree/l0/transitions/TransitionScheduleCheck.tla#AfterSettlement

## Sources

- `Source packages/react-reconciler/src/ReactFiberLane.js:44@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberLane.js:243@bd1b10d8245d`
  for the class masks and selection with work in progress.
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1974@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:2074@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberHooks.js:3224@bd1b10d8245d`
  for the store rerender, optimistic reducer and transition marking.
- [LLP 0046 B5](0046-lanes-scheduler-work-loop.explainer.md#b5)
  supplies the separate scheduler result for finite runnable work.
  Its expiry and fairness assumptions do not settle resources.

## Invariants

B1 and B2 are safety checks. B3 is a conditional progress check.
No result covers unrelated root work, repeated supersession,
unbounded writes, a permanently hidden tree or an infinite sequence
of yielded attempts.

## Model

`TransitionScheduleCheck` explores one of three dispatch sources,
settlement before or after notification or rendering, and passive
service before or after settlement. `InterruptSelection` explores
a deferred reservation followed by sync arrival, including abort,
re-reservation and both publications. Readiness and notification are
separate inputs. The production and development captures use the
mutation host and a controlled promise.

## Rulings

[R-368](#r-368) covers the dispatch and optimistic observations.
[R-369](#r-369) covers interrupt replay. [R-370](#r-370) limits progress.

## Verification and completion

Run `react-tla check --only TransitionScheduleCheck --only InterruptSelection`.
The initial unresolved hook request can settle immediately or render a
preview first. Settling after that preview leaves passive work outstanding.
Controls reject starting settled, removing settlement, suppressing previews, publishing
before passive service, dropping the preview's passive work on settlement,
skipping the final passive turn and completing with the stale value.
In a source checkout run `pnpm exec vitest run tree/l0/transitions/schedule.test.mjs test/contracts/update-queue-class-selection.test.mjs`.
In an installed consumer the release probe runs as
`NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l0/transitions/observe-schedule.mjs release production`.
Set both occurrences of `production` to `development` for that mode.

## R-368

INTENDED. On the pin and React 19.3.1 in both modes, a change sent
through the hook scheduled mask 258, retained content at value 0 and
showed pending. The urgent setter and the changed external store each
scheduled mask 2 and showed fallback. In the store case the queued
microtask invoked the listener inside `startTransition`. All three
ended on value 1 with passive observations 0 then 1. Each run also
confirmed both ordered string updates, rebasing and reversion on a
record. The replay rejects a dropped pending indicator, hidden primary,
misclassified store, missed final passive observation and stale tag.
An initial replay omitted the frame's action-pending field and failed
evaluation. This was a mistake in the projection. The fixture has
no Action state, so its complete frame supplies false for that field.

## R-369

MODEL-CORRECTION when crediting the class-selection refinement over-approximation as an interrupt
replay. The historical relation admits the wrong intermediate 1
instead of 2, even when another altered word is correctly rejected.
The stricter check accepts the original trace in both modes on the pin
and 19.3.1 and rejects the altered one. The internal refinement still
uses the original reservation semantics. `InterruptSelection` reaches
11 generated and 9 distinct states and rejects both the premature
commit and a blocked abort. This result is for the single-root,
two-append schedule in B2.

## R-370

INTENDED. `TransitionScheduleCheck` reaches 33 generated and 26 distinct
states. Eleven safety mutants fail B1. Ten violate `PendingLinked`,
and publishing the first optimistic patch instead of the last violates
`PatchOrder`. Four temporal mutants fail B3
when a delivered notification schedules no work, an already settled
retry stays disabled, passive servicing is unfair or microtask servicing
is unfair. An initial unassigned primed readiness expression was a
MODEL-CORRECTION. Settlement explicitly assigns true. A mocked drain that
finishes on both builds witnesses the bounded schedule. The progress
result depends on the fairness and finite-input premises of B3.
