# Strict Mode

**Type:** Explainer
**Status:** Active
**Systems:** React development Strict Mode, render phase, effects

## Intent and status

This leaf modifies one successful, visible function component operation.
It assumes the ordinary render and effect contracts in LLP 0014 and 0016.
It covers an ordinary mount, update (including equal dependencies), and
removal, with a fresh mount after removal. It does not cover errors,
suspension, render-phase updates, class lifecycle methods, individual hook
calculator invocation counts, ref callbacks, or Activity visibility.
Production and non-strict development are controls.

## Behaviour

### B1: Repeat the call, not the publication

For a pure component whose render completes in a single ordinary call,
development Strict Mode calls the body twice in the same render, using the
same current state. There is one publication of the resulting view. Removing
the component publishes the removal without calling its body. Production
does not add a call merely because the component is wrapped in Strict Mode.

TLA public/contracts/StrictModeContract.tla#PublicRender

TLA tree/l0/strict-mode/StrictMode.tla#RenderRefines

### B2: Check freshly installed effects

After ordinary setup, a fresh Strict Mode mount in development cleans up
layout then passive effects, then sets up layout then passive effects again.
Within each group, callbacks retain their ordinary order and identity.
The extra cycle is absent on a retained update, actual removal, outside
Strict Mode, and in production. An absent callback group contributes no
events. The ordinary update and removal callbacks still follow LLP 0016.

TLA public/contracts/StrictModeContract.tla#PublicEffects

TLA tree/l0/strict-mode/StrictMode.tla#EffectsRefine

### B3: Keep the extra cycle separate from ordinary publication

In these host observations, rendering precedes any ordinary layout cleanup,
which precedes publication. Ordinary layout setup and passive work follow
publication. The extra cycle follows all ordinary callbacks and introduces
no additional render or publication within the mount. It repeats callback
lifetimes without resetting component state. A resulting update is a
separate operation (B5).

TLA public/contracts/StrictModeContract.tla#PublicOrder

TLA tree/l0/strict-mode/StrictMode.tla#OrderRefines

<a id="b4"></a>
### B4: Upward Strict Mode composition with RenderCommitContract and ReconcilerContract

`StrictModeReconcilerComposition.tla` composes `StrictModeContract` upward with
`RenderCommitContract` (L1) and `ReconcilerContract` (L2) with `SM!NoWindow`
on every operation. Ordinary mount, retained update, and unmount publications drive
`RenderCommitContract` and `ReconcilerContract`, while development Strict Mode's
second body call and post-passive mount effect replay (`layout-clean ->
passive-clean -> layout-setup -> passive-setup`) stutter on both contracts. This
keeps `RenderCommitContract` and `ReconcilerContract` unchanged (their `Passive`
actions admit only ordinary passive logs) while checking that the extra render
and replay add no publication and preserve committed state, refs, and the full
`StrictModeContract!Allows` trace ordering.

Checked profiles:
- `StrictModeReconcilerComposition.cfg` (`MaxOps = 2`, `Values = {1}`, `HasLayout = {TRUE}`, `HasPassive = {TRUE}`): 248 generated, 183 distinct states.
- `StrictModeReconcilerComposition.alt.cfg` (`MaxOps = 3`, `Values = {1, 2}`, `HasLayout = {FALSE, TRUE}`, `HasPassive = {FALSE, TRUE}`): 11,160 generated, 7,672 distinct states.

The driver must admit each valid mount, update and unmount input,
both render stages when selected, the step from completed render to
commit, each selected replay step and completion.

Every sealed ticket admits a step that publishes that ticket and opens
layout. Layout can then finish. An owed passive step can return to idle.
The ticket must use the next root publication ID. Otherwise the host
and root could require different IDs for their shared paint step.
Both while passive work is owed and at idle, an unpainted frame must
admit joint paint of its visible ID without advancing the local operation.
A second render or replay step must leave both contract states unchanged,
including the painted ID. A separate paint remains possible between steps.
The negative control adds a joint paint choice to replay while keeping the
standalone paint and ordinary replay choices available.
The check establishes enabledness. Eventual service requires a
scheduling premise.

