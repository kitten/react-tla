# React test index

- `Test ReactIncrementalUpdates-test.js "when rebasing, does not exclude updates that were already committed, regardless of priority"` — [ReactIncrementalUpdates-test.js:555](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js#L555)
- `Test ReactHooksWithNoopRenderer-test.js "resumes after an interruption"` — [ReactHooksWithNoopRenderer-test.js:171](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js#L171)
- `Test ReactHooksWithNoopRenderer-test.js "discards render phase updates if something suspends, but not other updates in the same component"` — [ReactHooksWithNoopRenderer-test.js:669](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js#L669)

- `Test ReactAsyncActions-test.js "isPending remains true until async action finishes"` — [ReactAsyncActions-test.js:127](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactAsyncActions-test.js#L127)
- `Test ReactAsyncActions-test.js "multiple async action updates in the same scope are entangled together"` — [ReactAsyncActions-test.js:214](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactAsyncActions-test.js#L214)
- `Test ReactAsyncActions-test.js "useOptimistic rebases pending updates on top of passthrough value"` — [ReactAsyncActions-test.js:685](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactAsyncActions-test.js#L685)

- `Test Activity-test.js "mounts without layout effects when hidden"` — [Activity-test.js:154](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/Activity-test.js#L154)
- `Test Activity-test.js "revealing a hidden tree at high priority does not cause tearing"` — [Activity-test.js:545](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/Activity-test.js#L545)
- `Test Activity-test.js "defer passive effects when prerendering a new Activity tree"` — [Activity-test.js:937](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/Activity-test.js#L937)
- `Test Activity-test.js "passive effects are connected and disconnected when the visibility changes"` — [Activity-test.js:1054](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/Activity-test.js#L1054)
- `Test Activity-test.js "reveal an outer Activity boundary without revealing an inner one"` — [Activity-test.js:1300](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/Activity-test.js#L1300)

- `Test ReactIncrementalErrorHandling-test.internal.js "retries one more time before handling error"` — [ReactIncrementalErrorHandling-test.internal.js:370](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactIncrementalErrorHandling-test.internal.js#L370)
- `Test ErrorBoundaryReconciliation-test.internal.js "getDerivedStateFromError can recover by rendering an element of the same type"` — [ErrorBoundaryReconciliation-test.internal.js:79](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ErrorBoundaryReconciliation-test.internal.js#L79)

- `Test ReactStrictMode-test.internal.js "should include legacy + strict effects mode"` — [Strict subtree render and callback order](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react/src/__tests__/ReactStrictMode-test.internal.js#L81-L104)

- `Test ReactExpiration-test.js "prevents starvation by sync updates by disabling time slicing if too much time has elapsed"` — [ReactExpiration-test.js:439](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactExpiration-test.js#L439)
- `Test ReactFlightDOMBrowser-test.js "renders Suspense fallback for unresolved promises with unstable_allowPartialStream"` — [ReactFlightDOMBrowser-test.js:2510](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMBrowser-test.js#L2510)
- `Test ReactFlightDOMNode-test.js "does not propagate abort reasons errors when aborting a prerender"` — [ReactFlightDOMNode-test.js:656](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMNode-test.js#L656)
- `Test ReactFlightDOMEdge-test.js "completes the response without waiting for a weak-pending thenable that never settles"` — [ReactFlightDOMEdge-test.js:2932](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMEdge-test.js#L2932)
- `Test ReactFlightDOMEdge-test.js "treats a weak-pending thenable like a normal pending thenable when the flag is off"` — [ReactFlightDOMEdge-test.js:3027](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMEdge-test.js#L3027)

## Class components

- `Test packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js "when rebasing, does not exclude updates that were already committed, regardless of priority (classes)"` — [ReactIncrementalUpdates-test.js:599](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js#L599)
- `Test packages/react-reconciler/src/__tests__/ReactClassSetStateCallback-test.js "regression: setState callback (2nd arg) should only fire once, even after a rebase"` — [ReactClassSetStateCallback-test.js:25](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactClassSetStateCallback-test.js#L25)
- `Test packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js "updates triggered from inside a class setState updater"` — [ReactIncrementalUpdates-test.js:348](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js#L348)
- `Test packages/react-dom/src/__tests__/ReactCompositeComponent-test.js "should call the setState callback even if shouldComponentUpdate = false"` — [ReactCompositeComponent-test.js:1130](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-dom/src/__tests__/ReactCompositeComponent-test.js#L1130)
- ``Test packages/react-dom/src/__tests__/ReactCompositeComponent-test.js "should warn about `setState` in render"`` — [ReactCompositeComponent-test.js:501](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-dom/src/__tests__/ReactCompositeComponent-test.js#L501)
- `Test packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js "does not call callbacks that are scheduled by another callback until a later commit"` — [ReactIncrementalUpdates-test.js:290](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js#L290)

- `Test packages/react/src/__tests__/ReactChildren-test.js "should be called for each child in nested structure"` — [ReactChildren-test.js:225](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react/src/__tests__/ReactChildren-test.js#L225)

- `Test packages/react-reconciler/src/__tests__/ReactFragment-test.js "should not preserve state between unkeyed and keyed fragment"` — [ReactFragment-test.js:600](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactFragment-test.js#L600)

- `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "memoizes callback by comparing inputs"` — [Hook dependency comparison](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js#L3321)

- `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "memoizes value by comparing to previous inputs"` — [Hook dependency comparison](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js#L3395)

- `Test packages/react-reconciler/src/__tests__/useEffectEvent-test.js "event handlers always see the latest committed value"` — [Committed Effect Event binding](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/useEffectEvent-test.js#L925)

- `Test packages/react-reconciler/src/__tests__/useMemoCache-test.js "reuses computations from suspended/interrupted render attempts during an update"` — [Memo cache reuse](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/useMemoCache-test.js#L373)

- `Test packages/react-dom/src/__tests__/ReactDOMViewTransition-test.js "fires onEnter when a ViewTransition mounts"` — [ViewTransition enter](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-dom/src/__tests__/ReactDOMViewTransition-test.js#L246)

- `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "always re-computes if no inputs are provided"` — [Hook inputs omitted](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js#L3422)

- `Test packages/react-dom/src/__tests__/ReactDOMFragmentRefs-test.js "adds an event listener to a newly added child"` — [Fragment ref registration](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-dom/src/__tests__/ReactDOMFragmentRefs-test.js#L936)

- `Test packages/react/src/__tests__/ReactChildren-test.js "should retain key across two mappings"` — [Children key reuse](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react/src/__tests__/ReactChildren-test.js#L268)
