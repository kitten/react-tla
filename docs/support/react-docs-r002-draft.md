# Clarify how render-time state adjustments interact with deferred updates

Local documentation draft for [R-002](../../llp/0010-update-queue.explainer.md#r-002)
and [R-003](../../llp/0010-update-queue.explainer.md#r-003). Unfiled.

Could the guidance on adjusting state while rendering caution against
using such adjustments as a durable event log?

> Keep the update conditional. A render can be retried, interrupted or
> replaced. If each event must contribute to the eventual result, record
> the event explicitly in your event handler.

Two examples motivate the distinction. Start empty, defer appending 1,
then synchronously change a prop that conditionally appends 2 during
render. The screen shows 2 and later 1. In a separate case a synchronous
append can inherit an eager calculation from an abandoned attempt,
publishing 12 without ever showing 1. The observed sequences are
examples. The proposed wording would make no promise about intermediate
render counts or scheduler order.
