# Hook state updates

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, useState
**Date:** 2026-12-01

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
every update is an included identity that does not change the state. At
the refreshed pin those updates leave the current base queue during that
render, so discarding the attempt does not restore them. They are
acknowledged before a later commit. A commit records a render-phase
adjustment in the request history only when the base queue is empty and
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
See [R-003](../docs/support/rulings.md#r-003) and [R-007](../docs/support/rulings.md#r-007).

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
[R-002](../docs/support/rulings.md#r-002) and
[R-003](../docs/support/rulings.md#r-003).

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
A commit without a host publication must preserve the host value. It can
still consume requests when the component rendered. A yield marker records
the end of a scheduler window, which can follow a silent commit.

Main assigns each observed deferred class its own abstract label. It
uses the effective classes read by the hook, which can contain additional
entangled classes beyond the root entry mask. A matching attempt must
preserve the prepared adjustment identities found in the calculated state
after reading queued requests. A later deferred
request can stay excluded when an earlier deferred class publishes.
DevTools reports root lane sets after commit and the development build
emits scheduling-profiler markers. On the release the matcher searches
over hidden attempts and priorities within the scheduler windows opened by
the driver, using the host publications and the fixture's inputs. Call IDs
follow setter invocation order, even when a fixture label appears in
multiple calls. Fixture labels identify the displayed effects on the host.
Replay uses the number of observed setter calls to bound the hook
actions and the trace config's `MaxCalls = 5` to bound public
submissions. The trace checker validates the schema and requires one
behavior to consume the trace in full. Reaching the endpoint violates
`NeverAccepted` and counts as acceptance. The committed fixture grader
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

Q30 pairs every word that can allocate a deferred class with all ten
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
runs per configuration. Every committed fixture is reachable up to label
renaming except `five-append-requests`, which requires five setter
operations. Reports store the bound, seed and counts. Timing is printed
to stdout and raw generated traces stay temporary.

N=4 is a cost choice. In the original ten-symbol sweep the distinct
projections per length were 1, 8, 64, 534, and 4,543. The N=5 main
production sweep of that alphabet checked 111,111 words in 461 seconds
with zero mismatches. Run the full fifteen-symbol N=5 sweep on the
scheduled run with `pnpm check gate --scheduled`. The committed reports
describe the N=4 per-change gate.


<a id="b6"></a>
### B6: Record calculations before submission

Q31 gives the contract ownership of `calculations`, the set of recorded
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
share the single `Sync` class (Q28); deferred requests use a non-empty
caller-supplied set `DeferredClasses` disjoint from `Sync` (R-008).
`Publish` requires a non-empty subset of `Classes = {Sync} \cup DeferredClasses`,
allowing sync-only publications to overtake unacknowledged deferred work,
and `Drain` publishes all classes. `Quiescent` holds when every submitted
request is acknowledged. The module uses only `UpdateQueueContract`'s
admitted public relations and passes `checkPublicBoundary`.

`UpdateQueueEnvironmentCheck.tla` checks that urgent requests share
`Sync`, deferred requests stay within `DeferredClasses`, and quiescent
values fold every request in submission order. Checked profiles:

- `UpdateQueueEnvironmentCheck.cfg` (`MaxCalls = 3`,
  `DeferredClasses = {"deferred-1"}`): 335 generated states, 79 distinct
  states.
- `UpdateQueueEnvironmentCheck.alt.cfg` (`MaxCalls = 3`,
  `DeferredClasses = {"deferred-1", "deferred-2"}`): 2,284 generated
  states, 276 distinct states.

As a negative control, a consumer invariant asserting that once a request
is published first it remains first (`SyncFirstStaysFirst`) passes under
a sync-only wrapper of `UpdateQueueContract` but fails with a multi-state
counterexample under `UpdateQueueEnvironment` (when a deferred request is
overtaken by a later urgent `Sync` publication and then replayed ahead of
it on drain). Consumer checks pair pristine, property-fault, and
multi-state witness runs through `consumerVerdict`.

TLA tree/l0/update-queue/UpdateQueueEnvironmentCheck.tla#UrgentSharesSync
TLA tree/l0/update-queue/UpdateQueueEnvironmentCheck.tla#QuiescentMatchesSubmissionOrder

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

`LaneSelection.tla` and `ConcurrentUpdates.tla` disagree on entanglement:
`LaneSelection!Select` admits any `entangled \subseteq Deferred` even when
`rootChoice = {Sync}` or when an entangled class is not pending, whereas
`ConcurrentUpdates!Prepare` restricts `extra \subseteq pending \ {lane}`
and `lane = Sync => extra = {}`. `UpdateQueueClassSelection` adopts P1 and
P2 as its own premises and passes `checkPublicBoundary`.

A stateless publication-time class-selection rule cannot both refine
`ConcurrentUpdates` and reject deferred-over-sync tampered frames. In
`ConcurrentUpdates`, classes are chosen at `Prepare` (attempt start) and
consumed at `Commit` (`Publish`), while a `Sync` dispatch may arrive in
between without forcing `Discard`. `ConcurrentUpdatesClassSelectionRefinement.tla`
checks exhaustively that `ConcurrentUpdates` refines the stateful
`UpdateQueueClassSelection` relation under `Reserved == IF Idle THEN {} ELSE selected`.

On the repository's update-queue fixtures (`tree/l0/update-queue/fixtures.json`):

- On `rebase` (`1 sync, 2 deferred-1, 3 sync, 4 deferred-1`, expected
  `["", "13", "1234"]`), `UpdateQueueClassSelection` accepts `["", "13", "1234"]`
  and rejects both the deferred-before-sync tampered frame `["", "24", "1234"]`
  and the sync-entangles-deferred tampered frame `["", "1234"]`.
- **Recorded negative result (Q76):** on `interrupt` (`1 deferred-1, yield,
  2 sync, drain`, expected `["", "2", "12"]`), the tampered frame
  `["", "1", "12"]` (committing the reserved deferred attempt after `2 sync`
  arrives) is not rejected by `UpdateQueueClassSelection` alone. Adding a
  publication-time preemption premise (`Sync \in OutstandingClasses =>
  Sync \in reserved`) rejects `["", "1", "12"]`, but `ConcurrentUpdates`
  violates that premise (caught as a mutant in 1,542 generated / 487 distinct
  states on `ConcurrentUpdatesClassSelectionRefinement.alt.cfg`). No sound
  class-selection premise discharged by `ConcurrentUpdates` alone rejects
  the `interrupt` tampered frame; in-flight sync preemption stays open here.

Module-set comparison with Q87 (`RootSchedule` composition, not started):
Item 4.2 spans `UpdateQueueContract`, `UpdateQueueEnvironment`,
`UpdateQueueClassSelection`, `LaneSelection`, `ClassInclusion`, and L1
`ConcurrentUpdates` (`RenderPhaseContract`, `FiberLanesBoundary`,
`HookPendingBoundary`, `ConcurrentUpdatesContract`). Q87 connects
`RootScheduleContract` / `RootSchedule` / `ScheduleBoundary` /
`SchedulerContract` with `LanesSchedulerWorkLoop` (`StarvationBoundary`,
`StarvationContract`) and `Reconciler` (`ReconcilerContract`,
`RootWorkBoundary`, `RootTreeBoundary`). They share `LaneSelection` and
`ConcurrentUpdatesContract`, while host turns, scheduler callbacks, and
in-flight sync preemption belong to the `RootSchedule` / work-loop boundary
in Q87 rather than to Item 4.2.

Checked profiles:

- `UpdateQueueClassSelectionCheck.cfg` (`MaxCalls = 2`,
  `DeferredClasses = {"deferred-1"}`): 50 generated states, 30 distinct states.
- `UpdateQueueClassSelectionCheck.alt.cfg` (`MaxCalls = 3`,
  `DeferredClasses = {"deferred-1", "deferred-2"}`): 838 generated states,
  398 distinct states.
- `ConcurrentUpdatesClassSelectionRefinement.cfg` (`MaxUpdates = 3`,
  `DeferredClasses = {"d1", "d2"}`): 572,015 generated states, 95,322
  distinct states.
- `ConcurrentUpdatesClassSelectionRefinement.alt.cfg` (`MaxUpdates = 2`,
  `DeferredClasses = {"d1"}`): 14,609 generated states, 3,132 distinct states.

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
- B2, DERIVED. @ref LLP 0003#invariant-catalogue and R-002–R-003.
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

- B6, DERIVED (Q31 in `docs/decisions.md` and R-003).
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
Its checked uses are the finite wrappers below. Under Q48, checked wrappers declare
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

Q28 leaves numeric lanes, expiration and the scheduler to Plan 3. The included-class parameter refines the lane inclusion rule in @ref LLP 0005#b3. Plan 4
composes the queue with lanes and the render phase, including the policy
for selecting classes. The refinement maps the hook's request history,
shown IDs, screen and calculation inventory to the public variables.
The chosen classes and attempt boundary supply `Publish` inputs. Each
projected step must be a public submission, calculation, publication,
no-op acknowledgement or stutter. This checks the hook-to-contract
direction for the bounded exploration. The transition counter can cause
a later transition to render before an earlier one. That selection belongs
to the Plan 3 lanes leaf. Plan 4 must qualify INV-ATOMIC's discard clause
for R-003, where a later setter carries a discarded attempt's adjustment
into a host publication.

## Rulings

[R-002](../docs/support/rulings.md#r-002) records the result of a
render adjustment published while an earlier request was deferred.
[R-003](../docs/support/rulings.md#r-003) records inheritance from an
unpublished value.
[R-158](../docs/support/rulings.md#r-158) records a release bug found by
the generated comparison. In 382 word-position runs per release
configuration, React 19.3.1 publishes one extra trailing copy of the
final value after keeping a finished identity through interruption.
The refreshed pin `bd1b10d8245d` retires that identity during render.
The ruling's allowance enumerates the affected words and positions.
[R-004 through R-006](../docs/support/rulings.md#r-004) record the model
corrections for silent commits, setter invocation order and eligibility
during an unchanged attempt.
[R-007 through R-009](../docs/support/rulings.md#r-007) record the model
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

Run `pnpm check` for exhaustive checking, refinement and model mutants.
Run `pnpm check pairing` and `pnpm check llp-refs` for the two-way mapping.
Run `pnpm check gate --mode both --host both` and `pnpm check self-test`
for real traces and the staged drop-replay-copy React bundles. Regenerate
the four committed build reports with
`pnpm check conformance --strict --mode both --host both --write-reports`.
