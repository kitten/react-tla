# Spell out the notification premise for external store consistency

Local documentation draft for [R-001](../../llp/0019-external-store.explainer.md#r-001).
Unfiled.

Could the consistency caveat for `useSyncExternalStore` make the
subscription requirement explicit alongside the transition example?

> When the snapshot changes, the store must notify its subscribers.
> React uses those notifications as well as snapshot checks to keep
> readers in sync. Do not rely on a transition retry to repair a store
> that changes silently.

The motivation is a two-reader observation where a silent update during
render left the readers showing different versions. Compare the
[silent trace](../../conformance/external-store-r001/trace-uses-silent.ndjson)
with the [notifying control](../../conformance/external-store-r001/trace-uses.ndjson).
The example deliberately violates the notification premise.
