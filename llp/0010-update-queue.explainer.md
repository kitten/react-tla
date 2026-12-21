# Hook state updates

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, useState

## Intent and status

Model one already-mounted hook setting state with pure updaters. Verify the
result seen by the host during interruption and rebase, and expose a
public contract that a library can compose with its own state machine.

## Behaviour

<a id="b1"></a>
### B1: Replay in submission order

A render moves pending requests into the current base queue before
processing them, so discarding the attempt leaves them available. It
captures the base state before the first skipped update, retains skipped
updates with their priority, and retains subsequent applied updates as
always eligible. The next render starts from that base state and visits
the retained updates in submission order. An exception is a render whose
every update is an included identity that does not change the state. For
`useState` at the refreshed pin those updates leave the current base
queue during that render, so discarding the attempt does not restore
them. They are acknowledged before a later commit. A commit records a
render-phase adjustment in the request history only when the base queue is empty and
every earlier request is already acknowledged or included in that commit.
After a finished identity leaves the queue empty, a render-phase
adjustment that is absent from the submission history can remain on
the screen. The history still folds to the base. Folding those
adjustments after the history produces the screen.

A state setter may cache an updater result when there is no scheduled
work on the component or its alternate. A prop-driven attempt can be open
during this calculation. The setter uses the most recently calculated hook
state, which can contain an adjustment from that attempt or from an earlier
eager result already read by that attempt. Earlier eager identities can
move into the base queue without preventing another eager evaluation.
Skipping an earlier request marks it as work awaiting completion. An eager
identity update can remain pending without scheduling its own render. An
included update with a cached result uses that value.

