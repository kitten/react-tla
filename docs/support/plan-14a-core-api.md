# Plan 14a core React and renderer APIs

Baseline: react-tla `5c11a6012fcf315f133db41a51b08f261598e2cb`.
React source: `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

- [x] Read the pinned entry points, implementation paths and upstream tests.
- [x] Check Children traversal, mapped keys, and Fragment normalization and listeners.
- [x] Check memo and hook identity, publication, and hydration IDs.
- [x] Check act, Profiler, Compiler cache, view transitions and gestures.
- [x] Cover legacy roots and finish the four export tables.
- [x] Record the checked profiles and add pin and release conformance to the strict gate.
- [ ] Verify the exact landing commit and both remote refs.

## Pinned source reading

Paths in this table are relative to React's `packages/` directory.
R-121–R-124 and the Plan 11 table identify the open core seams. R-126
already gives the DOM event profiles. Plan 13 supplies a reusable
shallow comparison for plain prop records.

| Surface | Pinned entry or relevant implementation | Current coverage and next boundary |
| --- | --- | --- |
| Children | `react/src/ReactChildren.js:155–472`, `react/src/__tests__/ReactChildren-test.js` | Missing. Separate the callback traversal from its filtered output. Array nesting changes the traversal key, while elements, including Fragment elements, are opaque leaves. The tests exercise nested callback order, key retention under maps, portals, iterables and nullish input. |
| Fragment | `react-reconciler/src/ReactChildFiber.js:655,1851`, `react-reconciler/src/__tests__/ReactTopLevelFragment-test.js:37,69,138` | Partial through the keyed-sibling contract after normalization. Unkeyed, unrefed top-level wrappers can be unwrapped once. Keyed groups and nested boundaries affect state identity. Fragment refs follow a separate DOM instance path at `react-dom-bindings/src/client/ReactFiberConfigDOM.js:3875`. |
| memo | `react/src/ReactMemo.js`, `react-reconciler/src/ReactFiberBeginWork.js:470–595` | Partial through the shallow prop comparison. The bailout also depends on ref equality and scheduled state or context work. |
| useCallback and useMemo | `react-reconciler/src/ReactFiberHooks.js:450,2918–2988` | Missing. Dependency comparison can reuse a prior callback or computed value. React distinguishes absent dependencies from an empty list. |
| useEffectEvent | `react-reconciler/src/ReactFiberHooks.js:2716`, `react-reconciler/src/__tests__/useEffectEvent-test.js:243,887,925` | Partial through existing commit/effects phases. Invocation sees the installed implementation. Render calls throw, and wrapper identity can change even while an older wrapper sees fresh data. |
| useId | `react-reconciler/src/ReactFiberHooks.js:3511–3550`, `react-dom/src/__tests__/ReactDOMUseId-test.js` | Partial through the Fizz/hydration pair. Add the observation of IDs and the distinction between client allocation and hydration paths. |
| act | `react/src/ReactAct.js:29,269`, `react-reconciler/src/__tests__/ReactActWarnings-test.js` | Missing. Test work goes through a development queue that can keep draining across async completion. |
| Profiler | `react-reconciler/src/ReactFiberCommitEffects.js:933–1025`, `react/src/__tests__/ReactProfilerComponent-test.internal.js` | Partial through commit windows. Profile phase and callback delivery belong here. DevTools stays in optional Plan 15 under Q57. |
| ViewTransition and gestures | `react/src/ReactTransitionType.js:19`, `react/src/ReactStartTransition.js:120`, `react-reconciler/src/ReactFiberBeginWork.js:3443`, `react-reconciler/src/ReactFiberGestureScheduler.js:45–251`, `react-dom/src/__tests__/ReactDOMViewTransition-test.js` | Partial through transition admission and commit windows. The gesture scheduler and DOM capture/animation lifecycle need their own evidence. |
| Compiler runtime | `react/src/ReactCompilerRuntime.js`, `react-reconciler/src/ReactFiberHooks.js:1169` | Missing. The `c` entry forwards to the dispatcher. The slots and their sentinel, reuse and render-attempt behavior belong at that boundary. |
| Legacy roots | `react-dom/src/client/ReactDOMRootFB.js:140–185`, `shared/ReactFeatureFlags.js:61` | Partial through scheduler and DOM commit contracts. The public OSS entries and FB source expose different surfaces. The FB `render` and `unmountComponentAtNode` names exist as throwing stubs. The event compatibility flag and any renderer-level legacy mode are separate from these entry points. |
| Renderer exports | `react-dom/index.js`, `react-dom/client.js`, `react-dom/server*.js`, `react-dom/package.json`, `react-reconciler/index.js`, `react-reconciler/npm/index.js` | Partial through the existing DOM, Fizz, hydration, root and reconciler contracts. Include condition-specific server inventories. The reconciler bundle exports a host-config factory. Record the factory's returned interface as distinct from the module entry. |

Start with the Children traversal and Fragment normalization boundary.
Use the same source and built-entry inventories for later coverage
updates so the export discovery is independent of model completion.

## Checked coverage

LLPs 0315–0325 cover the named core backlog. The [checked profile
ledger](plan-14a-bound-evidence.ndjson) records 33 primary, alternate
and caller searches. R-134–R-146 describe the bounded evidence,
legacy entry disposition and renderer coverage limits. The four
[renderer tables](renderer-api-coverage.md) are checked together
with the [core export table](react-api-coverage.md). The strict gate
includes 68 core API rows across the pinned and release builds.
