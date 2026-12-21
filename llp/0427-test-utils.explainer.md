# Driving test events, tasks and Suspense retries

**Type:** Explainer
**Status:** Active
**Systems:** DOM event testing library, internal test utilities and Suspense test utilities

## Intent and status

Characterize the pinned helpers against a React DOM button, a mock task
queue and a callback that suspends once.

## Behaviour

<a id="b1"></a>
### B1: Mouse input and virtual activation

With pointer support, mouse down and up each follow a corresponding
pointer event. Without it, only the mouse events reach these listeners.
Release adds one click with detail one. An Enter keydown then a virtual
click deliver Enter and a click with detail zero.

TLA tree/l3/test-utils/TestUtils.tla#EventSequence

<a id="b2"></a>
### B2: Drain and compare work

A preexisting yield causes `waitForAll` to reject and clear the log.
A wrong expectation causes `assertLog` to throw and consumes that log too.
With an empty log, a microtask can schedule a callback that updates the
button synchronously. Waiting for its text succeeds and leaves no yield.

TLA tree/l3/test-utils/TestUtils.tla#TaskAssertions

<a id="b3"></a>
### B3: Retry in the same temporary dispatcher

A callback throws one promise, then returns a React element. Settlement
in either direction retries the callback. A resource created in the
temporary dispatcher keeps its identity across that retry and is new
in a second call. The original dispatcher is restored between attempts
and after completion. Throwing an ordinary Error rejects with that error.

TLA tree/l3/test-utils/TestUtils.tla#SuspenseRetry

## Sources

- OBSERVED B1, `Source packages/dom-event-testing-library/domEventSequences.js:199@bd1b10d8245d`,
  `Source packages/dom-event-testing-library/domEventSequences.js:316@bd1b10d8245d`
  and `Source packages/dom-event-testing-library/domEvents.js:274@bd1b10d8245d`.
- OBSERVED B2, `Source packages/internal-test-utils/ReactInternalTestUtils.js:92@bd1b10d8245d`
  and `Source packages/internal-test-utils/ReactInternalTestUtils.js:312@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-suspense-test-utils/src/ReactSuspenseTestUtils.js:13@bd1b10d8245d`.

## Invariants

From `start`, `Next` must offer `pointer`, `fallback`, `tasks`,
`resolve`, and `reject`. Each check pairs the availability of its cases
with their result assertions.

Compare listener order and detail, task order and button text, resource
numbers, element payload and dispatcher restoration. The adapter checks
the guard exceptions and the ordinary error identity.

## Model

TestUtils has two pointer settings, one task sequence and two promise
outcomes. Each branch reports one observation after the helper completes.

## Rulings

The driver records [R-293](#r-293) through [R-295](#r-295) under
Evidence review.

## Verification and completion

Run `react-tla check --only TestUtils` and
`pnpm exec vitest run tree/l3/test-utils/test-utils.test.mjs`.
Mutants omit pointer release, reverse task order and allocate again
on retry. Each violates its named property. Five traces pass and five
alterations are rejected per source and mode.

## R-293

Checked bound. TestUtils visits six states with one mouse sequence,
one task and one suspension per settlement direction. The helpers from
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` agree on the source build
and React 19.3.1 in development and production.

## R-294

Observation boundary. Both runs use the checkout's test helpers.
React DOM supplies actual listeners in jsdom and the text read after
the task. The Suspense callback creates a real element checked through
isValidElement. Only the cache and restoration checks additionally read
the shared dispatcher slot that the helper itself swaps. This grants
no public cache API or browser input synthesis guarantee.

## R-295

INTENDED. The scheduler assertions clear yields before reporting stale
or mismatched logs. The retry helper uses the same continuation for
both promise outcomes and rejects an ordinary thrown error. These
negative controls behave alike on both builds.
