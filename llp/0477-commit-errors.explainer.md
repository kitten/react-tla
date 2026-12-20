# Commit errors and boundary recovery

**Type:** Explainer
**Status:** Active
**Systems:** Class lifecycles, layout and passive effects, refs and boundary recovery

## Intent and status

CommitErrors checks one synchronous throw in componentDidUpdate,
componentWillUnmount, ref detach or layout or passive setup or cleanup.
The nearest still-mounted boundary schedules synchronous recovery. The
commit finishes before fallback. An unhandled error empties the root.

Failed setup skips later setups in that component's current list.
Earlier installations survive until removal. Each cleanup runs once,
even if it throws, and later cleanups continue. Recovery clears refs
and discards state. A healthy keyed remount starts fresh.

The ordinary effect actions assume returning callbacks. The boundary
contract alone checks settled outcomes. The separate three-slot caller
excludes multiple faults, async rejection, reentrancy, Strict Mode replay,
hidden trees, insertion effects and legacy catch-only boundaries.

## Boundary contract

The [caller](../tree/l2/reconciler/CommitErrors.tla) uses a mutation host.
A class wraps a stateful function and its host child. A sibling function
records setup in both phases. Both class boundaries, when present, implement
`getDerivedStateFromError` and `componentDidCatch`. The input fixes the
throw site, slot, mount or update, and which ancestors survive. All
successful primary setups return a cleanup. Each update of their shared
dependency changes all three slots in both phases. A local state update
alone leaves dependencies equal. The primary's callback ref either returns
a cleanup or accepts null. Both detach variants release the tracked handle
before throwing. Arbitrary writes inside user callbacks are outside the
claim.

