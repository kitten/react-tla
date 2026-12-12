# Plan 13 class component parity

React pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

- [x] Read the pinned implementation, tests and existing contracts.
- [x] Class queue and updater parity, including commit-only callbacks.
- [x] Lifecycle, state and PureComponent comparison.
- [x] Compose with the reconciler contracts and replay pin and releases.
- [x] Record Q69 bounds and update API coverage.
- [ ] Verify final exact-commit review and strict gate, then land both refs.

## Pinned implementation and test anchors

| Surface | Source at the pin | Evidence for the model |
| --- | --- | --- |
| Base API | `packages/react/src/ReactBaseClasses.js:19–138` | Public setState accepts a partial object, function, null or undefined, and accepts a callback. Public forceUpdate has no state payload. The modern prototype has only a development warning getter for replaceState. |
| Updater and state | `packages/react-reconciler/src/ReactFiberClassComponent.js:129–293,705–852,1004–1185` | Each updater attaches a requested lane. The internal replacement operation is available to legacy state-assignment compatibility and the pinned tests through `this.updater`. Derived partial state merges before the update decision and persists to queue base state only after all lanes are drained. The force flag bypasses the custom and PureComponent decisions. Context can force a render even after a negative decision. A bail-out still retains next instance state and props. |
| Queue | `packages/react-reconciler/src/ReactFiberClassUpdateQueue.js:12–85,223–274,386–466,487–693,711–769` | Transfer pending entries to both lists; skip by render lanes; keep the first skipped base state; replay processed clones without their callbacks. A function receives the accumulating state and next props. Ordinary updates merge, a nullish result keeps the state, and replacement swaps the entire state. An updater that enqueues work during processing is a distinct render-phase path and is warned against. |
| Render and commit | `packages/react-reconciler/src/ReactFiberBeginWork.js:1558–1762`, `ReactFiberCommitWork.js:589–626,1358–1420,1671–1696`, `ReactFiberCommitEffects.js:339–495,517–565,634–714,731–748` | Before-mutation snapshot reads old DOM and receives committed previous props/state. Layout calls didMount/didUpdate before state callbacks, passing the stored snapshot to didUpdate. Unmount calls willUnmount on deletion. An update from render itself is scheduled as further work and differs from a hook render-phase retry. |
| Pure comparison | `packages/shared/shallowEqual.js`, `packages/shared/objectIs.js`, `packages/react/src/ReactBaseClasses.js:126–148` | Check identity first, then own enumerable string keys and Object.is on values. Key order and inherited/nonenumerable properties are immaterial; nested objects compare by identity; NaN equals itself and signed zeros differ. |

The pinned `ReactIncrementalUpdates-test.js` cases at lines 95, 201,
267, 290 and 599 cover replacement, interrupted work, the state argument,
callback-created work and class rebase. `ReactClassSetStateCallback-test.js`
at line 25 requires one callback despite rebase. The DOM
`ReactCompositeComponent-test.js` contains render-phase warning (501),
shallow/deep discrimination (938/1024), and callbacks despite a false
update decision (1130). `ReactCompositeComponentState-test.js` records
legacy state progression across mount and update lifecycles.

## Model order

Start with class queue entries and their callback obligations. Reuse
`UpdateQueueContract` for ordering, inclusion and replay; class payload
application is a supplied operator. Then compose queue publication with
layout and host visibility. This split permits state/callback replay
at commit boundaries before adding lifecycle observations. LLP 0023
remains the error-boundary seam.

## Checked profiles

[LLPs 0311–0314](../../llp/0311-class-update-queue.explainer.md) pair
the class models with the published queue, render/commit and reconciler
contracts. R-130 through R-133 describe the checked profiles. The
[search ledger](plan-13-bound-evidence.ndjson) records the main,
alternate and zero-budget caller for each of the four executable
model groups. Thirty-two named model mutants exercised the checks.

The strict gate grades queue and composition replay, lifecycle replay
and shallow comparison separately, with 24 rows spanning both builds,
modes and host modes. The queue and composition runner uses six shared
fixture words. The lifecycle runner uses six words, and the shallow
runner checks eight pairs for props and the same eight for state.
The queue's pinned traces also observe the reconciler commit lanes.
