# React Native source index

The source locations below describe the earlier React revision. For the current
[React pin](../react.sha), use the [API inventory](../tree/l5/api-coverage/api-surface.json)
and `pnpm exec react-tla explain Fabric --walk`.

`react-native.sha` pins the facebook/react-native source read for Fabric.
The separate `react.sha` pins the React reconciler and Fabric renderer.
React Native paths below are relative to `packages/react-native` at the
[React Native pin](https://github.com/facebook/react-native/tree/f10676275fa7b6e0c56632e6b0fe6742b1887c09).
React paths are relative to the
[earlier React pin](https://github.com/facebook/react/tree/f732f2ad70f3334c7631b4cf7da413b0471521ea).

| Source | Read for |
| --- | --- |
| React `packages/react-native-renderer/src/ReactFiberConfigFabric.js:477–590` | Persistence mode, cloning, child-set construction, and completeRoot publication |
| `ReactCommon/react/renderer/uimanager/UIManagerBinding.cpp:487–513` | completeRoot crosses the JSI boundary into completeSurface |
| `ReactCommon/react/renderer/uimanager/UIManager.cpp:195–222` | CompleteSurface replaces the entire root child set in a shadow-tree commit |
| `ReactCommon/react/renderer/mounting/ShadowTree.cpp:337–491` | Revision selection, validation, retry on revision conflict, seal and mount offer |
| `ReactCommon/react/renderer/mounting/MountingCoordinator.cpp:39–56,78–101,185–196` | Keep newest offered revision, reject obsolete offers, diff from pulled base and advance base |
| `React/Fabric/Mounting/RCTMountingManager.mm:266` | iOS transaction pull through telemetry |
| `ReactAndroid/src/main/jni/react/fabric/FabricUIManagerBinding.cpp:674,737–761` | Android promotion/pull and mount execution |
| `src/private/webapis/dom/nodes/ReactNativeElement.js:264–277` | Public imperative write builds an attribute payload and calls NativeDOM |
| `ReactCommon/react/nativemodule/dom/NativeDOM.cpp:523–529` | NativeDOM delegates the imperative prop write to UIManager |
| `ReactCommon/react/renderer/uimanager/UIManager.cpp:124–179,462–511` | Family override map, pending React clone merges and imperative revision |
| `ReactCommon/react/renderer/core/DynamicPropsUtilities.cpp:12–37` | Patch only enrolled keys in the React-to-holder merge and retain explicit nulls |
| `ReactCommon/react/renderer/core/EventEmitter.cpp:134–161`, `EventDispatcher.cpp:26–54`, `EventQueue.cpp:25–105` | Raw event routing, unique enqueue and beat |
| `ReactCommon/react/renderer/core/EventQueueProcessor.cpp:29–125` | Target retention, both category policies, event pipe dispatch and release |
| `ReactCommon/react/renderer/uimanager/UIManagerBinding.cpp:127–182,790–817` | Payload cancellation, target lookup, JS priority scope and exported priorities |
| `ReactCommon/react/featureflags/ReactNativeFeatureFlagsDefaults.h:116–122,276–278` | Default commit-branching and event-mapping flags |
| React `packages/react-native-renderer/src/ReactFabricEventEmitter.js:18–61` | Batching and plugin dispatch |
| React `packages/react-native-renderer/src/ReactFiberConfigFabric.js:384–412`, `packages/react-reconciler/src/ReactFiberWorkLoop.js:799–851` | Explicit priority precedence, native lookup, and ordinary update lane selection |
