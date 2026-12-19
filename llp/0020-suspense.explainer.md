# Suspense

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler and public Suspense boundary

## Intent and status

One client boundary with a fixed child identity and a fallback that can
finish rendering. Model an ordinary update that may show fallback, including
a synchronous update. Do not model nesting, hydration, errors, cancellation,
timing policy, background rendering, or updates that intentionally keep
already revealed content on screen.

## Behaviour

<a id="b1"></a>
### B1: suspension does not publish

A pending thenable thrown by the children blocks the current attempt. Neither
this outcome nor settling the thenable publishes a new view. A new attempt
can still suspend. TLA tree/l0/suspense/Suspense.tla#CaptureNotPublication.
TLA public/contracts/SuspenseContract.tla#PublicWait.

### B2: fallback replaces the visible children

On a first suspension, a fallback can publish with no mounted primary
content. If the same children had already mounted, publishing fallback
hides them without discarding their identity. Their layout effects stop
while hidden. The replay checks the layout lifecycle separately.
TLA tree/l0/suspense/Suspense.tla#FirstFallbackHasNoPrimary.
TLA tree/l0/suspense/Suspense.tla#FallbackHides.
TLA public/contracts/SuspenseContract.tla#PublicFirstFallback.
TLA public/contracts/SuspenseContract.tla#PublicRetainedFallback.

### B3: the root listens before fallback publishes

Capture registers a root ping while rendering, independently of publication.
The pin deduplicates by thenable and render-lane set. The leaf abstracts a
single such set. A matching notification delivers a ping. While the
captured attempt is still pending it can request a new attempt even when
there is no committed fallback.
TLA tree/l0/suspense/Suspense.tla#PingDelivery.

### B4: published fallback has its own retry path

When the fallback publishes, the pin attaches a distinct listener for
the boundary, deduplicated by thenable. Notification delivers the retry
and requests another attempt. It does not imply that all inputs are now
ready. The model represents notification and beginning the next attempt
as separate actions.
TLA tree/l0/suspense/Suspense.tla#RetryDelivery.
TLA tree/l0/suspense/Suspense.tla#RequestedAfterSignal.

<a id="b5"></a>
### B5: only completed primary content can replace fallback

A successful attempt publishes the primary and removes the fallback.
Previously mounted children of the same identity become visible again
and their layout effects restart. An earlier attempt that suspended
before any primary mount does not provide state for the first reveal.
TLA tree/l0/suspense/Suspense.tla#NoUnfinishedReveal.
TLA public/contracts/SuspenseContract.tla#PublicReveal.

<a id="b6"></a>
### B6: standard React consumer environment for SuspenseContract

`SuspenseEnvironment.tla` packages a reusable React Suspense consumer
environment over `SuspenseContract` with explicit finite bounds
(`Identities` and `MaxSteps`, standard environments). It models suspension, readiness
settlement, dependency invalidation, fallback publication (retaining any
mounted primary identity per B2), and ready content reveal through
`SuspenseContract`'s admitted public relations (`Content` and
`ShowContent`), passing `checkPublicBoundary`.

`SuspenseEnvironmentCheck.tla` checks that reveals require readiness and
preserve mounted primary identity, and that fallback publication retains
the mounted identity (`0` before first mount). Checked profiles:

- `SuspenseEnvironmentCheck.cfg` (`Identities = {1, 2}`, `MaxSteps = 5`):
  112 generated states, 50 distinct states.
- `SuspenseEnvironmentCheck.alt.cfg` (`Identities = {1, 2, 3}`,
  `MaxSteps = 6`): 219 generated states, 89 distinct states.

As a negative control, a consumer invariant claiming that once content
reveals it can never fall back (`ContentStaysVisible`) passes under a
first-mount-only fallback wrapper but fails with a multi-state
counterexample under `SuspenseEnvironment` when an unready update hides
mounted content behind fallback while preserving its identity.

TLA tree/l0/suspense/SuspenseEnvironmentCheck.tla#RevealRequiresReadyAndStableIdentity
TLA tree/l0/suspense/SuspenseEnvironmentCheck.tla#FallbackRetainsMountedIdentity

## Sources

- `Docs Suspense#caveats` for first mount, hiding and layout effects.
- `Source packages/react-reconciler/src/ReactFiberThrow.js:257@f732f2ad70f3` for capture and retry-queue registration.
- `Source packages/react-reconciler/src/ReactFiberSuspenseComponent.js:22@f732f2ad70f3` for the meaning of boundary state.
- `Source packages/react-reconciler/src/ReactFiberBeginWork.js:2566@f732f2ad70f3` for first fallback and updates to the primary/fallback pair.
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4916@f732f2ad70f3` for registration and root pings.
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1909@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:5145@f732f2ad70f3` for attachment and retry dispatch.
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2541@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberCompleteWork.js:270@f732f2ad70f3` for mutation visibility and hidden persistence clones.

## Invariants

B1–B5 are local safety rules. No backwards invariant or starvation
claim is discharged by this leaf.

## Model

`Suspense.tla` separates captured work from the published view. It has a
root watch and a boundary watch for a pending dependency. A dependency
settling before fallback can request rendering through the root watch
alone. Publishing fallback installs the boundary watch. Successful
rendering and its publication are one action at this boundary. The leaf
explores two wakeables, one blocked dependency per captured attempt,
and primary identities 1 and 2.

`SuspenseContract.tla` is hand-written. Audited models can apply
`ShowFallback` and `ShowContent` to their own before and
after views, or use `Allows` on projected events. They own the fact that
an attempt finished and the decision to show fallback. Zero denotes
no mounted content identity. The content and fallback views distinguish
visible content from retained but hidden state. Neither the relations
nor the internal `Offer` cap caller inputs. The standalone checker samples identities
1 and 2 in the primary profile and 1, 2 and 3 in the alternate. Use a
nonzero identity for mounted content. The caller
classifies event kinds as `suspend`, `settle`, `try`, `fallback`, or
`content`. `Allows` checks the relations selected by the kind. It rejects unknown
kinds and recognizes only the exact initial idle event. Use `Allows`
with the `suspend` event to check the internal `Wait` condition.
In `SuspenseEnvironment`, `Settled` describes the visible screen.
After Settle, Reveal and Invalidate it can stay true while ready is
false. Check the current request, readiness and serviced drain
separately for a freshness claim. Readiness and the reason to
retry belong to the caller. There is no timing or eventual-reveal guarantee.

## Rulings

None. The pin's native promise jobs and the release's synchronous test
thenable callbacks are normalized at the notification checkpoint. The
leaf assumes neither delivery mechanism as a public promise.

## Verification and completion

The three fixtures check first mount, hiding and revealing existing
content, and a retry that encounters a second dependency. Host
observations replay through the public contract. The grey-box run also
checks throw, root registration and ping, and the separate boundary retry
at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. Black-box observations use
React 19.3.1, react-reconciler 0.34.0 and scheduler 0.28.0. Both sources
run development and production with mutation and persistence hosts.

The model mutants each check one named property in isolation, including
an alternate-only check of a hard-coded identity bound. The planted
`suspense-drop-boundary-listener` build keeps the root listener but is
rejected for missing the separate boundary retry.
