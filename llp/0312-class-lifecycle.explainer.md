# Class state and lifecycles

**Type:** Explainer
**Status:** Active
**Systems:** React class components, visible client roots

## Intent and status

Compose class preparation, host publication and callbacks through the
same render/commit and reconciler contracts as LLPs 0040 and 0060.
The class queue handles mixed eligibility and replay in LLP 0311.
LLP 0023 supplies the existing boundary failure and recovery behavior.

## Behaviour

### B1: Apply queue state and derive before rendering

The queue applies the class payload with the incoming props. For an
attempt that applies derivation, the derived partial state merges with
that result. The checked derivation copies the incoming step into the
second state field. Mount and the modeled changed or forced updates
use this order.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#PreparedState

`PreparedState` compares the prepared props and the two modeled fields
with a recomputation from the previous state. Both sides use
`ApplyAt` from `ClassPayload`. The props update after a derived mount uses
an append with the incoming step and changes the derived field.

### B2: Keep the instance update and rendering decision distinct

Force and a changed observed context permit rendering even when a
custom update decision is false. A false decision can keep the host
output while next props and state become the basis of further work.
The pure decision compares the projected props and state. A
no-change shortcut in React may skip derivation and the custom
decision when the queue leaves state identity intact, props identity
and context are unchanged, and force is absent.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#RenderDecision

The model checks render counts for mount, force, changed context,
denial and the projected pure case. It abstracts the early shortcut
into `Affected` and the chosen commands. It has no observation of
the custom decision being called. Force bypasses it in the source
and fixture. The context fixture checks the rendered result after
veto.

<a id="b3"></a>
### B3: Snapshot the old publication and run callbacks in layout

An updating class snapshot sees prior props and state and reads the
host before mutation. The following didUpdate receives that snapshot.
The replay checks the snapshot by reference and compares the prior props
and state with the last published instance values, including vetoed updates.
Mount issues didMount following mutation. Removal calls willUnmount
before removing the visible subtree. An owed class callback follows
the same-instance layout lifecycle. The checked bailout still
publishes the instance state and services its callback.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#EffectOrder

At each active phase, `EffectOrder` checks which events are due and
requires exactly one of each. At seal it compares the snapshot with
the prior props and state and the still-visible host. After layout
it checks the callback payload against the published instance and
the didUpdate payload against the snapshot followed by the new host.
Event ordering is checked separately from occurrence.

### B4: Publish the visible result through the shared commit contracts

Preparation and pre-mutation snapshot keep the visible host
unchanged. The mutation publishes the whole selected host projection
and advances the model's published instance record. The fixed class
lifetime uses one keyed child in the reconciler's public frame.

The model checks each eligible example command and requires a rendered
attempt to allow both sealing and discard.

Every sealed ticket admits a step that publishes that ticket and opens
layout. Layout can then finish. The check establishes enabledness.
Eventual service requires a scheduling premise.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#AtomicHost
Discard must return the machine to idle with an empty speculative
trace. The budgeted follow-up must render its follow command. An
unchanged state cannot witness either choice.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#PublicationEnabled

`AtomicHost` relates the host to the commit screen, equates the
publication IDs, and checks the mounted bit against the presence of
the visible child. Before mutation it compares the published instance
record with the previous record. React also writes the live instance
fields during render work. The modeled boundary concerns the
publication record and the host observation, with a separate instance
update even when the host is unchanged.

### B5: Keep a request from render or layout for a later attempt

The pinned render-method fixture and the callback-created-work
fixture each create one further request. A later attempt consumes
it after the creating publication. The render-method case is a
development warning and describes pinned behavior for the guarded
fixture.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#FollowUp

The predicate checks the pending origin and local `ENABLED Follow`
when idle. `Offer` requires the pending follow-up to be offered before
another ordinary command. Discard of that attempt restores the origin.
With budget remaining, the predicate also checks that `Tick` admits
the follow-up. Service or publication of that request depends on the
schedule.

### B6: Order the legacy class phases

A legacy mount runs willMount before render. A props update runs
willReceiveProps before willUpdate, and willUpdate precedes render.
New lifecycle support suppresses the corresponding legacy methods.
This profile covers the ordered observations, with no state writes
inside those legacy methods.

TLA tree/l1/class-lifecycle/ClassLifecycle.tla#LegacyCallbacks

For a legacy class without derivation, `LegacyCallbacks` requires one
willMount on mount, one willReceiveProps on a props command and one
willUpdate on a rendered update. It excludes these events otherwise.
React's suppression also applies to a
class with getSnapshotBeforeUpdate and without derivation. The
modeled suppression fixture enables both.

### B7: Run a caller-owned mount, bailout and force sequence

The zero-budget caller mounts, commits a vetoed state change and
forces an update with the resulting state. It preserves the first
host value at the bailout, then observes the next snapshot and layout
order at the forced publication. Positions 8 and 12 check the bailout
state, host and callback followed by the forced host and event kinds.
`CallerProgress` checks that each prescribed next action is enabled.

The caller checks the operation and phase at every position, including
the forced update's snapshot of the vetoed state and unchanged host.
A context update can render the same values and callback kinds, but it
does not exercise a force request. The final update callback must receive
the recorded snapshot and the new host value.

