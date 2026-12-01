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

An idle state setter may cache the result of its updater. An eager identity
update can remain pending without scheduling a render. Later requests may
still be evaluated eagerly while the only pending requests are eager
identities. An included update with a cached result uses that value.

A conditional same-component render adjustment applies to the state of that
attempt. Discarding the attempt discards its adjustment. Committing the
attempt makes the adjustment part of the base state only when the attempt
skipped no requests.

TLA tree/l0/update-queue/UpdateQueue.tla#screenMatchesReference

<a id="b2"></a>
### B2: Preserve accepted requests

Every submitted event or transition update stays available until included
and contributes at most once to any published result. When the queue has
drained, the published state is the result of applying these updaters in
submission order, including adjustments that became part of the retained
state. Render adjustments in attempts that are discarded, or that publish
while an earlier request is deferred, have the lifetime described in B1.
See [R-002](../docs/support/rulings.md#r-002).

TLA tree/l0/update-queue/UpdateQueue.tla#screenMatchesReference
TLA tree/l0/update-queue/UpdateQueue.tla#requestsRemainAvailable
TLA tree/l0/update-queue/UpdateQueue.tla#convergesToInsertionOrder

<a id="b3"></a>
### B3: Publish the ordered result of included requests

A publication folds the included requests in submission order, then
applies any same-component adjustments made during that attempt. Every
publication includes requests acknowledged by earlier publications. An
adjustment becomes acknowledged when the publication includes all requests
available to it. Otherwise that adjustment contributes only to that
publication.

TLA tree/l0/update-queue/UpdateQueueRefinement.tla#RefinesPublicContract

<a id="b4"></a>
### B4: Match real build traces

Prose-only. The kit owns the input sequence and checks the host publications
and drain observations. Main also constrains the model with the observed
queue contents, eager values, base state, and render and commit priorities.
DevTools reports root lane sets after commit and the development build
emits scheduling-profiler markers. On the release the matcher searches
over hidden attempts and priorities within the scheduler windows opened by
the driver, using the host publications and the fixture's inputs. A trace passes when one behavior consumes it in full.

## Sources

- B1, COMMENTED. `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:45@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:1304@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:3708@f732f2ad70f3`,
  and `Source packages/react-reconciler/src/ReactFiberHooks.js:1623@f732f2ad70f3`.
- B1 and B4, TESTED. `Test ReactHooksWithNoopRenderer-test.js "resumes after an interruption"`
  and `Test ReactHooksWithNoopRenderer-test.js "discards render phase updates if something suspends, but not other updates in the same component"`.
- B2, DERIVED. @ref LLP 0003#invariant-catalogue and R-002.
- B3 and B4, DOCUMENTED. `Docs useState#updating-state-based-on-the-previous-state`,
  `Docs useState#caveats`, and `Docs useState#storing-information-from-previous-renders`.
- B3, COMMENTED. `Source packages/react-reconciler/src/ReactFiberHooks.js:1623@f732f2ad70f3`.
- B4, OBSERVED. The pinned mask uses `Source packages/react-reconciler/src/ReactFiberLane.js:43@f732f2ad70f3`.

## Invariants

- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueue.tla#screenMatchesReference
- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueue.tla#requestsRemainAvailable
- INV-UPDATES — TLA tree/l0/update-queue/UpdateQueue.tla#convergesToInsertionOrder

## Model

The exhaustive model uses one hook, two symbolic priorities and at most four
setter calls per execution. Append updaters give each request a distinct
observable effect. Identity updaters exercise eager equality. Yields leave
the attempt available for a later commit or discard. Progress depends on
the environment draining updates. The trace model checks the same
transition system against per-run observations.

`UpdateQueueContract.tla` takes an initial value and pure `Apply(value,
request)` operator. Library models supply requests with increasing integer
IDs, call `Submit(request)` for a state setter, and compose `Publish` with
their observation of a new value. The publication boundary identifies the
available prefix by request ID. The caller supplies any conditional
same-component adjustments made during the attempt. `Behavior(step)`
accepts the library's disjunction of these actions and permits stuttering.
The contract leaves the choice of when to publish and which new requests
to include to the surrounding model. The refinement check instantiates it
with append and identity updaters over the bounded hook model.

## Rulings

[R-002](../docs/support/rulings.md#r-002) records the result of a
render adjustment published while an earlier request was deferred.

## Verification and completion

Run `pnpm check` for exhaustive checking, refinement and model mutants.
Run `pnpm check:pairing` and `pnpm check:llp-refs` for the two-way mapping.
Run `pnpm check:gate --mode both --host both` and `pnpm check:self-test`
for real traces and the staged drop-replay-copy React bundles. Regenerate
the four committed build reports with
`pnpm conformance --strict --mode both --host both --write-reports`.
