# Class update queue and callbacks

**Type:** Explainer
**Status:** Active
**Systems:** React class components at the pinned reconciler build

## Intent and status

Class updates reuse the publication contract from LLP 0010. The
payload operator and callback obligations are the class-specific
parts. The model covers a visible mounted instance with stable
props during the priority-rebase word. The class lifecycle branch
checks how a render supplies new props and consumes the force flag.

## Behaviour

### B1: Rebase the selected requests in insertion order

A render saves the state before its first skipped request. Later
processed requests stay in the replay suffix and run again when the
earlier request becomes eligible. A discarded attempt leaves the
published state and all outstanding requests available. The candidate
state equals the state produced by the existing queue contract's
ordered fold of acknowledged and newly eligible requests.

TLA tree/l0/class-queue/ClassQueue.tla#CandidateMatches

`CandidateMatches` compares the ready candidate's state with a fold
over entries below its cutoff that are acknowledged or eligible for
the selected classes. Preservation on discard comes from the
`Discard` action, which clears only the candidate. The predicate
compares state results and leaves submission and publication
enabledness to the action guards.

### B2: Carry force requests without a state write

An applied force request sets the force flag for that attempt and
leaves state intact. An already processed force request in a replay
suffix still sets the flag when it is read again. A skipped force
request has no effect on the current attempt.

TLA tree/l0/class-queue/ClassQueue.tla#ForceMatches

The check counts selected force requests in the scanned suffix. A
force request already absorbed into the saved base is outside that
suffix and contributes no flag.

### B3: Retire callbacks at the commit that selects their requests

A selected request with a callback carries that obligation into
layout, in queue visitation order. A replay clone cannot add the
callback again. Discard leaves the obligation associated with its
original request. A layout flush accounts for the pending callbacks
once, even if the render decision is a bailout.

TLA tree/l0/class-queue/ClassQueue.tla#CallbackPlan
TLA tree/l0/class-queue/ClassQueue.tla#CallbackDelivery

`CallbackPlan` checks the exact sequence of selected, unacknowledged
callback IDs in the ready candidate. `Publish` copies that sequence
to layout and `Layout` appends it to the delivered log.
`CallbackDelivery` checks uniqueness and set equality on
`delivered \o layout`. This leaves intra-batch delivery order to the
actions and exact replay observations. The queue leaf has no render
decision. LLP 0312 checks the bailout case.

### B4: Publish the merged or replaced state at commit

An object payload merges its own enumerable fields. A function payload consumes
the accumulating state and next props, with the same merge rule. A
nullish partial result preserves state. An internal replacement payload
supplies the whole next state. An internal replacement function receives
the same accumulating state and props as a merge function. `PayloadSemantics`
checks fields and domains over three explicit input states, including one
without an `x` field. It uses the configured arguments, keys and kinds.
`PublicationMatches` compares the published value with the fold over all
acknowledged requests. Prepare and discard preserve that value by their
action definitions. Both folds use the same `ApplyAt`. The field and
domain check supplies the separate payload expectations.

TLA tree/l0/class-queue/ClassQueue.tla#PublicationMatches
TLA tree/l0/class-queue/ClassQueue.tla#PayloadSemantics

### B5: Import the class actions with a caller-owned word

The fixed caller submits a deferred functional update and a
synchronous merge, discards an attempt, publishes the synchronous
selection, and replays both through completion. It checks intermediate
state and callback order at positions 7 and 10 with the explorer
budget at zero. `CallerProgress` checks `ENABLED Advance` at every
nonterminal position. The word can complete, and the specification
also admits indefinite stuttering.

The driver advances exactly one position per call. Both submissions,
the discarded sync selection, its replacement and the final combined
selection are checked before and after publication. A fixed merge of the
current props produces the same final value as the functional append,
so the caller also checks the request records themselves.

TLA tree/l0/class-queue/ClassQueueCaller.tla#CallerProgress
TLA tree/l0/class-queue/ClassQueueCaller.tla#CallerObservesRebase

### B6: A submission during queue processing can join the current scan

The pinned unsafe updater fixture schedules one update from the first
updater on the lane being processed. The scan reads that pending entry
before publishing. This differs from scheduling from the component's
render method after its queue processing. Development warns about the
side effect. The model covers this one guarded same-instance submission
under its fixture schedule. `JoinedScan` checks an expanded cutoff,
the joined merge's `y` value and inclusion of its callback ID in
the candidate. Publication of that candidate uses the ordinary path.