TLA tree/l1/class-lifecycle/ClassLifecycleCaller.tla#CallerProgress
TLA tree/l1/class-lifecycle/ClassLifecycleCaller.tla#CallerObserves

## Sources

- COMMENTED B1, B2 and B6, `Source packages/react-reconciler/src/ReactFiberClassComponent.js:129@f732f2ad70f3`, `Source packages/react-reconciler/src/ReactFiberClassComponent.js:1004@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberCommitWork.js:589@f732f2ad70f3`.
- TESTED B3, `Test packages/react-dom/src/__tests__/ReactCompositeComponent-test.js "should call the setState callback even if shouldComponentUpdate = false"`.
- DERIVED B4 from LLP 0040 and LLP 0060.
- TESTED B5, ``Test packages/react-dom/src/__tests__/ReactCompositeComponent-test.js "should warn about `setState` in render"`` and `Test packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js "does not call callbacks that are scheduled by another callback until a later commit"`.
- DERIVED B7 from the imported actions and fixed caller.
- The [pinned reading](0311-class-update-queue.explainer.md#class-replay-profiles) records the implementation and test paths.

## Invariants

- INV-ATOMIC checks host and publication IDs, mount presence and the published instance record. TLA tree/l1/class-lifecycle/ClassLifecycle.tla#AtomicHost
- INV-EFFECTS checks before-mutation, layout and callback order. TLA tree/l1/class-lifecycle/ClassLifecycle.tla#EffectOrder

## Model

`ClassLifecycle` imports the payload operation and the two existing
publication contracts. The class trace records distinct snapshot,
mutation and layout steps. The queue model covers the multi-lane
rebase independently. The lifecycle model takes a single selected
payload per attempt and covers one mounted instance and its removal.

## Rulings

R-131 records the checked profiles and boundaries.

## Verification and completion

Lifecycle replay visits every action position, including each check of
the observed log. A shallow comparison is a single transition from
`none` to the requested profile.

Run `react-tla check --only ClassLifecycle --only ClassLifecycle.alt --only ClassLifecycleCaller`.
The main profile permits three offers and the alternate two, counting
discarded attempts. Both can mount a derived class, then separately
reach the props append, deny, force, callback origin, pre-mutation
snapshot and unmount guards. Both admit a legacy mount and the guarded
render-created follow-up (render mount followed by `Follow`).
Only the main profile admits the context, pure, guarded legacy and
legacy props commands. Reach those with a modern derived mount then
context, a render-fixture mount and its follow-up then pure, a
guarded legacy mount, and a legacy mount then legacy props respectively.
The pure command supplies the existing props and state fields and
exercises an equal projection. A callback-created request is marked
pending in both profiles, but the main profile has room for its later
offer after mount and callback. The twelve-step caller uses zero
budget and an empty exploration alphabet. Deadlock checking is off
and all three specifications permit stuttering without a fairness
premise.

The pinned checkout replay is
`NODE_ENV=development pnpm exec node tree/l2/class-reconciler/conformance.mjs lifecycle main development mutation`.
Repeat with the desired source (`main` or `release`), matching
`NODE_ENV` and mode, and mutation or persistence host. The six words
require complete trace matches through explicit actions, which use
zero budget and bypass `Tick`. Acceptance means reaching the
deliberately false end condition. The modified snapshot observation
is rejected. The current-pin ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/grey-box-bd1b10d8245d-development.json`)
and release ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/black-box-19.3.1-development.json`)
reports pass in both modes and hosts. The cited source revision has
separate archived results ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/grey-box-f732f2ad70f3-development.json`).

For a library consuming these lifecycles, the checked caller and
replayed traces support the recorded publication and callback
observations for one visible lifetime. StrictMode replay, hidden
subtrees, lifecycle exceptions and mixed-eligibility rebase with
changing props need additional contracts. A rewrite proof would have
to preserve required event occurrence and snapshot provenance as well
as order, and establish the same enabled follow-up steps under the
caller's schedule. The lifecycle model and queue model do not prove
that combined behavior.

<!-- Ruling records -->

## R-131

package, finite verification. FINITE CLASS PREPARATION, LIFECYCLE AND FOLLOW-UP.
The main lifecycle profile admits three attempts and the alternate
two. The configs fix the command alphabet and cover one class
lifetime, including mount, update and removal. Everystate exhausted
276 primary, 66 alternate and 13 zero-budget caller states. The named
mutants were rejected. Six lifecycle words replay on each
of the eight build, mode and host variants. The snapshot control
changes the observed snapshot and fails replay.

The initial model emitted a host publication event even for a
vetoed update whose callback ran without a host mutation. The
pinned report shows just the callback on that step, with the
updated instance state and previous host value. The model now
distinguishes logical instance publication from the host event.
The finite lifecycle check uses one admitted payload per attempt
and models a single guarded render- or callback-created request.
These profiles assume returning callbacks and exclude StrictMode replay
and hidden callback deferral. [CommitErrors](0477-commit-errors.explainer.md#b1)
shares the update and unmount guards and checks throws in
`componentDidUpdate` and `componentWillUnmount` through recovery.
[LLP 0023](0023-error-boundaries.explainer.md) covers render errors.
