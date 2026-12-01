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

The isolating control `isolated-adjustment-retention` first publishes sync
append `1`. It then defers append `2` and synchronously requests adjustment
`3` while `2` is absent. The publications are empty, `1`, `13`, `12`
on all four builds. The pinned queue probe shows request `2` has no eager
value. The observations therefore isolate the retention rule from eager
evaluation. A temporary pinned bundle that always persists the adjustment
publishes empty, `1`, `13`, `132` in both modes. The qualification is checked by `screenMatchesReference`,
`convergesToInsertionOrder` and `RefinesPublicContract`. The unqualified
report check uses this control and has a distinct ID per build and host.

## R-003

Lane, 2026-12-01 (Q4). UNDOCUMENTED.

In `eager-after-discard`, start a transition that conditionally appends
`1` during rendering and yield before commit. Submit a sync append `2`,
then remove the adjustment prop synchronously before draining. All four
builds publish only empty and `12`. On pinned dev and prod the sync
render reads base empty with a single request, `[2,2,true,"12"]`. The
transition produces no host publication. Removing the sync setter leaves
no request to publish the discarded value. The control publishes empty
twice on both builds and modes. Canceling the prop change
before the first render is the no-yield control and publishes only empty
and `2`.

Without clearing the prop (`eager-after-yield`), both attempts that
publish show `12`. With a sync identity updater instead of append
(`eager-identity-after-yield`), the yielded transition is the only
post-mount publication and shows `1`. The identity case needs no
additional synchronous publication.

`Source packages/react-reconciler/src/ReactFiberHooks.js:1631@f732f2ad70f3`
records the rendered adjustment before commit, and
`Source packages/react-reconciler/src/ReactFiberHooks.js:3724@f732f2ad70f3`
uses the last calculated state to evaluate the setter. The public
documentation describes conditional same-component setters and equality
bailouts. The cited discard test exercises suspension and does not cover
a later setter during an open prop-driven attempt.

[LLP 0010 B1–B3](../../llp/0010-update-queue.explainer.md#b1) and
`UpdateQueueContract` now account for inherited adjustments. The leaf
checks them with `screenMatchesReference`, `convergesToInsertionOrder`
and `RefinesPublicContract`. All four builds match the revised model.

## R-004

Lane, 2026-12-01 (Q4). MODEL-ERROR.

`silent-sync-commit` submits a transition append followed by a sync
identity. It publishes empty then `1`. `silent-transition-commit`
submits a transition identity followed by a sync append. It publishes
empty then `2`. These are two-request cases. A single eager identity on
the mounted fixture does not schedule the pair of commits. The pinned
dev and prod roots commit without a host publication on the sync path
in the first case and on the transition path in the second. Both release
modes produce the same host publications. The old matcher omitted these
grey-box commits. `TraceUpdateQueue` now records each observed root
commit, with the host value unchanged when there is no publication.

## R-005

Lane, 2026-12-01 (Q4). MODEL-ERROR.

In `eager-without-yield`, cancel the transition adjustment prop before
the first render, after submitting the sync append. All four builds
publish empty then `2`; both pinned probes show `[2,2,true,"2"]`.
The original matcher expected fixture label `2` to be the second setter
call even though it is the first. `eager-before-first-render` omits the
cancellation. All four builds publish empty, `2`, `21`; the adjustment
labeled `1` is invoked after the setter labeled `2`. The matcher now
assigns model IDs in observed setter-call order.

## R-006

Lane, 2026-12-01 (Q4). MODEL-ERROR.

`eager-after-unchanged-yield` first commits adjustment `1`. It yields
during a transition with the same adjustment prop, then submits sync
append `2`. All four builds publish empty, `1`, `12`, `12`. The
pinned probes show `[2,2,true,"12"]` during the sync render. The earlier
publication distinguishes this case from R-003. The later attempt needs
no new adjustment. Without the sync append there is no eager result to
inspect. The old model prohibited eager evaluation solely because an
attempt was open. The revised guard and B1 allow it when no earlier
scheduled request prevents it.
