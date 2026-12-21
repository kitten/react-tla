# Activity

**Type:** Explainer
**Status:** Active
**Systems:** Activity, retained state, effect lifetimes and Offscreen scheduling

## Intent and status

This L0 leaf covers a concurrent Activity with stable child identity,
non-suspending children and no Strict Mode effect replay. It separates
what a library can observe from how React schedules the hidden work.
It does not model removal, hydration, insertion effects, refs, effect
dependencies changing while visible, Suspense or starvation.

## Behaviour

<a id="b1"></a>
### B1: Visibility follows every enclosing Activity

A child is shown only when all its enclosing boundaries are visible.
Revealing the outer boundary alone does not expose an inner hidden child.
A hidden child may already have rendered and still be absent from the
visible output. The contract does not require it to have rendered.

TLA public/contracts/ActivityContract.tla#PublicDisplay

### B2: Hiding disconnects effects without removing the child

For one layout effect and one effect with stable dependencies, a visible
edge sets up each once and a hidden edge cleans up each once. Initial
hidden rendering does neither. The lists are separate and observed after
the effects for that visibility change have drained. This makes no
assertion about paint, inter-effect ordering, or the timing of passive
cleanup relative to publication.

TLA public/contracts/ActivityContract.tla#PublicEffects

<a id="b3"></a>
### B3: Hiding and revealing do not reset state

For the same child identity, a visibility change is not a state reset.
The observed value is the prior value with the admitted updates applied
in order. The explorer and replay represent those updates by integer
increments. This does not say when a pending request must be admitted.

TLA public/contracts/ActivityContract.tla#PublicState

### B4: A coordinated reveal does not expose a split pair

For the fixture that sends the same two successive values to the inside
and outside together, with the first outside value committed before
an urgent reveal and the second pair still deferred, the revealed
publication shows the first pair together. The later publication shows
the second pair together. The public relation checks equality at each
visible publication in this scenario. It permits disagreement while the
inside is hidden. This is not a general guarantee that any two state
updates are atomic, nor a proof of INV-TEAR for a library composition.

TLA public/contracts/ActivityContract.tla#PublicPair

### B5: Hidden work can leave the foreground turn

In this non-suspending case a hidden boundary encountered without
OffscreenLane does not visit its children. It carries the skipped work
and schedules another pass at OffscreenLane. Each foreground deferral
keeps the previously saved base lanes as well as the current selection.
The deferred pass may render and publish hidden host content without
starting the effects.

TLA tree/l0/activity/Activity.tla#HiddenDeferral

TLA tree/l0/activity/Activity.tla#CarryDeferredBase

TLA tree/l0/activity/Activity.tla#BackgroundResumes

<a id="b6"></a>
### B6: Distinguish carried work from still-tagged hidden updates

On reveal, include the saved base lanes for work that is no longer
tagged. A still-tagged update checks the root render selection, not
the widened child selection, so a carried lane cannot prematurely
admit a newer hidden update with the same lane. At the refreshed pin,
the root selection includes its entangled render lanes. Completing a
root lane clears its selected hidden-update tag. React can clear it
even when another update leaves the lane pending. The lane model tracks one
representative pending update, not a hook queue or the root's scheduler.

TLA tree/l0/activity/Activity.tla#RootAdmission

TLA tree/l0/activity/Activity.tla#RecoverDeferred

TLA tree/l0/activity/Activity.tla#ClearTagOnCompletion

### B7: Upward Activity composition with RenderCommitContract and ReconcilerContract

`ActivityReconcilerComposition.tla` composes `ActivityContract` upward with
`RenderCommitContract` (L1) and `ReconcilerContract` (L2) without altering any
existing module. Nested visibility changes, retained state updates, coordinated
reveal pairing, and effect connect/disconnect edges drive `RenderCommitContract`
(`Begin`, `Mutation`, `Layout`, `Passive`, `Paint`) and `ReconcilerContract`
(`Request`, `Publication`, `Layout`, `Passive`, `Paint`) while keeping the
Activity child's lifetime token unretired across hide and reveal transitions.
Foreground `OffscreenLane` deferral and lane-tag recovery remain in `Activity.tla`
(B5–B6), because `RenderCommitContract` and `ReconcilerContract` do not model
`OffscreenLane`.

Checked profiles:
- `ActivityReconcilerComposition.cfg` (`MaxDepth = 2`, `MaxCommits = 2`, `Changes = {0, 1}`): 1,393 generated, 957 distinct states.
- `ActivityReconcilerComposition.alt.cfg` (`MaxDepth = 3`, `MaxCommits = 2`, `Changes = {1, 2}`): 6,375 generated, 4,017 distinct states.

For each path and change under the commit limit, `Submit` and `Next`
must admit the same step. A pending request in the idle window can
begin its commit.

