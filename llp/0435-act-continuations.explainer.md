# Act scope exits and suspended continuations

**Type:** Explainer
**Status:** Active
**Systems:** React act, development queue, diagnostics and suspended reads

## Intent and status

Extend [LLP 0320](0320-act-queue.explainer.md) to unsound scope order,
error exits and a continuation that cannot finish synchronously. The
queue behaviours below require the development entry.

## Behaviour

<a id="b1"></a>
### B1: Exit two pending scopes

Attach to both returned thenables promptly. Completing the second
scope before the first gives their respective return values in
completion order without warnings. Completing the first before
the second still gives those values but reports an unsupported
overlap on each exit. Await each scope before starting another.

TLA tree/l3/act-continuations/ActContinuations.tla#ScopeOrder

<a id="b2"></a>
### B2: Preserve error identity and drain on the next success

A synchronous callback throw exits synchronously with the original
error. An async callback that queues a mount and then throws rejects
with the original error. At rejection the component has neither
rendered nor run its passive effect. Awaiting a subsequent successful
empty async scope observes render then effect before returning the
successful value.

TLA tree/l3/act-continuations/ActContinuations.tla#RejectionDrain

<a id="b3"></a>
### B3: Diagnose a missed async await once

The public entry exports act in development and omits it in
production. In development, delay awaiting a completed async
callback until the next host turn. The first such call reports a
missing await and the second is silent. Both still return the
callback value when awaited.

TLA tree/l3/act-continuations/ActContinuations.tla#AwaitDiagnostic

<a id="b4"></a>
### B4: Resume a suspended synchronous scope

A synchronous scope schedules a reader of a pending Promise. The
reader enters once before the call returns. No value or passive
effect appears yet. Promptly awaiting the scope and resolving the
Promise produces a second read, the ready value, then the effect
before the scope resolves with its callback value. In a fresh
process, waiting until the next host turn to attach reports a
suspension-specific missing await. The same continuation then runs.

TLA tree/l3/act-continuations/ActContinuations.tla#SuspendedQueue

## Sources

- OBSERVED B1, `Source packages/react/src/ReactAct.js:217@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react/src/ReactAct.js:55@bd1b10d8245d` and `Source packages/react/src/ReactAct.js:124@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react/src/ReactAct.js:77@bd1b10d8245d` and `Source packages/react/index.development.js:76@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react/src/ReactAct.js:151@bd1b10d8245d` and `Source packages/react/src/ReactAct.js:282@bd1b10d8245d`.

## Invariants

B1 checks saved depth, completion order and warning multiplicity.
B2 checks error identity and publication on recovery. B3 checks
entry availability and warning suppression. B4 checks the pending
prefix, warning timing and completed continuation. A pending snapshot
contains only the event list and diagnostics. Exactly one callback
result appears on completion. The public export snapshot contains
only the availability flag.

## Model

`ActContinuations` chooses a single scope pattern. The paired cases
start with two open scopes. Each exit compares the current depth
with the exiting scope's saved depth plus one, then restores that
saved depth. Depth is internal to the model. The mutation host
records return values, error identity, warnings, reads and effects.
The primary checks development and the alternate production.
Each invariant checks the initial choices for its scenarios. The next
observation must stay available at every nonterminal step and must
advance that scenario by one. No further observation is enabled after
the last step. Availability checks the continuation when driven and
does not require the caller to drive it.
The overlap case runs last. A separate process isolates the
one-time suspension diagnostic. The model gives no recovery rule
after overlap, no guarantee for arbitrary rejection chains and no
bound on time to resolve a Promise.

## Rulings

[R-325](#r-325) bounds the checks. [R-326](#r-326) covers diagnostics
and [R-327](#r-327) qualifies error recovery.

## Verification and completion

Run `react-tla check --only ActContinuations --only ActContinuations.alt`
and `pnpm exec vitest run tree/l3/act-continuations/conformance.test.mjs`.
The runs use development and production at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1.

## R-325

Checked bound. The primary exhausts 23 states and the
alternate two. All seventeen mutants fail. Sixteen traces pass and sixteen
changes to availability, warnings, error identity or continuation
delivery fail. Two scopes distinguish both exit orders. Two missed
awaits expose suppression. One pending read distinguishes yielding
from completion. No larger cutoff follows.

## R-326

Evidence review INTENDED. Both builds omit act in production. In development
closing the older scope first violates the depth check twice.
The overlap and delayed-await diagnostics are deliberate warnings
for unsupported testing patterns.

## R-327

Evidence review UNDOCUMENTED. In both development builds rejection bypasses
normal queue draining. The next successful empty scope can run
the outstanding mount and effect. B2 records this observation for
diagnosis. A consumer cannot assume rejection rolls back queued work
or rely on later recovery as a general scheduling guarantee.