TLA tree/l2/reconciler/StrictModeReconcilerComposition.tla#StrictModeContractAgrees
Each admitted operation records its kind and value and leaves idle.
Each render appends its own value. Publication records the layout cleanups
and the publish entry. Layout setup and ordinary passive effects each run
in their own step. The four replay steps append only the corresponding
cleanup or setup entries, including an empty segment for absent effects.
Two controls preserve the final trace while delaying layout cleanup or
advancing passive setup. Completion returns to idle with one more operation
counted. Each nonstuttering
successor must follow the operation sequence or paint without changing
the local operation. The selected input fixes the request, previous
value, ticket and published frame. Only completion may replace the
Strict Mode event. It must report that operation’s mode, value, effect
lists and accumulated trace even if the previous event remains valid.
Exhausting the bound in idle permits stopping.

TLA tree/l2/reconciler/StrictModeReconcilerComposition.tla#PublicationEnabled
TLA tree/l2/reconciler/StrictModeReconcilerComposition.tla#DoubleRenderAndReplayAddNoPublication
TLA tree/l2/reconciler/StrictModeReconcilerComposition.tla#RefinesRenderCommitAndReconciler

<a id="b5"></a>
### B5: Account for store writes between cleanup and the second setup

On a development Strict Mode mount, a subscription can be absent between
its replayed cleanup and its second setup. The `replayWindow` field of
`Event` records the reader, outcome and store value at that second setup.
Use `NoWindow` (reader and outcome `"none"`, value zero) when there is
no such change. A `Window(reader, outcome, value)` claim requires a
value different from the mounted value.

- `"effect"` is a hand-written layout or passive effect subscription.
  Without a fresh read on subscribe it can miss the write (`"missed"`).
  When setup re-reads the store, its own state update shows the change
  (`"seen"`).
- `"store"` is `useSyncExternalStore`. It requires `"seen"`, including
  with a cached object snapshot.
- After `"seen"`, the next operation must be an update that publishes
  the recorded store value. `"missed"` imposes no constraint on the next
  operation. This is a safety condition. It does not force progress.

On the mutation host at React `bd1b10d8245d` and 19.3.1, the reader
rendered twice and published the mounted value once. The subscription
and a later passive effect ran setup, then cleanup, in declaration order.
The later cleanup wrote with zero listeners. Both setups ran again.
The effect without a fresh read kept the mounted value through an unrelated
update until a later store write. The store reader rendered the changed
value twice and published it once, with no further callbacks in that update.
With two writes, readers that saw the change published only the last value.
Writing back to the mounted value before setup caused no extra mount
render for any reader. Production Strict Mode and development without
Strict Mode had no mount cleanup and hence no window.

At the pin, `doubleInvokeEffectsOnFiber` disconnects effects and calls
`reconnectPassiveEffects`. Reconnection runs passive hooks again,
including `updateStoreInstance` after subscription. It calls
`checkIfSnapshotChanged` and, on a change, `forceStoreRerender` on
`SyncLane`. This check works even when no listener received the write.

The field covers one visible component and this mount gap only. B6 checks
a layout write before subscribe, an update that re-subscribes, two store
readers, and a render-phase write. The field itself still does not
describe those cells.

TLA public/contracts/StrictModeContract.tla#PublicWindow

TLA public/contracts/StrictModeContract.tla#PublicFollow

<a id="b6"></a>
### B6: Check the replay interleavings the field leaves out

Five cases run on a mutation host in development Strict Mode and in
production. Each case checks the settled host values. The scheduler
mock drives both uninstrumented reconcilers. The pinned run checks
the source HEAD and build stamp against `react.sha` and loads the
built package directly, ignoring the mutation harness bundle override.

A layout write during the first layout setup runs before either store
listener attaches. The parent and child publish 2. Each renders four
times in development and twice in production.

