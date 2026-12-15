# React API source index

The [Plan 14a source reading](../docs/support/plan-14a-core-api.md) records the earlier
pinned core and renderer API baseline.

Pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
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
