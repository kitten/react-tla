# Client routing through a Suspense cache

**Type:** Explainer
**Status:** Active
**Systems:** A client route cache using transitions and Suspense

## Intent and status

One router writes its latest requested route in a transition. One stable
boundary shows the page. Each unresolved cache entry owns a stable promise
and the result belongs to that entry's route. A second navigation may arrive
before the first result. Both results can still populate the cache.

## Behaviour

### B1: A displayed page uses its own ready cache entry

`CacheCorrespondence` requires a content frame's value to equal its own
route's ready cache entry. On a completed publication `ShowContent`
checks readiness and `Present` checks the key's value. An incomplete
content publication keeps the previous route and value. Cache entries
move once from missing to ready, so a later settlement leaves the displayed
route's ready entry unchanged.

With budget left, each missing route can settle through `Next`.
Each settlement, navigation and presentation witness must spend
exactly one turn. This keeps all remaining choices in the bounded
explorer available at their advertised depths. Only
that cache entry changes, and settlement clears both publication markers.

TLA tree/l5/library-contracts/CacheRouter.tla#CacheCorrespondence

### B2: A completed publication is for the latest route

`LatestAtReveal` compares `screen.route` with `wanted` when
`revealed` marks a completed publication. `Present` admits that
publication only for `wanted`. `Navigate` changes `wanted` without
changing the screen. `Settle` writes only the resolved route's entry in
the cache. Both actions clear the `revealed` marker, so an older page can
remain visible between publications. With budget left, every new navigation
target is available from content. A ready target can publish the matching
complete frame through `Next` and must set the reveal marker in that step.

TLA tree/l5/library-contracts/CacheRouter.tla#LatestAtReveal

### B3: Retain published content on this stable boundary

`KeepRevealed` requires content whenever the preceding published frame
was content. `Present` records the old screen in `previous` and always
supplies transition work to `Allows`, which bars fallback from content
for this work class. An incomplete content frame retains the old route
and value. The identity is fixed by construction.

TLA tree/l5/library-contracts/CacheRouter.tla#KeepRevealed

### B4: An incomplete publication with outstanding route work shows pending

`Navigate` sets `navigating` and only a completed publication clears it.
`Present` supplies `{wanted}` as the started set while navigating and the
empty set otherwise. An incomplete publication leaves that set unfinished.
If it is nonempty, `Pending` requires that it be shown and `waitingFrame`
records that the guard applied. With no navigation outstanding a pending
frame is inadmissible.

Navigation and cache settlement leave the screen unchanged and clear
the publication markers. The screen may still show pending false after
navigation or pending true after settlement. With budget left and a
navigation outstanding, `Next` must permit a pending frame retaining the
current content. This applies even when the destination is ready or
two consecutive navigations return to the displayed route before React
publishes. A completed publication clears pending through `Allows`.

TLA tree/l5/library-contracts/CacheRouter.tla#PendingUntilReveal

### B5: A caller can navigate at zero exploration budget

The fixed caller publishes route 1, navigates to 2, publishes the retained
route 1 with pending true, settles 2, and publishes route 2 with pending
false. `CallerCanNavigate` checks that each action can advance its stage
with the required frame, destination or settled cache entry. In particular,
advancing past the retained frame without showing pending fails even if
the final route is correct. The check requires that the final frame is content on route 2 with value 12 and pending
false. The caller invokes the actions directly and leaves `left = 0`.

Check every successor of each stage. Navigation and settlement clear
both markers and preserve the previous and visible frames. An optional
shortcut around the retained frame fails even when the correct pending
presentation is still available.

TLA tree/l5/library-contracts/CacheRouterCaller.tla#CallerCanNavigate

### B6: Replay the captured navigation and cache schedule

`ReplayRouter` checks B1–B4 on every accepted prefix and requires the
next row to be enabled while rows remain. Inputs apply `Navigate` or
`Settle`; each captured frame applies `Present`. A `peek` after
navigation must equal the last frame. A `drained` row must equal that
frame and additionally show retained content with pending true while
`cache[wanted]` is missing, or exactly the ready target with pending false
otherwise. The latter requirements apply at the chosen drain checkpoints.

