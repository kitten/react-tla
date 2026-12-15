# Pinned renderer API coverage

The [export inventory](renderer-api-exports.json) records the React SHA,
declared npm conditions, source exports and the available built entries
for development and production. FB and FB-modern denote the two source forks.
Server wrapper rows cover every platform entry targeted by the
`react-dom/server` export conditions. The react-server condition for
`react-dom/client` and `react-dom/server` rejects the import. The
reconciler's exported function and returned methods have distinct rows.
The local pin fixture has the shared modern Fizz Node bundle, which
contains both streaming and static functions. The installed server
entry wrappers require additional legacy or platform bundles and are
recorded as unavailable in this fixture. Their table rows use the pinned
source and npm wrappers. The inventory appendix also lists adjacent
published subpaths and their actual build availability, including static
rendering, profiling, the testing interfaces, the external runtime,
and reconciler constants and reflection.

An LLP reference credits the checked portion described in the scope
column. See R-138 for the legacy root disposition and R-139 for open
renderer export correspondence.

## react-dom

| Export | Entries | Checked rules | Scope | Ruling |
| --- | --- | --- | --- | --- |
| `__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE` | OSS, FB, FB-modern, RSC | — | Private renderer dispatcher and integration seams. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `browser` | OSS, FB, FB-modern | — | Build marker. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createPortal` | OSS, FB, FB-modern | 0308#b1 0308#b2 | Portal event routing is checked. Portal construction and container validation remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createRoot` | FB, FB-modern | 0060#b1 0060#b6 0073#b6 | Root publication and DOM mutation are checked. Public construction, options and teardown remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `findDOMNode` | FB | — | FB host lookup and diagnostics remain open. | [R-138](../../llp/0073-dom-mutation-host.explainer.md#r-138) |
| `flushSync` | OSS, FB, FB-modern | 0013#b2 | Sync flush scheduling is checked. Callback return, errors and reentrancy at the wrapper remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `hydrateRoot` | FB, FB-modern | 0076#b1 0076#b2 0080#b3 0310#b1 | Reuse, recovery and selected hydration are checked. Public options remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `preconnect` | OSS, FB, FB-modern, RSC | — | preconnect hint normalization and dispatcher behavior remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `prefetchDNS` | OSS, FB, FB-modern, RSC | — | prefetchDNS hint normalization and dispatcher behavior remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `preinit` | OSS, FB, FB-modern, RSC | — | preinit hint normalization and dispatcher behavior remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `preinitModule` | OSS, FB, FB-modern, RSC | — | preinitModule hint normalization and dispatcher behavior remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `preload` | OSS, FB, FB-modern, RSC | — | preload hint normalization and dispatcher behavior remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `preloadModule` | OSS, FB, FB-modern, RSC | — | preloadModule hint normalization and dispatcher behavior remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `render` | FB | — | FB source retains a throwing legacy API stub. | [R-138](../../llp/0073-dom-mutation-host.explainer.md#r-138) |
| `requestFormReset` | OSS, FB, FB-modern | — | Form validation and reset scheduling remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `unmountComponentAtNode` | FB | — | FB source retains a throwing legacy API stub. | [R-138](../../llp/0073-dom-mutation-host.explainer.md#r-138) |
| `unstable_batchedUpdates` | OSS, FB, FB-modern | 0060#b7 | Batch callback ownership is checked in the reconciler. DOM wrapper behavior is build-specific. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `unstable_createEventHandle` | FB, FB-modern | — | FB imperative event-handle registration and disposal remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `unstable_runWithPriority` | FB, FB-modern | 0309#b1 | Event update admission is checked. Explicit FB priority scopes remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `useFormState` | OSS, FB, FB-modern | 0021#b5 0021#b6 0297#b2 0297#b4 | Alias reaches Action state. The existing client and progressive enhancement profiles apply. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `useFormStatus` | OSS, FB, FB-modern | — | Host transition status lookup and pending data fields remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `version` | OSS, FB, FB-modern, RSC | — | Version metadata. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |

## react-dom/client

| Export | Entries | Checked rules | Scope | Ruling |
| --- | --- | --- | --- | --- |
| `createRoot` | OSS | 0060#b1 0060#b6 0073#b6 | Root publication and DOM mutation are checked. Public construction, options and teardown remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `hydrateRoot` | OSS | 0076#b1 0076#b2 0080#b3 0310#b1 | Reuse, recovery and selected hydration are checked. Public options remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `version` | OSS | — | Version metadata. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |

## react-dom/server

| Export | Entries | Checked rules | Scope | Ruling |
| --- | --- | --- | --- | --- |
| `renderToPipeableStream` | Node, Bun | 0077#b1 0077#b2 0077#b4 0077#b5 0077#b7 | Node streaming profile. The Bun branch and broader options remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `renderToReadableStream` | Node, Browser, Edge, Bun | 0077#b1 0077#b2 0077#b5 | Shared streaming projection. Per-platform ReadableStream correspondence remains open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `renderToStaticMarkup` | Node, Browser, Edge, Bun | — | Legacy static HTML without hydration semantics remains open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `renderToString` | Node, Browser, Edge, Bun | — | Legacy synchronous HTML serialization and Suspense fallback output remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `resume` | Node, Browser, Edge, Bun | 0077#b3 | Prelude and continuation projection. Public continuation options and transport remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `resumeToPipeableStream` | Node, Bun | 0077#b3 | Continuation projection. Public Node and Bun pipeable boundaries remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `version` | Node, Browser, Edge, Bun | — | Version metadata. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |

## react-reconciler

| Export | Entries | Checked rules | Scope | Ruling |
| --- | --- | --- | --- | --- |
| `CommonJS factory` | Factory | — | A host config is supplied to obtain the method interface. Factory initialization and validation remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `__esModule` | Factory | — | Module interop marker. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `attemptContinuousHydration` | Interface | 0076#b4 0310#b2 | Selection and continuous mouse replay projections. Direct external calls remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `attemptHydrationAtCurrentPriority` | Interface | 0076#b4 | Selected hydration projection. Current-priority call and scheduling remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `attemptSynchronousHydration` | Interface | 0310#b1 | Selected discrete capture unblock. Other target categories remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `batchedUpdates` | Interface | 0060#b7 | Batch callback ownership is checked in the reconciler. DOM wrapper behavior is build-specific. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createComponentSelector` | Interface | — | Test-selector operation createComponentSelector remains open for host configs that support selectors. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createContainer` | Interface | 0060#b1 0060#b6 0073#b6 | Root publication and DOM mutation are checked. Public construction, options and teardown remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createHasPseudoClassSelector` | Interface | — | Test-selector operation createHasPseudoClassSelector remains open for host configs that support selectors. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createHydrationContainer` | Interface | 0076#b1 0076#b2 0080#b3 0310#b1 | Reuse, recovery and selected hydration are checked. Public options remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createPortal` | Interface | 0308#b1 0308#b2 | Portal event routing is checked. Portal construction and container validation remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createRoleSelector` | Interface | — | Test-selector operation createRoleSelector remains open for host configs that support selectors. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createTestNameSelector` | Interface | — | Test-selector operation createTestNameSelector remains open for host configs that support selectors. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `createTextSelector` | Interface | — | Test-selector operation createTextSelector remains open for host configs that support selectors. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `default` | Factory | — | CommonJS factory alias. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `defaultOnCaughtError` | Interface | — | Caught-error logging and integrations remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `defaultOnRecoverableError` | Interface | — | Recoverable-error logging and reporting remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `defaultOnUncaughtError` | Interface | — | Uncaught-error reporting and integrations remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `deferredUpdates` | Interface | 0013#b3 | Non-sync scheduling projection. Explicit deferred wrapper behavior remains open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `discreteUpdates` | Interface | 0309#b1 | Discrete priority admission projection. Wrapper restoration behavior remains open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `findAllNodes` | Interface | — | Test-selector operation findAllNodes remains open for host configs that support selectors. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `findBoundingRects` | Interface | — | Test-selector operation findBoundingRects remains open for host configs that support selectors. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `findHostInstance` | Interface | — | Host lookup and unmounted-instance behavior remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `findHostInstanceWithNoPortals` | Interface | — | Host lookup excluding portal descendants remains open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `findHostInstanceWithWarning` | Interface | — | Host lookup with lifecycle and diagnostic behavior remains open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `flushPassiveEffects` | Interface | 0040#b2 0040#b4 | Passive window consumption and order are checked. Explicit flush calls remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `flushSyncFromReconciler` | Interface | 0013#b2 | Sync flush scheduling is checked. Callback return, errors and reentrancy at the wrapper remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `flushSyncWork` | Interface | 0013#b2 | Sync work flush within the modeled scheduler window. Other entry contexts remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `focusWithin` | Interface | — | Test-selector operation focusWithin remains open for host configs that support selectors. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `getFindAllNodesFailureDescription` | Interface | — | Test-selector operation getFindAllNodesFailureDescription remains open for host configs that support selectors. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `getPublicRootInstance` | Interface | — | Root wrapper to public child instance lookup remains open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `injectIntoDevTools` | Interface | — | DevTools injection is optional Plan 15 under Q57. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `isAlreadyRendering` | Interface | — | Imperative render/commit context query remains open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `observeVisibleRects` | Interface | — | Test-selector operation observeVisibleRects remains open for host configs that support selectors. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `shouldError` | Interface | — | DevTools error control is optional Plan 15 under Q57. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `shouldSuspend` | Interface | — | DevTools suspend control is optional Plan 15 under Q57. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `startHostTransition` | Interface | 0021#b1 0021#b5 | Existing action and transition state projections. Host initiation, status and reset remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `updateContainer` | Interface | 0060#b2 0060#b5 0060#b6 | Request capture, acknowledgements and publication. Parameter and priority dispatch cases remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
| `updateContainerSync` | Interface | 0013#b2 0060#b6 | Sync work and publication projection. General wrapper arguments remain open. | [R-139](../../llp/0070-host-config-contracts.explainer.md#r-139) |
