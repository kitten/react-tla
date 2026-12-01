# Rulings

## R-001

Phil Pluckthun, 2026-12-01, Q6: UNDOCUMENTED React behaviour. A silent
mid-render external store write caused a torn commit on the published spike
build. The [silent replay](../../spike/trace-uses-silent.ndjson) and
[notifying replay](../../spike/trace-uses.ndjson) show the difference.
[LLP 0003](../../llp/0003-sources-and-rulings.explainer.md#rulings) records
the qualification to INV-TEAR.

## R-002

Lane, 2026-12-01 (Q4). UNDOCUMENTED.

The unqualified retention check fails with two state requests.
`adjustment-with-deferred-request` submits transition append `1`, then
changes a prop synchronously so the component conditionally appends `2`
while rendering when neither value is present. The initial publication is
empty, the sync publication is `2`, and the transition publication is `1`.
One request alone cannot exercise this case because it needs an earlier
deferred request and a render adjustment. The pinned dev and prod grey-box
reports and both release reports record the replay.

`Docs useState#storing-information-from-previous-renders` describes
conditional same-component updates during rendering.
`Source packages/react-reconciler/src/ReactFiberHooks.js:1623@f732f2ad70f3`
explains when the result is retained and questions those semantics in a TODO.
The reviewed docs and tests do not state a retention guarantee for this case.

[LLP 0010 B2](../../llp/0010-update-queue.explainer.md#b2) qualifies
INV-UPDATES. The failed unqualified check remains visible in the reports
and cites R-002 through the allow-list.