TLA tree/l5/library-contracts/CacheRouterTrace.tla#ReplayRouter

## Sources

- B1 and B2 use cache and navigation ownership plus the reveal relation
  of @ref LLP 0020#b5.
- B3 uses the frame relation of @ref LLP 0044#b5.
- B4 uses the publication relation of @ref LLP 0021#b2 with the frame
  relation of @ref LLP 0044#b5. The router supplies its own started and
  unfinished sets. The Hook dispatches the optimistic pending update
  before the callback and enqueues the finished state separately.
  `Source packages/react-reconciler/src/ReactFiberHooks.js:3269@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberHooks.js:3313@bd1b10d8245d`.
- B5 is a model-derived availability check.
- B6 uses the [library fixture](../tree/l5/library-contracts/replay.mjs) at
  the [React pin](../react.sha). It records authored navigation,
  settlement, visible host page and hook indicator. The visible children
  must be exactly one indicator followed by one page or fallback. A second
  visible page cannot be ignored even if the first is correct. It also peeks
  immediately after each navigation, before the drain. Boundary identity
  comes from the fixture's stable tree shape and the model's projection.

## Invariants

Initially the screen is empty, route 1 is ready and all four guards in
B1–B4 are false. The first content frame must complete for route 1.
`Navigate` needs content, and `Settle` can populate a missing entry
before the first publication without changing route intent. Initial
fallback is excluded by the fixed frame projection: a fallback must
retain the empty frame's identity 0, while the projection assigns it
identity 1. From content, transitions exclude fallback through B3.

Both exploration profiles admit publishing home, navigating to 2, and
publishing home with pending true. This exercises the content, retention
and waiting guards. Settling 2 and publishing it exercises the reveal
guard for a changed target. The same prefix through settlement can
publish the retained pending frame before revealing 2. Only the
three-route profile can navigate from home to two successive unresolved
destinations without returning to the displayed route.

## Boundary contract

The router only navigates to a route distinct from its latest intent.
It authors the route setter inside the transition callback and
owns intent, cache key and payload selection. Settlement can change
readiness independently of publication. The model has one immutable
successful result per route and supplies a fixed boundary identity to the
imported relations. It infers completion from the new and old frames and
current intent. A content frame without pending is complete when its
route changes or matches `wanted`. Completion requires a ready matching
entry.

To verify a router, project its effective navigation updates, cache
entries and actual host frames to these actions. Independently justify
readiness and completion from the router's request and dependency state,
and show that each settlement writes the entry it owns. Preserve the
boundary identity and derive the actual work class from the call site.
With multiple requests per key, track request generations and show that
a late completion cannot authorize a stale reveal or replace a newer
entry. Cache invalidation, rejection, new or nested boundaries and urgent
navigation require a wider model. Widened route and schedule coverage
needs new bounds or a proved reduction. An eventual-reveal claim also
needs explicit assumptions for resource settlement and retry service.

## Rulings

