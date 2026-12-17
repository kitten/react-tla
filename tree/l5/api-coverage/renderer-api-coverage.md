# Pinned renderer API coverage

The [inventory](renderer-api-exports.json) distinguishes source forks (FB,
FB-modern), npm conditions and observed builds. Server rows include every
targeted wrapper. The react-server condition rejects client and server
entry points. The shared modern Fizz Node bundle has streaming and static
functions. Wrappers needing legacy or platform bundles remain unavailable
in this fixture. Credit their source and npm wrappers only. R-138 covers
legacy roots and R-139 the remaining renderer correspondence.

## react-dom

| Export | Entries | Checked rules | Scope | Ruling |
| --- | --- | --- | --- | --- |
| `__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE` | OSS, FB, FB-modern, RSC | — | Private renderer dispatcher and integration seams. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `browser` | OSS, FB, FB-modern | — | Build marker. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createPortal` | OSS, FB, FB-modern | 0308#b1 0308#b2 | Portal event routing is checked. Portal construction and container validation remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createRoot` | FB, FB-modern | 0060#b1 0060#b6 0073#b6 | Root publication and DOM mutation are checked. Public construction, options and teardown remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `findDOMNode` | FB | — | FB host lookup and diagnostics remain open. | [R-138](../../../llp/0073-dom-mutation-host.explainer.md#r-138) |
| `flushSync` | OSS, FB, FB-modern | 0013#b2 | Sync flush scheduling is checked. Callback return, errors and reentrancy at the wrapper remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `hydrateRoot` | FB, FB-modern | 0076#b1 0076#b2 0080#b3 0310#b1 | Reuse, recovery and selected hydration are checked. Public options remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `preconnect` | OSS, FB, FB-modern, RSC | 0401#b1 | Connection hints normalize cross-origin settings and deduplicate by URL and credentials. | [R-201](../../../llp/0401-dom-hints.explainer.md#r-201) |
| `prefetchDNS` | OSS, FB, FB-modern, RSC | 0401#b2 | DNS hints validate options and suppress duplicate links. | [R-201](../../../llp/0401-dom-hints.explainer.md#r-201) |
| `preinit` | OSS, FB, FB-modern, RSC | 0401#b3 | Script and style initialization with option filtering, precedence and preload reuse. | [R-201](../../../llp/0401-dom-hints.explainer.md#r-201) |
| `preinitModule` | OSS, FB, FB-modern, RSC | 0401#b4 | Module initialization with default and explicit script destination and resource reuse. | [R-201](../../../llp/0401-dom-hints.explainer.md#r-201) |
| `preload` | OSS, FB, FB-modern, RSC | 0401#b5 | Preload filtering, image set and size keys, font credentials and duplicate suppression. | [R-201](../../../llp/0401-dom-hints.explainer.md#r-201) |
| `preloadModule` | OSS, FB, FB-modern, RSC | 0401#b6 | Module preload filtering and resource keys for scripts, workers and fonts. | [R-201](../../../llp/0401-dom-hints.explainer.md#r-201) |
| `render` | FB | — | FB source retains a throwing legacy API stub. | [R-138](../../../llp/0073-dom-mutation-host.explainer.md#r-138) |
| `requestFormReset` | OSS, FB, FB-modern | — | Form validation and reset scheduling remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `unmountComponentAtNode` | FB | — | FB source retains a throwing legacy API stub. | [R-138](../../../llp/0073-dom-mutation-host.explainer.md#r-138) |
| `unstable_batchedUpdates` | OSS, FB, FB-modern | 0060#b7 | Batch callback ownership is checked in the reconciler. DOM wrapper behavior is build-specific. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `unstable_createEventHandle` | FB, FB-modern | — | FB imperative event-handle registration and disposal remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `unstable_runWithPriority` | FB, FB-modern | 0309#b1 | Event update admission is checked. Explicit FB priority scopes remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `useFormState` | OSS, FB, FB-modern | 0021#b5 0021#b6 0297#b2 0297#b4 | Alias reaches Action state. The existing client and progressive enhancement profiles apply. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `useFormStatus` | OSS, FB, FB-modern | — | Host transition status lookup and pending data fields remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `version` | OSS, FB, FB-modern, RSC | — | Version metadata. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |

## react-dom/client

| Export | Entries | Checked rules | Scope | Ruling |
| --- | --- | --- | --- | --- |
| `createRoot` | OSS | 0060#b1 0060#b6 0073#b6 | Root publication and DOM mutation are checked. Public construction, options and teardown remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `hydrateRoot` | OSS | 0076#b1 0076#b2 0080#b3 0310#b1 | Reuse, recovery and selected hydration are checked. Public options remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `version` | OSS | — | Version metadata. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |

## react-dom/server

| Export | Entries | Checked rules | Scope | Ruling |
| --- | --- | --- | --- | --- |
| `renderToPipeableStream` | Node, Bun | 0077#b1 0077#b2 0077#b4 0077#b5 0077#b7 | Node streaming profile. The Bun branch and broader options remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `renderToReadableStream` | Node, Browser, Edge, Bun | 0077#b1 0077#b2 0077#b5 | Shared streaming projection. Per-platform ReadableStream correspondence remains open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `renderToStaticMarkup` | Node, Browser, Edge, Bun | — | Legacy static HTML without hydration semantics remains open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `renderToString` | Node, Browser, Edge, Bun | — | Legacy synchronous HTML serialization and Suspense fallback output remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `resume` | Node, Browser, Edge, Bun | 0077#b3 | Prelude and continuation projection. Public continuation options and transport remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `resumeToPipeableStream` | Node, Bun | 0077#b3 | Continuation projection. Public Node and Bun pipeable boundaries remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `version` | Node, Browser, Edge, Bun | — | Version metadata. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |

## react-reconciler

| Export | Entries | Checked rules | Scope | Ruling |
| --- | --- | --- | --- | --- |
| `CommonJS factory` | Factory | 0406#b1 | Distinct factory calls, captured host configuration and invalid configuration behavior. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `__esModule` | Factory | — | Module interop marker. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `attemptContinuousHydration` | Interface | 0076#b4 0310#b2 | Selection and continuous mouse replay projections. Direct external calls remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `attemptHydrationAtCurrentPriority` | Interface | 0076#b4 | Selected hydration projection. Current-priority call and scheduling remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `attemptSynchronousHydration` | Interface | 0310#b1 | Selected discrete capture unblock. Other target categories remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `batchedUpdates` | Interface | 0060#b7 | Batch callback ownership is checked in the reconciler. DOM wrapper behavior is build-specific. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createComponentSelector` | Interface | 0402#b1 | Component selector brand, retained argument and matches by function identity. | [R-205](../../../llp/0402-test-selectors.explainer.md#r-205) |
| `createContainer` | Interface | 0060#b1 0060#b6 0073#b6 0406#b2 | Creation with identifier prefix, strict option, initial client state and callback, followed by teardown. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `createHasPseudoClassSelector` | Interface | 0402#b2 | Nested selector paths, including hidden descendants and reversed paths. | [R-205](../../../llp/0402-test-selectors.explainer.md#r-205) |
| `createHydrationContainer` | Interface | 0076#b1 0076#b2 0080#b3 0310#b1 0406#b3 | Hydration prefix, strict option, form state marker selection and callback order. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `createPortal` | Interface | 0308#b1 0308#b2 0406#b4 | Portal key coercion and retention of children, container and implementation. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `createRoleSelector` | Interface | 0402#b3 | Role selection with visible, hidden and absent matches. | [R-205](../../../llp/0402-test-selectors.explainer.md#r-205) |
| `createTestNameSelector` | Interface | 0402#b4 | Test names match across case and reject a partial name. | [R-205](../../../llp/0402-test-selectors.explainer.md#r-205) |
| `createTextSelector` | Interface | 0402#b5 | Text selector matches a substring with case preserved. | [R-205](../../../llp/0402-test-selectors.explainer.md#r-205) |
| `default` | Factory | — | CommonJS factory alias. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `defaultOnCaughtError` | Interface | 0406#b5 | Caught object, component stack, class boundary and server-tagged console path. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `defaultOnRecoverableError` | Interface | 0406#b6 | Recoverable callback and global reporting for matching and missing hydration markers. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `defaultOnUncaughtError` | Interface | 0406#b7 | Global reporting and boundary advice on uncaught render errors. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `deferredUpdates` | Interface | 0013#b3 0409#b1 | Deferred priority and restoration across nested discrete work. | [R-233](../../../llp/0409-reconciler-priority.explainer.md#r-233) |
| `discreteUpdates` | Interface | 0309#b1 0409#b2 | Discrete arguments, nested default priority and restoration. | [R-233](../../../llp/0409-reconciler-priority.explainer.md#r-233) |
| `findAllNodes` | Interface | 0402#b6 | Query roots, subtree visibility, order and same-node matches. | [R-205](../../../llp/0402-test-selectors.explainer.md#r-205) |
| `findBoundingRects` | Interface | 0402#b7 | Bounding rectangles for contained, overlapping, touching and separate targets. | [R-205](../../../llp/0402-test-selectors.explainer.md#r-205) |
| `findHostInstance` | Interface | 0406#b8 | First host resolution for local, portal, empty and unmounted classes. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `findHostInstanceWithNoPortals` | Interface | 0406#b9 | Fiber lookup skips a portal before a local host. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `findHostInstanceWithWarning` | Interface | 0406#b10 | Lifecycle lookup and repeated strict diagnostics. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `flushPassiveEffects` | Interface | 0040#b2 0040#b4 0409#b6 | Explicit passive drain after a default layout yield and after a discrete commit. | [R-233](../../../llp/0409-reconciler-priority.explainer.md#r-233) |
| `flushSyncFromReconciler` | Interface | 0013#b2 0409#b3 | Discrete callback result, exceptional flush and nested layout call. | [R-233](../../../llp/0409-reconciler-priority.explainer.md#r-233) |
| `flushSyncWork` | Interface | 0013#b2 0409#b4 | Sync flush result inside and outside render, layout, root callbacks and passive effects. | [R-233](../../../llp/0409-reconciler-priority.explainer.md#r-233) |
| `focusWithin` | Interface | 0402#b8 | Focus attempts across roots and descendants with a hidden subtree. | [R-205](../../../llp/0402-test-selectors.explainer.md#r-205) |
| `getFindAllNodesFailureDescription` | Interface | 0402#b9 | Descriptions of full and partial matches and two diagnostic failures. | [R-205](../../../llp/0402-test-selectors.explainer.md#r-205) |
| `getPublicRootInstance` | Interface | 0406#b11 | Public root instance selection for direct children and empty roots. | [R-220](../../../llp/0406-reconciler-entry.explainer.md#r-220) |
| `injectIntoDevTools` | Interface | — | DevTools injection is optional Plan 15 under Q57. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `isAlreadyRendering` | Interface | 0409#b5 | Execution context during render, layout, callbacks, passive setup and cleanup. | [R-233](../../../llp/0409-reconciler-priority.explainer.md#r-233) |
| `observeVisibleRects` | Interface | 0402#b10 | Observer setup, two commits, disconnect and a later update. | [R-205](../../../llp/0402-test-selectors.explainer.md#r-205) |
| `shouldError` | Interface | — | DevTools error control is optional Plan 15 under Q57. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `shouldSuspend` | Interface | — | DevTools suspend control is optional Plan 15 under Q57. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `startHostTransition` | Interface | 0021#b1 0021#b5 | Existing action and transition state projections. Host initiation, status and reset remain open. | [R-139](../../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `updateContainer` | Interface | 0060#b2 0060#b5 0060#b6 0409#b7 | Lane selection, null parent and callback publication through three wrappers. | [R-233](../../../llp/0409-reconciler-priority.explainer.md#r-233) |
| `updateContainerSync` | Interface | 0013#b2 0060#b6 0409#b8 | Sync lane under continuous priority, mounted parent, callback and null removal. | [R-233](../../../llp/0409-reconciler-priority.explainer.md#r-233) |
