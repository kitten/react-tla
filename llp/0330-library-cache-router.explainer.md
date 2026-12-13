# Client routing through a Suspense cache

**Type:** Explainer
**Status:** Active
**Systems:** A client route cache using transitions and Suspense

## Intent and status

One router writes its latest requested route in a transition. One stable
boundary shows the page. Each cache entry owns a stable promise until
it resolves, and the cached result belongs to its route. A second
navigation may arrive before the first result. Both results can still
populate the cache.

## Behaviour

### B1: A revealed page uses its own ready cache entry

A rendered result is tied to its displayed route. An unresolved cache
entry cannot supply a displayed result.

TLA tree/l5/library-contracts/CacheRouter.tla#CacheCorrespondence

### B2: A completed reveal is for the latest route

Finishing an older request may populate the cache, including for a later
visit. It does not overwrite the current navigation target.

TLA tree/l5/library-contracts/CacheRouter.tla#LatestAtReveal

### B3: Keep the previous page while a new page waits

A transition in this already revealed stable boundary keeps a content
view while it waits. The guarantee concerns the one retained boundary.
New boundaries and urgent navigation are outside this profile.

TLA tree/l5/library-contracts/CacheRouter.tla#KeepRevealed

### B4: A waiting publication keeps the pending indicator

A publication that leaves started work waiting shows a pending marker.
Starting navigation may leave the last frame visible before React next
publishes. A cache resolution alone does not publish a new frame.

TLA tree/l5/library-contracts/CacheRouter.tla#PendingUntilReveal

### B5: A caller can navigate at zero exploration budget

The caller reveals the initial page, requests another page, observes
pending on the retained view, resolves the new page, and reveals it
without consuming exploration budget.

TLA tree/l5/library-contracts/CacheRouterCaller.tla#CallerCanNavigate

### B6: Replay the observed navigation and cache schedule

Replay the actual frames, pre-drain observations and final observation
after each controlled drain. The selected replay keeps a retained view
when the current route is unresolved and observes the current result
after draining a ready route. These are fixture checkpoints.

TLA tree/l5/library-contracts/CacheRouterTrace.tla#ReplayRouter

## Sources

- B1 and B2 are derived from the cache and navigation logic and
  @ref LLP 0020#b5.
- B3 uses the frame relation of @ref LLP 0044#b5.
- B4 uses @ref LLP 0021#b2 and @ref LLP 0044#b5.
- B5 is a derived caller availability check.
- B6 is observed at the React pin in the library replay.

## Model

Suspense supplies readiness and stable identity on reveal. The
transition and combined observation contracts supply pending and frame
observations. The fixture authors its update inside the transition callback. The library owns route intent, cache entry identity
and payload selection. Promise resolution, authored route changes and
publications remain separate actions. This profile has one boundary,
successful indexed resources and no deadline on future publications.

## Rulings

R-162 limits pending to publications. R-163 records the checked bounds.
R-164 records the initial publication requirement.

## Verification and completion

`pnpm check libraries` checks both finite profiles, the zero-budget caller,
and the library and contract mutants. The pinned replay includes a
superseded completion and a cached revisit in both build and host modes.
