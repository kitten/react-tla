# React sources: where the semantics can come from (read 2026-12-01)

facebook/react (`https://github.com/facebook/react`), shallow clone at
`f732f2ad70f3334c7631b4cf7da413b0471521ea` (committed 2026-12-01 15:01 GMT,
"[Flight] Stop adding rows once a render's last task completes (#38401)");
`packages/react/package.json` version `19.3.0`. Paths below are relative to
`packages/`. Published packages used by the spike: `react@19.3.1`,
`react-reconciler@0.34.0`, `scheduler@0.28.0`.

## Implementation anchors

| Concern | File:line | Notes |
|---|---|---|
| Hook render entry | `react-reconciler/src/ReactFiberHooks.js:499` `renderWithHooks`, `:779` `renderWithHooksAgain` | render-phase updates re-run the component |
| Update queue processing (rebase) | `ReactFiberHooks.js:1304-1533` `updateReducerImpl` | base state, base queue, pending merged into current and WIP (`:1345`), NoLane clones (`:1443-1457`), optimistic `revertLane` (`:1465-1515`), hidden/Offscreen bit (`:1372-1380`), gesture lane (`:1382-1405`) |
| Update queue intent, in prose | `react-reconciler/src/ReactFiberClassUpdateQueue.js:10-85` | double-buffered persistent list; "the final result is deterministic regardless of priority" with the A1 B2 C1 D2 example |
| setState dispatch | `ReactFiberHooks.js:3659` `dispatchSetState`, `:3689` `dispatchSetStateInternal`, `:3616` `dispatchReducerAction`, `:3871` `isRenderPhaseUpdate`, `:3879` `enqueueRenderPhaseUpdate`, `:3900` `entangleTransitionUpdate` | eager state bailout lives in the internal dispatch |
| Concurrent update staging | `ReactFiberConcurrentUpdates.js:50` `finishQueueingConcurrentUpdates`, `:115` `enqueueConcurrentHookUpdate` | updates arriving mid-render are staged and attached later |
| useSyncExternalStore | `ReactFiberHooks.js:1636` mount, `:1727-1821` update, `:1823` `pushStoreConsistencyCheck`, `:1872` `subscribeToStore`, `:1890` `checkIfSnapshotChanged` | consistency check is pushed only if the snapshot or getSnapshot/subscribe changed **and** the render lanes are not blocking (`:1778-1817`) |
| Commit-time store check | `ReactFiberWorkLoop.js:1664` `isRenderConsistentWithExternalStores` | walks fibers flagged `StoreConsistency` |
| Transitions, deferred, optimistic, actions | `ReactFiberHooks.js:3151` `startTransition`, `:3459` `mountTransition`, `:3028`/`:3067` deferred value, `:1962`/`:2001` optimistic, `:2368` `mountActionState` | |
| Effects | `ReactFiberHooks.js:2685` `mountEffect`, `:2709` `updateEffect`, `:2784` `mountLayoutEffect` | |
| Lanes | `react-reconciler/src/ReactFiberLane.js:38-106` lane constants (31 lanes), `:243` `getNextLanes`, `:421` `getEntangledLanes`, `:471` `computeExpirationTime`, `:535` `markStarvedLanesAsExpired`, `:678` `includesBlockingLane`, `:819` `markRootUpdated`, `:845` `markRootSuspended`, `:898` `markRootFinished`, `:1031` `markRootEntangled` | Idle, Offscreen and Deferred lanes never expire (`:518-524`); retry lanes expire only with `enableRetryLaneExpiration` (false, `shared/ReactFeatureFlags.js:155`); expiry 250 ms sync / 5000 ms transition (`ReactFeatureFlags.js:157-158`) |
| Root scheduling | `ReactFiberRootScheduler.js:114` `ensureRootIsScheduled`, `:159` `flushSyncWorkOnAllRoots`, `:229` `processRootScheduleInMicrotask`, `:354` `scheduleTaskForRootDuringMicrotask`, `:483` `performWorkOnRootViaSchedulerTask`, `:667` `requestTransitionLane` | sync work flushes in a microtask |
| Work loop | `ReactFiberWorkLoop.js:799` `requestUpdateLane`, `:957` `scheduleUpdateOnFiber`, `:1089` `performWorkOnRoot`, `:1381` `finishConcurrentRender`, `:1969` `prepareFreshStack`, `:2573` `renderRootSync`, `:2729` `renderRootConcurrent`, `:3006` `workLoopConcurrent`, `:3031` `performUnitOfWork`, `:3184` `throwAndUnwindWorkLoop`, `:3318` `completeUnitOfWork`, `:3675` `commitRoot`, `:3959` `flushMutationEffects`, `:4005` `flushLayoutEffects`, `:4637` `flushPassiveEffects`, `:4997` `pingSuspendedRoot`, `:5118` `retryTimedOutBoundary` | |
| Commit phases | `ReactFiberCommitWork.js:349` before-mutation, `:1958` mutation, `:2962` layout, `:3649` passive mount, `:4712` passive unmount | |
| StrictMode double invoke | `ReactFiberWorkLoop.js:5299-5360` `doubleInvokeEffectsInDEVIfNecessary`; `ReactFiberHooks.js:1519-1521` reducer double call | dev builds only |
| Suspense | `ReactFiberThrow.js:257` `throwException`; `ReactFiberSuspenseComponent.js` | |
| Reconciliation of children | `ReactChildFiber.js:1160` `reconcileChildrenArray`; `ReactFiberBeginWork.js:4021` `beginWork` | keys and list diffing |

