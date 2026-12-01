# React docs gaps

## R-001

The [Transition caveat](https://react.dev/reference/react/useSyncExternalStore#caveats)
describes an extra snapshot read for every Transition update. The pinned
[source](source-index.md) schedules the consistency check on non-blocking
lanes when the snapshot or the hook functions change. The
[ruling](rulings.md#r-001) records the behaviour with a silent store.

## R-002

The `useState` discussion of updates during rendering does not describe
what remains after a later commit when the render skipped an earlier state
request. The minimized replay is [R-002](rulings.md#r-002).

## R-003

The `useState` discussion of same-component setters and equality
bailouts does not describe the contribution of adjustments from a
calculated value that never published. See [R-003](rulings.md#r-003).
