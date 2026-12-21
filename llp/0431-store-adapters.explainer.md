# External store adapters, selectors and shared helpers

**Type:** Explainer
**Status:** Active
**Systems:** Subscription and external store packages and shared environment forks

## Intent and status

Compare the wrapper and shim on a changing store, observe selection
identity and check the shared equality and environment decisions.
The fixtures compare `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and React 19.3.1 in development and production.

## Behaviour

<a id="b1"></a>
### B1: Choose the available hook and recheck a changed store

With the core hook present the shim exports that function. With it
absent, the server fallback reads `getSnapshot` once per fixture render,
uses 0 instead of the supplied server snapshot 9 and never subscribes.
The DOM fallback and the native fallback loaded without a DOM both
catch an earlier layout change from 0 to 1. A same-value notification
adds no render. A change to 2 adds one. Unmount removes the single
subscription. The modern client shows the same update sequence.

TLA tree/l0/package-helpers/StoreAdapters.tla#ShimFallback

<a id="b2"></a>
### B2: Forward the subscription and getter through each shim

`useSubscription` passes the subscription and current-value getter
through the same host choices. The legacy server reads 0 without a
listener. Both client fallbacks and the modern client settle on 1,
ignore an unchanged notification, display 2 after the change and
unsubscribe once on unmount.

TLA tree/l0/package-helpers/StoreAdapters.tla#SubscriptionBridge

<a id="b3"></a>
### B3: Retain selected identity only where equality allows

Both selector entries reuse the selection on a repeated snapshot
without calling the selector. A fresh snapshot with the same key
calls the selector once and retains the prior result only with the
key comparator. A changed key selects a new result. Replacing the
selector with an equivalent function recomputes, again preserving
identity only with the comparator. Server rendering selects from
the supplied server snapshot.

TLA tree/l0/package-helpers/SelectorMemo.tla#SelectionIdentity

<a id="b4"></a>
### B4: Compare own values with SameValue

The shared shallow comparator treats two NaNs as equal and distinguishes
positive and negative zero. A repeated object reference compares equal,
a fresh equal-shaped one does not. A matching inherited field cannot
replace an own key. The built-in and polyfilled value tests agree.
React memo with one prop skips the repeated NaN and repeated reference
in the same input sequence.

TLA tree/l0/package-helpers/SharedHelpers.tla#OwnValues

<a id="b5"></a>
### B5: Observe DOM availability and feature forks

The shared environment test distinguishes no window from a document
with createElement. With profiling off, the default flags enable view
transition, gate gesture transition on the experimental channel and
disable scope. The native OSS fork disables gesture transition in
both channel settings. The pinned public entry exposes the experimental
gesture starter. Both public entries expose the view transition symbol
and reject scope in React Is.

TLA tree/l0/package-helpers/SharedHelpers.tla#EnvironmentFork

## Sources

- OBSERVED B1, `Source packages/use-sync-external-store/src/useSyncExternalStoreShim.js:15@bd1b10d8245d`, `Source packages/use-sync-external-store/src/useSyncExternalStoreShimServer.js:19@bd1b10d8245d`, `Source packages/use-sync-external-store/src/useSyncExternalStoreShimClient.js:103@bd1b10d8245d`, `Source packages/use-sync-external-store/src/useSyncExternalStoreShimClient.js:124@bd1b10d8245d`, `Source packages/use-sync-external-store/src/forks/isServerEnvironment.native.js:10@bd1b10d8245d`.
- OBSERVED B2, `Source packages/use-subscription/src/useSubscription.js:18@bd1b10d8245d`, `Source packages/use-sync-external-store/src/useSyncExternalStoreShim.js:21@bd1b10d8245d`.
- OBSERVED B3, `Source packages/use-sync-external-store/src/useSyncExternalStoreWithSelector.js:69@bd1b10d8245d`, `Source packages/use-sync-external-store/src/useSyncExternalStoreWithSelector.js:83@bd1b10d8245d`, `Source packages/use-sync-external-store/src/useSyncExternalStoreWithSelector.js:95@bd1b10d8245d`.
- OBSERVED B4, `Source packages/shared/objectIs.js:14@bd1b10d8245d`, `Source packages/shared/shallowEqual.js:18@bd1b10d8245d`, `Source packages/shared/shallowEqual.js:40@bd1b10d8245d`.
- OBSERVED B5, `Source packages/shared/ExecutionEnvironment.js:10@bd1b10d8245d`, `Source packages/shared/ReactFeatureFlags.js:55@bd1b10d8245d`, `Source packages/shared/ReactFeatureFlags.js:103@bd1b10d8245d`, `Source packages/shared/ReactFeatureFlags.js:107@bd1b10d8245d`, `Source packages/shared/forks/ReactFeatureFlags.native-oss.js:49@bd1b10d8245d`, `Source packages/shared/forks/ReactFeatureFlags.native-oss.js:62@bd1b10d8245d`, `Source packages/react/src/ReactClient.js:130@bd1b10d8245d`.

## Invariants

ShimFallback and SubscriptionBridge fix the displayed values, render
counts, subscriptions and cleanups. SelectionIdentity checks both the
number of selector calls and the ID allocated by each call. OwnValues
checks six adjacent comparisons. EnvironmentFork checks flag triples
and direct DOM results.

## Model

StoreAdapters uses the actual modern hook and three legacy environments.
To select the fallback in an isolated process the loader supplies the
shim with only React's state, layout, effect and debug hooks during
import. It restores the original module before loading the renderer.
The native case resolves the react-native entry before installing a DOM.
All client renders use synchronous React DOM updates in jsdom. These
observations concern the shim under that capability set, without claiming
a React 17 or native renderer run.
Each adapter trace keeps its target and wrapper selection through the
server read or the four client checkpoints. The selector trace checks
the same entry and equality policy through all five observations.
The grader checks the exact initial choices once each for both wrapper
paths, all four selector combinations and the direct and public shared
helper profiles. Each checkpoint must include its observed fields.
A repeated trace cannot replace an omitted choice.

SelectorMemo uses both entries with the core hook, one store, a stable
getter, five client observations and a server control. The release
uses `use-subscription@1.13.0` and `use-sync-external-store@1.7.0`.

SharedHelpers runs the pinned standalone modules through the checkout's
Hermes parser, Flow stripping and CommonJS transform. It crosses two
channel settings and two Object.is configurations.
A trace keeps its channel, entry and comparator choice. Only the direct
entry supplies DOM and native fork observations at the second step. The separate public
probes on each source observe memo render counts and capability presence
through the actual packages.

## Rulings

R-308 and R-309 bound the checks. R-310 records channel availability.

## Verification and completion

Run `react-tla check --only StoreAdapters --only SelectorMemo --only SharedHelpers`. Choose the matching source checkout replay.

- B1, B2, B3 — `pnpm exec vitest run tree/l0/package-helpers/helpers.test.mjs -t 'stores'`
- B4, B5 — `pnpm exec vitest run tree/l0/package-helpers/helpers.test.mjs -t 'shared all'`

The pin tests require the current helpers build.

<!-- Ruling records -->

## R-308

Checked bound. StoreAdapters reached 34 distinct states
and SelectorMemo reached 24. A wrong legacy server getter, leaked
wrapper subscription and ignored comparator fail their properties.
Each source and mode accepts eight adapter and four selector traces,
rejecting one altered cleanup or call count per trace.

## R-309

Checked bound. SharedHelpers reached 18 distinct states.
Collapsing signed zeros and enabling native gesture support fail.
Each mode accepts five pin traces and one release trace. Six altered
pin controls and two altered release controls fail. The direct fork
checks use three flags and a minimal environment.

## R-310

INTENDED, evidence for B5. Shared is an internal source
package. The release control uses public consumers. React 19.3.1 lacks
the experimental gesture export present on the pin. The difference
matches the channel gate. Standalone module and native flag observations
apply only to the pin.
