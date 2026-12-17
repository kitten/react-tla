# React package coverage at the Plan 14b pin

The [pinned inventory](react-package-inventory.json) records package manifest
targets, package and npm wrappers, and Rollup entry names. Every target
inherits the disposition on its package row, including aliases and condition
branches. Where a package spans multiple surfaces, the row distinguishes which
part earns checked credit. Package metadata and wildcard source paths carry
the disposition of the implementation they expose. The source paths below
refer to `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

The follow-up checks in [LLP 0328](../../../llp/0328-devtools-hook.explainer.md)
and [LLP 0400](../../../llp/0400-debug-values.explainer.md) use React
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. Their bounded observations
supplement the original package inventory.

| Package | Pinned entry or implementation evidence | Checked scope and residual disposition |
| --- | --- | --- |
| `babel-plugin-react-compiler-rust` | `compiler/packages/babel-plugin-react-compiler-rust/src/index.ts` | Rust plugin decisions, native AST parsing, generated imports and committed reuse. [LLP 0440 B2](../../../llp/0440-plugin-entry.explainer.md#b2) and R-346. |
| `babel-plugin-react-compiler` | `compiler/packages/babel-plugin-react-compiler/src/index.ts` and its compiler fixtures | Babel selection, directives, validation, output mode, generated code and runtime reuse. [LLP 0440 B1](../../../llp/0440-plugin-entry.explainer.md#b1) and R-346. |
| `eslint-plugin-react-compiler` | `compiler/packages/eslint-plugin-react-compiler/src/index.ts` | Compiler diagnostic mapping and configured purity severity. [LLP 0436 B1](../../../llp/0436-compiler-lint.explainer.md#b1) and R-331. |
| `make-read-only-util` | `compiler/packages/make-read-only-util/package.json` | Immediate write tracking, nested object reads, delayed shape changes and skipped fields. [LLP 0441 B4](../../../llp/0441-compiler-helpers.explainer.md#b4) and R-350. |
| `react-compiler-healthcheck` | `compiler/packages/react-compiler-healthcheck/src/index.ts` | Healthcheck file selection, eligibility counts and CLI output. [LLP 0437 B1](../../../llp/0437-compiler-health.explainer.md#b1) and R-333. |
| `react-compiler-runtime` | `compiler/packages/react-compiler-runtime/src/index.ts` | Compatibility memo slots and reset, guard stack, render counters and structural diagnostics. [LLP 0441 B1](../../../llp/0441-compiler-helpers.explainer.md#b1) and R-350. |
| `react-forgive` | `compiler/packages/react-forgive/server/src/index.ts` and its package manifest | Language server document lifecycle and code lens resolution. [LLP 0438 B1](../../../llp/0438-compiler-tools.explainer.md#b1) and R-335. |
| `react-mcp-server` | `compiler/packages/react-mcp-server/src/index.ts` | Tool listing, compile transport and handler responses under the locked SDK and a schema compatibility control. [LLP 0438 B2](../../../llp/0438-compiler-tools.explainer.md#b2) and R-335. |
| `snap` | `compiler/packages/snap/package.json` | Snapshot worker Markdown, expected failure classification and stale fixture reporting. [LLP 0439 B1](../../../llp/0439-compiler-snap.explainer.md#b1) and R-339. |
| `dom-event-testing-library` | `packages/dom-event-testing-library/index.js` | Mouse input order and virtual activation through managed DOM listeners. [LLP 0427 B1](../../../llp/0427-test-utils.explainer.md#b1) and R-293. |
| `eslint-plugin-react-hooks` | `packages/eslint-plugin-react-hooks/src/index.ts` | Static hook-order violations, missing dependencies and compiler rule integration. [LLP 0436 B2](../../../llp/0436-compiler-lint.explainer.md#b2) and R-331. |
| `internal-test-utils` | `packages/internal-test-utils/index.js` | Task order, yield assertions and reset on failed assertions. [LLP 0427 B2](../../../llp/0427-test-utils.explainer.md#b2) and R-293. |
| `jest-react` | `packages/jest-react/src/JestReact.js` | Render matcher JSX projection, unequal comparison and uncleared yield guard. [LLP 0426 B3](../../../llp/0426-test-output.explainer.md#b3) and R-290. |
| `react-art` | `packages/react-art/src/ReactART.js`, `ReactFiberConfigART.js`, and `ReactART-test.js` | ART SVG path resizing and ordering, gradient removal and listener replacement. [LLP 0425 B1](../../../llp/0425-art-surface.explainer.md#b1) and R-289. |
| `react-cache` | `packages/react-cache/src/ReactCacheOld.js`, `LRU.js`, and `ReactCacheOld-test.internal.js` | Resource read, preload, renderer gating and global eviction across two resources. [LLP 0428 B1](../../../llp/0428-resources-and-types.explainer.md#b1) and R-301. |
| `react-client` | `packages/react-client/src/ReactFlightClient.js` | Node and browser Flight console formatting, delayed debug delivery and warning deduplication. [LLP 0411 B4](../../../llp/0411-flight-observations.explainer.md#b4) and R-243. |
| `react-debug-tools` | `packages/react-debug-tools/src/ReactDebugHooks.js` | Optional under Q57. At the refreshed pin `bd1b10d8245d`, LLP 0400 B2–B3 checks nested labels and mounted versus direct inspection for one tree under R-200. Other hook types and error paths remain open. |
| `react-devtools-cdt-mcp` | `packages/react-devtools-cdt-mcp/package.json` | LLP 0328 B13 checks twelve tool names, local discovery, selected requests and unregister. External MCP transport remains deferred under Q57. |
| `react-devtools-core` | `packages/react-devtools-core/package.json` | LLP 0328 B7–B9 and B18 check custom-protocol and loopback socket reconnection. Desktop UI, remote hosts and other schedules remain deferred under Q57. |
| `react-devtools-extensions` | `packages/react-devtools-extensions/package.json` | LLP 0328 B14 checks two tabs and panel replacement with local ports. Browser integration remains deferred under Q57. |
| `react-devtools-facade` | `packages/react-devtools-facade/package.json` | LLP 0328 B12 checks facade installation, attachment, tree reads and one profile. Other tool behaviours remain deferred under Q57. |
| `react-devtools-fusebox` | `packages/react-devtools-fusebox/package.json` | LLP 0328 B15 checks three tab initializers with local walls and host unmount. Native integration remains deferred under Q57. |
| `react-devtools-inline` | `packages/react-devtools-inline/package.json` | LLP 0328 B11 checks embedded remount and inspection on in-memory walls. Default window messaging and other UI behaviour remain deferred under Q57. |
| `react-devtools-shared` | `packages/react-devtools-shared/package.json` | LLP 0328 B8–B10 checks nine reads, edits and two recordings. A prior ID still edits the surviving root after reconnect. UI behaviour and other histories remain deferred under Q57. |
| `react-devtools-shell` | `packages/react-devtools-shell/package.json` | LLP 0328 B16 checks selection and button-driven remount. Page reload and other shell applications remain deferred under Q57. |
| `react-devtools` | `packages/react-devtools/package.json` | LLP 0328 B17 checks launcher handoff and observes a surviving retry after a port conflict. Electron and connected sockets remain deferred under Q57. |
| `react-dom-bindings` | `packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js` and `src/events` | Browser measurements, frame timing and observer delivery alongside the plugin and replay checks in LLP 0417. [LLP 0416 B2](../../../llp/0416-fragment-browser.explainer.md#b2) and R-256. |
| `react-dom` | `packages/react-dom/package.json` and platform npm wrappers | Root, client, server, legacy, static, profiling, testing and other forks are dispositioned in the [renderer map](renderer-api-coverage.md) and R-138, R-139, R-144 and R-145. |
| `react-flight-server-fb` | `packages/react-flight-server-fb/src/ReactFlightFBReferences.js` | Meta bundler references and package adapter excluded under Q18/Q73. The common Flight projection remains covered by LLPs 0091–0093. |
| `react-is` | `packages/react-is/src/ReactIs.js` and `ReactIs-test.js` | Wrapper classification, predicates and admissible element types. [LLP 0428 B3](../../../llp/0428-resources-and-types.explainer.md#b3) and R-303. |
| `react-markup` | `packages/react-markup/src/ReactMarkupServer.js`, `ReactMarkupClient.js` and their tests | HTML-only host validation, complete markup delivery and original errors. [LLP 0423 B1](../../../llp/0423-markup.explainer.md#b1) and R-279. |
| `react-native-renderer` | `packages/react-native-renderer/fabric.js` and `src/ReactFabric.js` | Fabric public instance retention, command routing and surface restart. [LLP 0424 B1](../../../llp/0424-fabric-compat.explainer.md#b1) and R-287. Paper remains excluded under [Q17](../../../llp/0003-sources-and-rulings.explainer.md#q17). |
| `react-noop-renderer` | `packages/react-noop-renderer/package.json` and `src/createReactNoop.js` | Noop flush results, JSX inspection, mutation and persistence counters and scheduled yield. [LLP 0426 B1](../../../llp/0426-test-output.explainer.md#b1) and R-290. |
| `react-reconciler` | `packages/react-reconciler/package.json` and factory, constants and reflection entries | Reconciler constants, current branch, host and text traversal, Fragment ordering and containment. [LLP 0414 B4](../../../llp/0414-hydration-entry.explainer.md#b4) and R-248. |
| `react-refresh` | `packages/react-refresh/src/ReactFreshRuntime.js`, `ReactFreshBabelPlugin.js` and `ReactFreshIntegration-test.js` | Refresh families, hook signatures, transform, preservation and remount policy. [LLP 0429 B1](../../../llp/0429-refresh-families.explainer.md#b1) and R-304. |
| `react-server-dom-esm` | `packages/react-server-dom-esm/package.json` | Client/server, static and loader binding specifics excluded under Q18/Q73. Shared Flight has LLPs 0091–0093. |
| `react-server-dom-fb` | `packages/react-server-dom-fb/src/ReactDOMServerFB.js` | Private FB pull, debug, finish, drain and abort. [LLP 0422 B2](../../../llp/0422-request-storage.explainer.md#b2) and R-276. |
| `react-server-dom-parcel` | `packages/react-server-dom-parcel/package.json` | Browser, edge, node, client/server and static binding specifics excluded under Q18/Q73. Shared Flight has LLPs 0091–0093. |
| `react-server-dom-turbopack` | `packages/react-server-dom-turbopack/package.json` | Browser, edge, node, client/server and static binding specifics excluded under Q18/Q73. Shared Flight has LLPs 0091–0093. |
| `react-server-dom-unbundled` | `packages/react-server-dom-unbundled/package.json` | Client/server, static, loader and register binding specifics excluded under Q18/Q73. Shared Flight has LLPs 0091–0093. |
| `react-server-dom-webpack` | `packages/react-server-dom-webpack/package.json` | Client/server, static, loader, register and plugin binding specifics excluded under Q18/Q73. The Node wrapper is the common Flight trace carrier. |
| `react-server` | `packages/react-server/src/ReactFizzServer.js` and `ReactFlightServer.js` | Request context across retry in Fizz platform adapters and Node Flight. [LLP 0422 B1](../../../llp/0422-request-storage.explainer.md#b1) and R-276. |
| `react-suspense-test-utils` | `packages/react-suspense-test-utils/src/ReactSuspenseTestUtils.js` | Temporary dispatcher continuity, suspension retry and restoration. [LLP 0427 B3](../../../llp/0427-test-utils.explainer.md#b3) and R-293. |
| `react-test-renderer` | `packages/react-test-renderer/src/ReactTestRenderer.js` | TestInstance queries, parent and wrapper identity, JSON, tree and teardown. [LLP 0426 B2](../../../llp/0426-test-output.explainer.md#b2) and R-290. |
| `react` | `packages/react/package.json`, ReactServer and JSX forks | The [core API map](react-api-coverage.md) covers root and server symbols. LLP 0326 and LLP 0410 cover JSX, and LLP 0322 covers the compiler runtime. R-154 limits credit to the checked profiles for taint, owner stacks and reconciler forks. The compiler entry is checked under both conditions, including generated calls and cache identity. [LLP 0440 B3](../../../llp/0440-plugin-entry.explainer.md#b3) and R-346. |
| `scheduler` | `packages/scheduler/src/forks/Scheduler.js`, `SchedulerMock.js`, `SchedulerNative.js`, `SchedulerPostTask.js` and fork tests | Browser postTask priorities and continuations, native binding selection and mock scheduler controls. [LLP 0430 B1](../../../llp/0430-scheduler-hosts.explainer.md#b1) and R-306. |
| `shared` | `packages/shared/ReactSymbols.js`, `ReactFeatureFlags.js` and `shallowEqual.js` | Standalone own-value comparison, DOM detection and flag differences across forks. [LLP 0431 B4](../../../llp/0431-store-adapters.explainer.md#b4) and R-309. |
| `use-subscription` | `packages/use-subscription/src/useSubscription.js` and `useSubscription-test.js` | Subscription and getter forwarding, store changes and unsubscribe across shim choices. [LLP 0431 B2](../../../llp/0431-store-adapters.explainer.md#b2) and R-308. |
| `use-sync-external-store` | `packages/use-sync-external-store/src/useSyncExternalStoreWithSelector.js`, shim files and shared/native/server tests | Built-in and legacy shim selection, native and server fallbacks and both selector memoization entries. [LLP 0431 B1](../../../llp/0431-store-adapters.explainer.md#b1) and R-308. |
