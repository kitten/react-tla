# Clarify which host values a layout cleanup can observe

Local documentation draft for [R-072](../../llp/0040-render-commit-cycle.explainer.md#r-072)
and [R-073](../../llp/0040-render-commit-cycle.explainer.md#r-073). Unfiled.

Could the layout-effect cleanup guidance warn against inferring a complete
tree snapshot or a universal parent/child cleanup order?

> Use the cleanup to undo the work of its own setup. Host updates can
> already be in progress when cleanup runs. Use the next layout setup for
> measurements that depend on the committed tree.

In a mutation renderer, updating both nodes of a parent-child chain
from 0 to 1 lets the child's old cleanup see the parent at 0 and the
child at 1. Both new setups see 1 and 1. Deleting the entire subtree
also reverses the cleanup order observed when both nodes stay mounted.
The examples illustrate why relying on an order is fragile. They do
not request a change in React behaviour.