The render-error [leaf](0023-error-boundaries.explainer.md) and
[upward caller](0023-error-boundaries.explainer.md#b6) share
`ErrorBoundariesContract!Handler` with this caller. The render profiles
start at the throw site or outside a failing fallback. Here capture
starts at the surviving ancestor. `ClassCommit` supplies the same update and unmount conditions
as [ClassLifecycle](0312-class-lifecycle.explainer.md#b3).
[CompositionCommit](0460-composition-commit.explainer.md) checks
returning callbacks. Here the caller opens each phase, services individual
callbacks, and gives the attempted primary effect list to the same commit,
attachment and root contracts. This leaves the admitted public operations
and their premises unchanged. CommitErrors is an internal profile. It
uses private effect helpers and ClassCommit, which are outside the
consumer import audit.

## Recovery eligibility

| Site | Eligible observation | Stop condition |
| --- | --- | --- |
| Render or failing fallback | [Render boundaries](0023-error-boundaries.explainer.md#b4-capture-walks-outward-from-the-throw-site) search outward from the fault | A boundary cannot recover its own failing fallback |
| componentDidUpdate, componentWillUnmount or ref detach | [Capture](#b1) starts at the first still-mounted ancestor | Removed boundaries cannot catch the failure |
| Layout or passive setup | [Effect accounting](#b2) retains earlier installations and skips the rest of that setup list | Never invent cleanup for a failed installation |
| Layout or passive cleanup | [Consume once](#b2) clears the slot before calling cleanup and permits later cleanups | No second attempt after a throw |
| Event listener, async rejection, throwing recovery handler or reentry | Outside this profile and the [ordinary dispatch](0308-dom-event-dispatch.explainer.md#model) premises | Require independent evidence before assigning a recovery target |

For example, reject the proposed input `<<"click","inner",2,FALSE>>`.
It is absent from `CommitErrors!Inputs`. Reclassifying it as a layout
fault would change the callback site. The same limit covers two
independent failures in one commit. The checked order is capture,
[finish the current work](#b3), then [fallback or root replacement](#b4).
Completion assumes weak fairness of service and a supplied reset.
See [lane evidence](#r-411), [setup versus cleanup](#r-412) and
[the slot bounds](#r-413).

## Behaviour

<a id="b1"></a>
### B1: Schedule at the first eligible mounted ancestor

A synchronous throw schedules recovery while the current commit or
flush still owns its work. The pinned commit path enqueues a synchronous
capture update. The separate render-error retry branch tests for
`RootErrored`. The replay does not count render attempts. An update can
reach the inner handler or an unhandled root. A deletion can additionally
remove an inner boundary with its subtree. Skip it and select the outer
handler, or the root if the deleted boundary was the last one. Check
the selected target against the fixture topology. Apply the settled
error contract with deleted positions masked, keeping original position
numbers. The report belongs to the recovery publication.

TLA tree/l2/reconciler/CommitErrors.tla#Capture

<a id="b2"></a>
### B2: Account for attempted callbacks and installed cleanups separately

On mount or dependency replacement a setup throw at slot i leaves only
the preceding successful setups installed in that phase. Include the
throwing call in the observed list. On replacement or deletion take each
installed destroy out of its slot before calling it. Even a failed
destroy leaves the slot clear and advances to the next callback.
Replacement setups can then install new destroys in those same slots.
Recovery owes exactly the surviving installations by phase and generation.

TLA tree/l2/reconciler/CommitErrors.tla#EffectAccounting
TLA tree/l2/reconciler/CommitErrors.tla#ConsumeOnce

<a id="b3"></a>
### B3: Finish the current commit before servicing recovery

Mutation runs outgoing layout cleanups and detaches removed refs.
Publication precedes layout setup and the enclosing class update.
Passive cleanup precedes passive setup in the flush. A failed layout
setup still permits the class update, sibling and passive work. A failed
class update still permits the sibling. Even a failed detach permits
publication and remaining passive work. The next ticket waits until
layout and any passive work have finished. For each stimulus compare the
entire [host trace](../tree/l2/reconciler/observe-commit-errors.mjs)
with the completed model history, including the throwing invocation,
publications, notifications and settled snapshots.

Under weak fairness of the next service step, each admitted fixture
reaches the healthy remount. The stimulus supplies the reset. The claim
does not require an application to request one.

TLA tree/l2/reconciler/CommitErrors.tla#CommitContinues
TLA tree/l2/reconciler/CommitErrors.tla#Completes

<a id="b4"></a>
### B4: Retire state and attachment at replacement

Removal ends the primary's lifetime at mutation. A deletion can already
have published a temporary host and retired the primary before recovery.
In that case avoid a second detach or cleanup. A caught recovery publishes
the selected fallback and then reports and notifies that class. Root
recovery publishes empty and reports uncaught. Both release the state
cell and leave the tracked ref clear. A healthy keyed remount allocates
a new lifetime, reads the initializer and attaches a distinct host.

TLA tree/l2/reconciler/CommitErrors.tla#Replacement

## Sources

- B1 distinguishes `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1220@bd1b10d8245d` from the commit capture path.
- B1 and B4 use `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4920@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberThrow.js:88@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberThrow.js:105@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberBeginWork.js:1879@bd1b10d8245d`.
- B1 and B3 use `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:489@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:750@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:868@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:898@bd1b10d8245d`.
- B2 and B3 use `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:140@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:248@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:907@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4795@bd1b10d8245d`.
- `Test packages/react-dom/src/__tests__/ReactErrorBoundaries-test.internal.js "picks the right boundary when handling unmounting errors"`, `Test packages/react-dom/src/__tests__/ReactErrorBoundaries-test.internal.js "catches errors in componentDidUpdate"` and `Test packages/react-dom/src/__tests__/ReactErrorBoundaries-test.internal.js "catches errors thrown while detaching refs"`.
- `Test packages/react-reconciler/src/__tests__/ReactIncrementalErrorHandling-test.internal.js "does not interrupt unmounting if detaching a ref throws"`.
- `Test packages/react-dom/src/__tests__/ReactErrorBoundaries-test.internal.js "catches errors in useEffect"` and `Test packages/react-dom/src/__tests__/ReactErrorBoundaries-test.internal.js "catches errors in useLayoutEffect"`.
- `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "handles errors in create on mount"`, `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "handles errors in destroy on update"` and `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "should skip unmounted boundaries and use the nearest still-mounted boundary"`.

## Invariants

Capture checks routing and the pending synchronous request. EffectAccounting
compares attempted lists and installation vectors to prefixes calculated
from the stimulus. ConsumeOnce checks the take and invoke transitions.
CommitContinues checks the phase handoff and complete faulting word.
Replacement checks lifetime, state, reports, host and ref observations.
The finite service path is deterministic after the initial choice.
Deadlock checking is on, with a self-loop only at completion. Completes
assumes weak fairness of the unique enabled service step. No wall-clock deadline follows.

## Model

The non-mount histories start at zero and set state to seven. The fault
then occurs on dependency replacement or deletion. Initial setup faults
start directly with an empty inventory. A generation identifies the
original, changed or remounted setup. Each phase has a separate vector
of three generation IDs with zero for no installation. The caller uses
the slot coding of EffectsContract separately per phase. It projects
primary calls onto RenderCommitContract and ReconcilerContract. Class,
sibling, ref and report rows are checked in the combined trace.
CommitPhaseContract reserves passive service at Begin. EffectsRefsContract
tracks the committed ref at mutation and layout completion. Callback rows
inside the window record actual calls. Completion of the render that
supplies each ticket is a premise. The test observes the synchronous
flush and checks that draining host and scheduler work adds no rows.

## Rulings

[R-411](0477-commit-errors.explainer.md#r-411) covers commit recovery.
[R-412](0477-commit-errors.explainer.md#r-412) records the partial-list
behavior. See [R-410](#r-410) for the controls and [R-413](#r-413)
for the finite scope. [R-414](#r-414) covers the import audit.

## R-410

MODEL-CORRECTION. In the first caller, the mount failure at layout slot two
reached a throw and target one with the sync flag still false. Grouping
the disjunction on the right of the assignment makes capture mandatory.
The checker also rejected an unbound imported variable tuple, mixed
integer and string ref tokens and a layout branch missing the log reset.
Explicit local frame variables, symbolic ref tokens and a separate log
assignment resolve those errors. These are model construction failures.

The [source controls](../tree/l2/reconciler/commit-errors.mutants.mjs)
starve an admitted commit, misroute capture, suppress the sync request,
keep failed installations, continue a failed setup list, stop later
destroys, enter a destroy with its slot still armed, lose the sibling,
retain the host or restore old state. The replay controls remove a surviving layout cleanup, duplicate
a passive destroy, notify the deleted boundary or reuse state seven.
Each is an expected model or observation failure.

## R-411

INTENDED. The pinned search starts at the nearest mounted ancestor and
schedules SyncLane work. Both builds expose the original commit and the
later recovery before the synchronous flush returns. In the deletion
fixtures a removed handler never receives the report. Removing the only
handler gives the same empty recovery as an unhandled root. These
observations close the missing connection between R-131 and LLP 0023
for the B1 sites. The pin-only probe supplies a default-priority
faulting update at each of the eight sites. Both modes record the
DefaultLane commit (32) followed by SyncLane recovery (2) with the same
host observations as synchronous submission. The unmodified release
replay observes publication and callback order without inspecting lanes.

## R-412

UNDOCUMENTED. The pin guards setup around a list but guards each destroy
after clearing the stored callback. The B2 partial-list behavior is
source and replay evidence beyond the ordinary effect lifecycle. With
a middle setup failure both builds clean only the first new installation
in that phase. With a middle cleanup failure both finish the old list
and install all replacements on update. No allowance is required.
The three-effect reproduction compares both throw sites.

## R-413

Checked bound. The primary fixes the throw at slot two. The alternate
selects the first or last slot of the same three. Both include class
and ref failures. There are 30 and 46 inputs respectively, with 1,903
generated and 1,873 distinct states, then 2,943 generated and 2,897
distinct. The 14 class and ref cases repeat, giving 62 distinct histories.
No cutoff for other trees, callback counts or schedules is claimed.

## R-414

CALLER-CONTRACT-BREACH. The first implementation indexed every importer as
an example caller. The consumer audit rejected the render profiles'
private selection helper and the upward profile's private
`ReconcilerContract!Descriptions` call. Both now use the admitted
`Handler` relation, marking every eligible position as handling for
one capture step. The upward observer projects child descriptions locally.
Both render files pass the import audit. The commit-error profile
intentionally uses internal effect and class helpers. The lookup tests
require its internal label under all six imported contracts.

## Verification and completion

Run `react-tla check --only CommitErrors --only CommitErrors.alt --jobs 1 --workers 1`.
In a source checkout run `pnpm exec vitest run tree/l2/reconciler/commit-errors.test.mjs`.
Both profiles exhaust with an empty queue on native everystate 0.4.7.
The replay checks both profiles in development and production on the
stamped pin and unmodified React 19.3.1. Each stimulus selects its own
observed sequence. The generated replay checks exact equality at the
terminal state and counts one terminal self-loop per input.
