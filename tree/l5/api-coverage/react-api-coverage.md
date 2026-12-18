# Pinned React API coverage

Each rule covers its checked profile only. Rulings record the bound, observed failures and availability limits.

The pin, source files, mode definitions and machine-readable inventory
are in the [source index](../../../conformance/react-api-source-index.md).

## Runtime exports

I is the literal index. C and F are the common client and development
fallback source. D/P are the observed experimental client builds;
SD/SP are the observed experimental `react-server` builds. TD/TP are
stable client source forks. S is the generic server source. FB/FS are
the internal client/server source forks. Source membership alone
does not imply an OSS package export. For shared names, behavioral
rules apply only on the renderer or runtime named by the rule. For
example a client transition rule does not apply to the server
dispatcher, and the ref attachment rules require a mounted client
instance. R-123 links the checked dispatcher profiles for server snapshots
(R-185), request-scoped use (R-215), client wrappers (R-213) and ledgers
(R-209).

| API | Entries | LLP rules (with paired TLA) | Checked behavior or gap | Ruling |
| --- | --- | --- | --- | --- |
| `Activity` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0022#b1 0022#b2 0022#b3 0022#b4 0022#b5 0022#b6 0442#b5 | Visibility, effect connectivity, state retention, coordinated reveal and hidden-work scheduling. Coordinated reveal is checked in the pair fixture. | — |
| `Children` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0315#b1 0315#b2 0315#b3 0325#b1 0419#b1 0419#b2 0419#b3 | Traversal, filtering, single-element validation and selected mapped key composition. See also R-134. | [R-146](../../../llp/0325-children-map-replacement.explainer.md#r-146) |
| `Component` | I, C, F, D, P, TD, TP, FB | 0023#b1 0023#b2 0023#b3 0023#b4 0023#b5 0311#b1 0311#b2 0311#b3 0311#b4 0311#b5 0311#b6 0312#b1 0312#b2 0312#b3 0312#b4 0312#b5 0312#b6 0312#b7 0314#b1 0314#b2 0314#b3 0314#b4 0314#b5 0477#b1 0477#b2 0477#b3 0477#b4 | Class boundary behavior and the bounded class queue, lifecycle and commit profiles. R-131 through R-133 record the related profile limits. LLP 0477 checks synchronous commit errors in a separate caller. | [R-130](../../../llp/0311-class-update-queue.explainer.md#r-130) |
| `Fragment` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0316#b1 0316#b2 0324#b1 0324#b2 0442#b4 | Normalization and selected lifetime observations. DOM Fragment refs and immediate-child listener delivery are checked. See also R-135. | [R-145](../../../llp/0324-dom-fragment-listeners.explainer.md#r-145) |
| `Profiler` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0321#b1 0321#b2 | Callback phase, timing projection and effect order for ordinary mount and update. DevTools remains DevTools. | [R-142](../../../llp/0321-profiler-commit.explainer.md#r-142) |
| `PureComponent` | I, C, F, D, P, TD, TP, FB | 0023#b1 0023#b2 0023#b3 0023#b4 0023#b5 0311#b1 0311#b2 0311#b3 0311#b4 0311#b5 0311#b6 0312#b1 0312#b2 0312#b3 0312#b4 0312#b5 0312#b6 0312#b7 0314#b1 0314#b2 0314#b3 0314#b4 0314#b5 0313#b1 0313#b2 | Class boundary behavior and the bounded class queue, lifecycle and commit profiles. Pure shallow comparison is checked for props and state. R-131 through R-133 record the related profile limits. | [R-130](../../../llp/0311-class-update-queue.explainer.md#r-130) |
| `StrictMode` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0024#b1 0024#b2 0024#b3 0024#b4 0024#b5 0024#b6 | Development replay, effect ordering and store writes during mount replay. Layout write, update re-subscription, two readers during cleanup and reconnection, and a render-phase write. Production has ordinary lifecycle. | [R-184](../../../llp/0024-strict-mode.explainer.md#r-184) |
| `Suspense` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0020#b1 0020#b2 0020#b4 0020#b5 0020#b6 0044#b7 0076#b4 0442#b8 0446#b1 0448#b1 0448#b2 0448#b3 | Fallback, retained primary, retries and selected hydration. The stable-boundary profiles exclude keyed replacement. LLP 0442 B8 checks replacement separately, including during a transition. | — |
| `ViewTransition` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0323#b1 0323#b2 0323#b3 0418#b1 | Transition type ordering and callbacks with real nested CSS captures and midpoint samples. | [R-260](../../../llp/0418-animated-host.explainer.md#r-260) |
| `__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE` | I, C, F, D, P, TD, TP, FB | — | Build metadata or private implementation seam. No application contract for internals. | [R-124](../../../llp/0000-boundaries.explainer.md#r-124) |
| `__COMPILER_RUNTIME` | I, C, F, D, P, TD, TP, FB | 0322#b1 0322#b2 0322#b3 | Constant-size cache rows and interrupted copy-on-write in the checked runtime. Shared cache is an alternate source profile. | [R-143](../../../llp/0322-compiler-cache.explainer.md#r-143) |
| `__SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE` | SD, SP, S, FS | — | Build metadata or private implementation seam. No application contract for internals. | [R-124](../../../llp/0000-boundaries.explainer.md#r-124) |
| `act` | C, F, D, TD, FB | 0320#b1 0320#b2 0435#b1 0435#b2 0435#b3 0435#b4 | Nested draining, overlap, rejection, diagnostics and suspended continuations. | [R-141](../../../llp/0320-act-queue.explainer.md#r-141) |
| `addToLedger` | SD, SP | 0112#b11 0112#b15 0403#b1 | Task-local writes, invalid entries and outside-request behavior. | [R-209](../../../llp/0403-ledger-aggregation.explainer.md#r-209) |
| `addTransitionType` | I, C, F, D, P, TD, TP, FB | 0323#b1 | Duplicate type suppression in a checked transition with DOM publication. | [R-144](../../../llp/0323-view-transition-commit.explainer.md#r-144) |
| `c` | FB | 0322#b1 0322#b2 0322#b3 | Constant-size cache rows and interrupted copy-on-write in the checked runtime. Shared cache is an alternate source profile. | [R-143](../../../llp/0322-compiler-cache.explainer.md#r-143) |
| `cache` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0405#b1 | Flight caches results and thrown objects by argument tuple within a request. The client bypasses memoization. | [R-215](../../../llp/0405-request-cache.explainer.md#r-215) |
| `cacheSignal` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0405#b2 | Signal lifetime across request completion, suspension, rejection and abort. | [R-215](../../../llp/0405-request-cache.explainer.md#r-215) |
| `captureLedgers` | SD, SP | 0112#b11 0112#b13 0112#b15 0403#b2 | Overlapping pair and singleton captures share a Promise. Totals resolve at client close. | [R-209](../../../llp/0403-ledger-aggregation.explainer.md#r-209) |
| `captureOwnerStack` | C, F, D, SD, TD, S, FB, FS | 0404#b5 | Development owner capture during forwarded render and outside render. | [R-213](../../../llp/0404-client-wrappers.explainer.md#r-213) |
| `cloneElement` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0326#b2 | Ordinary prop, key, children and ref overrides on a single element. | [R-147](../../../llp/0326-element-record.explainer.md#r-147) |
| `createBitLedger` | SD, SP | 0112#b15 0403#b3 | Fresh bit ledgers and accumulation across repeated and shared writes. | [R-209](../../../llp/0403-ledger-aggregation.explainer.md#r-209) |
| `createContext` | I, C, F, D, P, TD, TP, FB | 0018#b1 0018#b2 0018#b3 0018#b4 0404#b1 | Provider identity and Consumer brand, default and three provider values. | [R-213](../../../llp/0404-client-wrappers.explainer.md#r-213) |
| `createElement` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0326#b1 0410#b1 | Default props and positional child overrides, with descriptor and key selection in B2. | [R-234](../../../llp/0410-element-inputs.explainer.md#r-234) |
| `createMaskLedger` | SD, SP | 0403#b4 | Unsigned mask union including wraparound and the high bit. | [R-209](../../../llp/0403-ledger-aggregation.explainer.md#r-209) |
| `createMaxLedger` | SD, SP | 0403#b5 | Maximum across repeated, negative, positive and empty batches. | [R-209](../../../llp/0403-ledger-aggregation.explainer.md#r-209) |
| `createMinLedger` | SD, SP | 0403#b6 | Minimum across repeated, negative, positive and empty batches. | [R-209](../../../llp/0403-ledger-aggregation.explainer.md#r-209) |
| `createRef` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0017#b1 0017#b2 0017#b3 0404#b2 | Fresh object allocation, null initialization and development sealing. | [R-213](../../../llp/0404-client-wrappers.explainer.md#r-213) |
| `createSetLedger` | SD, SP | 0403#b7 | Primitive set membership, deduplication and cardinality across tasks. | [R-209](../../../llp/0403-ledger-aggregation.explainer.md#r-209) |
| `experimental_taintObjectReference` | SD, SP | 0411#b1 | Object taint by identity across requests, message replacement and an unmarked clone. | [R-240](../../../llp/0411-flight-observations.explainer.md#r-240) |
| `experimental_taintUniqueValue` | SD, SP | 0411#b2 0411#b3 | Shared value ownership, collection during pending work, serialization rejection and a Writable that stays open after equal-byte rejection on the pin. | [R-240](../../../llp/0411-flight-observations.explainer.md#r-240), [R-241](../../../llp/0411-flight-observations.explainer.md#r-241), [R-242](../../../llp/0411-flight-observations.explainer.md#r-242) |
| `experimental_useEffectEvent` | FB | 0318#b1 0318#b2 0318#b3 | FB alias of the checked client Effect Event entry. Runtime evidence is from the OSS build. | [R-137](../../../llp/0318-effect-event-publication.explainer.md#r-137) |
| `experimental_useOptimistic` | D, P | 0021#b3 0404#b6 | Experimental alias passthrough and per-call development warning. | [R-213](../../../llp/0404-client-wrappers.explainer.md#r-213) |
| `forwardRef` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0017#b1 0017#b2 0404#b3 | Wrapper identity, forwarded argument, prop exclusion and object ref attachment. | [R-213](../../../llp/0404-client-wrappers.explainer.md#r-213) |
| `isValidElement` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0326#b3 | Constructor brand versus a plain lookalike. | [R-147](../../../llp/0326-element-record.explainer.md#r-147) |
| `jsx` | FB | 0326#b1 0410#b2 0410#b3 | Client runtime key precedence replay. Client and server descriptor and key cases. FB alias inventory is source-only. | [R-147](../../../llp/0326-element-record.explainer.md#r-147) |
| `jsxDEV` | FB | 0326#b1 0410#b2 0410#b3 | Client development entry replay. Client and server descriptor and key cases. FB alias inventory is source-only. | [R-147](../../../llp/0326-element-record.explainer.md#r-147) |
| `jsxs` | FB | 0326#b1 0410#b2 0410#b3 | Client static child is observed through the runtime. Client and server descriptor and key cases. FB alias inventory is source-only. | [R-147](../../../llp/0326-element-record.explainer.md#r-147) |
| `lazy` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0020#b1 0020#b5 0404#b7 0442#b2 | One lazy load across pending attempts and cached success or rejection. | [R-213](../../../llp/0404-client-wrappers.explainer.md#r-213) |
| `memo` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0317#b2 0317#b4 0434#b5 0442#b2 | Default memo row prop identities, shallow and custom comparator effects, ref changes and selected state work. | [R-136](../../../llp/0317-memoization.explainer.md#r-136) |
| `optimisticKey` | C, D, P, SD, SP | 0410#b3 | Sentinel construction, exact sibling precedence and state across two key replacements. | [R-234](../../../llp/0410-element-inputs.explainer.md#r-234) |
| `startTransition` | I, C, F, D, P, SD, SP, TD, TP, FB | 0021#b1 0021#b2 0044#b7 0405#b5 | Client transitions. The pinned server export throws a TypeError before the callback runs. React 19.3.1 omits the server export. | [R-215](../../../llp/0405-request-cache.explainer.md#r-215), [R-216](../../../llp/0405-request-cache.explainer.md#r-216), [R-217](../../../llp/0405-request-cache.explainer.md#r-217) |
| `unstable_Activity` | P, FB | 0022#b1 0022#b2 0022#b3 0022#b4 0022#b5 0022#b6 | Alias of Activity with the same checked visibility, effect, state, reveal and scheduling rules. Coordinated reveal is checked in the pair fixture. | — |
| `unstable_LegacyHidden` | I, C, F, FB | 0432#b1 | Deferred LegacyHidden updates and retained host visibility. | [R-316](../../../llp/0432-private-entries.explainer.md#r-316) |
| `unstable_Scope` | I, C, F, FB | 0432#b2 | Current scope queries and nearest provider selection across updates. | [R-316](../../../llp/0432-private-entries.explainer.md#r-316) |
| `unstable_SuspenseList` | I, C, F, D, P, SD, SP, FB, FS | 0432#b3 | Three-row SuspenseList reveal order and tail handling. | [R-316](../../../llp/0432-private-entries.explainer.md#r-316) |
| `unstable_TracingMarker` | I, C, F, FB | 0432#b4 | Tracing marker callbacks and named transition completion. | [R-316](../../../llp/0432-private-entries.explainer.md#r-316) |
| `unstable_ViewTransition` | FB, FS | 0323#b1 0323#b2 0323#b3 0418#b2 | FB client and server aliases in a nested browser capture. | [R-260](../../../llp/0418-animated-host.explainer.md#r-260) |
| `unstable_addTransitionType` | FB | 0323#b1 | Duplicate type suppression in a checked transition with DOM publication. | [R-144](../../../llp/0323-view-transition-commit.explainer.md#r-144) |
| `unstable_getCacheForType` | I, C, F, D, P, SD, SP, FB | 0405#b3 | Factory identity, cache hits and undefined misses on the experimental entry. | [R-215](../../../llp/0405-request-cache.explainer.md#r-215) |
| `unstable_startGestureTransition` | C, D, P | 0013#b7 0323#b4 0418#b3 | Gesture admission and animated preview, tie release, committing release and cleanup. | [R-260](../../../llp/0418-animated-host.explainer.md#r-260) |
| `unstable_useCacheRefresh` | I, C, F, D, P, TD, TP, FB | 0405#b4 | Root refresh identity, invalidation and seed handling. | [R-215](../../../llp/0405-request-cache.explainer.md#r-215) |
| `unstable_useMemoCache` | FB | 0322#b1 0322#b2 0322#b3 | Constant-size cache rows and interrupted copy-on-write in the checked runtime. Shared cache is an alternate source profile. | [R-143](../../../llp/0322-compiler-cache.explainer.md#r-143) |
| `use` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0018#b1 0018#b2 0020#b1 0020#b3 0020#b5 0405#b6 | Conditional client context and thenable reads and Flight use dispatch. | [R-215](../../../llp/0405-request-cache.explainer.md#r-215) |
| `useActionState` | I, C, F, D, P, TD, TP, FB | 0021#b5 0021#b6 0297#b1 0297#b2 0297#b3 0297#b4 0297#b5 0297#b6 0408#b4 0449#b1 | Serial client Actions, progressive enhancement and two isolated Node forms. The application selects a local handler from a two-entry table after decodeReply. With the empty manifest, decodeAction rejects both IDs. | [R-231](../../../llp/0408-dom-forms.explainer.md#r-231), [R-232](../../../llp/0408-dom-forms.explainer.md#r-232) |
| `useCallback` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0317#b1 0434#b1 0434#b2 0434#b3 0434#b4 | Callback identity reuse or replacement on dependency changes, strict replay, suspended work and refresh. | [R-136](../../../llp/0317-memoization.explainer.md#r-136) |
| `useContext` | I, C, F, D, P, TD, TP, FB | 0018#b1 0018#b2 0018#b3 0018#b4 0336#b1 0336#b2 0404#b1 | Default and provider reads alongside a legacy Consumer, propagation, isolation and Object.is comparisons. | [R-213](../../../llp/0404-client-wrappers.explainer.md#r-213) |
| `useDebugValue` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0400#b1 0400#b2 0400#b3 | Client and server export forwarding, client mount and update. Optional pinned inspection covers nested labels and repeated reads in one tree. Other inspection shapes and formatter errors remain open. | [R-200](../../../llp/0400-debug-values.explainer.md#r-200) |
| `useDeferredValue` | I, C, F, D, P, TD, TP, FB | 0021#b4 0334#b1 0334#b2 | Urgent publication with a stale deferred value. Object.is on committed urgent and background values, including NaN and signed zero. | [R-174](../../../llp/0334-usedeferredvalue-objectis.explainer.md#r-174) |
| `useEffect` | I, C, F, D, P, TD, TP, FB | 0016#b1 0016#b2 0016#b3 0016#b4 0016#b5 0040#b4 0477#b1 0477#b2 0477#b3 0477#b4 | Setup, replacement, unmount cleanup and phase placement. LLP 0477 checks synchronous commit errors in a separate caller. | — |
| `useEffectEvent` | I, C, F, D, P, TD, TP, FB | 0318#b1 0318#b2 0318#b3 | Mounted binding, render rejection and publication of the new body. | [R-137](../../../llp/0318-effect-event-publication.explainer.md#r-137) |
| `useId` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0319#b1 0319#b2 0319#b3 0433#b1 0433#b2 0433#b3 | ID stability and remount allocation on custom roots, request-wide Flight allocation and hook inspection on the pinned debug dispatcher. | [R-318](../../../llp/0433-id-dispatch.explainer.md#r-318) |
| `useImperativeHandle` | I, C, F, D, P, TD, TP, FB | 0017#b5 | Handle replacement while attached. | — |
| `useInsertionEffect` | I, C, F, D, P, TD, TP, FB | 0040#b4 0404#b4 | Insertion setup, unchanged and changed dependencies, cleanup and child ref timing. | [R-213](../../../llp/0404-client-wrappers.explainer.md#r-213) |
| `useLayoutEffect` | I, C, F, D, P, TD, TP, FB | 0016#b1 0016#b2 0016#b3 0016#b4 0016#b5 0040#b4 0407#b2 0477#b1 0477#b2 0477#b3 0477#b4 | Setup, replacement, unmount cleanup and phase placement. A flushSync call during layout is checked by DOMEntry. LLP 0477 checks synchronous commit errors in a separate caller. | — |
| `useMemo` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | 0317#b1 0434#b1 0434#b2 0434#b3 0434#b4 | Computed value reuse or replacement on dependency changes, strict replay, suspended work and refresh. | [R-136](../../../llp/0317-memoization.explainer.md#r-136) |
| `useOptimistic` | I, C, F, D, P, TD, TP, FB | 0021#b3 0335#b1 0335#b2 0335#b3 0335#b4 | Optimistic folding and rebase over updated base. Object.is on passthrough and rebase, including NaN and signed zero. Action and completion frames with fixed props. | [R-178](../../../llp/0335-useoptimistic-passthrough.explainer.md#r-178) |
| `useReducer` | I, C, F, D, P, TD, TP, FB | 0010#b1 0010#b2 0010#b3 0010#b6 0010#b7 0010#b8 0010#b9 0333#b1 0333#b2 0333#b3 0333#b4 0333#b5 0453#b1 0453#b2 | Ordered client update replay and rebase. Object.is dispatch without an eager return, including NaN and signed zero, render-phase restart, initializer and dispatcher edges. | [R-177](../../../llp/0333-usereducer-bailout.explainer.md#r-177) |
| `useRef` | I, C, F, D, P, TD, TP, FB | 0017#b1 0017#b2 0017#b3 0404#b2 | Retained hook cell, new initializers and render reads after layout writes. | [R-213](../../../llp/0404-client-wrappers.explainer.md#r-213) |
| `useState` | I, C, F, D, P, TD, TP, FB | 0010#b1 0010#b2 0010#b3 0010#b6 0010#b7 0010#b8 0010#b9 0332#b1 0332#b2 0332#b3 0332#b4 0453#b1 0453#b2 | Ordered client update replay and rebase. Object.is bailout for a clear lane, a queued update, and a lane left on the fiber, including render-phase restart, NaN and signed zero. Lazy initializer and basicStateReducer edges. | [R-168](../../../llp/0332-usestate-bailout.explainer.md#r-168) |
| `useSyncExternalStore` | I, C, F, D, P, TD, TP, FB | 0019#b1 0019#b2 0019#b3 0019#b4 0019#b5 0019#b6 0024#b5 0024#b6 0444#b1 0444#b2 0446#b2 0447#b1 0447#b2 0447#b3 | Snapshot subscription, commit review and the Strict Mode mount replay window. Layout write, update re-subscription and two readers during cleanup and reconnection. Fizz Node server snapshots, DOM hydration, recovery and live notification for one reader. | [R-185](../../../llp/0019-external-store.explainer.md#r-185) |
| `useTransition` | I, C, F, D, P, TD, TP, FB | 0021#b1 0021#b2 0044#b7 0445#b1 0445#b3 0448#b1 0448#b2 0448#b3 | Scoped update marking, pending completion and fair draining after settlement. | — |
| `version` | I, C, F, D, P, SD, SP, TD, TP, S, FB, FS | — | Build metadata or private implementation seam. No application contract for internals. | [R-124](../../../llp/0000-boundaries.explainer.md#r-124) |

## Type exports

| API | Entries | LLP rules (with paired TLA) | Checked behavior or gap | Ruling |
| --- | --- | --- | --- | --- |
| `ChildrenArray` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `Context` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `Element` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `ElementConfig` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `ElementProps` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `ElementRef` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `ElementType` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `Key` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `MixedElement` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `Node` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `Portal` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |
| `RefSetter` | Flow | — | Static declaration | [R-125](../../../llp/0000-boundaries.explainer.md#r-125) |

## Renderer event surfaces (renderer events)

| API | Entries | LLP rules (with paired TLA) | Checked behavior or gap | Ruling |
| --- | --- | --- | --- | --- |
| `DOM events` | Renderer | 0306#b1 0306#b2 0306#b3 0307#b1 0307#b2 0308#b1 0308#b2 0308#b3 0309#b1 0309#b2 0310#b1 0310#b2 | Delegation, extraction, dispatch, update priority and selected hydration profiles | [R-126](../../../llp/0000-boundaries.explainer.md#r-126) |
| `Fabric events` | Renderer | 0304#b1 0304#b2 0304#b3 0305#b1 0305#b2 0305#b3 0305#b4 | Native category, priority, payload, FIFO and unique replacement profiles | [R-126](../../../llp/0000-boundaries.explainer.md#r-126) |
