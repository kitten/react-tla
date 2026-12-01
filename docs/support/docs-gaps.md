# React docs gaps

## R-001

The [Transition caveat](https://react.dev/reference/react/useSyncExternalStore#caveats)
describes an extra snapshot read for every Transition update. The pinned
[source](source-index.md) schedules the consistency check on non-blocking
lanes when the snapshot or the hook functions change. The
[ruling](rulings.md#r-001) records the behaviour with a silent store.