Size, for scale: `ReactFiberWorkLoop.js` 5,575 lines, `ReactFiberHooks.js`
5,298, `ReactFiberCommitWork.js` 5,398, `ReactFiberBeginWork.js` 4,266,
`ReactFiberLane.js` 1,311.

## Test infrastructure (the hook for conformance)

- `scheduler/src/forks/SchedulerMock.js` (published as
  `scheduler/unstable_mock`): `:465` `shouldYieldToHost` (yields once the log
  reaches the requested count), `:504` `unstable_flushNumberOfYields`, `:575`
  `unstable_flushAllWithoutAsserting`, `:627` `log`, `:641`
  `unstable_advanceTime`. Time is virtual, yields are deterministic.
- React's Jest setup swaps the scheduler for the mock:
  `scripts/jest/setupHostConfigs.js:250`, `scripts/jest/setupTests.build.js:3`.
- `internal-test-utils/ReactInternalTestUtils.js`: `waitFor` (`:43`),
  `waitForAll` (`:92`), `waitForThrow` (`:130`), `unstable_waitForExpired`
  (`:229`), `waitForPaint` (`:258`), `waitForDiscrete` (`:288`), `assertLog`
  (`:312`); `internalAct.js:42` `act`.
- `react-noop-renderer` (`createReactNoop.js`, 1,624 lines) is `"private":
  true` (`react-noop-renderer/package.json`), so it is only usable inside the
  React repo (yarn 1.22.22, `package.json:164`; Jest via
  `scripts/jest/jest-cli.js`). The published `react-reconciler` plus a custom
  host config replaces it outside the repo (spike part 1).
