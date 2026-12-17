# Strict Mode

**Type:** Explainer
**Status:** Active
**Systems:** React development Strict Mode, render phase, effects
**Date:** 2026-12-04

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

TLA tree/l2/reconciler/StrictModeReconcilerComposition.tla#StrictModeContractAgrees
TLA tree/l2/reconciler/StrictModeReconcilerComposition.tla#DoubleRenderAndReplayAddNoPublication
TLA tree/l2/reconciler/StrictModeReconcilerComposition.tla#RefinesRenderCommitAndReconciler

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

### B6: Check the replay interleavings the field leaves out

Four cells, in development Strict Mode and in production, on one store.

A layout write during the first layout setup runs while no store listener
is attached. Both a parent and a child `useSyncExternalStore` reader then
publish 2. Development renders each component four times. Production
renders each twice.

An update that changes an effect dependency cleans up and subscribes
again. The cleanup writes the next snapshot while the store listener is
still attached and the hand-written state reader has already unsubscribed.
The store reader publishes the new snapshot. The hand-written state stays
at 1. Development mount replay has already moved the store from 1 to 4
before that update, so the update publishes 5. Production has no mount
replay, so the same update publishes 4.

Two store readers and a write in the child's replay cleanup, with no
listeners attached, publish 7 from both components in development.
Production does not replay, so the write does not run and both stay at 1.

A `setState` during the first render of the mounted value publishes 3.
Development records the renders 1, 3, 3. Production records 1, 3.

The pin and React 19.3.1 agree on all four cells in both modes.

TLA tree/l0/strict-mode/StrictModeResiduals.tla#LayoutInterleave
TLA tree/l0/strict-mode/StrictModeResiduals.tla#UpdateResubscribe
TLA tree/l0/strict-mode/StrictModeResiduals.tla#TwoReaders
TLA tree/l0/strict-mode/StrictModeResiduals.tla#RenderInterleave

## Sources

- `Source packages/react-reconciler/src/ReactFiberHooks.js:1782@bd1b10d8245d`
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1789@bd1b10d8245d`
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
event. A consumer that omits `SM!Window` must declare and justify
`noReplayWindowWrites` under [Rule 5](0002-using-llp-in-react-tla.guide.md#check-your-own-library-model).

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
The two replay-window fixtures offer operations in order and reject a
settled trace that ends with a pending `"seen"` obligation.

## Rulings

[Q15](0003-sources-and-rulings.explainer.md#q15) limits Strict Mode validation to
development. Q48 keeps explorer bounds out of the caller relation.
R-184 records the B6 cells. Production is the control where mount replay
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

Run `pnpm exec react-tla conformance --source both --mode both --host both --leaf strict-mode`
for `window-effect` and `window-store` with their production controls.
Run `pnpm check --only StrictModeContract.alt` to check B5. `PublicWindow`
rejects a missed store snapshot, a production window and an update
window. `PublicFollow` rejects an update that ignores the seen value.
Run `pnpm check --only StrictModeResiduals --only StrictModeResiduals.alt`
for B6.

## R-184

Plan coverage residuals, Q105. REPLAY RESIDUALS outside the one-component
mount field. The primary checks one step over 8 cells, 9 generated and 9
distinct states. The alternate checks 4 edge cells, 5 generated and 5
distinct states. Four mutants were rejected: the development reader replay
skipped, the held state copied from the store, the development render
count collapsed, and a layout write treated as already observed by a
listener. The pin and React 19.3.1 agree in development and production.
Development publishes 2 from both layout readers, 5 from the store after
the update while held stays 1, 7 from both replay readers, and render
values 1, 3, 3. Production publishes 2 from both layout readers, 4 from
the store after the update while held stays 1, 1 from both readers with
no replay write, and render values 1, 3. No release divergence was
observed. Q105's mount field is unchanged.
