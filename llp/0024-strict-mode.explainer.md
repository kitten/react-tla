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
no additional render or publication. It repeats callback lifetimes without
resetting component state.

TLA public/contracts/StrictModeContract.tla#PublicOrder

TLA tree/l0/strict-mode/StrictMode.tla#OrderRefines

### B4: Upward Strict Mode composition with RenderCommitContract and ReconcilerContract

`StrictModeReconcilerComposition.tla` composes `StrictModeContract` upward with
`RenderCommitContract` (L1) and `ReconcilerContract` (L2) without altering any
existing module. Ordinary mount, retained update, and unmount publications drive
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

## Sources

- `Source packages/react-reconciler/src/ReactFiberHooks.js:565@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4192@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4738@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:5296@f732f2ad70f3`
- `Test ReactStrictMode-test.internal.js "should include legacy + strict effects mode"`

## Invariants

The paired properties check the completed render and callback observations.
There is no progress assumption and no L1 invariant in this leaf.

## Model

The state machine uses the public render actions to begin and complete one
walk. The extra body call leaves that walk unchanged. It uses the public
effects actions for ordinary installation, dependency changes and removal.
The validation cycle augments the ordinary callback lists without changing
the underlying effect state.

A caller constructs an observation with `Event`, tests it with `Allows`,
or records it with `Offer`. Supply development and strict flags, the
operation, the expected visible value, the ordinary layout and passive
lists, and the observed event sequence. Derive the ordinary lists from
the effect contract or the fixture's independently specified dependencies.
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
Init == observation = SM!Event(FALSE, FALSE, "unmount", 0, <<>>, <<>>, <<<<"publish", 0>>>>)
```

This initial value records no render or effect work. Check it with
`SM!Allows(observation)` and use `SM!Offer(e)` for subsequent observations.

The work profile uses two effect slots and dependency values zero and one.
It prepares retained cases with dependency zero and compares the completed
observation using callback lists from the imported effect actions. The
public explorer uses up to one callback identity per group with value
`{7}`, and up to three with values `{11, 19}` in the alternate profile
(R-127). Replay checks each operation with `ENABLED Offer` at zero
explorer size and with an empty value alphabet. Every fixture observation
belongs to one operation window.

`StrictModeContract!Allows` checks one completed operation at a time.
It gives no guarantee about writes between replayed cleanup and setup.
OBSERVED on a development StrictMode mount, mutation host, pin
`bd1b10d8245d` and React 19.3.1, one component with two passive effects
A and B. The order was `render render publish setup(A) setup(B)
cleanup(A) cleanup(B) setup(A) setup(B)`. B's cleanup wrote 1 after
A unsubscribed and before A subscribed again. With no listener and no
reread in A's setup, there was no further render and the host showed 0
until the next write. Rereading in setup and using `useSyncExternalStore`
each led to a render and publication of 1. Both the stale and fresh
sequences passed `Allows` operation by operation. The repository has no
fixture or model for this interleaving. Extending the contract remains
undecided.

## Rulings

No new ruling or gate allowance. [Q15](0003-sources-and-rulings.explainer.md#q15) limits Strict Mode validation to
development. Q48 keeps explorer bounds out of the caller relation.

## Verification and completion

The host fixtures cover combined, layout-only, passive-only, and ordinary
effects across mount, state change, equal dependencies, removal, and fresh
mount. The pin additionally checks that component calls occur inside one
synchronous render with one commit. The release uses host observations only.
Named model mutants challenge render multiplicity, effect replay, and ordering.
Separate pinned bundle mutants skip the second body call and drop passive
cleanup from the validation cycle.