- 79 test files and about 1,005 `it`/`test` cases in
  `react-reconciler/src/__tests__`. The ones with behavioural titles that read
  like a spec: `ReactIncrementalUpdates-test.js` (e.g. `:555` "when rebasing,
  does not exclude updates that were already committed, regardless of
  priority", expecting `Committed: B`, `BCD`, `ABCD`), `ReactBatching`,
  `ReactExpiration`, `ReactInterleavedUpdates`, `ReactEffectOrdering`,
  `ReactHooksWithNoopRenderer`, `ReactTransition`, `ReactDeferredValue`,
  `ReactAsyncActions`, `StrictEffectsMode`, `ReactSuspenseEffectsSemantics`,
  `useSyncExternalStore-test.js`; plus
  `use-sync-external-store/src/__tests__/useSyncExternalStoreShared-test.js`.

## Documentation statements usable as contract text

All fetched 2026-12-01 from react.dev (the `.md` form of each page).

| Page | Statement (paraphrased; quote when written into a model) |
|---|---|
| https://react.dev/reference/react/useState | updater functions are queued and called "in the same order" in the next render; React batches state updates and updates the screen after all event handlers have run; Strict Mode calls initializers and updaters twice in development |
| https://react.dev/learn/queueing-a-series-of-state-updates | the batching and queue model (linked from useState) |
| https://react.dev/reference/react/useTransition | updates scheduled synchronously inside `startTransition` are Transitions; updates after `await` need another `startTransition` ("known limitation"); Transition updates are non-blocking |
| https://react.dev/reference/react/useSyncExternalStore | `subscribe` must call the callback when the store changes; `getSnapshot` must return the same value while the store has not changed; "for every Transition update, React will call `getSnapshot` a second time just before applying changes to the DOM. If it returns a different value ... React will restart the update from scratch, this time applying it as a blocking update" |
| https://react.dev/reference/react/useEffect | Strict Mode runs one extra setup+cleanup cycle in development; an Effect caused by an interaction may run before paint; cleanup runs before every re-render with changed dependencies |
| https://react.dev/reference/react/useLayoutEffect | runs after commit and before the browser repaints; state updates scheduled inside it are processed before repaint |
| https://react.dev/reference/react/StrictMode | development-only extra render and effect cycle |
| https://react.dev/reference/react/act | updates inside `act` are queued and flushed together |
| https://github.com/reactwg/react-18/discussions/69 | "What is tearing?" (working-group definition used for the no-tearing property) |

## Anchors for the wider goal (added 2026-12-01, same sha)

| Concern | File:line | Notes |
|---|---|---|
| Fiber lanes written on update | `react-reconciler/src/ReactFiberConcurrentUpdates.js:189` `markUpdateLaneFromFiberToRoot` | sets `fiber.lanes`, walks up setting `childLanes` |
| Fiber lanes cleared in render | `react-reconciler/src/ReactFiberBeginWork.js:3983`, `:4008`, `:4115` (`workInProgress.lanes = NoLanes`) | |
| childLanes bubbled | `react-reconciler/src/ReactFiberCompleteWork.js:774` `bubbleProperties` | |
| Root lanes | `ReactFiberLane.js:819` `markRootUpdated`, `:898` `markRootFinished` | |
| Context | `react-reconciler/src/ReactFiberNewContext.js:82` `pushProvider`, `:129` `popProvider`, `:197` `propagateContextChange`, `:553` `readContext` | 627 lines |
| Refs | `react-reconciler/src/ReactFiberCommitEffects.js:824` `safelyAttachRef`, `:839` `safelyDetachRef` | |
| Hydration | `react-reconciler/src/ReactFiberHydrationContext.js` (975 lines), `ReactFiberHydrationDiffs.js`, `ReactFiberShellHydration.js` | |
| Host-config interface | `react-reconciler/src/ReactFiberConfig.js` plus capability shims `ReactFiberConfigWithNo{Hydration,Microtasks,Mutation,Persistence,Resources,Scopes,Singletons,TestSelectors,ViewTransition}.js` | the optional surface is split by capability |
| DOM host config | `react-dom-bindings/src/client/ReactFiberConfigDOM.js` (7,011 lines); `supportsMutation = true` at `:884` | mutation mode, resources, singletons, hydration |
| Fabric host config | `react-native-renderer/src/ReactFiberConfigFabric.js` (960 lines); `supportsPersistence = true` at `:477`; `cloneInstance` `:479`; `createContainerChildSet` `:558`; `appendChildToContainerChildSet` `:566`; `finalizeContainerChildren` `:577`; `replaceContainerChildren` `:584`; `getCurrentUpdatePriority` `:384`; `resolveUpdatePriority` `:388` | **persistence mode**: the committed tree is a new immutable child set swapped in at once. `react-native-renderer` ships only `fabric.js` as an entry point at this sha (the legacy Paper renderer is gone) |
| Test host config | `react-test-renderer/src/ReactFiberConfigTestHost.js` (623 lines); `supportsMutation = true` at `:278` | |
| setNativeProps | not in facebook/react at this sha except a test mock (`react-native-renderer/src/__mocks__/react-native/Libraries/ReactPrivate/InitializeNativeFabricUIManager.js`) and DevTools | the imperative path lives in facebook/react-native (UNVERIFIED where exactly; to be read in that repo) |
| Flight server | `react-server/src/ReactFlightServer.js` (8,630 lines): `:1051` `createRequest`, `:4621` `renderModel`, `:4732` `renderModelDestructive`, `:7562` `emitChunk`, `:7713` `retryTask`, `:7946` `abortTask`, `:8273` `startWork`, `:8357` `startFlowing` | |
| Flight client | `react-client/src/ReactFlightClient.js` (6,629 lines): `:546` `getRoot`, `:1014` `resolveModelChunk`, `:1337` `initializeModelChunk`, `:3045` `parseModelString`, `:3533` `createResponse`, `:6188` `processBinaryChunk`, `:6353` `processStringChunk` | |
| Server actions / replies | `react-client/src/ReactFlightReplyClient.js:201` `processReply` (1,634 lines); `react-server/src/ReactFlightReplyServer.js` (2,122 lines); `react-server/src/ReactFlightActionServer.js:107` `decodeAction`, `:163` `decodeFormState` | |
| Flight bundler bindings | `react-server-dom-webpack` (entry points `client.*.js`, `server.*.js`, `static.*.js`), also `-turbopack`, `-parcel`, `-esm`, `-unbundled` | `-unbundled` is the likely harness target (UNVERIFIED that it is published to npm) |
| Fizz (SSR) | `react-server/src/ReactFizzHooks.js`, `ReactFizzThenable.js`, `forks/ReactFizzConfig.noop.js`; `react-dom/server.*.js`, `static.*.js` | pairs with hydration |
| Public `react` exports | `react/index.js` | Children, Component, Fragment, Profiler, PureComponent, StrictMode, Suspense, cloneElement, createContext, createElement, createRef, use, forwardRef, isValidElement, lazy, memo, cache, cacheSignal, startTransition, Activity, ViewTransition, addTransitionType, useId, useCallback, useContext, useDebugValue, useDeferredValue, useEffect, useEffectEvent, useImperativeHandle, useInsertionEffect, useLayoutEffect, useMemo, useOptimistic, useSyncExternalStore, useReducer, useRef, useState, useTransition, useActionState, plus `unstable_*` exports |
| tla-ts simulation | `tla-ts/src/simulate.ts` exists in `tla-ts@0.0.10` | CLI flag for random simulation UNVERIFIED |