Every sealed ticket admits a step that publishes that ticket and opens
layout. Layout can then finish. An owed passive step can return to idle.
The check establishes enabledness. Eventual service requires a
scheduling premise.

TLA tree/l2/reconciler/ActivityReconcilerComposition.tla#ActivityContractAgrees
Submission must append a root request and retain its chosen modes and
change. An unchanged idle state cannot witness admission.

TLA tree/l2/reconciler/ActivityReconcilerComposition.tla#PublicationEnabled
TLA tree/l2/reconciler/ActivityReconcilerComposition.tla#IdentityRetainedAcrossVisibility
TLA tree/l2/reconciler/ActivityReconcilerComposition.tla#RefinesRenderCommitAndReconciler

## Sources

Tests on the React pin cover the behaviour and the scheduler distinction.

- `Test Activity-test.js "mounts without layout effects when hidden"`
- `Test Activity-test.js "defer passive effects when prerendering a new Activity tree"`
- `Test Activity-test.js "passive effects are connected and disconnected when the visibility changes"`
- `Test Activity-test.js "reveal an outer Activity boundary without revealing an inner one"`
- `Test Activity-test.js "revealing a hidden tree at high priority does not cause tearing"`
- `Source packages/react-reconciler/src/ReactFiberBeginWork.js:686@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberBeginWork.js:758@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1369@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberLane.js:939@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberLane.js:1083@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:778@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberLane.js:934@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2532@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:5026@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCompleteWork.js:280@f732f2ad70f3`

## Invariants

The properties paired above check visibility, stable effect lifetimes,
retained values, the reveal witness and hidden-work lane admission.

## Model

INV-TEAR and INV-STARVE at L1 are not claimed here.

`ActivityContract` has a last-observation variable for enumeration.
The contract catalogue library interface
admits `Display`, `Effects`, `Retain` and `Lifetime`. Bind `observation`
to a caller variable. These four predicates never read or write it.
Internal callers can also record events with `Offer`. Explicit configuration explorer bounds
are constants set in the configurations. Only `Next` and its enumerators
use those bounds. The primary checks paths of length one through two
and scripts of length zero through one over `{0, 1}`. The alternate
checks paths of length one through three and scripts of length zero
through three over `{0, 2, 5}`. Replay uses zero depth and change
budgets and an empty change alphabet.

For effects, supply the previous effective visibility (false before
mount) and the two lifecycle lists after the work drains. For state,
supply the previously observed value and the ordered updates admitted
for the same child. `Paired` checks two values from the same observation.
The caller establishes the update and reveal ordering in B4.

`Activity` is a separate lane abstraction. The environment supplies a
render selection, a dispatch or a lane completion. It does not promise
that the scheduler will select a particular lane next. Exploration uses
all nonempty subsets of urgent, ordinary, transition and Offscreen.
Dispatch and completion use only the three foreground lane tokens.
Later consumers can use the visibility, effect and retained state relations and combine
the lane-admission model with their own queue or scheduler assumptions.

## Rulings

[R-357](#r-357) records the library predicates. The paired-reveal case follows the pinned test's ordering.
[R-001](0019-external-store.explainer.md#r-001) qualifies the separate
external-store agreement claim. The Activity pair assumes coordinated
updates to its two observed values.

## Verification and completion

The model mutants cover exposing a descendant under a third hidden
boundary, leaving effects attached, resetting a retained value,
and accepting a split visible pair.

Lane and tag mutants cover rendering hidden work in the foreground,
dropping previously saved lanes on another foreground deferral,
retaining the saved lanes after an Offscreen pass, using carried lanes
for a tagged update, forgetting carried work, and failing to clear the tag.

Four scenarios replay lifecycle, initial prerender, nested visibility,
and coordinated reveal on the main pin and release, in both builds and
both hosts. Main additionally checks selected, committed and pending
lanes at the relevant turns. The planted React mutant forces a foreground
render into the hidden tree and is rejected by the initial-prerender
case. The exact same-lane collision is checked in the lane model.

<!-- Ruling records -->

## R-357

INTENDED in the contract catalogue. Hiding or revealing an existing Activity preserves
its child token. `Retain` applies admitted integer increments within
that lifetime. On a change of key with the parent, slot and types fixed,
`Lifetime` requires a fresh token even on return to an earlier key.
Pass only tokens retired before the step. For example, after replacing
token 1 with 2, a return to the original key satisfies
`Lifetime("b", "a", 2, 3, {1})`. Only after checking this replacement
add token 2 to the retired set for later steps. Supplying `{1, 2}` to
this check is incorrect because 2 is still the outgoing live token.
Initialize the new child independently.
The old library allow-list excluded these observations. B1–B3 support
the first three predicates and [LLP 0442 B5](0442-child-lifetime.explainer.md#b5)
checks keyed continuity against `Lifetime`. The public audit and
fault checks run in `test/consumer/consumer-observations.test.mjs`.
