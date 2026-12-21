# DOM event update priority and flush boundaries

**Type:** Explainer
**Status:** Active
**Systems:** React DOM, root lanes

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
Discrete and continuous wrappers set priority during dispatch and restore
the previous value on exit in the source. A default delivery uses explicit
ambient update priority when one is present and otherwise resolves from the
current native event or the default. `PriorityAdmission` compares the class
of every recorded request to its kind and ambient input. Each configured
pair must be able to append its request, consume one admission and leave
the corresponding class pending without selecting work. At the resulting
priority, `PriorityAdmission` also checks that each eligible checkpoint,
restore and deferred task remains available through the driver with
its own reason. The profile covers
ordinary requests. Render-phase updates, transition requests, wrapper exit
restoration and priority reentrancy are outside this predicate.

TLA tree/l3/dom/events/DOMEventPriority.tla#PriorityAdmission
TLA tree/l3/dom/events/DOMEventPriorityLibrary.tla#IsolatedRequest

<a id="b2"></a>
### B2: Separate event admission from flushing

A synchronous checkpoint can service synchronous work. Controlled
state restoration can request a synchronous flush at event-batch exit.
Both leave deferred classes pending for later scheduler work. Pending
synchronous work takes precedence when choosing a class for this single root.
`FlushBoundary` checks steps that extend the flush history. A task removes
one deferred class and requires sync to be absent before the step. A
restoration or checkpoint step removes one sync class. The three flush
reasons are separate modeled opportunities. `FlushBoundary` requires exactly
one new history entry and selection of the class removed from pending.
A real restoration flush also requires a pending controlled-state restore at the outermost batch exit.

TLA tree/l3/dom/events/DOMEventPriority.tla#FlushBoundary

<a id="b3"></a>
### B3: Exercise admission with a caller-supplied word

A fixed caller runs `mousemove`, `click`, a checkpoint and a continuous
task with zero explorer budget. `CallerCanAdvance` checks enabledness
at every unfinished position in that word. Each step must advance the
position with the expected pending work or service record.

Every successor must match the input or flush for its position. A
second branch that advances the cursor without serving the continuous
task fails even when the correct flush remains enabled.

TLA tree/l3/dom/events/DOMEventPriorityCaller.tla#CallerCanAdvance

## Boundary contract

Dispatch provides an ordinary request class. LaneSelection owns the
pending and selected lanes. The event environment supplies a reason
for each flush opportunity. The caller can observe committed work
separately from a queued request.

## Sources

See the [DOM event source index](../conformance/dom-event-source-index.md)
for ReactDOMEventListener, ReactDOMUpdatePriority, ReactDOMUpdateBatching
and the root scheduler.

## Invariants

Synchronous boundaries select the synchronous lane, and the task
profile preserves pending synchronous work precedence.

## Model

For `dom-event-priority`, declare `isolatedDOMRequest`. Use `Classify`
and `UpdateClass` for one ordinary request on one root with ambient
`"none"`. Supply click, input, mousemove or image load. The expected
classes are sync, sync, continuous and default respectively.
`DOMEventPriorityLibrary.cfg` checks each choice. Supplying ambient
sync for load fails `IsolatedRequest`. The pin exposes lanes and the
release exposes commit timing. The wider explorer (three or two
admissions) gives no runtime guarantee for ambient overlap, scroll,
keydown, pointermove, flushing or service.

`Admit` uses `UpdateClass` and `LaneSelection!Request` to union the class
into the pending set. `Flush` supplies a singleton selection with empty
entanglement to `LaneSelection!Select`. That action requires the class to
be pending, excludes deferred selection when sync is pending, and removes
the selected class. The model therefore coalesces requests of the same
class and observes class selection and removal. React's update queues, actual
render completion, event-loop scheduling, and cross-root behavior remain
outside this abstraction.

## Rulings

[R-118](0309-dom-event-priority.explainer.md#r-118) records the checked profiles.

## Verification and completion

The four priority replays cover exactly one click, one mouse move,
one image load and one changed input. Equal priority or timing does
not make two instances of the same kind cover another kind.
Count each case only after checking the complete everystate trace
for that input. Capturing a case without replaying it gives no coverage.

The admission record names the requested event and its ambient priority.
Verify that the flush record uses the observed commit boundary. A sync
selection alone cannot distinguish the microtask checkpoint from a
controlled restoration. On release the class is a model prediction from
the event kind. Only the pinned replay compares it with a measured lane.

Each accepted path must contain both admission and the flush decision,
with consecutive cursor positions from zero through two.

Run `react-tla check --only DOMEventPriority --only DOMEventPriority.alt --only DOMEventPriorityCaller`.
The primary has a budget of three admissions and kinds `click`, `mousemove`
and `load`. The alternate has two admissions and kinds `input`, `scroll` and
`load`. Both use ambient `none`, `sync` and `continuous`, with deferred
classes `continuous` and `default`. A load with and without an ambient
priority reaches both fallback cases. A continuous request followed by
a discrete request reaches mixed pending work in either profile. Choose
`Checkpoint` or `ControlledExit` to service sync and leave the deferred
selection available. The same two admitted requests reach the caller's
flush steps when the first two positions use `Admit` directly. Stuttering
is allowed without fairness. The checks establish safety and explicit-step
availability, with eventual service left to a scheduler premise.

The source replay `pnpm exec node tree/l3/dom/events/priority-conformance.mjs`
uses the pinned React DOM build. The fixture isolates click,
mousemove, image load and changed controlled input, and compares each request's
first visible commit boundary with a two-step model run. An in-memory lane
probe provides a class observation in the pinned bundles. Release replay
compares only the public DOM timing. The immediately visible input commit
exercises the restoration boundary; a forced early continuous flush is
rejected. Ambient overrides, overlapping work, and lane selection across
roots are outside these runtime observations.

<!-- Ruling records -->

## R-118

FINITE DOM EVENT ADMISSION AND FLUSHING. Everystate
0.4.13 exhausted 12,609 primary, 535 alternate and five fixed caller
states for LLP 0309. The primary checks up to three admitted requests,
the alternate two, with the configured event kinds and ambient
priority choices. The caller checks two requests with zero explorer
budget. It checks both availability and every enabled successor for the
mousemove and click admissions, sync checkpoint and continuous task
flush. The checks rejected six primary, three alternate and four caller
mutants. The scheduler opportunities
are explicit inputs. The bound is for one symbolic root and does not
establish a cutoff for concurrent work across arbitrary roots.

Pinned dev and prod replay ordinary click, mousemove, image load and
controlled input callbacks with observed update lanes and commit
boundaries. Release dev and prod replay public commit boundaries.
The early continuous flush control is rejected in all four builds.
An initial load fixture on an input element did not dispatch: the pin
attaches that direct listener on image elements, and the fixture now
uses an image.
