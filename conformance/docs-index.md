# React docs index

- `Docs useState#updating-state-based-on-the-previous-state` — [useState](https://react.dev/reference/react/useState#updating-state-based-on-the-previous-state)
- `Docs useSyncExternalStore#caveats` — [useSyncExternalStore caveats](https://react.dev/reference/react/useSyncExternalStore#caveats)
- `Docs useState#caveats` — [useState caveats](https://react.dev/reference/react/useState#caveats)
- `Docs useState#storing-information-from-previous-renders` — [Updating state during render](https://react.dev/reference/react/useState#storing-information-from-previous-renders)
- `Docs Suspense#caveats` — [Suspense caveats](https://react.dev/reference/react/Suspense#caveats)

- `Docs startTransition#starttransition` — [Scope, return and the post-await caveat](https://react.dev/reference/react/startTransition#starttransition)
- `Docs useTransition#starttransition` — [Pending Actions and overlapping Transitions](https://react.dev/reference/react/useTransition#starttransition)
- `Docs useOptimistic#useoptimistic` — [Base value and optimistic reducer](https://react.dev/reference/react/useOptimistic#useoptimistic)
- `Docs useDeferredValue#usedeferredvalue` — [Initial value, stale value and background rendering](https://react.dev/reference/react/useDeferredValue#usedeferredvalue)
- `Docs useActionState#useactionstate` — [Action state, ordering and failure](https://react.dev/reference/react/useActionState#useactionstate)
- `Docs Streams#readablebytestreamcontrollerfillpullintodescriptorfromqueue` — [BYOB fill across queue entries](https://streams.spec.whatwg.org/#readablebytestreamcontrollerfillpullintodescriptorfromqueue)
- `Docs Streams#readablebytestreamcontrollerclose` — [Byte controller close](https://streams.spec.whatwg.org/#readablebytestreamcontrollerclose)
- `Docs Streams#readablebytestreamcontrollererror` — [Byte controller error](https://streams.spec.whatwg.org/#readablebytestreamcontrollererror)

## Form progressive enhancement evidence

Pinned React revision `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

- [Action invocation and postback representation](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-server/src/ReactFlightActionServer.js#L159-L208) appends user form data to the resolved action and associates its result with the form key, reference identity and bound arity. The state argument is removed from the arity used for comparison.
- [Fizz form state matching and dispatch](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-server/src/ReactFizzHooks.js#L670-L788) defines the key, checks the signature, binds the hook state and applies the permalink URL.
- React's authored form fixtures cover [plain pre-hydration submission](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMForm-test.js#L146), [postback reuse](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMForm-test.js#L453), [signature mismatch](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMForm-test.js#L673) and [permalink matching and navigation](https://github.com/facebook/react/blob/f732f2ad70f3334c7631b4cf7da413b0471521ea/packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMForm-test.js#L766-L920).

## Node v24.12.0

- [stream.html#writable_writechunk-encoding-callback](https://nodejs.org/download/release/v24.12.0/docs/api/stream.html#writable_writechunk-encoding-callback) — sampled capacity, split halt pressure
- [timers.html#setimmediatecallback-args](https://nodejs.org/download/release/v24.12.0/docs/api/timers.html#setimmediatecallback-args) — split halt pressure
