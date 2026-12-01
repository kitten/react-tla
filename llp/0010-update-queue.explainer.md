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
the retained updates in submission order.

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
and contributes at most once to any published result. After draining, the
value includes those requests in submission order. It includes adjustments
retained by publication or carried in by a later request as described in
B1. An adjustment published while an earlier request is deferred can
disappear when that request is processed. See
[R-002](../docs/support/rulings.md#r-002) and
[R-003](../docs/support/rulings.md#r-003).

TLA tree/l0/update-queue/UpdateQueue.tla#screenMatchesReference
TLA tree/l0/update-queue/UpdateQueue.tla#requestsRemainAvailable
TLA tree/l0/update-queue/UpdateQueue.tla#convergesToInsertionOrder

<a id="b3"></a>
### B3: Publish the ordered result of included requests

A publication includes exactly the available requests in the supplied
included classes and the available requests acknowledged by earlier
publications. Other requests remain available for later publications.
The publication folds these requests in submission order. A setter can
carry earlier adjustments from a previously calculated value, including a
value that never appeared on the host. Apply those adjustments before the
request, omitting any adjustment already included in the result. Apply any
new same-component adjustments from the current attempt last. Adjustments
made during that attempt are acknowledged when it includes all available
requests.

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
The replay bound is the number of setter calls in the captured trace. The
trace schema must hold and one behavior must consume the trace in full,
witnessed by a counterexample to `NeverAccepted`.

TLA tree/l0/update-queue/TraceUpdateQueue.tla#WellTyped
TLA tree/l0/update-queue/TraceUpdateQueue.tla#NeverAccepted

<a id="b5"></a>
### B5: Exhaustively replay bounded sequences

Prose-only for model-property pairing. In strict mode the kit runs Q29's
finite alphabet against each requested build and host mode. It enumerates
every word of lengths zero through four in deterministic breadth-first
order. The alphabet is urgent functional append, two transition functional
append groups, urgent identity, urgent value replacement, deferred
render adjustment, yield, restart, commit, and flush. Switching transition
groups advances the host microtask boundary. Restart submits a sync prop
refresh, which can interrupt deferred work. Commit runs until the next
paint, and flush drains all work. Yield and commit can be idle. Each case
gets a fresh root and a final drain.

The TLA trace matcher compares all publications, including intermediate
ones. Repeated equivalent projections can share a model-check result.
The gate treats an unclassified mismatch as a failure, minimizes failing
words by deletion, and replays the minimized witnesses on all four builds
and both hosts. Any exception is keyed by its recorded ruling ID. Generated
traces are temporary. Reports store the bound, deterministic checker seed,
sequence and result counts, and measured wall time.

With ten symbols, the bound runs 11,111 sequences per configuration and
88,888 across the full matrix. A pinned production mutation-host trial
took about 51 seconds. The generated self-test uses the same alphabet and
bound to find counterexamples for every model mutant and the mutated React
bundles.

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
- B3, DOCUMENTED (ordered updaters and same-component setters). `Docs useState#updating-state-based-on-the-previous-state`,
  `Docs useState#caveats`, and `Docs useState#storing-information-from-previous-renders`.
- B3, COMMENTED (skip and replay, retention and previously calculated values).
  `Source packages/react-reconciler/src/ReactFiberHooks.js:1380@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberHooks.js:1623@f732f2ad70f3`.
- B4, DERIVED (schema and complete-match checks).
- B4, OBSERVED (probe projection and R-010). The pinned mask uses
  `Source packages/react-reconciler/src/ReactFiberLane.js:43@f732f2ad70f3`.
  `Source packages/react-reconciler/src/ReactFiberLane.js:199@f732f2ad70f3`
  describes selection of a single deferred class.

## Invariants

- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueue.tla#screenMatchesReference
- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueue.tla#requestsRemainAvailable
- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueue.tla#convergesToInsertionOrder

## Model

The exhaustive model uses one hook, two symbolic priorities and at most four
setter calls per execution. Append updaters give each request a distinct
observable effect. Value setters replace the accumulated result. Identity
updaters exercise eager equality. Yields leave
the attempt available for a later commit or discard. Progress depends on
the environment draining updates. The trace model checks the same
transition system against per-run observations.

`UpdateQueueContract.tla` takes an initial value and pure `Apply(value,
request)` operator. Library models supply requests with increasing integer
IDs, call `Submit(request, requestClass, prepared)` for a state setter, and
compose `Publish(includedClasses, boundary, adjustments)` with their
observation of a new value. Supply as `prepared`
the sequences of same-component adjustments that may have contributed to
a previously calculated value available to that setter, including
calculations that were never published. Represent each setter invocation
with the same ID wherever it contributes. Submission allows inheriting one
such sequence or proceeding without it. The publication boundary identifies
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
acknowledgements determine the selected IDs.

Q28 leaves numeric lanes, expiration and the scheduler to Plan 3. Plan 4
composes the queue with lanes and the render phase, including the policy
for selecting classes. The refinement check passes the bounded hook
attempt's chosen classes to the contract and checks the IDs actually
applied alongside the published value.

## Rulings

[R-002](../docs/support/rulings.md#r-002) records the result of a
render adjustment published while an earlier request was deferred.
[R-003](../docs/support/rulings.md#r-003) records inheritance from an
unpublished value.
[R-004 through R-006](../docs/support/rulings.md#r-004) record the model
corrections for silent commits, setter invocation order and eligibility
during an unchanged attempt.
[R-007 through R-009](../docs/support/rulings.md#r-007) record the model
corrections for eager evaluation after an earlier identity was read,
distinct deferred classes and a yield after a silent commit.

## Verification and completion

Run `pnpm check` for exhaustive checking, refinement and model mutants.
Run `pnpm check:pairing` and `pnpm check:llp-refs` for the two-way mapping.
Run `pnpm check:gate --mode both --host both` and `pnpm check:self-test`
for real traces and the staged drop-replay-copy React bundles. Regenerate
the four committed build reports with
`pnpm conformance --strict --mode both --host both --write-reports`.
