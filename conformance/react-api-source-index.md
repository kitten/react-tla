# React API source index

The source locations below describe the earlier React revision. For the current
[React pin](../react.sha), use the [API inventory](../tree/l5/api-coverage/api-surface.json)
and `pnpm exec react-tla explain React.useId --walk`.

The [correspondence source reading](../llp/0315-children-traversal.explainer.md#core-api-evidence) records the earlier
pinned core and renderer API baseline.

Earlier pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The [export inventory](../tree/l5/api-coverage/react-api-exports.json) records source names and
actual package own-property names. The [coverage table](../tree/l5/api-coverage/react-api-coverage.md)
records the matching LLP rules and outstanding behavior.

| Source relative to the pin | What it establishes |
| --- | --- |
| `packages/react/index.js` | 49 value declarations and 12 Flow type exports. |
| `packages/react/index.development.js`, `src/ReactClient.js` under the React package | Generic development entry and the shared client export declarations. |
| `packages/react/index.experimental{,.development}.js` | The source selected for the repository's graded OSS client dev/prod builds. |
| `packages/react/index.stable{,.development}.js`, `index.fb.js` | Other client source forks. They are recorded as source surfaces. Only the installed experimental package is probed here. |
| `packages/react/package.json`, `react.react-server.js` | Node's root package export condition and source entry for server resolution. |
| `packages/react/src/ReactServer.js`, `ReactServer.experimental{,.development}.js`, `ReactServer.fb.js` | Generic, shipped experimental and internal server export declarations. |
| `scripts/rollup/build.js:589–634` | Fork selection by build, channel and development mode. |

The four installed bundles expose 51 client development, 50 client
production, 37 server development and 36 server production names.
For example, `unstable_Activity` is present in the experimental client
production fork alone among the two experimental client forks.
`unstable_LegacyHidden`, `unstable_Scope` and `unstable_TracingMarker`
are declared in the literal index but absent from these client bundles.
`act` and `captureOwnerStack` are present in the experimental client
development bundle. JSX and compiler-runtime package subpaths are
outside the root-package inventory. FB root-fork exports with those
names are still recorded.

Run `pnpm run check api-coverage` after building the pinned React
client and server bundles with `pnpm build react` and `pnpm flight build`. The command compares the source object
named by `react.sha`, the built package under both conditions, and
the checked map. The strict gate runs this check before conformance.

## Core API reading

Baseline: react-tla `5c11a6012fcf315f133db41a51b08f261598e2cb`.
Earlier React source `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

| Surface | Implementation under packages/ |
| --- | --- |
| Children | `react/src/ReactChildren.js:155–472`, `react/src/__tests__/ReactChildren-test.js` |
| Fragment | `react-reconciler/src/ReactChildFiber.js:655,1851`, `react-reconciler/src/__tests__/ReactTopLevelFragment-test.js:37,69,138` |
| memo | `react/src/ReactMemo.js`, `react-reconciler/src/ReactFiberBeginWork.js:470–595` |
| useCallback and useMemo | `react-reconciler/src/ReactFiberHooks.js:450,2918–2988` |
| useEffectEvent | `react-reconciler/src/ReactFiberHooks.js:2716`, `react-reconciler/src/__tests__/useEffectEvent-test.js:243,887,925` |
| useId | `react-reconciler/src/ReactFiberHooks.js:3511–3550`, `react-dom/src/__tests__/ReactDOMUseId-test.js` |
| act | `react/src/ReactAct.js:29,269`, `react-reconciler/src/__tests__/ReactActWarnings-test.js` |
| Profiler | `react-reconciler/src/ReactFiberCommitEffects.js:933–1025`, `react/src/__tests__/ReactProfilerComponent-test.internal.js` |
| ViewTransition and gestures | `react/src/ReactTransitionType.js:19`, `react/src/ReactStartTransition.js:120`, `react-reconciler/src/ReactFiberBeginWork.js:3443`, `react-reconciler/src/ReactFiberGestureScheduler.js:45–251`, `react-dom/src/__tests__/ReactDOMViewTransition-test.js` |
| Compiler runtime | `react/src/ReactCompilerRuntime.js`, `react-reconciler/src/ReactFiberHooks.js:1169` |
| Legacy roots | `react-dom/src/client/ReactDOMRootFB.js:140–185`, `shared/ReactFeatureFlags.js:61` |
| Renderer exports | `react-dom/index.js`, `react-dom/client.js`, `react-dom/server*.js`, `react-dom/package.json`, `react-reconciler/index.js`, `react-reconciler/npm/index.js` |