TLA tree/l0/class-queue/ClassQueue.tla#JoinedScan

## Sources

- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:45@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:588@f732f2ad70f3`.
- TESTED B1 and B5, `Test packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js "when rebasing, does not exclude updates that were already committed, regardless of priority (classes)"`.
- COMMENTED B2, `Source packages/react/src/ReactBaseClasses.js:85@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:455@f732f2ad70f3`.
- COMMENTED B3, `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:614@f732f2ad70f3`.
- TESTED B3, `Test packages/react-reconciler/src/__tests__/ReactClassSetStateCallback-test.js "regression: setState callback (2nd arg) should only fire once, even after a rebase"`.
- COMMENTED B4, `Source packages/react/src/ReactBaseClasses.js:56@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:386@f732f2ad70f3`.
- TESTED B6, `Test packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js "updates triggered from inside a class setState updater"`.
- The [pinned reading](0311-class-update-queue.explainer.md#class-replay-profiles) records the implementation and test paths.

## Invariants

- INV-UPDATES and INV-RESUME compare each ready candidate with the selected fold, including candidates prepared after discard. TLA tree/l0/class-queue/ClassQueue.tla#CandidateMatches
- INV-ATOMIC applies to the publication of the class state. TLA tree/l0/class-queue/ClassQueue.tla#PublicationMatches
- INV-EFFECTS applies to the partition of owed and delivered callbacks. TLA tree/l0/class-queue/ClassQueue.tla#CallbackDelivery

## Model

`ClassPayload` defines the payload operation. `ClassQueue` instantiates
`UpdateQueueContract` and scans its own saved state and replay suffix.
The proof step for the scan is to split the ordered request log at its
first skipped entry. The saved base accounts for the prefix. The
retained suffix includes skipped entries with their classes and
processed entries marked for unconditional replay. Undrained requests
follow that suffix. With fixed props, applying the selected entries of
this representation in order recovers the selected fold. At publish,
`drained` moves to the last entry below the cutoff, and the new
base and retained suffix describe that processed prefix. At discard
those fields stay fixed. A replay clone contributes its payload
and, for a force entry, the flag. Its ID is already acknowledged,
so it adds no callback. A normal submission can append when a
candidate is ready or layout is pending. It stays outside that
candidate's cutoff, and a new prepare waits for pending layout to clear.
The same-scan action explicitly extends the cutoff.

## Rulings

The finite profiles and limitations are recorded in R-130.

## Verification and completion

Run `react-tla check --only ClassQueue --only ClassQueue.alt --only ClassQueueCaller`.

- `ClassQueue.cfg` admits three requests with merge, append and force,
  argument `1` and props step `2`. `ClassQueue.alt.cfg` admits two requests
  and adds object replacement, functional replacement and a nullish result,
  with argument `0` and props step `1`. Both enumerate two keys, two
  eligibility classes and optional callbacks. The class sets for prepare
  are sync only and sync plus defer.
- In either profile, submit a deferred append followed by a synchronous
  merge or force with a callback. Prepare sync only, discard, prepare
  again, publish and lay out, then prepare both classes. This reaches
  the retained-suffix and replay-callback guards. A synchronous force
  in that suffix contributes the flag again, whereas a first deferred
  force contributes no flag in a sync-only attempt. To reach
  `JoinedScan`, submit a first synchronous append, prepare sync,
  then take `SubmitDuringScan` while one request remains in the budget.
- `ClassQueueCaller.cfg` imports actions for ten steps with
  `MaxCalls = 0` and empty kind and argument sets. That budget limits
  exploration through `Next`. Explicit submits use caller arguments.
  All three configs disable deadlock checking and add no fairness.

The pinned checkout replay is
`NODE_ENV=development pnpm exec node tree/l2/class-reconciler/conformance.mjs queue-and-composition main development mutation`.
The runner also accepts `release`, `production` (matching `NODE_ENV`)
and `persistence`. The six shared words check rebase, interruption,
object replacement, functional replacement, same-scan submission
and a null updater result. The runner checks exact published state and
callback sequences, and rejects a duplicated callback history.
Both the queue replay and its composition require a witness starting
at position zero and advancing once for every scripted action. The
composition counts sealing and mutation as separate actions. Its steps call imported actions directly with zero explorer
budget and fixture arguments, including arguments outside the configs.
The checked-in current-pin reports ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/grey-box-bd1b10d8245d-development.json`)
and release reports ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/black-box-19.3.1-development.json`)
have passing rows for both modes and hosts. The source citation revision
also has separate archived reports ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/grey-box-f732f2ad70f3-development.json`).

