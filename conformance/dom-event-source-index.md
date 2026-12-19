# Pinned DOM event source index

The source locations below describe the earlier React revision. For the current
[React pin](../react.sha), use the [API inventory](../tree/l5/api-coverage/api-surface.json)
and `pnpm exec react-tla explain DOMEventPriorityContract --walk`.

Earlier React pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`. Paths are
relative to the upstream repository.

| Source | Seam |
| --- | --- |
| `packages/react-dom/src/client/ReactDOMRoot.js:258,357` | Root creation and hydration install container listeners. |
| `packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:840–842` | Portal mount installs listeners at its physical container. |
| `packages/react-dom-bindings/src/events/DOMPluginEventSystem.js:346–460` | Non-delegated target listeners, container capture/bubble and owner-document selectionchange. Deduplication is per native target. |
| `packages/react-dom-bindings/src/events/DOMPluginEventSystem.js:102–175,252–324,717–879` | Simple extraction, polyfills on the eligible native path, phase ordering, currentTarget and synthetic stops. |
| `packages/react-dom-bindings/src/events/plugins/SimpleEventPlugin.js:56–247` | Event type mapping, constructor choice, click filtering, and target-only scroll bubble. |
| `packages/react-dom-bindings/src/events/SyntheticEvent.js:31–140` | Fresh event construction, native linkage, preventDefault, synthetic stop and persist without pooling. |
| `packages/react-dom-bindings/src/events/DOMPluginEventSystem.js:577–703` | Match the listener's container, avoid double dispatch on a same-tree portal, and locate a host ancestor in an outer root. |
| `packages/react-dom-bindings/src/events/ReactDOMEventListener.js:94–235,312–433` | Priority wrappers, blocked capture, replay eligibility and event classification. |
| `packages/react-dom-bindings/src/client/ReactDOMUpdatePriority.js:35` | Prefer active explicit priority, then resolve the native event or default. |
| `packages/react-dom-bindings/src/events/ReactDOMUpdateBatching.js:27–64` | Outermost event batch and controlled-state restore flush. |
| `packages/react-reconciler/src/ReactFiberRootScheduler.js:165,310,620` | Root scheduler's sync flush and microtask boundary. |
| `packages/react-reconciler/src/ReactFiberWorkLoop.js:799–851` | Update-lane admission and transition precedence. |
| `packages/react-dom-bindings/src/events/ReactDOMEventReplaying.js:152–310,386–515,572–599` | Clear/replace replay slots, clone and redispatch after unblocking, recheck the target, schedule retries. |
| `packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4736–4750` | hydration hydration completion notifies blocked event replay. |
| `packages/react-dom-bindings/src/events/plugins/ChangeEventPlugin.js:35–64,271–333` | Register change dependencies, compare the tracked text value on input, and accumulate both synthetic phases. |