An update changes the `subscribe` identity for `useSyncExternalStore`
and the dependency of a handwritten effect subscription. Both cleanups
remove their listeners. A later cleanup writes with zero listeners.
Both subscriptions then attach again. The store reader rechecks and
publishes the new snapshot. The effect reader keeps 1. Development
mount replay already moved the store to 4, so the update publishes 5.
Production starts the update at 1 and publishes 4. A subsequent write
with two listeners moves both readers to 9.

Two sibling store readers exercise two different replay positions.
A write in the second reader's cleanup reaches zero listeners. A write
after the first reader reconnects reaches one listener. Both cases
publish 7 in each component. Production has no replay write and both
readers keep 1.

A render-phase `setState` publishes 3. Development records the render
sequence 1, 3, 3. Production records 1, 3.

The pin and React 19.3.1 agree on all five cases in both modes.
The public predicates for these projections take observed values,
plus independent inputs describing the schedule. `LayoutWrite` checks
the listener count, parent value and child value. `Resubscribe` checks
that the store reader takes the missed write, the effect without a
fresh read keeps its old value and both see the later notification.
`TwoReaders` compares the observed count against zero at disconnect
or one after the first reconnect. `RenderWrite` checks the body values
and publication for one changed local state update during render.
For an external write with notification deferred to a microtask,
see [LLP 0444 B1](0444-external-store-environment.explainer.md#b1).

TLA tree/l0/strict-mode/StrictModeResiduals.tla#LayoutInterleave
TLA tree/l0/strict-mode/StrictModeResiduals.tla#UpdateResubscribe
TLA tree/l0/strict-mode/StrictModeResiduals.tla#TwoReaders
TLA tree/l0/strict-mode/StrictModeResiduals.tla#RenderInterleave

## Sources

- `Source packages/react-reconciler/src/ReactFiberHooks.js:1782@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1789@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1843@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1922@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1941@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1963@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1974@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:5378@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:5172@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:4429@bd1b10d8245d`

- `Source packages/react-reconciler/src/ReactFiberHooks.js:565@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4192@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4738@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:5296@f732f2ad70f3`
- `Test ReactStrictMode-test.internal.js "should include legacy + strict effects mode"`

## Invariants

The paired properties check the completed render and callback observations.
There is no progress assumption and no L1 invariant in this leaf.
INV-REPLAY The layout write, the update re-subscribe, the two store readers, and the render-phase write match the dev and prod cells. TLA tree/l0/strict-mode/StrictModeResiduals.tla#LayoutInterleave TLA tree/l0/strict-mode/StrictModeResiduals.tla#UpdateResubscribe TLA tree/l0/strict-mode/StrictModeResiduals.tla#TwoReaders TLA tree/l0/strict-mode/StrictModeResiduals.tla#RenderInterleave

## Model

The state machine uses the public render actions to begin and complete one
walk. The extra body call leaves that walk unchanged. It uses the public
effects actions for ordinary installation, dependency changes and removal.
The validation cycle augments the ordinary callback lists without changing
the underlying effect state.

A caller constructs an observation with `Event`, tests it with `Allows`,
or records it with `Offer`. Supply development and strict flags, the
operation, the expected visible value, the ordinary layout and passive
lists, the observed event sequence and the replay window. Derive the
ordinary lists from the effect contract or the fixture's independently
specified dependencies.
Each callback entry pairs a setup or cleanup tag with an identity that
can include the captured value. Mount lists contain setups, unmount lists
contain cleanups, and retained updates can supply both groups or no work.

Write the caller's own `Init` with `Event`. The contract's `Init` is
private to its explorer. For a neutral first observation, the
[composition in B4](../tree/l2/reconciler/StrictModeReconcilerComposition.tla)
uses an unmount with no callbacks and just one publication.

```tla
VARIABLE observation
SM == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- observation
Init == observation = SM!Event(FALSE, FALSE, "unmount", 0, <<>>, <<>>, <<<<"publish", 0>>>>, SM!NoWindow)
```

This initial value records no render or effect work. Check it with
`SM!Allows(observation)` and use `SM!Offer(e)` for subsequent observations.

Use `SM!Window("store", "seen", w)` as the eighth argument for a changed
snapshot `w` during replay. `SM!Allows(e)` checks the individual event.
`SM!Offer(e)` also checks `SM!Follows(observation, e)` against the previous
event. A consumer using ordinary Strict Mode events without `SM!Window` must declare and justify
the premise `noReplayWindowWrites` under [Rule 5](0483-library-verification.guide.md#check-your-own-library-model).

The B6 projections alone do not assume that the B5 gap is empty.

The work profile uses two effect slots and dependency values zero and one.
It prepares retained cases with dependency zero and compares the completed
observation using callback lists from the imported effect actions. The
public explorer uses up to one callback identity per group with value
`{7}`, and up to three with values `{11, 19}` in the alternate profile
(R-127). The single value cannot reach a changed snapshot (2,353
generated, 49 distinct states). The alternate profile reaches both
readers and both outcomes (204,257 generated, 481 distinct states).
The work profile uses `Public!NoWindow` (1,608 generated, 1,604 distinct).

At zero explorer size with an empty value alphabet, ordinary fixtures
check each operation with `ENABLED Offer` from every reachable observation.
The two replay-window fixtures require the driver to offer each
operation in order and advance exactly one position. An enabled host
offer alone cannot rule out a driver that stops before the update.
The settled trace must discharge any pending `"seen"` obligation.

## Rulings

Build modes limits Strict Mode validation to
development. Explicit configuration keeps explorer bounds out of the caller relation.
R-184 records the B6 cells. [R-366](#r-366) exposes their projections.
Production is the control where mount replay
does not run.

## Verification and completion

The host fixtures cover combined, layout-only, passive-only, and ordinary
effects across mount, state change, equal dependencies, removal, and fresh
mount. For these fixtures the pin also checks that component calls occur
inside one synchronous render with one commit. The release uses host
observations only.
Named model mutants challenge render multiplicity, effect replay, and ordering.
Separate pinned bundle mutants skip the second body call and drop passive
cleanup from the validation cycle.

In a source checkout with built React run `pnpm exec react-tla conformance --source both --mode both --host both --leaf strict-mode`
for `window-effect` and `window-store` with their production controls.
Run `react-tla check --only StrictModeContract.alt` to check B5. `PublicWindow`
rejects a missed store snapshot, a production window and an update
window. `PublicFollow` rejects an update that ignores the seen value.
Run `react-tla check --only StrictModeResiduals --only StrictModeResiduals.alt`
for B6.

Run `pnpm exec vitest run tree/l0/strict-mode/residuals.test.mjs` to check
the observed host values, subscription events and render counts against
the same TLA+ model on both builds.

## R-184

Checked bound for the replay cases left open by StrictMode field. The original update
kept the store listener attached and had no effect subscription.
The original production layout model also counted one render where
React rendered twice. B6 now checks the full update subscription
sequence, both replay positions and each component's render count.
A forged single production layout render fails conformance.

The primary covers ten cells, 11 generated and 11 distinct states.
The alternate covers five cells, 6 generated and 6 distinct states.
Six mutants lose reader replay, miss a connected listener, copy the
store into the effect reader, skip re-subscription, collapse a render
or lose a production layout render. All were rejected.
The pin and React 19.3.1 agree on the B6 observations. The effect
reader misses the update write in both modes and recovers on the next
notification. StrictMode field's one-component mount field is unchanged.

## R-366

INTENDED within the public observation boundary. B5 describes the development mount gap. A
changing subscription also has a cleanup gap on update in production.
A handwritten effect that neither re-reads on subscribe nor receives
a notification there can stay stale. This is not a guarantee of
freshness from an ordinary effect. B6 checks four public predicates
for five interleavings independently of the B5 event field. The bounds
and six mutants in R-184 remain in force. All five cases on each
build and mode reject altered traces, including an incorrect listener
count on reconnect, a copied store value, a lost render and a stale
publication.

From an installed package run
`NODE_ENV=development node node_modules/@0no-co/react-tla/tree/l0/strict-mode/residuals.mjs release development`.
Change both occurrences of `development` to `production` for the control.