This supports queue safety for visible fixed-props instances in the
checked words and profiles. Hidden callbacks, changing props across
rebase and unbounded request histories are open. For a queue rewrite or
a library relying on eventual callback service, prove preservation of
enabled publication and layout as well as their results. For example,
locally blocking publication whenever the retained suffix is nonempty
preserved the alternate's state invariants and failed the fixed
caller's `CallerProgress`. A separate service premise is needed for
eventual delivery.

<!-- Ruling records -->

## R-130

package, finite verification. The class queue and updater run with a three-request
primary alphabet (merge, functional append and force) and a two-request
alternate (also object and functional replacement and a nullish result). Both cover
two eligibility classes, an optional callback on each request, and
discard or publication. Everystate exhausted 313,237 primary states,
24,685 alternate states and 11 fixed-caller states. The fixed caller
uses a zero explorer budget and checks the intermediate synchronous
result before rebase. The named model mutants were rejected.

Pinned and release class traces check the merge, functional append,
nullish result, internal replacement, force and interruption programs
with mutation and persistence hosts in development and production.
The callback replay rejects a duplicated callback history. The pinned
one-updater recursive submission fixture joins a same-lane append to
the current scan and development reports the update-function warning.
The mock scheduler's paint boundary can let both commits drain into a
single observation, obscuring the intermediate commit. The replay
drains synchronous work separately from the scheduled deferred task. The exhaustive profiles use stable props, one visible
instance and simple field payloads. They give no cutoff for longer
histories, hidden callbacks or changing props across a pending rebase.

## Class replay profiles

| Surface | Source at the pin | Evidence for the model |
| --- | --- | --- |
| Base API | `packages/react/src/ReactBaseClasses.js:19–138` | Public setState accepts a partial object, function, null or undefined, and accepts a callback. Public forceUpdate has no state payload. The modern prototype has only a development warning getter for replaceState. |
| Updater and state | `packages/react-reconciler/src/ReactFiberClassComponent.js:129–293,705–852,1004–1185` | Each updater attaches a requested lane. The internal replacement operation is available to legacy state-assignment compatibility and the pinned tests through `this.updater`. Derived partial state merges before the update decision and persists to queue base state only after all lanes are drained. The force flag bypasses the custom and PureComponent decisions. Context can force a render even after a negative decision. A bail-out still retains next instance state and props. |
| Queue | `packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:12–85,223–274,386–466,487–693,711–769` | Transfer pending entries to both lists; skip by render lanes; keep the first skipped base state; replay processed clones without their callbacks. A function receives the accumulating state and next props. Ordinary updates merge, a nullish result keeps the state, and replacement swaps the entire state. An updater that enqueues work during processing is a distinct render-phase path and is warned against. |
| Render and commit | `packages/react-reconciler/src/ReactFiberBeginWork.js:1558–1762`, `ReactFiberCommitWork.js:589–626,1358–1420,1671–1696`, `ReactFiberCommitEffects.js:339–495,517–565,634–714,731–748` | Before-mutation snapshot reads old DOM and receives committed previous props/state. Layout calls didMount/didUpdate before state callbacks, passing the stored snapshot to didUpdate. Unmount calls willUnmount on deletion. An update from render itself is scheduled as further work and differs from a hook render-phase retry. |
| Pure comparison | `packages/shared/shallowEqual.js`, `packages/shared/objectIs.js`, `packages/react/src/ReactBaseClasses.js:126–148` | Check identity first, then own enumerable string keys and Object.is on values. Key order and inherited/nonenumerable properties are immaterial; nested objects compare by identity; NaN equals itself and signed zeros differ. |

[LLPs 0311–0314](0311-class-update-queue.explainer.md) pair
the class models with the published queue, render/commit and reconciler
contracts. R-130 through R-133 describe the checked profiles. The
[search ledger](../conformance/class-components-bound-evidence.ndjson) records the main,
alternate and zero-budget caller for each of the four executable
model groups. Thirty-two named model mutants exercised the checks.

The strict gate grades queue and composition replay, lifecycle replay
and shallow comparison separately, with 24 rows spanning both builds,
modes and host modes. The queue and composition runner uses six shared
fixture words. The lifecycle runner uses six words, and the shallow
runner checks eight pairs for props and the same eight for state.
The queue's pinned traces also observe the reconciler commit lanes.
