# An interrupted identity update can repeat a useState publication in 19.3.1

Local draft for maintainer review. The observed difference is already
absent on bd1b10d8245dafb4aa78bd459ea546464fd0faa0.

## Reproduction

Use the Scheduler mock and mutation renderer with one string state
initially empty. Seek transition position zero, append in a transition,
replace synchronously with 2, drain, request render adjustment 3 and
then a synchronous identity update. Drain to idle. Count host
publications independently of component body entries.

The [queue fixture](../../kit/replay/explore.mjs) encodes this as
`transition-a/value/repeat-adjust/eager`. After the empty mount the
pin publishes 2 then 23. Release publishes 2, 23 and 23. Both settle
on the same value. A bailout can leave work marked on the current
fiber after an interrupted render. See ReactFiberHooks.js:929–955
and 1601–1610 at the pin for the conditions on clearing lanes and
retiring a no-op queue together.

## Scope

The observation concerns redundant host work. It does not assert a
public promise about render counts. The [original evidence](../../llp/0010-update-queue.explainer.md#r-158)
covers both modes and both host configurations. [Longer examples](../../llp/0010-update-queue.explainer.md#r-407)
separate duplicate publications from changes in intermediate selection.
A focused regression could interrupt the identity render, inject the
synchronous request, then assert the absence of an extra host commit
once the deferred work drains.