A conditional same-component adjustment applies during its attempt. It
becomes part of the base state when the attempt commits with every earlier
request included. An adjustment from an abandoned attempt can still reach
the host if a later setter uses the state calculated by that attempt.
See [R-003](0010-update-queue.explainer.md#r-003) and [R-007](0010-update-queue.explainer.md#r-007).

TLA tree/l0/update-queue/UpdateQueue.tla#screenMatchesReference

<a id="b2"></a>
### B2: Preserve accepted requests

Every submitted event or transition update stays available until included
and contributes at most once to any published result. A finished identity
no-op counts as included when the render applies it, including when that
render is discarded. After draining, the
value includes those requests in submission order. It includes adjustments
retained by publication or carried in by a later request as described in
B1. An adjustment published while an earlier request is deferred can
disappear when that request is processed. See
[R-002](0010-update-queue.explainer.md#r-002) and
[R-003](0010-update-queue.explainer.md#r-003).

For a reducer action that leaves only some states unchanged, keep the
action's own kind on every submission. For example, use `"decrement"`
and let `Apply` return zero at zero and subtract one above zero.
[B3](#b3) replays the request in submission order, so the value at
replay can differ from the value at submission. If the decrement leaves
its input unchanged in B3's fold, omitting that step from the fold gives
the same drained value.

Reserve `"identity"` for an updater that returns its input for every
state, as in the
[B8 reducers](../tree/l0/update-queue/UpdateQueueApplyIndependence.tla).

OBSERVED on pin `bd1b10d8245d` and React 19.3.1, development and
production, mutation host, one hook, up to three requests. With no work
pending, removing the last character of `""` returned an `Object.is`-equal
value. Neither hook published a frame. `useState` skipped rendering
through the eager path in `dispatchSetState`
(`enqueueConcurrentHookUpdateAndEagerlyBailout`). `useReducer` rendered
the component. `dispatchReducerAction` has no eager path.
A transition append followed by a sync remove-last also drained at `""`
with no post-mount frame.
The removal did nothing at submission but removed the append on replay.
In the observed words without render adjustments the drained value always
matched the submission-order fold with each action's own kind.

In an every-frame replay over `UpdateQueueEnvironment`, matching each
`Publish` to a frame blocked the append/remove word at `drained`.
Allow a `Publish` or `Drain` with `value' = value` that consumes requests
without advancing the trace cursor ([B4](#b4)). With this step and
clamped removal, replay accepted all observed append, remove-last and
identity words without adjustments and rejected all eight altered
release production words. The drained projection could consume the
requests at drain itself. Neither replay needed `AcknowledgeNoops`.

The [B8 check](../tree/l0/update-queue/UpdateQueueApplyIndependence.tla)
retires no-ops by `kind = "identity"`. The pin tests value equality for
`basicStateReducer`. No check failed on this distinction. Queue fixtures
use only `append`, `identity` and `value`. Back an every-frame claim with
[real trace replay](0483-library-verification.guide.md#check-your-own-library-model).

[`AcknowledgeNoops(ids)`](../public/contracts/UpdateQueueContract.tla)
requires `call.kind = "identity"` for each ID. It cannot take a decrement
ID even when the count stays at zero. Under
[LLP 0483 Rule 5](0483-library-verification.guide.md#check-your-own-library-model),
declare `noFinishedIdentityNoops` only to say that this model submits
no identity updater. Do not justify that premise by a clamped decrement.
If identities can finish before publication as in [B1](#b1), include
`AcknowledgeNoops`. The separate obligation to record calculations
still follows [B6](#b6).

TLA tree/l0/update-queue/UpdateQueue.tla#screenMatchesReference
TLA tree/l0/update-queue/UpdateQueue.tla#requestsRemainAvailable
TLA tree/l0/update-queue/UpdateQueue.tla#convergesToInsertionOrder
TLA tree/l0/update-queue/UpdateQueue.tla#finishedNoopsStayDone
TLA tree/l0/update-queue/UpdateQueueThreeClass.tla#ThreeClassUpdates

<a id="b3"></a>
### B3: Publish the ordered result of included requests

A publication considers the requests whose IDs precede the supplied
boundary. Within that prefix it selects requests in the included classes
and replays every acknowledged request. The boundary must cover every
acknowledged ID, including finished identities acknowledged by
`AcknowledgeNoops` before publication. New requests beyond the boundary
and unacknowledged requests in skipped classes remain available.
The publication folds these requests in submission order. A setter can
carry earlier adjustments from a previously calculated value, including a
value that never appeared on the host. Apply those adjustments before the
request, omitting any adjustment already included in the result. Apply any
new same-component adjustments from the current attempt last. Adjustments
made during that attempt become durable when it includes all available
requests. The supplied adjustments must have IDs at or above the
boundary and fit in increasing ID order between the prefix and the
remaining requests.

TLA tree/l0/update-queue/UpdateQueueRefinement.tla#RefinesPublicContract

<a id="b4"></a>
### B4: Match real build traces

The kit owns the input sequence and checks the host publications
and drain observations. Main also constrains the model with the observed
queue contents, eager values, base state, and render and commit priorities.
Each captured queue entry contains the call ID, lane, eager flag and
state. The state is a string of fixture digits when eager and null
otherwise. Check these fields before converting labels or caching results.
A commit without a host publication must preserve the host value. It can
still consume requests when the component rendered. A yield marker records
the end of a scheduler window, which can follow a silent commit.

Main assigns each observed deferred class its own abstract label. It
uses the effective classes read by the hook, which can contain additional
entangled classes beyond the root entry mask. The hook must include
each root entry lane. Every nonzero lane of a queued request must agree
with its submitted priority and stay fixed across attempts. A zero lane
on a rebased copy does not replace the original priority. Check the
numeric range before reducing any mask to 32 bits. A matching attempt must
preserve the prepared adjustment identities found in the calculated state
after reading queued requests. A later deferred
request can stay excluded when an earlier deferred class publishes.
DevTools reports root lane sets after commit and the development build
emits scheduling-profiler markers. The fixed main fixtures record queue
renders, commits, DevTools roots and profiler commits. The driver drains
the initial container update before submitting work. On both builds the
initial run marker must precede the empty publication and its drain.
Replay checks this window before projecting the mounted hook. On main this mount
runs once on DefaultLane (32), without a queue update render, and leaves
no pending, suspended or pinged lanes. Count discarded renders separately and include
commits without publications. From mount onward each commit matches its
render lanes. Each root entry within a scheduler window can read the
fixture's one queue hook at most once and only before commit. A yield
ends that entry. A resumed render reenters the root and can finish with
the previous hook result. A drain cannot leave an entry open.
The pinned production reconciler has no `injectProfilingHooks` entry.
Reject any `react:profile` event on that build, including on cache hits.
In development a commit-started profiler marker with the render
lanes immediately precedes the commit. The DevTools root observation
follows the commit and any publication before the next render, commit,
yield or drain. In these nonsuspending queue fixtures
`markRootFinished` clears suspended and pinged lanes at each commit
(ReactFiberLane.js:910–914). After mount the pending mask may contain
only sync and transition work. Check each DevTools observation before
reusing a normalized result. The most recent root must have no pending
lanes at each drain, including a flush inside a generated word.
Release rows have no private counts.
On the release the matcher searches
over hidden attempts and priorities within the scheduler windows opened by
the driver, using the host publications and the fixture's inputs. Call IDs
follow setter invocation order, even when a fixture label appears in
multiple calls. Fixture labels identify the displayed effects on the host.
Replay uses the number of observed setter calls to bound the hook
actions and public submissions. [R-406](#r-406) explains the
positive lower limit on the trace config. The trace checker validates the schema and requires one
behavior to consume the trace in full. Before reusing a checked projection,
require each raw event to name a registered record with exactly its own
fields. A protocol queue request has kind `append`, `identity` or `value`.
Reject unrecognized kinds before applying the model's default append
branch. The numeric trace literals in this queue module range from zero
through 2,147,483,647. Strings must be representable by the same TLA+
writer as a fresh check. Splitting the batch keeps the original sequence
offset and consecutive event numbers. Reaching the endpoint violates
`NeverAccepted` and counts as acceptance. The checker verifies the path
starts at zero and reaches the requested goal one row at a time, allowing
hidden work to keep the cursor unchanged. A diagnostic prefix search uses
its own goal. Generated checks compare the structured witness to the
normalized input length before caching a verdict. In both builds a
witness that stops before the last drain is a checker error even when
all publication values match. The committed fixture grader
also compares the observed publication sequence to the fixture's
expected sequence.

TLA tree/l0/update-queue/TraceUpdateQueue.tla#WellTyped
TLA tree/l0/update-queue/TraceUpdateQueue.tla#NeverAccepted

<a id="b5"></a>
### B5: Exhaustively replay bounded sequences

Prose-only for model-property pairing. In strict mode the kit runs
every word of length zero through four in deterministic breadth-first
order. The alphabet has fifteen operations. These are urgent append,
two deferred append groups, urgent and deferred identity, urgent and
deferred value replacement, deferred adjustment, urgent adjustment,
urgent adjustment guarded by absence of the most recent deferred update's
label, repeated adjustment, yield, restart, commit, and flush. A repeated
adjustment drains and then schedules the most recent adjustment label in
a deferred attempt. Switching transition groups advances the host
microtask boundary. Restart submits a sync prop refresh. Restart and an
urgent request after yield can both discard an open attempt. Commit runs
until the next paint, and flush drains all work. Yield and commit can be
idle. Each case gets a fresh root and a final drain.

Observable generator state pairs every word that can allocate a deferred class with all ten
positions of React's transition counter. The adapter seeks the requested
position through real transitions on a separate root. Warm-up observations
are excluded from the fixture trace. The position is independent of batch
order and equivalent to replaying the word alone at that position. Other
words cannot reach the transition allocator because their operations
never enter a transition and their fixture starts with no deferred work.
The position-9 wrap-around changes the publications of
`flush adjust yield transition-a`; regression tests exercise that replay
and the position independence of urgent-only words.

The TLA trace matcher compares all publications, including intermediate
ones. Repeated equivalent projections share a model-check result after
schema validation. Black-box matching names the first deferred request's
class canonically and can join consecutive scheduler windows when no
observation separates them. Fixture labels are normalized by equality, including
repeated labels. For each word and position, the release must publish the
same sequence as pinned main in the same build mode and host mode, or
the difference must have a ruling. The gate minimizes failures by
deleting operations at the same position and replays the witnesses on all
four builds and both hosts. An exception must cite its ruling and specify
the configuration, minimized word, and position. Unclassified differences
and unused exceptions fail the gate.

The full per-change matrix covers 54,241 words and 475,981 word-position
runs per configuration. Across that matrix each main configuration
recorded 1,259,416 calculations and each release configuration recorded
468,135. Check those totals when validating the four-operation reports,
including during refresh. A deeper exploration includes the same prefix
and additional calculations. If every minimized witness already has
the maximum length, no longer failing word can have shrunk into it, so
the mismatch and witness counts must agree. Every committed fixture is reachable up to label
renaming except `five-append-requests`, which requires five setter
operations. Reports store the bound, seed and counts. Timing is printed
to stdout and raw generated traces stay temporary.

N=4 is a cost choice. In the original ten-symbol sweep the distinct
projections per length were 1, 8, 64, 534, and 4,543. The N=5 main
production sweep of that alphabet checked 111,111 words
with zero mismatches. The committed reports cover the four-operation per-change gate.
The scheduled gate selects five operations and uses the same
publication comparator. That exploratory run can fail on differences
outside the four-operation allow-list. R-407 and R-423 describe the initial
samples. The [completed sweep](#complete-five-operation-comparison)
below covers the entire current alphabet at this bound.
The contract takes work selection as an input. It does not prescribe
identical intermediate scheduling across builds.

<a id="b6"></a>
### B6: Record calculations before submission

Calculation evidence gives the contract ownership of `calculations`, the set of recorded
sequences of adjustments with effects still outstanding. Call
`Calculate(adjustments)` when a value is calculated, including one that
never publishes and one calculated using adjustments inherited from an
earlier result. An empty sequence contributes no candidate. A later
calculation or discard preserves earlier candidates. When publication
acknowledges adjustments as durable, remove them from the recorded
sequences and drop empty sequences.

`Submit(request, requestClass, prepared)` requires `prepared` to equal
`calculations`. A request can use one recorded sequence or proceed
without an adjustment. Supplying only a subset of the recorded candidates
is disabled even when the library wants to reason about the branch that
uses none. The standalone library check records two candidates, enables
submission with both, and rejects either singleton and the empty set.
With the full inventory it also checks that the bounded wrapper accepts
its endpoint and excludes the next ID, which the imported action allows.

The leaf and trace refinement both use `Calculate` for calculated values.
The trace checks hook calculations and adjustments at their corresponding
steps. The generator replays those steps and reports how many calculations
were directly observed. Black-box replay can also make unobserved
calculations as part of an admissible explanation.

Erasing the calculation record produces the earlier contract behavior.
Calculation steps stutter on the earlier variables, submission uses one
of the choices previously allowed for its `prepared` input, and
publication has the earlier effect on requests, acknowledgements and
value.

TLA tree/l0/update-queue/UpdateQueueRefinement.tla#RefinesPublicContract
TLA tree/l0/update-queue/UpdateQueueLibrary.tla#CompleteCalculationsRequired

<a id="b7"></a>
### B7: Standard React scheduling environment for UpdateQueueContract

`UpdateQueueEnvironment.tla` packages a reusable React scheduling
environment over `UpdateQueueContract` so library models do not have to
hand-roll React's urgent and deferred request classes. Urgent requests
share the single `Sync` class; deferred requests use a non-empty
caller-supplied set `DeferredClasses` disjoint from `Sync` (R-008).
`Publish` requires a non-empty subset of `Classes = {Sync} \cup DeferredClasses`,
allowing sync-only publications to overtake unacknowledged deferred work,
and `Drain` publishes all classes. `Quiescent` holds when every submitted
request is acknowledged. The module uses only `UpdateQueueContract`'s
admitted public relations and passes `checkPublicBoundary`.

`PublishAny(boundary, adjustments)` offers `Publish` for every non-empty
subset of `Classes` at the supplied boundary and adjustments. This
over-approximates React (class-selection refinement). For example, it admits a deferred-only
publication ahead of pending Sync work even when lane order would
select Sync first.

For each `UpdateQueueEnvironment` alias, the boundary audit requires
`callerChosenClassSets` when it finds `Publish` without `PublishAny`
(publication audit). The claim then covers
only the publication class sets the caller offers. Publishing all classes
together can make every frame look like a prefix of the submissions even
though publishing the second request's class alone breaks that property.
`Drain` without either operator requires `drainedProjectionOnly` and the
drained projection.

`UpdateQueueEnvironmentCheck.tla` checks that urgent requests share
`Sync`, deferred requests stay within `DeferredClasses`, and quiescent
values fold every request in submission order. Checked profiles:

- `UpdateQueueEnvironmentCheck.cfg` (`MaxCalls = 3`,
  `DeferredClasses = {"deferred-1"}`): 335 generated states, 79 distinct
  states.
- `UpdateQueueEnvironmentCheck.alt.cfg` (`MaxCalls = 3`,
  `DeferredClasses = {"deferred-1", "deferred-2"}`): 2,284 generated
  states, 276 distinct states.

`UpdateQueuePublishAnyCheck` uses the same bounds and transitions.
`CoversEveryPublication` checks that `PublishAny(nextId, <<>>)` admits
each step generated by the explicit `PublishStep` choices. A deferred
request followed by an urgent one distinguishes Sync alone from all
classes together, catching the mutant that allows only the latter.
`UpdateQueuePublishAnyCheck.cfg` checks 335 generated states, 79 distinct.
`UpdateQueuePublishAnyCheck.alt.cfg` checks 2,284 generated states, 276 distinct.

As a negative control, a consumer invariant asserting that once a request
is published first it remains first (`SyncFirstStaysFirst`) passes under
a sync-only wrapper of `UpdateQueueContract` but fails with a multi-state
counterexample under `UpdateQueueEnvironment` (when a deferred request is
overtaken by a later urgent `Sync` publication and then replayed ahead of
it on drain). Consumer checks pair pristine, property-fault, and
multi-state witness runs through `consumerVerdict`.

TLA tree/l0/update-queue/UpdateQueueEnvironmentCheck.tla#UrgentSharesSync
TLA tree/l0/update-queue/UpdateQueueEnvironmentCheck.tla#QuiescentMatchesSubmissionOrder
TLA tree/l0/update-queue/UpdateQueuePublishAnyCheck.tla#CoversEveryPublication

<a id="b8"></a>
### B8: Apply independence on the update-queue algorithm

`UpdateQueueApplyIndependence.tla` checks that React's update-queue
algorithm (enqueue, skip-and-rebase, `"none"` lane cloning, `baseState`
capture, eager caching with the queued-work guard, identity no-op
retirement, discard, and commit; without render-phase adjustments,
`calculations = {}`) refines `UpdateQueueContract` for arbitrary
`InitialValue` and `Apply(_, _)` rather than only for the append-only ID
list used in `UpdateQueue.tla`, and without a lockstep of two contract
instances.

Two non-commutative, non-injective reducers are checked exhaustively:

- `UpdateQueueApplyIndependence.cfg` (`InitialValue = 0`,
  `Apply <- ApplyMod5`, `MaxCalls = 3`,
  `Classes = {"sync", "deferred-1"}`): 278,797 generated states, 90,979
  distinct states.
- `UpdateQueueApplyIndependence.alt.cfg` (`InitialValue <- InitialPair`,
  `Apply <- ApplyPairMod3`, `MaxCalls = 2`,
  `Classes = {"sync", "deferred-1", "deferred-2"}`): 147,032 generated
  states, 28,848 distinct states.

In both profiles every committed screen equals `Public!Result` over the
published requests, every quiescent screen equals `Public!Result` over
the submission history, and every step refines `UpdateQueueContract`
parameterized by the same `InitialValue` and `Apply`.

TLA tree/l0/update-queue/UpdateQueueApplyIndependence.tla#ScreenMatchesApplyFold
TLA tree/l0/update-queue/UpdateQueueApplyIndependence.tla#RefinesContractWithApply

<a id="b9"></a>
### B9: Consumer class-selection relation and preemption boundary

`UpdateQueueClassSelection.tla` defines a stateful consumer class-selection
relation over `UpdateQueueContract` with an explicit `reserved` class set
(`Reserve`, `Abort`, `Publish`) and two entanglement premises owned by the
relation itself (leaving `LaneSelection.tla` and `ConcurrentUpdates.tla`
unchanged):

- **P1 (live deferred entanglement):** `entangled` is a subset of
  `(pending \cap DeferredClasses) \ rootChoice`.
- **P2 (sync never entangles deferred):** `rootChoice = {Sync}` implies
  `entangled = {}`.

`ReserveAny` offers every pair of class subsets for `rootChoice` and
`entangled` that `Reserve` admits. With no active reservation,
`AdmissibleSelection` picks Sync when pending, otherwise one pending
deferred class with any additional classes allowed by P1 and P2.

For each `UpdateQueueClassSelection` alias, the boundary audit requires
`callerChosenReservation` when it finds `Reserve` without `ReserveAny`
(publication audit). The claim then covers
only the caller's root and entanglement choices. For two pending requests
in different deferred classes, reserving in submission order hides the
frame that publishes the second request alone.

`LaneSelection.tla` and `ConcurrentUpdates.tla` disagree on entanglement:
`LaneSelection!Select` admits any `entangled \subseteq Deferred` even when
`rootChoice = {Sync}` or when an entangled class is not pending, whereas
`ConcurrentUpdates!Prepare` restricts `extra \subseteq pending \ {lane}`
and `lane = Sync => extra = {}`. `UpdateQueueClassSelection` adopts P1 and
P2 as its own premises and passes `checkPublicBoundary`.

A stateless publication-time class-selection rule cannot both refine
`ConcurrentUpdates` and reject deferred-over-sync tampered frames. In
`ConcurrentUpdates`, classes are chosen at `Prepare` (attempt start) and
consumed at `Commit` (`PublishReserved`), while a `Sync` dispatch may arrive in
between without forcing `Discard`. `ConcurrentUpdatesClassSelectionRefinement.tla`
checks at its bounds that `ConcurrentUpdates` refines the reservation-only
relation under `Reserved == IF Idle THEN {} ELSE selected`. The historical
publication action remains private as `PublishReserved`.

Replay update-queue traces through `UpdateQueueClassSelection`. Its
`Reserve(rootChoice, entangled)` restricts the choice that
`UpdateQueueEnvironment!Publish` leaves open to any non-empty class
subset. Public `Publish` also checks outstanding sync work at publication.
[LLP 0445 B2](0445-transition-schedule.explainer.md#b2) supplies the
extra work-loop premise for replay. Abort an interrupted reservation
and let `ReserveAny` reselect before publishing.

On the repository's update-queue fixtures (`tree/l0/update-queue/fixtures.json`):

- On `rebase` (`1 sync, 2 deferred-1, 3 sync, 4 deferred-1`, expected
  `["", "13", "1234"]`), `UpdateQueueClassSelection` accepts `["", "13", "1234"]`
  and rejects both the deferred-before-sync tampered frame `["", "24", "1234"]`
  and the sync-entangles-deferred tampered frame `["", "1234"]`.
- **Recorded negative result (class-selection refinement):** on `interrupt` (`1 deferred-1, yield,
  2 sync, drain`, expected `["", "2", "12"]`), the tampered frame
  `["", "1", "12"]` (committing the reserved deferred attempt after `2 sync`
  arrives) is admitted by the internal `PublishReserved` step. Adding a
  publication-time preemption premise (`Sync \in OutstandingClasses =>
  Sync \in reserved`) rejects `["", "1", "12"]`, but `ConcurrentUpdates`
  violates that premise (caught as a mutant in 1,542 generated / 487 distinct
  states on `ConcurrentUpdatesClassSelectionRefinement.alt.cfg`). No sound
  class-selection premise discharged by `ConcurrentUpdates` alone rejects
  the `interrupt` tampered frame. Public `Publish` rejects it under consumer observation.

Module-set comparison with composition coverage:
The class-selection refinement class-selection composition spans `UpdateQueueContract`, `UpdateQueueEnvironment`,
`UpdateQueueClassSelection`, `LaneSelection`, `ClassInclusion`, and L1
`ConcurrentUpdates` (`RenderPhaseContract`, `FiberLanesBoundary`,
`HookPendingBoundary`, `ConcurrentUpdatesContract`). Composition coverage connects
`RootScheduleContract` / `RootSchedule` / `ScheduleBoundary` /
`SchedulerContract` with `LanesSchedulerWorkLoop` (`StarvationBoundary`,
`StarvationContract`) and `Reconciler` (`ReconcilerContract`,
`RootWorkBoundary`, `RootTreeBoundary`). They share `LaneSelection` and
`ConcurrentUpdatesContract`, while host turns, scheduler callbacks, and
in-flight sync preemption belong to the `RootSchedule` / work-loop boundary
in composition coverage rather than to the class-selection refinement class-selection composition.

Checked profiles:

- `UpdateQueueClassSelectionCheck.cfg` (`MaxCalls = 2`,
  `DeferredClasses = {"deferred-1"}`): 49 generated states, 30 distinct states.
- `UpdateQueueClassSelectionCheck.alt.cfg` (`MaxCalls = 3`,
  `DeferredClasses = {"deferred-1", "deferred-2"}`): 806 generated states,
  394 distinct states.
- `ConcurrentUpdatesClassSelectionRefinement.cfg` (`MaxUpdates = 3`,
  `DeferredClasses = {"d1", "d2"}`): 572,015 generated states, 95,322
  distinct states.
- `ConcurrentUpdatesClassSelectionRefinement.alt.cfg` (`MaxUpdates = 2`,
  `DeferredClasses = {"d1"}`): 14,609 generated states, 3,132 distinct states.

`UpdateQueueReserveAnyCheck` uses the class-selection check's bounds and
transitions. `CoversEveryReservation` checks that `ReserveAny` admits
every step generated by the explicit `ReserveStep` choices.
Both checks also require the driver to admit every bounded submission,
every nonempty group of outstanding deferred classes when sync is
absent, and only sync as a new reservation when it is pending. A held
reservation can always abort, including when the resulting state is
already reachable by another route. A non-preempted reservation can
also publish. These checks keep a missing reference turn from making
the comparison vacuous. Submitting
both deferred classes before reserving in the alternate profile catches
the mutant that excludes entanglement.
`UpdateQueueReserveAnyCheck.cfg` checks 49 generated states, 30 distinct.
`UpdateQueueReserveAnyCheck.alt.cfg` checks 806 generated states, 394 distinct.

TLA tree/l0/update-queue/UpdateQueueReserveAnyCheck.tla#CoversEveryReservation
TLA tree/l0/update-queue/UpdateQueueClassSelectionCheck.tla#ReservedRespectsEntanglementPremise
TLA tree/l0/update-queue/UpdateQueueClassSelectionCheck.tla#ReservationMatchesPending
TLA tree/l1/concurrent-updates/ConcurrentUpdatesClassSelectionRefinement.tla#RefinesClassSelection

## Sources

- B1, COMMENTED. `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:45@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:1304@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:3708@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:1623@f732f2ad70f3`,
  and `Source packages/react-reconciler/src/ReactFiberHooks.js:3724@f732f2ad70f3`.
- B1, TESTED. `Test ReactIncrementalUpdates-test.js "when rebasing, does not exclude updates that were already committed, regardless of priority"`.
- B1 and B4, TESTED. `Test ReactHooksWithNoopRenderer-test.js "resumes after an interruption"`
  and `Test ReactHooksWithNoopRenderer-test.js "discards render phase updates if something suspends, but not other updates in the same component"`.
- B2, DERIVED. @ref LLP 0486#invariant-catalogue and R-002–R-003.
- B2, OBSERVED (idle removal and rebase). See the frame tests ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `kit/observed-frames.test.mjs`),
  `Source packages/react-reconciler/src/ReactFiberHooks.js:3689@bd1b10d8245d` and
  `Source packages/react-reconciler/src/ReactFiberHooks.js:3782@bd1b10d8245d`.
- B2, COMMENTED (finished identity no-ops). `Source packages/react-reconciler/src/ReactFiberHooks.js:1601@bd1b10d8245d`.
  React 19.3.1 keeps the no-op and can publish the same value again. R-158.
- B3, DOCUMENTED (ordered updaters and same-component setters). `Docs useState#updating-state-based-on-the-previous-state`,
  `Docs useState#caveats`, and `Docs useState#storing-information-from-previous-renders`.
- B3, COMMENTED (skip and replay, retention and previously calculated values).
  `Source packages/react-reconciler/src/ReactFiberHooks.js:1380@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberHooks.js:1623@f732f2ad70f3`.
- B4, DERIVED (schema and complete-match checks).
- B4, OBSERVED (probe projection and R-010). The pinned mask uses
  `Source packages/react-reconciler/src/ReactFiberLane.js:43@f732f2ad70f3`.
  `Source packages/react-reconciler/src/ReactFiberLane.js:199@f732f2ad70f3`
  describes selection of a single deferred class.

- B5, OBSERVED (transition counter and hook selection).
  `Source packages/react-reconciler/src/ReactFiberLane.js:720@f732f2ad70f3`
  defines the ten-position cycle. `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2232@f732f2ad70f3`
  gives the effective entangled selection seen in R-010.

- B6, DERIVED (calculation evidence and R-003).
  `Source packages/react-reconciler/src/ReactFiberHooks.js:1631@f732f2ad70f3`
  records a calculated value before publication, and
  `Source packages/react-reconciler/src/ReactFiberHooks.js:3724@f732f2ad70f3`
  reads the prior calculation on submission.

## Invariants

- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueue.tla#screenMatchesReference
- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueue.tla#requestsRemainAvailable
- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueue.tla#convergesToInsertionOrder
- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueue.tla#finishedNoopsStayDone
- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueueThreeClass.tla#ThreeClassUpdates

## Model

The exhaustive model uses one hook, two symbolic priorities and at most four
setter calls per execution. Append updaters give each request a distinct
observable effect. Value setters replace the accumulated result. Identity
updaters exercise eager equality. Yields leave
the attempt available for a later commit or discard. Progress depends on
the environment draining updates. The trace model checks the same
transition system against per-run observations. The default exhaustive
scope is two classes and four calls. An additional invariant check covers
three classes and three calls. The matcher covers three or more
classes for main and sizes the call bound to the trace, including the
five-call fixture. Three classes with four calls was not established as
a finishing exhaustive run.

The prepared-adjustment assertion in the trace checker compares
model-side provenance with the model's calculated result. It repeats the
corresponding model assignment intentionally. The generated kill of
`forget an adjustment carried by an earlier eager result` depends on this
model-side check.

`UpdateQueueContract.tla` takes an initial value and a pure `Apply(value,
request)` operator. The imported `Submit` relation has no exploration limit of its own.
Its checked uses are the finite wrappers below. With explicit bounds, checked wrappers declare
`CONSTANT MaxCalls` (a positive natural number) and restrict setter IDs
to `1..MaxCalls` before calling `Submit`. The primary configs still use
5, including the trace wrapper for the five-append fixture. The alternate
library config admits ID 6 and excludes 7 in the wrapper. The hook
model's own call parameter stays 4. Library models supply requests with
increasing integer IDs, call `Submit(request, requestClass, prepared)` for
a state setter, and compose `Publish(includedClasses, boundary, adjustments)` with their
observation of a new value. Record calculations with `Calculate`,
including ones that never publish. Pass the contract's current
`calculations` to `Submit` as `prepared`. Represent each setter
invocation with the same ID wherever it contributes.
The publication boundary identifies
the available prefix by request ID and must include every previously
acknowledged request. The caller supplies any conditional same-component
adjustments made during the attempt. `Behavior(step)`
accepts the library's disjunction of these actions and permits stuttering.
The surrounding model chooses when to publish and supplies the abstract
included-class set. For example, an urgent-only publication includes new
urgent requests and previously acknowledged requests. A later publication
that includes deferred requests replays the acknowledged requests in
submission order. Erasing the class labels leaves a publication allowed
by the earlier priority-free rule. The included-class set and prior
acknowledgements determine the selected IDs. Library models must keep
class labels as fine as React's classes (R-008) and record relevant
calculations at the point they occur. The contract checks the completeness
of `prepared` against that record at submission.

Class selection leaves numeric lanes, expiration and the scheduler to leaf models. The included-class parameter refines the lane inclusion rule in @ref LLP 0005#b3. Render and commit
composes the queue with lanes and the render phase, including the policy
for selecting classes. The refinement maps the hook's request history,
shown IDs, screen and calculation inventory to the public variables.
The chosen classes and attempt boundary supply `Publish` inputs. Each
projected step must be a public submission, calculation, publication,
no-op acknowledgement or stutter. This checks the hook-to-contract
direction for the bounded exploration. The transition counter can cause
a later transition to render before an earlier one. That selection belongs
to the lanes leaf. Render and commit must qualify INV-ATOMIC's discard clause
for R-003, where a later setter carries a discarded attempt's adjustment
into a host publication.

## Rulings

[R-002](0010-update-queue.explainer.md#r-002) records the result of a
render adjustment published while an earlier request was deferred.
[R-003](0010-update-queue.explainer.md#r-003) records inheritance from an
unpublished value.
[R-158](0010-update-queue.explainer.md#r-158) records a release bug found by
the generated comparison. In 382 word-position runs per release
configuration, React 19.3.1 publishes one extra trailing copy of the
final value. On the refreshed pin `bd1b10d8245d`, retaining the completed
queue reproduced 300 duplicates and unconditional lane removal reproduced
the other 82. See [R-166](#r-166) for `useReducer`.
The ruling's allowance enumerates the affected words and positions.
[R-004 through R-006](0010-update-queue.explainer.md#r-004) record the model
corrections for silent commits, setter invocation order and eligibility
during an unchanged attempt.
[R-007 through R-009](0010-update-queue.explainer.md#r-007) record the model
corrections for eager evaluation after an earlier identity was read,
distinct deferred classes and a yield after a silent commit.

The standalone library check rejects both forgetting a calculation and
accepting an incomplete inventory. Generated words also reject a contract
that drops a calculation.

Generated self-tests cover silent commits (R-004), call-label identity
(R-005), eager eligibility with an observed open attempt (R-006),
collapsed deferred labels (R-008), yield after silent commit (R-009),
and root-mask substitution for hook classes (R-010). The R-003 fixtures
keep their existing source tags so their regression checks remain MUST
in the strict gate.

## Verification and completion

Run `react-tla check --only UpdateQueueThreeClass` and
`pnpm exec vitest run tree/l0/update-queue/three-class.test.mjs`
for the three-call bound. Two transitions append 1 and 2 in separate
groups. A synchronous update appends 3. Yield after the first request,
after both deferred requests, or neither. The initial empty publication
is followed by `3` and then `123` in both modes on both hosts at
`bd1b10d8245d` and on React 19.3.1. The pin exposes the two distinct
transition lanes and the sync lane. On release the groups, interrupted
attempt and rebase form a possible model path for the public observations.

The full trace matcher rejects changing both the last publication and
the drain to `13`. The separate replay into `UpdateQueueThreeClass`
rejects a lost second append and its early publication alongside 3.
Two faults violate `ThreeClassUpdates` directly. One loses the second
deferred class on discard while sync work waits. The other wrongly
requires a drained screen to equal the history alone, excluding the
adjustment case in [R-158](#r-158). The unchanged profile reaches
943,180 distinct states on everystate 0.4.7 and Java TLC 2.19.

The staged drop-replay-copy React bundles test whether the trace matcher
rejects the rebase fixture when an update loses its replay copy.
The [strict gate](0487-conformance-results.explainer.md#b3-the-gate-enforces-the-strict-report)
compares real traces with the committed reports.

### Complete five-operation comparison

The fifteen-symbol generator enumerated all 813,616 words of lengths
zero through five. Each word with a deferred operation ran at all ten
transition positions. An independent base-fifteen index checked the
order, position and count of all 7,538,290 cases per configuration.
Development and production on the mutation and persistence hosts
agreed within each build on every publication history, calculation
count and trace verdict. That gives 60,306,320 executions. Each
individual history passed the trace model. Per configuration the pin
recorded 23,437,575 calculations and 19.3.1 recorded 8,804,705.

Comparing publication arrays before minimization gave 15,304 differences
per release configuration, reduced to 3,525 witnesses. For each input
the unmodified production mutation pin reproduced the main array.
The following counts split the differences by which single change
from R-407 reproduced the full release array. Applying both changes
also reproduced the release array in every case.

| Length and release observation | Retain completed queue | Remove lanes unconditionally |
| --- | ---: | ---: |
| Four, one trailing copy | 300 | 82 |
| Five, one trailing copy | 9,278 | 3,266 |
| Five, two trailing copies | 0 | 2 |
| Five, duplicate before a later value | 1,588 | 90 |
| Five, extra intermediate value | 0 | 60 |
| Five, different intermediate value | 0 | 2 |
| Five, different final value | 636 | 0 |

The [same-final histories](../conformance/queue-five-publications.tsv)
and [changed finals](../conformance/queue-five-final.tsv) split the
15,304 differences into disjoint sets. Run
`node scripts/check/acceptance/queue-differences.mjs` in a source checkout
to replay all of them on eight configurations and repeat the four
production controls. This rechecks the differences. Finding additional
ones among the agreeing cases requires the full sweep.

* 382 enrolled [R-158](#r-158) trailing copies have length four.
* 14,224 length-five histories add only copies of a publication.
  These include 12,544 single trailing copies, two double trailing
  copies and 1,678 intermediate copies. Of the single trailing copies,
  11,779 minimize to enrolled words. The other 765 retain a new
  word and position. Only a single trailing copy receives the R-158
  label from the comparator. The scope check still requires an exact
  enrolled key.
* 62 histories change intermediate values without changing the final
  value or merely repeating a frame. See [R-407](#r-407).
* 636 histories change the final value. See [R-423](#r-423).

The 3,525 minimized witnesses comprise the 382 enrolled words and
positions, 765 new single copies, two double copies, 1,678 intermediate
copies, 62 intermediate differences and 636 changed finals. A deletion
must preserve the finding and ruling at the same allocator position.
The scheduled comparison fails on the 14,922 additional raw differences.
No gate exception was added.

<!-- Ruling records -->

## R-002

UNDOCUMENTED.

The unqualified retention check fails with two state requests.
`adjustment-with-deferred-request` submits transition append `1`, then
changes a prop synchronously so the component conditionally appends `2`
while rendering when neither value is present. The initial publication is
empty, the sync publication is `2`, and the transition publication is `1`.
One request alone cannot exercise this case because it needs an earlier
deferred request and a render adjustment. The pinned dev and prod grey-box
reports and both release reports record the replay.

`Docs useState#storing-information-from-previous-renders` describes
conditional same-component updates during rendering.
`Source packages/react-reconciler/src/ReactFiberHooks.js:1623@f732f2ad70f3`
explains when the result is retained and questions those semantics in a TODO.
The reviewed docs and tests do not state a retention guarantee for this case.

[LLP 0010 B2](0010-update-queue.explainer.md#b2) qualifies
INV-UPDATES. The failed unqualified check remains visible in the reports
and cites R-002 through the allow-list.

The isolating control `isolated-adjustment-retention` first publishes sync
append `1`. It then defers append `2` and synchronously requests adjustment
`3` while `2` is absent. The publications are empty, `1`, `13`, `12`
on all four builds. The pinned queue probe shows request `2` has no eager
value. The observations therefore isolate the retention rule from eager
evaluation. A temporary pinned bundle that always persists the adjustment
publishes empty, `1`, `13`, `132` in both modes. The qualification is checked by `screenMatchesReference`,
`convergesToInsertionOrder` and `RefinesPublicContract`. The unqualified
report check uses this control and has a distinct ID per build and host.

Documentation gap. The useState discussion of updates during rendering omits what survives a later commit after skipping an earlier request.

## R-003

UNDOCUMENTED.

In `eager-after-discard`, start a transition that conditionally appends
`1` during rendering and yield before commit. Submit a sync append `2`,
then remove the adjustment prop synchronously before draining. All four
builds publish only empty and `12`. On pinned dev and prod the sync
render reads base empty with a single request, `[2,2,true,"12"]`. The
transition produces no host publication. Removing the sync setter leaves
no request to publish the discarded value. The control publishes empty
twice on both builds and modes. Canceling the prop change
before the first render is the no-yield control and publishes only empty
and `2`.

Without clearing the prop (`eager-after-yield`), both attempts that
publish show `12`. With a sync identity updater instead of append
(`eager-identity-after-yield`), the yielded transition is the only
post-mount publication and shows `1`. The identity case needs no
additional synchronous publication.

`Source packages/react-reconciler/src/ReactFiberHooks.js:1631@f732f2ad70f3`
records the rendered adjustment before commit, and
`Source packages/react-reconciler/src/ReactFiberHooks.js:3724@f732f2ad70f3`
uses the last calculated state to evaluate the setter. The public
documentation describes conditional same-component setters and equality
bailouts. The cited discard test exercises suspension and does not cover
a later setter during an open prop-driven attempt.

[LLP 0010 B1–B3](0010-update-queue.explainer.md#b1) and
`UpdateQueueContract` now account for inherited adjustments. The leaf
checks them with `screenMatchesReference`, `convergesToInsertionOrder`
and `RefinesPublicContract`. All four builds match the revised model.

Documentation gap. The useState discussion of same-component setters and equality bailouts omits adjustments from a calculated value that never published.

## R-004

MODEL-CORRECTION.

`silent-sync-commit` submits a transition append followed by a sync
identity. It publishes empty then `1`. `silent-transition-commit`
submits a transition identity followed by a sync append. It publishes
empty then `2`. These are two-request cases. A single eager identity on
the mounted fixture does not schedule the pair of commits. The pinned
dev and prod roots commit without a host publication on the sync path
in the first case and on the transition path in the second. Both release
modes produce the same host publications. The old matcher omitted these
grey-box commits. `TraceUpdateQueue` now records each observed root
commit, with the host value unchanged when there is no publication.
`NeverAccepted` witnesses the complete match.

## R-005

MODEL-CORRECTION.

In `eager-without-yield`, cancel the transition adjustment prop before
the first render, after submitting the sync append. All four builds
publish empty then `2`; both pinned probes show `[2,2,true,"2"]`.
The original matcher expected fixture label `2` to be the second setter
call even though it is the first. `eager-before-first-render` omits the
cancellation. All four builds publish empty, `2`, `21`; the adjustment
labeled `1` is invoked after the setter labeled `2`. The matcher assigns
model IDs in observed setter-call order. `NeverAccepted` witnesses the
complete match.

## R-006

MODEL-CORRECTION.

`eager-after-unchanged-yield` first commits adjustment `1`. It yields
during a transition with the same adjustment prop, then submits sync
append `2`. All four builds publish empty, `1`, `12`, `12`. The
pinned probes show `[2,2,true,"12"]` during the sync render. The earlier
publication distinguishes this case from R-003. The later attempt needs
no new adjustment. Without the sync append there is no eager result to
inspect. The old model prohibited eager evaluation solely because an
attempt was open. The revised guard and B1 allow it when no earlier
scheduled request prevents it. The `screenMatchesReference` property
and the `NeverAccepted` witness cover the result.

## R-007

MODEL-CORRECTION.

`eager-with-base-identity` submits a deferred identity, requests a
same-class adjustment, yields, submits a sync append, and drains. All
four builds in both host modes publish empty, `23`, `23`. The pinned
sync probe still has the earlier eager identity and caches `23` for the
sync request. Removing the identity reduces the case to R-003. Removing
the yield leaves the identity pending, and removing the append leaves
no later eager result to inspect.

The model had equated nonempty base storage with scheduled work. The
eager equality bailout can leave an update available without scheduling
it. Reading it during the yielded attempt does not by itself schedule it.
A skipped request, by contrast, marks work. The revised model distinguishes
those cases and carries adjustment provenance through earlier eager
results read by an attempt. A guard-only trial failed
`screenMatchesReference` because it dropped that provenance.
LLP 0010 B1, `screenMatchesReference`, `RefinesPublicContract` and the
trace fixture check the correction. The public contract already allows
a request to carry adjustments from a previously calculated value.

## R-008

MODEL-CORRECTION.

`separate-deferred-classes` requests a deferred adjustment, yields,
submits a sync append and a later deferred append, then drains. All
four builds and both host modes publish empty, `12`, `12`, `123`.
Pinned dev and prod show that the middle deferred publication uses lane
256 alone, while the later request is in lane 512. Removing the yield
groups the deferred work, removing the later request leaves no second
class, and omitting the sync interruption lets the earlier attempt
finish using its already observed inputs without another queue read.

The matcher previously collapsed both classes. It now passes distinct
abstract labels to the queue and passes each observed included set
unchanged to that attempt. The existing class selection contract requires no change
to selection semantics. LLP 0010 B4 and the `NeverAccepted` trace
witness check the correction.

## R-009

MODEL-CORRECTION.

`yield-after-silent-commit` submits a sync append and a deferred identity,
runs the single-yield window, and drains. All four builds in both host
modes publish empty then `1`. Both pinned modes also show a silent
deferred commit before the yield marker. Dropping either setter prevents
the fixture from observing a render in the yield window. Dropping the
yield removes the rejected marker. The driver verifies a render occurred
in the window. The matcher now closes that window whether or not the
attempt is still open, as recorded in LLP 0010 B4 and checked by the
`NeverAccepted` trace witness.

## R-010

MODEL-CORRECTION.

Bounded sequence generation generated a deferred append in one transition group followed by a
deferred append in the other group. Either order is a minimal failure of
the previous grey-box matcher. Removing either setter leaves only one
transition class. Both orders publish empty then `12` on all four builds
in both host modes.

On pinned main, the first order assigns the requests lanes 256 and 512
in a fresh replay. The root enters and commits with 256, but the hook
reads both classes (768). The root mask was sufficient for earlier
fixtures that kept deferred classes independent. The queue can also
entangle transition updates, and the render uses the resulting set.
The matcher now probes the hook's effective class set, while preserving
the root observation separately. The existing class selection contract already
admits the supplied set. LLP 0010 B4 and `NeverAccepted` cover the
corrected match. No exception was added.

## R-158

correspondence. REACT-BUG in React 19.3.1, corrected on refreshed
main for the observed `useState` words (see [R-166](#r-166) for
`useReducer`). A `useState` render that applies only identity updates
and changes no state now removes those updates from the current base
queue before the render can be discarded. React 19.3.1 keeps the
identity. After the interrupted render, the same final value is
published once more. On the refreshed pin the extra publication is absent
for the observed `useState` words. The generated queue comparison records
382 trailing copies in each release mode and host configuration.
The shape alone does not identify the cause. In the
[controlled comparison](#complete-five-operation-comparison), retaining
the completed queue reproduced 300 of these copies. Unconditional lane
removal reproduced the other 82, including 60 words with an eager
identity and no deferred identity. See the
[publication histories](../conformance/queue-five-publications.tsv).
The four-operation comparison conveys no public guarantee of a
particular publication count. Each release
publication list is the pinned main list plus one trailing copy of its
last value.

For the enrolled four-operation words, the replay checks each observed
calculation count as well as each publication. Every row below starts
with the empty publication. The release adds the duplicate final value
after the listed publications. Here `a` is the position of the urgent
adjustment (1 or 2) and `4a` means concatenation.

| Enrolled word pattern | Further main publications | Main calculations | Release calculations |
| --- | --- | ---: | ---: |
| Third operation repeats an adjustment | 2, 23 | 4 | 2 |
| Deferred adjustment and identity before yield | 4 | 3 | 3 |
| Urgent adjustment and identity before yield, then an adjustment | a, 4 | 5 | 4 |
| Same prefix, then an identity | a, a | 6 | 4 |
| Same prefix, then a value or append | a, 4a | 6 | 4 |

These observations apply to the exact allowed positions in both host
modes and both build modes. Main counts nonempty queue renders and
adjustments. The release exposes only adjustments. The refreshed main traces match the updated queue model, with
zero generated mismatches. The refreshed exhaustion in the correspondence
ledger replaces the coverage counts for these three configurations:
`UpdateQueue.cfg` and `UpdateQueueRefinement.cfg` reach 6,995,688
generated states and 2,282,298 distinct states, and
`UpdateQueueThreeClass.cfg` reaches 4,855,016 generated states and
943,180 distinct states. The identity no-op stays finished: it is not
queued again. A commit records a render-phase adjustment in the request
history only when that base queue is empty and every earlier request is
already acknowledged or included. When retiring that identity leaves the
queue empty, the screen can still show a render-phase adjustment that
is absent from the submission history. The history folds to the base,
and folding those adjustments after the history produces the screen.
The call bound remains four.

## R-166

INTENDED at the pin.
OBSERVED with one hook on the mutation host, pin `bd1b10d8245d` and
React 19.3.1, development and production. In the [R-158](#r-158)
shape, request a sync render that appends `a` if absent, defer an
identity, yield after rendering and interrupt with a sync append of
`2`. Starting at `""`, both hooks published `a` then `2a`. On release
both published `2a` once more. On the pin only `useReducer` did.
Replacing the identity with remove-last (a no-op on the empty base)
gave the same frames.

COMMENTED in `Source packages/react-reconciler/src/ReactFiberHooks.js:1578@bd1b10d8245d`.
A later render may apply the action with a different reducer, so React
counts it as a change. For these requests the pin counts an equal result
as a finished no-op only for `useState` (`basicStateReducer`).
[B2](#b2) and [B4](#b4) need no new exception. `UpdateQueueContract`
admits equal publications, no contract property failed and the queue
conformance fixtures drive only `useState`.

## R-406

MODEL-CORRECTION in the trace adapter's public submission limit.
A [queue trace](../tree/l0/update-queue/TraceUpdateQueue.tla) can consume more setter calls
than the length of the driving word. See the source-checkout regression ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `kit/replay/queue-five.test.mjs`).
At transition position zero,
`transition-a/urgent-adjust/transition-b/urgent/transition-a` publishes
the empty string, 2, 42 and 13452 on both production mutation hosts.
Render adjustments use call IDs too. The sixth call is an external
submission and the fixed five-call guard excluded it, even though both
histories agree. The correct domain of setter IDs is the length of
CallLabels, including repeated labels. Use one as the minimum positive
config parameter on the empty word. The action guard still enforces the
actual zero length. This affects trace replay only. It changes no
exhaustive queue or refinement configuration.

Of the five-operation records below, all 600 rejected on both builds
with the fixed guard, then passed on both with the word-local guard.
The regression reinstates the old guard on a saved example and requires
rejection. It also checks the corrected witness with the native checker.

## R-407

UNDOCUMENTED intermediate scheduling difference between the pin and
19.3.1. This is an observation of the production mutation host. There
is no inferred requirement for a particular intermediate render in this
fixture. All final values agreed in the original 464 groups only. Separate this from the duplicate
publications under [R-158](#r-158), whose historical bug classification
stands. No additional word is allowed in the gate.

| Length five, positions counted separately | Count | Disposition |
| --- | ---: | --- |
| Identical publications rejected on both builds | 600 | R-406 |
| One extra trailing copy | 2,550 | R-158 shape outside its gate population |
| Two extra trailing copies | 2 | Repeated duplicate outside the R-158 label |
| One duplicate before a later value | 63 | Intermediate duplicate outside the R-158 label |
| Extra intermediate value | 30 | R-407 |
| Different intermediate value | 2 | R-407 |

For example, `transition-a/value/repeat-adjust/deferred-identity/transition-b`
at position zero adds 23 between 2 and 253 on release. At position seven
`eager/transition-b/repeat-adjust/deferred-identity/transition-b` shows
25 at the pin and 23 on release before 253. The two distinct prefixes
represent different selections of pending work. Both pass the trace
matcher. They do not justify accepting a wrong final fold.

The [replay inputs](../conformance/queue-five.tsv) group the exact
publication arrays and transition positions. The observed scope was
464 saved groups of at most 6,144 positions each, numbered 0–465
excluding 459 and 464. Enumerate by length, then in generator alphabet
order. Start at group zero and pack whole words across length boundaries.
Start a new group whenever the next word’s one or ten positions would
exceed 6,144. Four current replay batches cannot reconstruct one such
group because they can split a word. This includes all 54,241 words and 475,981
positions through length four, then **255,013** of the 759,375
length-five words at **2,372,983** positions. Through four the only
discrepancies were the 382 enrolled R-158 cases. Of the 2,550 single
trailing copies at five, deleting one operation at the same counter
position reduces 2,142 to an enrolled word. The other 408 do not
reduce that way. None of the 32 distinct intermediate-value differences
has a same-shape witness through four.

All 3,629 saved discrepant inputs were rerun on both builds. The trace
checks accepted every one after R-406. As a causal control on the
production pin, temporarily omit the current queue retirement in
ReactFiberHooks.js:1601–1610, or replace the guarded lane removal
at 929–955 with the unconditional removal in the release reconciler
at 2841–2844. Use the same steps and transition positions. Omitting only
queue retirement reproduced 300 of the 382 and 748 of the new trailing
copies. Changing only lane removal reproduced the other 82 and 1,802
respectively and all 97 other publication differences. Together they
reproduced all 3,029 release arrays. These controlled changes localize
the effect. They do not equate the implementations. See [the release comparison](#r-158).

The focused test runs one representative of each shape and control
on both builds in development and production. The original partial
search stopped here. The [completed comparison](#complete-five-operation-comparison) is a separate run.
Likewise, increasing the length of the scripted linked queue word
without varying its ordering establishes neither a cutoff nor runtime
selection. Retain the [checked joint configurations](0461-composition-queue.explainer.md)
and the ranked runtime words. No partial larger-bound result is credited.

In the [complete comparison](#complete-five-operation-comparison)
the count of nonduplicate intermediate differences rose from 32 to 62.
The [publication histories](../conformance/queue-five-publications.tsv)
contain 60 insertions and two substitutions. Unconditional lane removal
alone reproduced all 62. These cases retain the pin’s final value and
fall under this ruling. The separate final-value cases follow below.

## R-423

UNDOCUMENTED final-value difference in a separate five-operation
sample. After excluding the 255,013 words in R-407, select 3,000 of
504,362 unseen words uniformly without replacement. In generator order,
draw the first unsigned big-endian 32 bits of SHA-256 of
`R-407/885690ff/<counter>` starting at zero. Reject the incomplete
multiple of the remaining population at the top of the range. Index
by the residue and replace the selected word with the last remaining
word. Advance the counter on every draw. The
[complete comparison](#complete-five-operation-comparison) replay script
reconstructs the original groups and draws, then checks the sample
against the exact word and position ledger.

At all 28,011 applicable positions per production mutation build,
27,956 histories agreed, 45 had a trailing copy and nine an intermediate
copy on release. Finals agreed at 28,010 positions. Both individual
trace matchers accepted every replay. The remaining case at position 9
was `urgent-adjust/deferred-identity/adjust/yield/deferred-identity`.
The pin published `["","1","1","13"]` and 19.3.1 published
`["","1","1","3"]`. Development and production on mutation and
persistence hosts reproduced the difference. No single deletion
retained it at any position.

Run `pnpm exec vitest run kit/replay/queue-five.test.mjs`. In scratch
copies of the production pin, omitting current queue retirement
(ReactFiberHooks.js:1601–1610) changes the final value from 13 to 3.
Changing only the guarded lane removal at 929–955 does not. Combining
the changes gives 3. The other nine positions finish at 3 in all
four controls. This localizes the effect to completed identity
retirement in the presence of render-phase adjustments. R-002 limits
adjustment retention. R-158 covers its own duplicate histories.
This case supplies no cross-version final-value guarantee and adds
no gate exception.

### Interrupted adjustment before the last two operations

The prefix `repeat-adjust/deferred-identity/yield` also distinguishes
final values at **all ten positions** for each suffix below. The
executable cases ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `kit/replay/queue-five.test.mjs`) check every
publication and calculation count in development and production with
both hosts. Both individual trace matchers accept these histories.

| Last two operations | Main publications | Release publications | Calculations main / release |
| --- | --- | --- | --- |
| `restart/transition-b` | `["","","15"]` | `["","","5"]` | 3 / 1 |
| `urgent-adjust/transition-b` or `adjust-unless/transition-b` | `["","4","45"]` | `["","4","4","54"]` | 4 / 4 |
| `urgent-adjust/adjust` or `adjust-unless/adjust` | `["","4","45"]` | `["","4","5"]` | 4 / 3 |

For the two suffixes in the middle row, position nine instead produces
`["","4","54","54"]` on release, with the same calculation count.
In the restart case the first adjustment did not publish. At position
zero the pinned hook records an empty queue after interruption, then an
eager append with value `15`. This is the carry described in [R-003](#r-003).
For the other four suffixes, the identity left on the release queue
changes when adjustment 4 is applied relative to operation 5. On the
production mutation host, keeping the completed identity on the pinned
queue reproduced all 50 release arrays. Changing lane removal alone
reproduced none. These differences remain outside the four-operation
allowance. A repeated final frame alone cannot explain them.

### Scope of the final-value ruling

The [complete comparison](#complete-five-operation-comparison) found
[636 changed finals](../conformance/queue-five-final.tsv) in 114 words
and 142 groups of histories and positions. Every word includes a
deferred identity, a yield and an adjustment. In 356 cases the release
final string omits one digit of the pin's final string. In 280 cases it
reorders the same digits. For example, 45 becomes 54 in 160 cases.
A check for one lost adjustment would miss the second family.

Retaining the completed queue reproduced every one of these release
arrays. Unconditional lane removal alone reproduced none. This ruling
covers those 636 final changes only. The controls isolate the mechanism
in this fixture and say nothing about the required order of updates in
an arbitrary caller.
