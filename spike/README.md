# react-tla spike (2026-12-01)

A throwaway feasibility check for `../plan.md`. Nothing here is the project; it
answers three questions with running code.

Pinned: `react@19.3.1`, `react-reconciler@0.34.0`, `scheduler@0.28.0`,
`tla-ts@0.0.10`, Node 24.22.1, pnpm 10.34.6. Install with `pnpm install`.

## 1. Can real React be driven step by step from outside the React repo?

Yes. `harness.cjs` loads the **published** `react-reconciler` with a recording
host config and redirects `require('scheduler')` to `scheduler/unstable_mock`
(the same swap React's own Jest setup makes:
`scripts/jest/setupHostConfigs.js:250` in facebook/react). Microtasks the
reconciler schedules through the host config are queued and drained by the
harness, so every step is under the harness's control.

- `trace-rebase.cjs` replays the A1 B2 C1 D2 example from the header comment of
  `packages/react-reconciler/src/ReactFiberClassUpdateQueue.js` (lines 61-85)
  with `useState`: A and C at discrete priority, B and D in `startTransition`.
  Output `trace-rebase.ndjson`: commits `"AC"` then `"ABCD"`, exactly as the
  comment says.
- `trace-uses.cjs` renders three `useSyncExternalStore` readers in a
  time-sliced transition, yields after the first reader
  (`Scheduler.unstable_flushNumberOfYields(1)`), writes the store and notifies
  subscribers. React abandons the transition render, re-renders blocking, and
  every commit shows one store version (`trace-uses.ndjson`, `torn=0`).
- `trace-uses-silent.cjs` is the same but the write does **not** notify
  subscribers (a store that breaks the `subscribe` contract). The committed
  screen is `["0:0","1:1","2:1"]`: torn. See plan.md, R-001 (ruled
  `UNDOCUMENTED`, decision Q6).

The host config needed roughly 50 explicit members; about 110 optional members
(hydration, resources, singletons, view transitions, test selectors) are read
but may be undefined for a mutation-only host (the list prints on stderr).

## 2. Is the hook update queue small enough to model check, and do mutants bite?

`tla/updateQueue.ts` is a tla-ts model of `updateReducerImpl`
(`ReactFiberHooks.js:1304-1533`): shared pending queue, current and
work-in-progress base state and base queue, NoLane clones after a skipped
update, render that may be discarded, commit. It checks two properties
against a declarative reference that has no linked lists:

- `screenMatchesReference`: a commit at lanes R shows, in insertion order,
  every update visible to the render whose lane is in R **or** that an earlier
  commit already showed. (React's own test title states the second half:
  "when rebasing, does not exclude updates that were already committed,
  regardless of priority", `ReactIncrementalUpdates-test.js:555`.)
- `convergesToInsertionOrder`: with nothing pending or skipped, the screen is
  all updates in insertion order (the "final result is deterministic" claim).

Results with `pnpm exec tla-ts tla/updateQueue.ts`:

| Bound | Distinct states | Time |
|---|---|---|
| 3 updates, lanes {sync, transition}, plans {sync, transition, both} | 4,627 | ~1.5 s |
| 4 updates | 17,843 | ~1.7 s |

All four mutants in `tla/updateQueue.mutants.mjs` were caught, each by its
named property alone (config reduced to that one invariant):

| Mutant | Property | Result |
|---|---|---|
| drop the NoLane clone of an applied update after a skipped one | screenMatchesReference | violated |
| same bug | convergesToInsertionOrder | violated |
| merge pending updates into the WIP queue only (lost on discard) | convergesToInsertionOrder | violated |
| take the base state after the whole pass, not before the first skip | screenMatchesReference | violated |

## 3. Does a trace check catch a real bug in real React?

`run-mutant.cjs` loads a mutated copy of the reconciler build
(`mutants/drop-rebase-clone.development.cjs`: the compiled form of mutant 1)
instead of the real one. The mutated copy is generated, not committed (decision
Q14): run `node mutants/make.mjs` after `pnpm install`. The trace becomes `"AC"` then `"ABD"` (C lost):
`trace-rebase.mutant.ndjson`.

`check-trace.mjs` is a stand-in for the TLA+ trace check: for each commit it
asks whether *some* lane set R makes the screen equal the reference (lanes are
hidden from a black-box harness, so the check is existential, as graphql-tla
accepts any allowed response):

```
real React:    "AC" allowed with R=sync; "ABCD" allowed with R=transition; PASS
mutant React:  "AC" allowed; "ABD": no lane set allows it; not converged; FAIL
```

The mutated build is a generated copy under `mutants/`; the pnpm store was not touched.

## 4. Grey-box observation without a React build (Q2a)

- `trace-devtools-hook.cjs` installs `__REACT_DEVTOOLS_GLOBAL_HOOK__` before
  the reconciler loads and logs `root.pendingLanes` at every commit.
- `probes/transform.mjs` injects one call to `globalThis.__rtlaProbe` at the
  start of each function named in `probes/manifest.json` and fails when a
  required function is missing or its parameters changed. Generate the
  probed bundles (gitignored) with
  `node probes/transform.mjs node_modules/react-reconciler/cjs/react-reconciler.development.js probes/reconciler.dev.probed.cjs`
  and the same for `react-reconciler.production.js` into
  `probes/reconciler.prod.probed.cjs`.
- `node run-mutant.cjs probes/reconciler.dev.probed.cjs trace-probes.cjs`
  (dev) and `NODE_ENV=production node run-prod-probed.cjs` (prod) print the
  update, render and commit lanes of the rebase scenario.

Details and results: `../notes/q2a-instrumentation.md`.
