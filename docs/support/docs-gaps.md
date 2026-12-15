# React docs gaps

## R-001

The [Transition caveat](https://react.dev/reference/react/useSyncExternalStore#caveats)
describes an extra snapshot read for every Transition update. The pinned
[source](../../conformance/source-index.md) schedules the consistency check on non-blocking
lanes when the snapshot or the hook functions change. The
[ruling](../../llp/0019-external-store.explainer.md#r-001) records the behaviour with a silent store.

## R-002

The `useState` discussion of updates during rendering does not describe
what remains after a later commit when the render skipped an earlier state
request. The minimized replay is [R-002](../../llp/0010-update-queue.explainer.md#r-002).

## R-003

The `useState` discussion of same-component setters and equality
bailouts does not describe the contribution of adjustments from a
calculated value that never published. See [R-003](../../llp/0010-update-queue.explainer.md#r-003).

## R-072

Atomic publication does not isolate a layout cleanup invoked during
mutation from intermediate host writes. See [R-072](../../llp/0040-render-commit-cycle.explainer.md#r-072).

## R-073

The child-first live effect order does not apply within a deleted subtree.
See [R-073](../../llp/0040-render-commit-cycle.explainer.md#r-073).
