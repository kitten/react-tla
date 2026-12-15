# Plan 15 DevTools scope

Baseline react-tla `6c377cf12de2427096f8bc613cf3feb631a0e70a`.
React pin `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`.

The [Plan 14b package coverage](react-package-coverage.md) defers nine DevTools workspaces under Q57. The [bound audit](plan-12-bound-audit.md),
[configured property table](plan-12-bound-table.tsv) and [rulings](../../llp/0003-sources-and-rulings.explainer.md#category-counts)
distinguish finite checked profiles from correspondence claims. R-153
retains Row 70 for end review. The Plan 11 core and Plan 14a renderer
[coverage](react-api-coverage.md) [maps](renderer-api-coverage.md) describe
the APIs exercised by the existing core harness.

## Source boundary

The shared hook in `packages/react-devtools-shared/src/hook.js` installs a
non-enumerable getter and yields to an existing own property. Its public
observations include the renderer and renderer-interface maps, the unsupported
renderer flag, per-renderer root sets, listener events, backend registry
and settings. `supportsFiber` and `supportsFlight` advertise compatibility.
`attachRenderer.js` selects a version-compatible Fiber, Flight or legacy
interface or returns no interface. `backend/index.js` registers attached
interfaces with its agent and flushes initial operations for both existing
and later attachments. `backend/fiber/renderer.js` consumes mounted roots
and handles commit and post-commit. Its Fiber unmount handler is a no-op.
The hook still calls that handler.

The reconciler in `packages/react-reconciler/src/ReactFiberDevToolsHook.js`
calls inject, onScheduleFiberRoot, onCommitFiberRoot, onCommitFiberUnmount,
onPostCommitFiberRoot and setStrictMode. The schedule callback is dev-only
and is absent from the real shared hook. Commit includes optional scheduler
priority and a capture flag. Post-commit comes from passive flushing. The
reconciler checks presence, isDisabled and supportsFiber before injection,
and catches errors across these calls. DOM npm entry points also call
checkDCE in production. Flight client injection separately gates on
supportsFlight. Profiling callbacks are supplied separately to the
renderer through injectProfilingHooks.

The frontend and extension sources are in facebook/react at this pin.
They include shared frontend code, the extension's
`src/contentScripts/installHook.js`, and the inline and standalone
`src/backend.js` entry points in react-devtools-inline and
react-devtools-core. The extension, shell, standalone runner, facade,
Fusebox and CDP MCP integrations deploy or consume the shared seam.

The Q2a hook in [harness/observation.mjs](../../harness/observation.mjs)
supplies renderer ID 1 and attaches scheduling-profiler markers for the
main adapter. The commit callback emits pending, suspended and pinged
lanes. Plan 15 uses a separate process and a separately installed hook.

## Checked projection and cost

Model renderer registration and attachment outcome, the sticky
unsupported flag, per-renderer membership after each commit, and the
recipient, payload identity and membership visible at the three backend
dispatches. Attachment success is an input from the downstream backend.
Check install-once, descriptor, capabilities and the dev/production
callback differences at the observation boundary. Use real pinned React
and the pinned shared hook, with a recording backend at the attachment
boundary.

Backend tree diffing, profiler data, console rendering, settings,
listeners as a general event emitter, bridge transport and frontend
operations live beyond this projection. They would introduce their own
state and version matrix. The add-on grants no Flight/backend integration
coverage, including bundler-specific bindings. The core model runner excludes the add-on directory.
`pnpm check devtools` checks its models, mutants and traces separately.
The strict conformance gate has no add-on dependency.

Estimate one LLP, a transition module and a zero-budget caller, four to
six properties, roughly two dozen projected operations per mode, and
one scripted fault per property. The hook-level state is small. The
larger backend and UI would be disproportionate to the hook guarantee.
The local pinned Git objects show no net changes to hook.js,
attachRenderer.js or ReactFiberDevToolsHook.js between `f732f2ad70f3` and
`bd1b10d8245d`. This is a two-pin comparison of a shallow checkout.
