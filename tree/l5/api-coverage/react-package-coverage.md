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
| `babel-plugin-react-compiler-rust` | `compiler/packages/babel-plugin-react-compiler-rust/src/index.ts` | Rust compiler plugin and its bindings uncovered, R-148. |
| `babel-plugin-react-compiler` | `compiler/packages/babel-plugin-react-compiler/src/index.ts` and its compiler fixtures | Transformation, validation, code generation and entry flags uncovered, R-148. Generated memo-cache calls have LLP 0322 runtime coverage. |
| `eslint-plugin-react-compiler` | `compiler/packages/eslint-plugin-react-compiler/src/index.ts` | Compiler diagnostics adapter uncovered, R-148. |
| `make-read-only-util` | `compiler/packages/make-read-only-util/package.json` | Mutation-detection utility uncovered, R-148. |
| `react-compiler-healthcheck` | `compiler/packages/react-compiler-healthcheck/src/index.ts` | Project eligibility scan and CLI uncovered, R-148. |
| `react-compiler-runtime` | `compiler/packages/react-compiler-runtime/src/index.ts` | Native memo-cache delegation has LLP 0322 credit. Compatibility fallback, hook guards and other helper behavior are uncovered under R-148. |
| `react-forgive` | `compiler/packages/react-forgive/server/src/index.ts` and its package manifest | Editor/server workflow uncovered, R-148. |
| `react-mcp-server` | `compiler/packages/react-mcp-server/src/index.ts` | Tool transport and analysis responses uncovered, R-148. |
| `snap` | `compiler/packages/snap/package.json` | Compiler fixture runner uncovered, R-148. |
| `dom-event-testing-library` | `packages/dom-event-testing-library/index.js` | Test dispatch helpers uncovered, R-149. The real DOM event path has LLPs 0306–0310. |
| `eslint-plugin-react-hooks` | `packages/eslint-plugin-react-hooks/src/index.ts` | Static Rules of Hooks, dependency diagnostics and compiler integrations uncovered, R-148. |
| `internal-test-utils` | `packages/internal-test-utils/index.js` | Matchers, task-driving and test scaffolding uncovered, R-149. |
| `jest-react` | `packages/jest-react/src/JestReact.js` | Render matcher projection and comparison uncovered, R-149. |
| `react-art` | `packages/react-art/src/ReactART.js`, `ReactFiberConfigART.js`, and `ReactART-test.js` | Reconciler protocol has LLPs 0060 and 0070. Drawing, resources, events and host effects on an ART surface are uncovered, R-150. |
| `react-cache` | `packages/react-cache/src/ReactCacheOld.js`, `LRU.js`, and `ReactCacheOld-test.internal.js` | Experimental resource read and preload, context gating, and global LRU uncovered, R-151. |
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
| `react-dom-bindings` | `packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js` and `src/events` | DOM host, resources, hydration and dispatch have LLPs 0073–0076 and 0306–0310. Browser layout, real-timing adapters and event plugins outside those alphabets are uncovered, R-150. |
| `react-dom` | `packages/react-dom/package.json` and platform npm wrappers | Root, client, server, legacy, static, profiling, testing and other forks are dispositioned in the [renderer map](renderer-api-coverage.md) and R-138, R-139, R-144 and R-145. |
| `react-flight-server-fb` | `packages/react-flight-server-fb/src/ReactFlightFBReferences.js` | Meta bundler references and package adapter excluded under Q18/Q73. The common Flight projection remains covered by LLPs 0091–0093. |
| `react-is` | `packages/react-is/src/ReactIs.js` and `ReactIs-test.js` | Core React element brand has LLP 0326 credit. Wrapper classification, category predicates and admissible element-type checks from this package uncovered, R-151. |
| `react-markup` | `packages/react-markup/src/ReactMarkupServer.js`, `ReactMarkupClient.js` and their tests | Common Flight and Fizz pieces have LLPs 0077 and 0091–0093. HTML-only restrictions, error forwarding, and Flight-to-markup orchestration uncovered, R-150. |
| `react-native-renderer` | `packages/react-native-renderer/fabric.js` and `src/ReactFabric.js` | Fabric host, updating and event projections covered by Plan 10 LLPs 0300–0305 within their finite profiles. Other host-specific behavior is uncovered under R-150. Paper excluded under Q17. |
| `react-noop-renderer` | `packages/react-noop-renderer/package.json` and `src/createReactNoop.js` | Mutation and persistence covered by LLP 0071. Server and Flight wrappers map to LLPs 0077 and 0091–0093. Inspection, flush helpers, and adapter-specific behavior uncovered, R-149. |
| `react-reconciler` | `packages/react-reconciler/package.json` and factory, constants and reflection entries | Factory interface is in the [renderer map](renderer-api-coverage.md). The adjacent constants and reflection entries are recorded in the Plan 14a inventory. R-139 limits credit to the named contract projections. Remaining lookup and reflection behavior is uncovered. |
| `react-refresh` | `packages/react-refresh/src/ReactFreshRuntime.js`, `ReactFreshBabelPlugin.js` and `ReactFreshIntegration-test.js` | Family registration, signatures, state-preserving/remount policy and transform integration uncovered, R-151. |
| `react-server-dom-esm` | `packages/react-server-dom-esm/package.json` | Client/server, static and loader binding specifics excluded under Q18/Q73. Shared Flight has LLPs 0091–0093. |
| `react-server-dom-fb` | `packages/react-server-dom-fb/src/ReactDOMServerFB.js` | Common Fizz has LLP 0077. The private pull/drain, finish, abort and debug wrapper is uncovered, R-150. |
| `react-server-dom-parcel` | `packages/react-server-dom-parcel/package.json` | Browser, edge, node, client/server and static binding specifics excluded under Q18/Q73. Shared Flight has LLPs 0091–0093. |
| `react-server-dom-turbopack` | `packages/react-server-dom-turbopack/package.json` | Browser, edge, node, client/server and static binding specifics excluded under Q18/Q73. Shared Flight has LLPs 0091–0093. |
| `react-server-dom-unbundled` | `packages/react-server-dom-unbundled/package.json` | Client/server, static, loader and register binding specifics excluded under Q18/Q73. Shared Flight has LLPs 0091–0093. |
| `react-server-dom-webpack` | `packages/react-server-dom-webpack/package.json` | Client/server, static, loader, register and plugin binding specifics excluded under Q18/Q73. The Node wrapper is the common Flight trace carrier. |
| `react-server` | `packages/react-server/src/ReactFizzServer.js` and `ReactFlightServer.js` | Fizz and common Flight have LLPs 0077 and 0091–0093 with remaining correspondence in R-103–R-107. Request storage and fork-specific environment adapters outside the projections are uncovered, R-150. |
| `react-suspense-test-utils` | `packages/react-suspense-test-utils/src/ReactSuspenseTestUtils.js` | `waitForSuspense` dispatcher swapping and retry helper uncovered, R-149. |
| `react-test-renderer` | `packages/react-test-renderer/src/ReactTestRenderer.js` | Host lifecycle has LLP 0072. TestInstance queries, traversal and serialization outside that contract are uncovered, R-149. |
| `react` | `packages/react/package.json`, ReactServer and JSX forks | The [core map](react-api-coverage.md) dispositions root and server symbols. JSX entries have LLP 0326 and compiler runtime has LLP 0322 with their recorded limits. Package-specific tooling remains under R-148/R-151/R-154. |
| `scheduler` | `packages/scheduler/src/forks/Scheduler.js`, `SchedulerMock.js`, `SchedulerNative.js`, `SchedulerPostTask.js` and fork tests | LLP 0012 covers the configured task and yield projection. Browser postTask, native host scheduling, and mock-only control APIs outside that alphabet remain uncovered, R-150. |
| `shared` | `packages/shared/ReactSymbols.js`, `ReactFeatureFlags.js` and `shallowEqual.js` | Helpers enter consumer contracts through their observed projections, including LLP 0313. Standalone helper, feature flag and environment-fork behavior uncovered, R-150. |
| `use-subscription` | `packages/use-subscription/src/useSubscription.js` and `useSubscription-test.js` | The wrapper forwards subscribe and getCurrentValue to the shim. Core external store consistency has LLPs 0019 and 0043. Shim fallback behavior remains uncovered, R-152. |
| `use-sync-external-store` | `packages/use-sync-external-store/src/useSyncExternalStoreWithSelector.js`, shim files and shared/native/server tests | The root bridge has the core LLPs 0019 and 0043 projection. Legacy/native shim fallbacks and selector memoization in both selector entries are uncovered, R-152. |