[R-162](0330-library-cache-router.explainer.md#r-162) limits the pending guard to
publications. [R-163](0329-library-selector-store.explainer.md#r-163) records the bounds.
[R-164](0330-library-cache-router.explainer.md#r-164) records why navigation is enabled
only after the first content publication.

## Verification and completion

| Profile | Bounds | Distinct states |
| --- | --- | ---: |
| `CacheRouter.cfg` | Routes `{1,2,3}`, up to eight navigation, settlement or publication steps | 692 |
| `CacheRouter.alt.cfg` | Routes `{1,2}`, up to five navigation, settlement or publication steps | 56 |
| `CacheRouterCaller.cfg` | Routes `{1,2}`, zero explorer budget, five caller steps | 6 |

The counts match the [library contract evidence](../conformance/library-contracts-bound-evidence.ndjson)
on everystate 0.4.13. Deadlock checking is disabled. Both the explorer and
the caller admit stuttering and impose no fairness. The caller checks
availability and the replay checks observed drains, so neither supplies
a progress guarantee.

Run `react-tla check --only CacheRouter.alt` and
`pnpm exec vitest run tree/l5/library-contracts/router.test.mjs` for
the two-route bound. Both hosts in development and production on
`bd1b10d8245d` and React 19.3.1 start on route 1. Settle route 2
before navigation or after the first pending frame. Both orders
publish route 1 with value 11 and pending true before revealing route 2
with value 12. The five model steps are three publications, one
navigation and one settlement. Peeks and drains must agree with the
latest frame and consume no model steps.

A third order navigates back to route 1 while route 2 is unresolved.
A fourth order, `batched-return`, issues both navigations before draining.
Both reach route 1 with pending false on the fifth step. In the batched
case both peeks show pending false, then the fourth step publishes
route 1 with value 11 and pending true. The release replay also checks
this word through `CacheRouterTrace` and rejects another pending frame
after the completed return.

All four schedules reject swapping in value 12 while route 1 remains
visible, replacing the retained page with fallback or completing on the
wrong route. The first three reject clearing pending before the return
or reveal. The batched case instead rejects reversing the pending
and completed frames. The completed home frame on its own would be
admissible because home is ready. Both bounds catch a mutation that
uses route inequality to identify started work. They also catch the
unparenthesized assignment `waitingFrame' = ~complete /\ started # {}`,
which would require outstanding work even for the first publication.

The source suite `pnpm check libraries` uses the [pinned React build](0485-reading-evidence.guide.md#build-provenance)
for the profiles, public import check,
mutants and trace matching. To see one raw router word, run the following
from the repository root.

```sh
pnpm exec node tree/l5/library-contracts/replay.mjs development mutation router obsolete-first
```

Repeat with `latest-first`, `production` and `persistence` for the full
matrix of eight 18-row words. Both orders publish home, navigate to 2
then 3, settle both entries, and revisit 2. The retained home frame is
pending at the unresolved-target drains. Route 3 appears when its
settlement is drained; settlement of 2 alone emits no frame. The cached
revisit first shows route 3 pending and then shows route 2 with value 12
and pending false. The trace config uses routes `{1,2,3}` and zero
explorer budget. Its cursor checks the supplied word, including rejection
of a missing settlement and of navigation before mount. The pre-mount
control is accepted by the scratch variant that removes the navigation
guard. The trace model alone admits a prefix. The source suite separately
checks the entire pinned sequence of navigations, peeks, settlements,
publications and drains for the requested order.

<!-- Ruling records -->

## R-162

compiler, MODEL-CORRECTION in the first cache-router pending invariant. After
the first route is visible, record navigation to another route before
any React work publishes. The initial invariant mistook the current
request and the last published frame for a single new observation and
demanded a pending indicator immediately. At the pin in both build and
host modes, the visible frame stays on the initial page with pending
false before the first drain. It shows pending true at the subsequent
waiting publication. LLP 0330 and the TLA predicate now attach the
pending requirement to a waiting publication. The pre-drain peek stays
in the replay. The weakened-pending contract control fails the corrected
property.

The original projection also treated equality of the latest destination
and the displayed route as evidence that no work remained. On both
builds, navigating to 2 and back to 1 before draining publishes a
pending home frame. The old model rejected this fourth action in the
five-step alternate profile. Tracking navigation until completion
preserves the distinction between this frame and an idle home screen.

## R-164

compiler, MODEL-CORRECTION in the initial router environment. The standalone
candidate could navigate to route 2 before publishing any page, receive
that result, and reveal route 2 as its first frame. In the pinned replay
the app first reveals cached route 1 and exposes navigation during
layout. The model now admits navigation after that first content
publication. The negative word navigates to route 2, settles it and
reveals route 2 as the first frame. It is rejected with the guard and
accepted by a scratch mutant removing only that guard.
