# Rulings

## R-001

Phil Pluckthun, 2026-12-01, Q6: UNDOCUMENTED React behaviour. A silent
mid-render external store write caused a torn commit on the published spike
build. The [silent replay](external-store-r001/trace-uses-silent.ndjson) and
[notifying replay](external-store-r001/trace-uses.ndjson) show the difference.
[LLP 0003](../../llp/0003-sources-and-rulings.explainer.md#rulings) records
the qualification to INV-TEAR. [LLP 0019](../../llp/0019-external-store.explainer.md#rulings)
records the pinned and release silent-store replay; this does not change
the ruling.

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
`NeverAccepted` witnesses the complete match.

## R-005

Lane, 2026-12-01 (Q4). MODEL-ERROR.

In `eager-without-yield`, cancel the transition adjustment prop before
the first render, after submitting the sync append. All four builds
publish empty then `2`; both pinned probes show `[2,2,true,"2"]`.
The original matcher expected fixture label `2` to be the second setter
call even though it is the first. `eager-before-first-render` omits the
cancellation. All four builds publish empty, `2`, `21`; the adjustment
labeled `1` is invoked after the setter labeled `2`. The matcher assigns
model IDs in observed setter-call order. `NeverAccepted` witnesses the
complete match.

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
scheduled request prevents it. The `screenMatchesReference` property
and the `NeverAccepted` witness cover the result.

## R-007

Lane, 2026-12-01 (Q4). MODEL-ERROR.

`eager-with-base-identity` submits a deferred identity, requests a
same-class adjustment, yields, submits a sync append, and drains. All
four builds in both host modes publish empty, `23`, `23`. The pinned
sync probe still has the earlier eager identity and caches `23` for the
sync request. Removing the identity reduces the case to R-003. Removing
the yield leaves the identity pending, and removing the append leaves
no later eager result to inspect.

The model had equated nonempty base storage with scheduled work. The
eager equality bailout can leave an update available without scheduling
it. Reading it during the yielded attempt does not by itself schedule it.
A skipped request, by contrast, marks work. The revised model distinguishes
those cases and carries adjustment provenance through earlier eager
results read by an attempt. A guard-only trial failed
`screenMatchesReference` because it dropped that provenance.
LLP 0010 B1, `screenMatchesReference`, `RefinesPublicContract` and the
trace fixture check the correction. The public contract already allows
a request to carry adjustments from a previously calculated value.

## R-008

Lane, 2026-12-01 (Q4). MODEL-ERROR.

`separate-deferred-classes` requests a deferred adjustment, yields,
submits a sync append and a later deferred append, then drains. All
four builds and both host modes publish empty, `12`, `12`, `123`.
Pinned dev and prod show that the middle deferred publication uses lane
256 alone, while the later request is in lane 512. Removing the yield
groups the deferred work, removing the later request leaves no second
class, and omitting the sync interruption lets the earlier attempt
finish using its already observed inputs without another queue read.

The matcher previously collapsed both classes. It now passes distinct
abstract labels to the queue and passes each observed included set
unchanged to that attempt. The existing Q28 contract requires no change
to selection semantics. LLP 0010 B4 and the `NeverAccepted` trace
witness check the correction.

## R-009

Lane, 2026-12-01 (Q4). MODEL-ERROR.

`yield-after-silent-commit` submits a sync append and a deferred identity,
runs the single-yield window, and drains. All four builds in both host
modes publish empty then `1`. Both pinned modes also show a silent
deferred commit before the yield marker. Dropping either setter prevents
the fixture from observing a render in the yield window. Dropping the
yield removes the rejected marker. The driver verifies a render occurred
in the window. The matcher now closes that window whether or not the
attempt is still open, as recorded in LLP 0010 B4 and checked by the
`NeverAccepted` trace witness.

## R-010

Lane, 2026-12-01 (Q4). MODEL-ERROR.

Q29 generated a deferred append in one transition group followed by a
deferred append in the other group. Either order is a minimal failure of
the previous grey-box matcher. Removing either setter leaves only one
transition class. Both orders publish empty then `12` on all four builds
in both host modes.

On pinned main, the first order assigns the requests lanes 256 and 512
in a fresh replay. The root enters and commits with 256, but the hook
reads both classes (768). The root mask was sufficient for earlier
fixtures that kept deferred classes independent. The queue can also
entangle transition updates, and the render uses the resulting set.
The matcher now probes the hook's effective class set, while preserving
the root observation separately. The existing Q28 contract already
admits the supplied set. LLP 0010 B4 and `NeverAccepted` cover the
corrected match. No exception was added.

## R-011

Lane, 2026-12-02. MODEL-ERROR.

On the pinned build, development, one render of an entangled hook queue
clears every lane in that queue. `wrap-ten-lane-counter` renders lane 256
and `pendingLanes` falls from 131328 to 0. `expired-not-starvation`
renders lane 256 and `pendingLanes` falls from 768 to 0. The older lane
does not stay pending. `choose` removes the root and the entangled set.
A sync update and an older transition on separate renders still leave the
transition pending until its own render (`sync-ahead-of-older-transition`,
render lanes 2 then 256).

## R-012

Lanes, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0011 B8, `TraceLanes.NeverAccepted`.

The trace checker could infer an arbitrary entangled set from disappeared
work. On pinned development and production an earlier deferred update
is still pending after a sync-only render, then renders on its own.
The drop-pending mutant suppresses that render and the old checker
accepted its trace. The corrected trace checks the observed effective
classes against the pending set after each choice. This keeps the
entangled cases in R-011 without using entanglement to explain lost work.
See LLP 0011 and `sync-ahead-of-older-transition`.

## R-031

Lane, 2026-12-02 (Q32). UNDOCUMENTED.

A gesture update on the pinned experimental build, development and
production. Mount a concurrent root, then call
`unstable_startGestureTransition` around `useOptimistic`. Before the
scheduling microtask, `pendingLanes` is the gesture lane (64),
`callbackNode` is null, and the mock scheduler reports no pending work.
After that host microtask queue drains, `pendingLanes` is still 64,
suspended, pinged, warm, and expired lanes are 0, `callbackNode` is
set, `callbackPriority` is 64, and the mock reports pending work. The
committed host value is unchanged, and the host `startGestureTransition`
callback is not called. React 19.3.1 does not export
`unstable_startGestureTransition`, so the published build has no public
way to enter this lane. The observation is grey-box on the pin only.

`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:208@f732f2ad70f3`
labels the branch that includes gesture renders as sync work: “This root
has pending sync work. Flush it now.” That comment disagrees with the
pinned behavior for the gesture’s own microtask, which leaves the lane
pending and installs a task.
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:412@f732f2ad70f3`
schedules no task for sync work.
`Source packages/react-reconciler/src/ReactFiberLane.js:609@f732f2ad70f3`
does not include the gesture lane in that test, so
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:427@f732f2ad70f3`
still installs a task. The schedule adopts the observation for this entry. The cause is that
the microtask sets `syncTransitionLanes` to `DefaultLane` when the event
claimed a transition lane and the experimental
`enableDefaultTransitionIndicator` flag is enabled
(`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:240@f732f2ad70f3`
through `:254`), and the flush at `:185` stops at `DefaultLane`, so the
gesture branch at `:204` is not reached. A gesture `setOptimistic` always
claims a transition lane. A second scenario, development and production:
after that microtask, a discrete update on a second root renders the
gesture state inside the next microtask, with no scheduler flush.
`suspendedLanes` becomes 64 and the host clone runs. The general rule
that every microtask flushes sync work only is R-032. This observation
stays UNDOCUMENTED. React 19.3.1 does not export the entry, and no test
at the pin names `startGestureTransition`. The replay is
`tree/l0/root-schedule/gesture-replay.mjs`.

## R-032

Root schedule, 2026-12-02. MODEL-ERROR.

The general rule "the microtask flushes sync work only, and a gesture
lane keeps one task" is too wide. After the gesture microtask, a discrete
update on a second root renders the gesture state inside the next
microtask and does not leave the task. The observation in R-031 stays
UNDOCUMENTED. Q47 withdraws this rule. The contract now states the
forward rule: the gesture's own microtask leaves the task, and the next
microtask from a discrete update on the other root renders it. R-033
supersedes that explanation of the trigger.

## R-033

Root schedule, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0013 B7, `RootScheduleContract` and `HostSchedule`.

The forward rule required an installed gesture task and a pure sync
update on another root. Pinned React development and production render
the gesture and remove its callback node without a Scheduler flush in
these additional cases:

- A gesture and another root's discrete update in one event. Walk 1
  renders the discrete update and installs the gesture task. Walk 2
  renders the gesture. Walk 3 clears the callback node.
- After the gesture's own drain, another root's discrete update and a
  transition in the same event. The other root retains its transition task.
- After the gesture's own drain, a default or continuous update on the
  other root. That root retains its own task.
- After the gesture's own drain, a discrete update on the gesture root.

`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:240@f732f2ad70f3`
through `:254` selects the event transition path when the experimental
`enableDefaultTransitionIndicator` flag is enabled, and
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:208@f732f2ad70f3`
is inside the non-event-transition flush that can select a gesture. The
corrected forward model tracks the event claim and follow-up walk rather
than using other-root sync as a proxy. LLP 0013 records the replay and
the old-rule mutant. R-031 remains UNDOCUMENTED for the gesture's own
microtask.

## R-034

Root schedule, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0013 B7 and `HostSchedule`.

On pinned development and production, a gesture on r1 and a default
update on r2 before the first drain render r2 on walk 1 and the gesture
on walk 2, with no callback node remaining after walk 3. A continuous
update and a transition on r1 in one event render the continuous work
in the microtask and leave the transition pending. The old model
predicted only deferred work for those default and continuous updates.

`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:247@f732f2ad70f3`
selects `DefaultLane` on a claimed walk when the experimental
`enableDefaultTransitionIndicator` flag is set.
`Source packages/shared/ReactFeatureFlags.js:121@f732f2ad70f3` ties that flag
to the experimental channel. The priority cutoff includes continuous
as well as default work. React 19.3.1 does not render the continuous
work during that microtask. It is replayed with the release behavior,
not skipped. The gesture scenario still requires the missing gesture
entry on 19.3.1. Q49 grades both channels through `RootScheduleContract` with
`ExperimentalCutoff` TRUE on the pin and FALSE on 19.3.1.

## R-035

Root schedule, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rule and check are LLP 0013 B2 and `HostSchedule.NeverAccepted`.

On the pin and 19.3.1 in development and production, default or
continuous and discrete updates on one root in one event render in the
microtask. The root has zero pending lanes and no callback node. The
old contract kept ordinary work scheduled. If the ordinary update
first installs a task in a separate drain, the discrete drain still
clears that root's callback node. A pending mock callback is not evidence
that React retained a root task.

`Source packages/react-reconciler/src/ReactFiberLane.js:177@f732f2ad70f3`
selects the pending sync, continuous and default lanes together. The
forward model now consumes the combined selection and compares observed
callback nodes. The planted selector that returns only the sync lane
fails the same-root replay.

## R-036

Root schedule, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
This affects LLP 0013 B7 and the `HostSchedule.NeverAccepted` check.

On the experimental pin in development and production, queue a
gesture on r1 and drain, then queue default or continuous work on r1
and drain again. The gesture does not render, the root has pending lanes
96 or 72, and its task remains. A discrete update on r2 during the
second event does not change that selection on r1. The old contract
predicted a gesture render in the second drain. React 19.3.1 has no
gesture entry and these gesture replays declare that capability skip.

`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:197@f732f2ad70f3`
checks the selected lanes, and
`Source packages/react-reconciler/src/ReactFiberLane.js:712@f732f2ad70f3`
requires exactly the gesture lane. The ordinary selection masks the
gesture until the ordinary work clears. The planted selector that
prioritizes the gesture over ordinary work fails the replay.

## R-037

Root schedule, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0013 B2 and B7 and `HostSchedule.NeverAccepted`.

On the experimental pin, development and production with both hosts,
schedule gesture, discrete and transition updates on r1 in one event, then
drain microtasks. Walk 1 renders discrete work, walk 2 renders the gesture,
and walk 3 leaves r1 with lane mask 320 and no callback node. Further
scheduler flushes and microtask drains do not render the transition.
The former model retained a root task whenever the transition stayed pending.
This witness uses a discrete update and no earlier claimed ordinary
flush. A claimed ordinary commit can leave a runnable callback across
later drains despite the null root node (R-039, R-040).

`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3635@f732f2ad70f3`
schedules the gesture commit for completion later.
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:399@f732f2ad70f3`
does not schedule a root task during a suspended commit. The plant that
bypasses the scheduler's suspended-commit guard leaves a task and fails
`gesture-suspends-transition-task`.

## R-038

Root schedule, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
This affects LLP 0013 B7 and the `HostSchedule.NeverAccepted` check.

On the experimental pin, development and production with both hosts, queue
a gesture on r1 and discrete work on r2, then drain. A later discrete update
on r1 makes the second drain log
`r1:mounted:discrete|r1:gesture:discrete` and call the host gesture callback
again. The former model removed the gesture from eligibility at the first render.

`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:981@f732f2ad70f3`
restarts a suspended commit on an update, and
`Source packages/react-reconciler/src/ReactFiberGestureScheduler.js:195@f732f2ad70f3`
removes the gesture lane only when its last gesture completes. The plant
that suppresses this restart fails
`gesture-rerenders-after-same-root-update`.

## R-039

Root schedule, 2026-12-03. REACT-BUG on the experimental pin only. Ruled
under Q4 by the Plan 3 coordinator. This affects LLP 0013 B7 and the
`HostSchedule.NeverAccepted` check. The expected suspension boundary is
COMMENTED. The scheduler replay and callback observations are OBSERVED.

In one event, schedule gesture, default and transition updates on r1.
After the microtask drain, the gesture commit is suspended,
`pendingLanes = 320`, and `callbackNode = null`. A scheduler flush
without any new update renders the pending transition and starts the
gesture a second time. The witness logs
`r1:mounted:transition|r1:gesture:transition` and leaves lane mask 64.
In the local replay from a temporary clone, all six input orders for
each of default and continuous priority reproduced the lane and gesture
observations in development and production on both hosts. The final
render value depends on the submission order. In the discrete controls,
the scheduler flush does no work and leaves 320. React 19.3.1 has no
gesture entry.

The ordinary commit and the suspended gesture need not share a drain.
A default or continuous update with a transition, followed by a drain,
then gesture plus discrete and another drain, leaves 320 and no root
callback. The Scheduler flush logs
`r1:mounted:discrete|r1:gesture:discrete` and leaves 64. Conversely,
gesture plus default or continuous, a drain, then discrete plus
transition and another drain leaves 576 and no root callback. The
Scheduler flush logs `r1:mounted:transition|r1:gesture:transition`
and leaves 64. All four sequences reproduced in a fresh temporary
clone in dev and prod on both hosts. No Scheduler flush occurred
between either pair of drains.

A partial Scheduler run is also not proof of consumption. In a fresh
temporary clone, three sequences passed on dev and prod with both
hosts. A one-yield run can execute a later continuous callback and
leave the older detached callback queued. When the initial transition
is on r2, the final full flush runs r1's detached work, then r2's
tracked transition. Even a run to the next paint can execute the
original detached task and leave the former tracked task queued after
the transition commit unlinks it. Later r1 work then restarts the
gesture despite r1 having no callback node. The cancel-before-clear
plant makes those final r1 flushes empty.

Separate ordinary commits can leave more than one detached callback.
Two events of gesture plus default, each drained before a later
transition event, leave lane mask 1088 with a tracked task. The final
Scheduler flush logs
`r1:gesture:default|r1:mounted:transition|r1:gesture:transition`,
starts the host gesture twice, and leaves mask 64. With only one
prior ordinary commit, the flush starts the gesture once and leaves
mask 576. The cancel-before-clear plant in the two-commit case starts
the gesture once and retains mask 1088. Both comparisons reproduce
on dev and prod with both hosts.

`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3775@f732f2ad70f3`
clears the callback node on the no-passive-effects commit path without
cancelling the queued callback. The passive-effects path also clears
the node at `:3754`. The task can enter at
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:483@f732f2ad70f3`
without checking that it is still the root's task.
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:399@f732f2ad70f3`
treats a suspended commit as having nothing to schedule and cancels a
tracked node, but cannot cancel one that the commit already unlinked.
The cancel-before-clear plant preserves the drain observations and makes
the later flush empty, retaining lane mask 320 or 576 according to the
witness, in all four pinned variants. This isolates the untracked
callback, rather than treating the null root node or a queued mock host
callback as proof that it ran.

A second trigger is a second code site with the same symptom. It
needs its own fix and no unlinked callback. Schedule a transition on
r2 and drain. Then, in one event, schedule a gesture and a transition
on r1 and drain: r1 lanes 576, both roots have a tracked task, and r2's
task is older. A full Scheduler flush logs
`r2:transition0|r1:gesture:mounted|r1:mounted:transition1|r1:gesture:transition1`,
starts the gesture twice and leaves r1 lanes 64. r2's commit ends with
the sync pass at
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:204@f732f2ad70f3`,
which renders r1's gesture and suspends its commit. That pass does not
cancel r1's tracked task, and no walk runs before the Scheduler reaches
it. The task renders the transition, which restarts the suspended
commit, and its own commit renders the gesture again. A passive-effects
callback that a paint stop left queued gives the same result: after a
transition, a run to the next paint, then gesture plus transition and a
drain, the full flush logs
`r1:gesture:transition0|r1:mounted:transition1|r1:gesture:transition1`.
With all three updates in one event, r1's task is older and renders
the gesture itself, so the flush starts it once and leaves 320. The
cancel-before-clear plant leaves both two-start traces unchanged in
all four pinned variants. In a partial run, the walk after the run
cancels the task instead.

Three plants separate the two sites. `schedule-cancel-detached-task`
and `schedule-stale-task-exits` change the first trigger to one gesture
start and leave the second trigger at two starts.
`schedule-sync-gesture-cancels-task` changes the second trigger to one
start with lanes 576 and leaves the first trigger at two starts.

The bug is a queued root callback restarting the suspended gesture
commit without a new update, at two sites. The suspension path at
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:399@f732f2ad70f3`
cancels a tracked task only when a walk or the root's own task end
reaches it. It cannot cancel a task that a commit already unlinked,
and the sync pass inside a Scheduler run does not reach the root's
tracked task. The forward contract models the observed behavior. A
[draft upstream report](react-bug-r039-draft.md) is local only.

## R-040

Root schedule, 2026-12-03. MODEL-ERROR. Ruled by the Plan 3 coordinator.
This affects LLP 0013 B7 and the `HostSchedule.NeverAccepted` check.

The former model treated a null root callback as proof that there was
no remaining scheduler task and could not represent either R-039 or a
gesture rendered by its own tracked task. For the tracked case, queue a
gesture on r1, drain the microtasks, then flush the scheduler. Real React
logs `r1:gesture:mounted`, clears the root task, and retains lane 64.
A later discrete update on r1 logs
`r1:mounted:discrete|r1:gesture:discrete` in the first walk. The replay
reproduced in development and production on both hosts. Dropping the
scheduler's gesture callback leaves the first flush empty and fails
the forward trace. The contract distinguishes both callback paths and
keeps the discrete no-task control in R-037. The earlier forward fix
recorded a detached task only if the same drain suspended a gesture.
That rejected the two-event R-039 witnesses and accepted a forged
empty flush. The corrected contract records detachment when the claimed
ordinary work commits without a sync lane and retains each runnable
callback across drains and unrelated scheduler slices. The earlier
fix still cleared detachment on a different task's terminal outcome
and collapsed multiple detachments to one bit. The model at 7a16f99
counted detached callbacks, but its folded flush and idle actions
reset that count to 0 rather than consuming one callback per turn.
It rejected the forged empty or single-gesture results in the R-039
witnesses of that round. The Scheduler-window actions of LLP 0013 B8
consume one callback per detached turn.

## R-043

Root schedule, 2026-12-03. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0013 B3 and B8,
`RootScheduleContract.RenderedGestureLeavesNoTask` and
`HostSchedule.NeverAccepted`. All observations are from a temporary
clone at 9152db3 and from this tree, in development and production on
both hosts. Words use the notation of
`tree/l0/root-schedule/rr8-neighbourhood.mjs`.

The model at 9152db3 excluded real behaviour in these cases:

- A second transition during a transition render in progress.
  `c+1 c+1` logs `r1:mounted:transition1` in the second run and leaves
  lanes 512. The render in progress commits its own lane with no log.
  The model held only the root of that render and committed every
  transition lane. Pin and React 19.3.1.
- An update on a root with a suspended gesture commit. After
  `g+F C+1`, a default, gesture or transition update on r1 makes the
  next run log `r2:transition0` again. Without that update the run
  commits r2 with no log. The model kept r2's render. Pin only.
- The order of the root list. `Cc+F` logs r2 before r1. The host model
  walked r1 before r2. Pin and React 19.3.1.
- A sync flush on a root with a task. `C c S+1` logs
  `r1:mounted:transition1`: the walk cancelled r2's task, and the
  follow-up walk scheduled a younger one. The model kept the task and
  its age. Pin and React 19.3.1.
- A default update during a render in progress. `c C+1 d+1` keeps r1's
  task, so r1 commits before r2's task runs. The host model replaced
  the task. Pin and React 19.3.1.
- A claimed ordinary flush on a root with a tracked transition task.
  `cC cB+1` runs the unlinked continuous callback first. The walk
  replaced the transition task before the commit unlinked it. The host
  model unlinked the old task with its age and priority. Pin only.
- A walk that renders a gesture on a root that already has a task.
  `g D+1` leaves the Scheduler with no pending work. The host model
  added a cancelled callback. Pin only.

The model at 9152db3 also broke its own invariant.
`RenderedGestureLeavesNoTask` was false nine steps from the initial
state, after the window turn of `gdc+1` and `YieldCallback` without a
retained task. That action cleared `gesture` and left `rendered`. The
config checked six steps. React leaves lanes 64 after `gdc+1 +1`: the
gesture stays active and renders again. The contract now keeps the
gesture in every callback outcome, and the config checks ten steps.

Four more differences appeared while the model was corrected. A
resumed commit ensures a walk (`C+1 +F gC+1`). Pending passive effects
defer the first root of a sync flush by one pass (`c +P sS` logs r2
before r1). A render that cancels a suspended gesture commit replaces
the task that the sync pass left (`dc+P gcC+1 +1`). A render that
yields before its first unit of work is in progress, so a default
update does not interrupt it (`dc+P gc+1 d+1`).

The gesture-host projection also rejected an update that React drops
as a no-op (`D+1 D+1 dD`). The driver now records a dropped update.
The dropped update stays in the hook queue with its lane. The next
commit on its root that does not include that lane re-queues it, with
no update call. After `CS+F`, a discrete update on r2 is dropped, a
default update follows, and the Scheduler flush logs
`r2:default|r2:default`: the default commit re-queued the sync lane and
its sync pass rendered again. A flush in a walk always includes the
sync lane, so it re-queues only ordinary work (`s s sgd` renders the
default work once). The contract takes the re-queued lanes as an input
of each commit, and the host supplies it from the dropped updates.
Pin and React 19.3.1.

The host queue also dropped a finished callback too early. The
Scheduler pops a finished task only while it is first in the queue.
After `B+1 B+1 B D+1`, the default callback re-queues continuous work
and schedules its task, which sorts first. The finished default
callback stays queued, so the Scheduler still reports pending work
after the continuous task ran (`B+1 B+1 B D+1 +1`). Pin and React
19.3.1.

## R-021

Scheduler, 2026-12-02. MODEL-ERROR.

Equal expirations are ordered by the scheduling counter, not by the task
id. On the pinned mock and on scheduler 0.28.0, development and
production, scheduling `t2` then `t1` at normal priority and flushing
logs `t2,t1`. The contract and the model break the tie by an `order`
field on the existing task record.
`Source packages/scheduler/src/forks/SchedulerMock.js:385@f732f2ad70f3`
assigns the counter, and
`Source packages/scheduler/src/SchedulerMinHeap.js:91@f732f2ad70f3`
uses it to break ties.

## R-022

Scheduler, 2026-12-02. MODEL-ERROR.

A callback may schedule another task. On the pinned mock and on
scheduler 0.28.0, development and production, `t1`'s callback schedules
`t2` and the log is `t1,t2`. `Schedule` stays the same action and is
enabled while a task is running.
`Source packages/scheduler/src/forks/SchedulerMock.js:220@f732f2ad70f3`
invokes the running callback, and
`Source packages/scheduler/src/forks/SchedulerMock.js:342@f732f2ad70f3`
accepts scheduling from inside it.


## R-023

Scheduler, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0012 B8, `SchedulerGeneratedCases.ExpiryOverridesYield`.

Generated main logs were compared with themselves. Before the correction,
advancing 5 ms never expired a generated task and the expired-task-yields
mutant passed all 186 admitted words. On the pinned development and
production mocks, `schedule / advance / yield-now` now runs its callback
in the third segment at its 250 ms deadline. The mutant emits it only
during the final flush. The strict check matches each segment against the
scheduler model. See LLP 0012.

## R-041

Render phase, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0014 B8, `HostRender.NeverAccepted`.

For `yield / complete` on the pin, development and production, component
logs are `3` then `2,1`. The always-restart continuation mutant logs
`3` then `3,2,1` before it publishes. The former host script admitted
that restarted walk as a resume because it did not check the later log.
The model now consumes the observed component log and distinguishes a
continued walk from an observed restart. See LLP 0014.

## R-042

Render phase, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0014 B3 and B8, and `HostRender.NeverAccepted`.

On pinned React and React 19.3.1, development and production, three
consecutive yields log `3`, then `2`, then `1`. Work remains pending
and nothing publishes after the third slice. A fourth flush publishes
without another component log. The previous model required a component
still to begin and the trace checker hid the rejection behind an
unconfigured two-pause filter. A host unit is still unfinished after
the last logged component. The concurrent loop checks the yield request between
units at `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3023@f732f2ad70f3`.
The corrected trace admits that pause. A
planted build that ignores the yield request for host work publishes
too early. Its final component log and publication reach `HostRender`,
which rejects publication in an observed yielding slice.

## R-051

Commit phase, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0015 B7, `HostCommit.NeverAccepted`.

Empty input and the single observation `prepare` both passed the host
trace checker before it required a completion boundary. A planted
missing passive mount consequently passed fixtures with a passive flush.
The phase sequence must reach the endpoint required by the stimulus
and observed host window. A deliberately observed layout endpoint
remains valid without claiming passive completion. See LLP 0015.

## R-061

Effects, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0016 B2 and B6, `TraceEffects.NeverAccepted`.

The generated checker discarded empty cleanup/setup lists. A planted
always-equal dependency comparison passed the generated cases even
though the changed-deps fixture rejected it. The same input now checks
all layout and passive observations, including empty lists. On the pin
the changed first layout dependency produces `[1,4]`; the mutant
produces an empty layout list. See LLP 0016.

## R-071

Refs, 2026-12-02. MODEL-ERROR. Ruled by the Plan 3 coordinator.
Affected rules and checks are LLP 0017 B3, `RefsContract.UpdateReplacesRef`.

On pinned React and on 19.3.1 an imperative handle can be replaced by a
callback ref, an object ref, or no ref in one commit. The old handle
is cleared in all three cases. The former Retarget guard excluded those
steps. The contract and host trace now admit them. See LLP 0017.

## R-072

Plan 4 review, 2026-12-03 (Q4). INTENDED. INV-ATOMIC originally ruled out
any partial host observation. In `render-commit/live-update`, a mounted
two-node chain goes from `[0,0]` to `[1,1]`. The child's old layout
cleanup reads `[0,1]` in mutation mode. In persistence it reads
`[0,0]`. At host reset and both layout setups the tree is `[1,1]`.
These observations agree in dev and prod on
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and React 19.3.1. A single
node cannot expose this mixed snapshot. `equal-dependencies` is the
control with no cleanup callbacks. The separate writes and cleanup
during mutation are intentional, not an externally published intermediate
commit. `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2049@f732f2ad70f3`.
LLP 0040 B3 and `AtomicAtPublication` check the publication boundary.
`publish only a prefix of the claimed tree` tests that boundary.

## R-073

Plan 4 review, 2026-12-03 (Q4). INTENDED. INV-EFFECTS said child before
parent throughout a phase. In `render-commit/delete-subtree`, remove a
mounted parent and one child in the same commit. The layout cleanup order
is parent, child inside mutation and passive cleanup is also parent,
child. This is the same on the pin and React 19.3.1, each in both modes
and hosts. The two-node live-update control cleans child, parent. The
mixed deletion/update control cleans the deleted child before the
retained parent. Both layout
(`Source packages/react-reconciler/src/ReactFiberCommitWork.js:1661@f732f2ad70f3`)
and passive deletion
(`Source packages/react-reconciler/src/ReactFiberCommitWork.js:5161@f732f2ad70f3`)
are explicitly pre-order. LLP 0040 B4 and `EffectsOrdered` distinguish
the deleted subtree from the retained traversal.

## R-074

Plan 4 round 2, 2026-12-03 (Q4). INTENDED. Ancestor `childLanes` need
not include a dispatch that is still staged, even when no WIP clear has
happened. On pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`, after the
deferred dispatch in `concurrent-updates/resume-after-hook-drain`,
`root.pendingLanes` and the hook fiber include lane 256, but the parent
mask is 0 and both hook queue rings are empty. After one slice reads the
hook, the root and parent still include 256 and the old current hook's
base queue retains update 1. This holds in development and production,
mutation and persistence. The release runs exercise the same observable
yield, resume and commit without claiming internal field observations.
`Source packages/react-reconciler/src/ReactFiberConcurrentUpdates.js:90@f732f2ad70f3`
explicitly defers ancestor propagation. LLP 0041 B1 and B2 model staging
and propagation separately, without permitting a staged update to
vanish from the root. No conformance exception or upstream filing.

## R-075

Plan 5 round 13 (Q4). INTENDED. The literal INV-STARVE antecedent of
weak Scheduler task fairness and finitely many new updates is not
sufficient for a pending update on an expiring lane. In
`lanes-scheduler-work-loop/blocked-until-ping`, a transition suspends on a
wakeable while the previously revealed screen stays visible. Advancing
10,000 ms and draining twice leaves that screen unchanged. On
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, its lane is still pending and
suspended, without an expired bit or another runnable render. A wakeable
with no resolution can remain in that state indefinitely without
violating weak task fairness. The same fixture then resolves the
wakeable and the update publishes on drain, ruling out a lost update.
The visible behavior holds on 19.3.1 and on the pin in both builds and
hosts. `Source packages/react-reconciler/src/ReactFiberLane.js:872@f732f2ad70f3`
clears the suspended lane's deadline, and
`Source packages/react-reconciler/src/ReactFiberLane.js:535@f732f2ad70f3`
does not reassign it while the lane is suspended and unpinged.
LLP 0046 B5 scopes the progress claim to runnable, completable work and
makes the advancing-clock premise explicit. No upstream filing or gate
allowance.

## R-076

Plan 7 DOM resources (Q4). INTENDED. Raw document head is not an atomic
view of committed resource ownership and metadata placement. The
`dom-resources/stylesheet-wait` fixture observes a preload hint and
then an installed stylesheet while the previous body remains visible.
The replacement body appears only after the stylesheet load event.
`dom-resources/activity` reads an empty title in an earlier sibling's
layout effect during reveal, then observes the same title node restored
after layout. Both observations hold on the pin and react-dom 19.3.1 in
development and production.
`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6858@f732f2ad70f3`
installs pending links before resumption.
`Source packages/react-reconciler/src/ReactFiberCommitWork.js:3301@f732f2ad70f3`
explicitly reattaches metadata in layout. LLP 0074 B3 checks the whole
settled projection and does not treat raw head observations as publication.
This does not change LLP 0073's ordinary mutation window or add a gate
allowance. No upstream filing.

## R-077

Plan 7 DOM singletons (Q4). INTENDED. Singleton release ends the
association, not the document node's lifetime. An Activity hide releases
its singleton, a reveal reacquires it in layout, and deleting a hidden
singleton may release it again. A reveal may also update the attributes
in mutation before the association is restored. An earlier sibling
layout effect can read the cleared attribute during an unchanged reveal.
The later settled state has the restored attribute on the same node.
The raw read is not atomic publication. The public read holds on the pin
and react-dom 19.3.1 in development and production, and the pin's host
calls agree with LLP 0075.
`Source packages/react-reconciler/src/ReactFiberCommitWork.js:3044@f732f2ad70f3`
and
`Source packages/react-reconciler/src/ReactFiberCommitWork.js:3253@f732f2ad70f3`
supply the hide and reveal paths. No gate allowance or upstream filing.

## R-078

Plan 8 DOM hydration (Q4). INTENDED. For a matching element with an
ordinary attribute difference, the tested `data-value` stays at its
server value when hydration settles. Development warns, production does
not, and neither reports a recoverable mismatch. This is not the recovery
path for incompatible structure or text.
`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4571@f732f2ad70f3`
separates binding and property checks from development diffs.
The `hydration/attributes` rows observe this on the pin and react-dom
19.3.1 in both modes. No gate allowance or upstream filing.

## R-079

Plan 9 round 1, 2026-12-05 (Q4). MODEL-ERROR in the grey-box observation.
A probe at abort entry counted a redundant call as a second cancellation.
In `abort-pending`, the root is written, two promises are pending, and
abort produces one shared error and two aliases. Calling abort again
before drain and settling both promises after close produce no further
terminal rows. The projected result agrees on the pin and release in dev
and prod. The guard at
`Source packages/react-server/src/ReactFlightServer.js:8472@f732f2ad70f3`
returns before the abort transition for an already aborting or closed
request. The pin probe now records the transition after the guard. LLP
0091 B2 and B5 distinguish cancellation from a call that changes nothing.

## R-080

Plan 9 round 2, 2026-12-05 (Q4). INTENDED, ruled by the round 2
implementer. Normal Node Flight end does not discard a complete model
that has not yet initialized. An absent strong promise reference rejects
with a connection-closed error, whether subscribed before end or first
encountered during post-end root parsing. The fixtures
`string-lazy-child`, `binary-missing-pending-child` and
`string-missing-late-child` agree on the pin and React 19.3.1 in
development and production. The missing cases use only a complete
initial row from a real server render, then end the consumer transport
before the separately captured child row. The rules for existing and
later-allocated chunks are in
`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
and `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`.
No gate allowance or upstream filing.

## R-081

Plan 9 round 3, 2026-12-05 (Q4). INTENDED fixture boundary, ruled by the
round 3 implementer. Development async instrumentation can emit debug
dependencies between data rows. Treating every debug row as an
independent prelude is not an admissibility rule. The controlled fixture
uses the webpack Node write-only debug channel for optional sideband
bytes and retains each main-stream debug attachment with its original
same-ID model row. The main stream still passes through the real client.
The successful value fragment does not claim equivalence for profiler
or debug metadata. No gate allowance or upstream filing.

## R-082

Phil Pluckthun, 2026-12-05 19:51 GMT (Q52). CONTRACT QUALIFICATION.
The webpack Node encoder emits identical main-stream bytes for an ordinary
ArrayBuffer and DataView sharing it and for the same record with an
independently backed view. The decoded view does not observe writes to
the decoded buffer, though both retain their original bytes. This agrees
on `f732f2ad70f3334c7631b4cf7da413b0471521ea` and React 19.3.1 in
development and production. Q52 allows round-trip equivalence to ignore
only backing-buffer identity, including sharing between typed arrays or
DataViews. The legal arrival-order requirement is unchanged. See
[LLP 0093 B6](../../llp/0093-flight-wire.explainer.md#b6-binary-rows-do-not-encode-a-views-backing-buffer-edge)
and the [wire scope replay](flight-wire-scope.md). No gate allowance or
upstream filing.

## R-083

Phil Pluckthun, 2026-12-05 21:25 GMT (Q53). CONTRACT QUALIFICATION.
Two colon-bearing field names can name
the same ordinary object, but webpack Node serialises the object twice.
A record with two distinct equal-looking objects gives identical bytes.
Both decode with distinct objects. The pin skips path deduplication for
these keys in `ReactFlightServer.js:5059–5092`. See the
[wire scope replay](flight-wire-scope.md) for both modes of the pin
and release and the changed-field control. Callers cannot assume a
shared ordinary record remains shared. Only round-trip equivalence is
qualified, not legal arrival-order independence. Follow the standing
identity-only guidance in [Q53](../../llp/0003-sources-and-rulings.explainer.md#q53). No gate allowance or
upstream filing.

## R-084

Phil Pluckthun, 2026-12-05 21:37 GMT (Q54). INTENDED production Error
redaction. `ReactFlightServer.js:5470–5513` explicitly omits Error content
to avoid leaks and does not call `onError` or register a digest for an
Error value. `ReactFlightClient.js:3201–3215,4259–4275` reconstructs a generic
Error. The [round 3 replay](flight-wire-round-3.md#q54-replay) checks distinct
messages collapsing in production and staying distinct in development
on both builds, and distinguishes an authored AggregateError from its
generic production image. [LLP 0093 B8](../../llp/0093-flight-wire.explainer.md#b8-production-error-data-loses-its-authored-message)
defines the mode-specific value observation. No arrival-order waiver.

## R-085

Plan 9 round 3, Q54 standing instruction. INTENDED development stack
projection, ruled by the round 3 implementer. At the pin
`ReactFlightServer.js:308–330,5470–5480` explicitly filters stack frames
to save bandwidth and replay overhead. `ReactFlightClient.js:4923–4960`
reconstructs diagnostic frames. Compare the filtered frame observation, not a
byte-identical stack string. The [Q54 replay](flight-wire-round-3.md#q54-replay)
keeps or drops the same named frame on the pin and release. Other supported
Error content is still observed. No arrival-order waiver.

## R-086

Plan 9 round 3, Q54 standing instruction. INTENDED development no-message
diagnostic, ruled by the round 3 implementer. The client expressly chooses
the no-message diagnostic for empty Error and AggregateError messages at
`ReactFlightClient.js:4323–4341`. Compare the authored empty message as that
fixed diagnostic, not as redacted arbitrary text. The
[Q54 replay](flight-wire-round-3.md#q54-replay) checks empty versus the nonempty
message cases on the pin and release. No arrival-order waiver.

## R-087

Plan 9 follow-up, Q54 standing instruction. INTENDED, source-documented
plain-record own-field loss, reclassified by the implementation audit
follow-up. Both modes and builds encode a present own `undefined` field
and an absent field differently but decode both as absent.
`ReactFlightServer.js:3701–3709` specifies that tee copies omit
undefined properties to mirror byte parsing, and `:3920` explicitly
documents the client deleting those keys. The plain-record branch of
`ReactFlightClient.js:6541–6554` performs the deletion. Presence remains
observable. Round-trip equivalence projects out only own enumerable
string-keyed undefined fields of plain records. It does not project
out array positions or qualify arrival-order equality. The
[reconciled draft](flight-wire-undefined-field.md) links the executable
control and archived four-profile evidence. No gate allowance or upstream filing.

## R-088

Plan 9, Q61. CONTRACT RULING on the render domain. Paired ordinary webpack
Node producer executions publish the same authored settlements in opposite
orders. The completed decoded values and history-free final DOM agree.
With the same component definitions, initial state, props, context and
environment, layout effects can instead retain reveal order and display
`1,2` versus `2,1`. The [archived replay](flight-wire-round-3.md#q54-replay)
covers the pin and React 19.3.1, development and production. INV-WIRE still
requires completed decoded equality across all legal arrival orders. It
requires equal final rendered trees with fixed render inputs only for
renderers that do not retain delivery history. This is a Q61 ruling, not
a Q54 wire-loss waiver or a Flight protocol bug.

## R-089

Plan 9 round 3, Q54 standing instruction. INTENDED byte-stream slicing,
ruled by the round 3 implementer. `ReactFlightServer.js:1878–1881`
explicitly distinguishes byte streams, which may split or merge chunks,
from object streams carrying Uint8Arrays. Observe concatenated bytes,
BYOB support and terminal outcome, not byte-stream enqueue boundaries.
The [Q54 replay](flight-wire-round-3.md#q54-replay) sends one four-byte
enqueue and receives two BYOB reads without losing or reordering bytes.
Object-stream item order and boundaries remain observable.

## R-090

Plan 9 producer correspondence. CONTRACT QUALIFICATION under standing Q53. Two ordered successful object-stream items
that are the same authored array decode as distinct arrays with equal
content on the pin and React 19.3.1, in both modes. Server
`ReactFlightServer.js:1872–1970` allocates one stream task for all items,
`:7872–7891` serializes each separately, and `:5059–5092` only extends an
existing parent entry. The stream item's synthetic parent has none. The
source describes the reused row ID, not an intentional array-identity
loss. The [paired producer replay](flight-wire-producer.md) supplies both
the loss control and the preserved alias once the same array has an
ordinary model address. Qualify only the shared-identity comparison between
repeated successful top-level plain-array items of an object stream with
no independent ordinary-model address in the authored walk. Do not infer
eligibility from decoded results. Preserve item boundaries, order,
content and completion, and all other identity comparisons. No
arrival-order or final-tree change, gate allowance or upstream filing.

## R-091

Plan 9 multi-cycle correspondence, Q4. OBSERVATION BOUNDARY, ruled by the
implementation agent. Root Promise fulfillment does not imply a fully
backpatched reachable graph while a required row is still undelivered.
For one immutable, benign generated response, demand after the root row
and hold the left leaf's side row until the root continuation runs. That
continuation sees the side Map is not yet available. With the same rows
and order but demand after delivery, the first continuation sees the Map.
Both pin and React 19.3.1 show the difference in both modes. Retaining the
early result and inspecting it after the final synchronous dispatch
observes the complete graph as well. See the [paired control](flight-wire-multicycle.md).
This refutes treating first root fulfillment as a complete observation
for this domain. It is not a Q53 identity exception, a Q54 round-trip loss,
or a waiver of arrival-order comparison at complete delivery. No public
contract or finding closure changes.

## R-092

Plan 9 deferred writer cut, Q4. REACT-BUG, ruled by the implementation
agent. On identical valid webpack Node producer bytes, with all rows
delivered and all demanded handlers drained, a Map entry's ordinary
`alias` is either the authored Map or null depending on the legal
logical-row order. The producer's original bytes also give null.
Both the pin and React 19.3.1 show this in development and production.
The cut reads the own destination before its constructor writes there.
The paid alias is never replayed. See [LLP 0093 B17](../../llp/0093-flight-wire.explainer.md#b17-a-deferred-selection-needs-its-writer-and-migration-does-not-pay)
and the [paired control](flight-wire-multicycle.md).
Unlike R-091 this difference persists after drain. Q53 does not equate
null with a Map, and Q54 has no documented intentional loss here. No
equivalence, arrival-order or final-tree qualification and no upstream action.

## R-093

Plan 9 round 3, Q53 and Q63. REACT-BUG at the pinned webpack Node
production build. For the exact shared Map and Set authors in the
[collection admission audit](flight-collection-row-boundary.md), bare
Promise result first reconstructs two collections and field first
preserves one. Both legal orders finish with the authored iteration.
The written LLP 0117 admission test covers both. Bare-result publication
can skip retained registration of the constructor result. INV-WIRE
keeps the alias partition observable. The allowance applies only to
these two authored pairs and their audited schedules. The check must
retain the disagreement and record it as a failure. A black-box run on React 19.3.1 webpack Node production reproduced both
partitions and all four wire digests. The release run does not extend the
pinned allowance. The checker retains two FAIL rows under the exact
R-093 allowances enrolled in `d4cf385`. No change to producer
behavior or the Q64 and Q65 allowances.

## R-094

Plan 9 round 3, Q61–Q63. COMPLETED OBSERVATION. Compare runs of the same
designated consumer program when both complete, retaining every
serviced outcome. A partial consumed cut enters that comparison only
when the program ends there. EOF cannot supply a missing certified
producer outcome. For object streams retain the consumed items in order
and the serviced terminal. For byte streams retain the concatenated
consumed bytes and the serviced terminal. Compare completed observations
even when the consumed cuts differ. A disagreement needs its own ruling.
The [archived EOF observations](../../llp/0098-flight-wire-constructors.explainer.md)
show why an identical receipt cut or rejection alone cannot establish
equality. The [lifecycle contract](../../llp/0108-flight-lifecycle.explainer.md)
separates receipt, effects and owed service.

## R-095

Plan 9 round 3, Q61, Q66 and Q69. SERVICED LATER SUBMISSION. A fixed
consumer program may submit its complete immutable list of returned
chunks after the root callback when pinned React conformance checks
establish the later submission and primary commit for that program.
The application submits once, after capture is complete. The list
retains each actual returned chunk, including reserved and fresh
surplus positions. React service and retained reachability are
premises. The renderer keeps the existing read syntax and final-tree
projection. The existing root-callback rules continue to apply to
root-callback submissions.

The fixed five-call text-yield return evidence in `1ace79c` (LLP 0269)
checked three graphs and 48 pinned React DOM replays, including calls
that span C and EOF, followed by later submission and stable primary
commit. The ruling admits the observed submission policy. Each cell
still requires checked correspondence for its own call program and
actual registrations. Optional Q61 read-syntax lifts remain frozen.

## R-096

Plan 9 round 3 coordinator, Q4 and R-094. REACT-BUG for the exact
ordinary Blob/FormData completed pair in [LLP 0245](../../llp/0245-flight-native-constructor-row.explainer.md).
The pinned webpack Node production word is 243 bytes with SHA-256
`8a392bf3b0add8abe3495008a00998db4673de4d855916f72cd37e660bfbc62a`.
For the same shared author and consumer program, demand before the
first byte leaves repeated Blob and FormData destinations at slots 1
and 4 null after clean EOF. Demand after clean EOF preserves both
aliases. The surviving values retain the bytes and entry order. React
19.3.1 webpack Node production and development corroborate the slot
disagreement. Keep every slot observable and retain one FAIL for the
combined pinned production pair. The exact allowance applies only to
that pair and its audited schedules.

## R-097

Plan 9 round 3 coordinator, Q4 and Q54. UNDOCUMENTED authored File
metadata loss and receive-time generation in the ordinary constructor
path. The type and ordered bytes ride the wire. In the audited Node
fixtures the FormData reader supplies name `blob` and a
`lastModified` in the construction window, regardless of the two
authored name and timestamp pairs. The receiver timestamps differ
across completed runs of the same word. Retain the authored fields and
the raw generated fields in the observations. Q54 gives no equivalence
waiver. The [LLP 0245 evidence](../../llp/0245-flight-native-constructor-row.explainer.md)
records this separately from R-096. A checked receiver-field
correspondence and a full authored metadata result remain open.

## R-098

Plan 9 round 3 coordinator, Q69. FIXED CYCLIC GRAPHS. Close the row at the five
[captured cyclic authors](flight-cyclic-row-bound.md) with bounded
ownership and completed-observation correspondence for the audited
self-row knot, ring, root-branched ring, closed petals, and petals
with off-root side debt. For those words, observe after all reachable
writes and synchronous drain. R-091 still governs first root notice.
The captured off-root side-debt word delivers the side row before the
root. The side-last schedule is separate decoder evidence. Alternate
row orders do not establish additional producer choices. The audited
source mapping applies at the checked stable destinations, including
both parser-local self-row writes. General producer-order comparison,
repeated row pairs, and multiple handlers or shells per chunk remain
open. There is no cutoff.

## R-099

Plan 9 round 3 coordinator, Q69. EVALUATED HOST AND LAZY CORRESPONDENCE.
Close the row at the [LLP 0237 synchronous profile](../../llp/0237-flight-evaluated-host.explainer.md)
and the [LLP 0248 suspended profiles](../../llp/0248-flight-evaluated-host-row.explainer.md#rulings).
The suspended bound fixes one target under section or picture, using
use, async return, or lazy, with a direct child or one implicit
Fragment. It checks saved producer context and retry, the same decoded
chunk across bind, receipt, initialization and read, and a fresh
history-free primary commit using the existing reads. The two demand
regimes are early Suspense and bytewise first demand after EOF. The
bridge audit reproduced 1,321 distinct states in each configuration,
13 faults, 24 ordinary mounts, and 24 matched probe traces. R-088 and
the Q66 freeze stay in force. Other context and renderer programs,
deeper trees, and multiple or repeated suspensions remain open.

## R-100

Plan 9 round 3 coordinator. ROW 70 RUNTIME VERIFICATION OBSTRUCTION.
The conditional isolation bound in
[LLP 0259](../../llp/0259-flight-paired-stream-isolation.explainer.md)
stands. Automatic safety review stopped the delegated runtime check.
Closure still needs an admitted public delivery path that enforces
the isolation premise and a completed trace of both actual default
reader drains under the same designated consumer program. Row 70 is
open with this obstruction for Phil's end review.

## R-101

Plan 9 round 3 coordinator. ROW 65 ZERO-LENGTH OWNED-VIEW HEADER-CUT
CORRESPONDENCE. LLP 0163 supplies the conditional installation-before-
owner argument. Checked coverage still needs each of the production
ready prefix, B7 ready prefix, and production ready successor. At
the header cut, subsequent nonempty input must install the distinct
value at its own definition ID before its owner reads it, and the
owner's single ordinal must remain ordered through enqueue and drain.
[LLP 0263](../../llp/0263-flight-object-stream-development-bound.explainer.md)
records the remaining evidence. This obstruction is for end review.

## R-102

Plan 9 round 3 coordinator. ROW 69 FULFILLED-BYTE OFFSET AT E.
For ordinary producer error, the archived local evidence preserves
fulfilled bytes and discards the unread suffix. A common fulfilled
offset on the same certified word gives the same concatenation.
Under R-094 the completed comparison still needs the same designated
default-reader or admitted BYOB program through rejection, with all
settlements, consumed bytes and capability observations retained.
Demand may change the fulfilled offset at E. The archived local
error and interrupted EOF checks do not establish this concrete
same-program comparison. LLP 0257's successful bound stands.

## R-103

Q70 disposition (Phil, 2026-12-12): R-103–R-107 are accepted for
landing at their recorded scopes and will be revisited in Plans 12
and 14. This includes the blocked runtime verification for Row 70
under R-104. R-108–R-110 are accepted as final Q69 bounds.
[R-153](#r-153) records the Plan 14b disposition and remaining
correspondence items.

Plan 9 round 3 coordinator, Q69. RESERVATION AND LIFECYCLE BOUNDS.
Credit the exact checks below. The named obstructions leave all
five producer rows open. There is no cutoff or Q62 pass.

| Row | Checked finite ruling | Named obstruction |
| --- | --- | --- |
| 59 | [LLP 0283](../../llp/0283-flight-reservation-service.explainer.md), 3,962 states and eight faults. Under the supplied same-array certificate, both strong lookups and the later alias select the winner while the copy stays distinct. | **Public-author same-array reachability.** Both demand profiles reached all three observations on the captured definition-first order and on the abstract reverse order. The checked result is conditional on the supplied certificate and the service assumptions in B4. The missing correspondence is a supported public author and schedule whose original reservation, winning address and successful retry produce this certificate. |
| 61 | [Deferred writer bound](flight-deferred-successor-bound.md), 48 and 25 states and five faults. The acyclic source case covers one transferred reference whose original debt remains until writer commit. | **Cyclic writer and route correspondence.** The direct-write FIFO word and six decoder orders contain no eligible cyclic wait. A cyclic author needs an already committed selection footprint and continuing writer and handler ownership through the next listener scan. |
| 64 | [LLP 0282](../../llp/0282-flight-outcome-slot.explainer.md), 3,330 states and seven faults. One target and one competing task distinguish a dropped weak notification from admitted work still owed at EOF. | **Producer-to-chunk mapping.** The gate, retry and receiver witnesses remain abstract. The fixed successful lazy authors of R-099 do not supply ordinary/custom and weak thenable admission or drop, enabled marker mapping, and retained aliases on the same author. |
| 73 | [LLP 0273](../../llp/0273-flight-partial-slot.explainer.md), 240 states and six faults. Two probes retain one target across configured EOF, with unreceived designated value still owed. | **Admitted Node prelude lifecycle.** The receiver and prerender source checks and Browser/Edge controls do not bridge the Node author's pending and fulfilled task slots to the same retained receiver IDs. Resumption needs its own continuation. |
| 74 | [LLP 0290](../../llp/0290-flight-ordinary-transport-observation.explainer.md) checks the fixed production ordinary root-then-child program (36 distinct states, six faults and five reachability probes). The earlier projection checked 26 states and five faults. [LLP 0262](../../llp/0262-flight-transport-envelope.explainer.md) separately checks per-run and paired abstract transport (1,134 and 144,896 states, thirteen faults). | **Concrete mixed-program completion.** The archived ordinary controls and abstract through-terminal and fixed-list witnesses do not provide two concrete runs of the same mixed program with every ordinary result, consumed position, and terminal retained. |

## R-104

Plan 9 round 3 coordinator, Q69. STREAM DRAIN AND TERMINAL BOUNDS.
Credit these exact checked scopes. The named obstructions leave
all four producer rows open.

| Row | Checked finite ruling | Named obstruction |
| --- | --- | --- |
| 65 | [LLP 0252](../../llp/0252-flight-object-stream-ready-model-bound.explainer.md), [LLP 0263](../../llp/0263-flight-object-stream-development-bound.explainer.md), and [LLP 0291](../../llp/0291-flight-object-stream-empty-text.explainer.md) cover their recorded nonempty production and B7 profiles and fixed direct empty text profiles. Unpatched timing D was audited in eight captures and 48 replays. Empty text was audited in 96 replays. [LLP 0292](../../llp/0292-flight-object-stream-empty-uint8.explainer.md) adds the archived C-followed direct view drains and a 221-state conditional model for both placements. | **Direct-view readiness and owned-view header cuts.** The archived waiting head masks the empty view's dispatch boundary. A concrete nonfinal placement and further wake/tail cuts remain unverified. R-101 separately names the missing checked zero-length owned definition cases. |
| 66 | [LLP 0281](../../llp/0281-flight-object-error-cuts.explainer.md) checks two consumed offsets in a 35-state serial error model. [LLP 0286](../../llp/0286-flight-object-local-cancel.explainer.md) checks the separate post-close discard program in 16 states. | **Concrete terminal program pair.** The archived queued-error branch omits the final post-EOF repeat read. Its answer is source-derived. The local cancel archive supplies one command timing, with the other timings abstract. Rejected item models and cancellation while effects remain owed are outside the checked scope. |
| 69 | [LLP 0257](../../llp/0257-flight-native-byte-row-bound.explainer.md) covers its four successful authors, 177,159 default and admitted minimum-one BYOB reader schedules and 457 controls, through local close and first demand after EOF. | **Fulfilled-byte offset at E.** R-102 describes the missing concrete comparison under a single default or admitted BYOB program, retaining every result and capability. Local error and interrupted EOF controls do not supply it. Cancel and a pending empty BYOB read at C remain open. |
| 70 | [LLP 0259](../../llp/0259-flight-paired-stream-isolation.explainer.md) records two captured words and a historical 105-order abstract default-reader bound under isolation and accepting service. The unintegrated abstract check at `fa03a8e2` has 243,750 states, ten faults and six witnesses. The landed corpus has no Row 70 checker. | **Public delivery isolation.** Under R-100 the blocked runtime check remains stopped. Closure needs the admitted isolation path and a same-program completed trace through both actual default drains. |

## R-105

Plan 9 round 3 coordinator, Q63 and Q69. ASYNC SEQUENCE AND REJECTING
ITERATOR BOUNDS. Credit the scopes below. Their named obstructions
leave both producer rows and all four Ordinary Rejecting X cells open.
Q64 and Q65 retain their exact programs, full outcome vectors, and FAILs.
There is no cutoff, new renderer read syntax, or Q62 pass.

| Item | Checked finite ruling | Named obstruction |
| --- | --- | --- |
| Row 67 | [LLP 0250](../../llp/0250-flight-async-sequence-row-bound.explainer.md) covers its exact successful single-shot profiles. LLPs 0275, 0279 and 0289 add the stated same-run callback and rendering conjunctions. [LLP 0284](../../llp/0284-flight-iterator-application-error.explainer.md) separately checks the archived frontier-four and frontier-three programs, including all surplus calls, tail and EOF. | **Joint writer and error delivery correspondence.** The positive relays and abstract error vectors are separate checks. General writers and exact error publication and delivery into the designated programs remain open. |
| Row 68 | LLP 0250 covers the 3/3/1 mixed main and one-reader root-Blob profiles. LLPs 0279 and 0275 check the exact main and long-first alternate relay programs respectively, preserving independent cursors, shared cells and each selected callback. | **Wider reader and writer correspondence.** The exact relay intersections do not establish wider flush, read and service schedules or the rejecting branch. The single-shot error certificate does not cover multiple cursors. |
| Word, blocks and slicing | [LLP 0277](../../llp/0277-flight-rejecting-x-framing.explainer.md) checks all positive contiguous FIFO offers of the three published complete words with a 100-state quotient and six faults. | **Final-empty word and flush.** The Q65 owed row is nonempty. The residual control in LLP 0272 and successful successor-byte checks do not establish an admitted final-empty owed word or a dispatch route for it. |
| Attachments and callbacks | [LLP 0278](../../llp/0278-flight-rejecting-x-callbacks.explainer.md) checks two passive registrations across four archived schedules, including matching-handler silence, shared cells and native FIFO jobs (43,614 states and eight faults). | **Reentrant error-loop service.** Passive registrations allow an atomic E action. Wider programs need a cell-level transfer for demand or listener changes during E and legal host checkpoint correspondence. |
| Completion | [LLP 0272](../../llp/0272-flight-rejecting-x-owed.explainer.md) checks all three archived Q65 calls. LLP 0278 checks archived passive service. [LLP 0288](../../llp/0288-flight-rejecting-x-two-calls.explainer.md) checks the separate accepting two-call program with atomic offers and separate FIFO checkpoints (64,140 distinct states, eleven faults and two reachability probes). The earlier profile without the notification log checked 63,330 states and ten faults. | **Producer-to-service lift and final-empty dispatch.** Actual two-call publication, slicings and jobs remain to be matched. LLP 0272 shows completed notification service can coexist with an undispatched owed row. |
| Composition and Q61 | The archived Q64 and Q65 pairs preserve both A1/B1 fulfilled observations. Those fixed reads support a conditional primary projection under renderer correspondence and service. The full completed vectors disagree at Q64 A3 and Q65 A2. | **Exact rejecting renderer correspondence.** The archived checks supply application service, and the same-run React relays cover successful authors. The rejecting programs still lack the pinned submission, registration, read and primary-commit bridge for their original chunks. |

## R-106

Plan 9 round 3 coordinator, Q69. NATIVE DEFINITIONS, CONSTRUCTORS
AND JOINT PRODUCTION. Adopt the exact finite credit and named
obstructions in the [four producer dispositions](flight-q69-producer-dispositions.md).
This ruling leaves all four rows open.

- Row 52 credits the checked root, Promise, explicit return and
  nested retained-path profiles. The **pre-install owner inventory**
  still needs evidence beyond those words, including ordinary empty
  definitions and any direct reservation of a fresh definition ID.
- Row 54 credits the moving registered-home and first-discovery
  family. **Unregistered bare constructors under written admission**
  remain the two retained R-093 failures.
- Row 55 credits the checked fresh constructors and literal metadata
  projection. **Shared slot disagreement and authored metadata loss**
  remain under R-096 and R-097.
- Row 81 credits the checked registered-home success, pressure,
  and first-visitor definition families. **Joint rejecting publication
  and retained registration** remain unproved for the original roles.

The disposition checks passed nine selected offline configurations
and all 34 selected faults. No cutoff, full-suite grade or Q62 pass
follows. Exact report allowances retain their existing scope.


## R-107

Plan 9 round 4 coordinator, Q18 and Q69. ORDINARY REPLIES, ACTION
INVOCATION AND FORM STATE. Credit the following finite scopes.

- [LLP 0294](../../llp/0294-flight-ordinary-reply.explainer.md) covers four
  pinned production complete-string replies, two stock decodes per
  body, and the ordered value projection of the authored argument lists.
  Everystate 0.4.7 exhausted 20 states and caught both named controls.
- [LLP 0296](../../llp/0296-flight-ordinary-multipart.explainer.md) covers
  the original encoder-produced FormData for one record on React 19.3.1
  production, preserving the label, Blob type and five bytes. The
  direct API projection has four states and three caught controls.
- [LLP 0298](../../llp/0298-flight-reply-values.explainer.md) covers
  one stock direct reply each for Date, Map, Set, ordered FormData and
  a fulfilled Promise, on four build variants. Each of the 20 round
  trips preserves both argument positions and its declared value
  projection. The finite model exhausted 21 states and caught all
  three named controls.
- [LLP 0295](../../llp/0295-flight-server-actions.explainer.md) covers
  three successful invocation slots with trusted pre-resolved ordinary
  handlers. One effect per issued invocation, reply correlation, stable
  results and weakly fair completion hold on 1,183 states. All five
  named controls triggered.
- [LLP 0297](../../llp/0297-form-progressive-enhancement.explainer.md)
  covers two forms with at most one successful submission each and a
  trusted pre-resolved callable. The 3,600-state check preserves authored
  argument order, matches state by destination, key and signature,
  retains independence and gives plain actions no reusable state. All
  twelve named controls triggered.
- The [data-only result replay](flight-actions-round-4.md#data-only-result-delivery)
  covers two records from an already selected local callable. Eight
  captures and 16 replays on the four build variants preserve field
  order and value through normal EOF for complete-write and one-byte
  FIFO delivery.

**Public Node form correspondence.** The form-state check assumes
resolution, and the reviewed React form fixtures use Browser or Edge
bindings. The audited data-only Node check begins with an already
selected callable. A concrete claim under Q18 still needs a valid
React-produced pre-hydration form with the selected application action
supplied through a Q18-compatible fixture, and observation of the
invocation and destination render. The result replay alone does not
supply that bridge. The listed checks establish finite bounds and give
no Q60 cutoff or Round 3 Q62 credit.


## R-108

Plan 9 round 3, Q67–Q69. FINITE OBSERVATION, HINT, REJECTING ITERATOR
AND SCALAR-RETURN CHECKS. Credit only the configured TLA+ properties
on the exact profiles below. A configuration without an `.alt` suffix
is the primary configuration. Each row links to the complete profile,
including its constants and configured properties.

| Configurations | Checked scope | Distinct states |
| --- | --- | ---: |
| [FlightObservationService](../../tree/l4/flight-wire/FlightObservationService.cfg) and [alt](../../tree/l4/flight-wire/FlightObservationService.alt.cfg) | One cell and the same eight fixed registration sites. Primary uses a fulfilled model recipe, alternate uses rejection and text. `AtMostOnce`, `ExactlyOnce` and the other configured properties check notification, outcomes and the J2 continuation under the modeled service premises. | 1,040 and 1,034 |
| [FlightOrdinaryHints](../../tree/l4/flight-wire/FlightOrdinaryHints.cfg) and [alt](../../tree/l4/flight-wire/FlightOrdinaryHints.alt.cfg) | Four or three calls, three regular entries, one repeat and the recorded short-pressure or accepting profile. `RegisteredCert`, `NoIdUse`, `NoSlotWrite`, FIFO, closure and `Completes` check the projected hint and regular behavior. | 139 and 66 |
| [FlightOrdinaryHintsFlush](../../tree/l4/flight-wire/FlightOrdinaryHintsFlush.cfg) and [alt](../../tree/l4/flight-wire/FlightOrdinaryHintsFlush.alt.cfg) | Four or three calls with fixed hint/regular entries and byte sizes, an eight-byte view and zero prefix. `Refines`, `Completes` and configured invariants check the staged-flush abstraction. | 169 and 56 |
| [FlightRejectingXInduction](../../tree/l4/flight-wire/FlightRejectingXInduction.cfg) and [alt](../../tree/l4/flight-wire/FlightRejectingXInduction.alt.cfg) | Four items and demand limits 5/4 under pressure, or three items and demand limits 1/5 with acceptance. `ProducerFrame`, `ReceiptFrame`, `ClientFrame`, `Lifted` and `Settled` check those two controller profiles. | 13,971 and 457 |
| [FlightReturnSplitCertificate](../../tree/l4/flight-wire/FlightReturnSplitCertificate.cfg) and [FlightReturnSplitInduction](../../tree/l4/flight-wire/FlightReturnSplitInduction.cfg) | Four items with record sites 202/401 for certificate safety, listener law and `STerminates`. Three items with record sites 101/302 for the `SInd` and `SIndListenerLaw` step check. | 14,933 and 53,396 |
| [FlightReturnSplitRelation](../../tree/l4/flight-wire/FlightReturnSplitRelation.cfg) and [FlightReturnSplitDemand](../../tree/l4/flight-wire/FlightReturnSplitDemand.cfg) | Two items, record site 101, one hint call, demand 3, gap and prefix 0, and the fixed pressure tree profile. `SRel`, `RSRefines` and the configured RSM invariants check the reachable relation and demand projection. | 13,748 each |

Everystate 0.4.7 passed all 12 configurations and detected all 55
selected controls. LLP 0152 B14 additionally records the finite
`SFairSpec`, `SServiceSpec` and related standalone cases at demand 3
or 1 on that same tree profile. Credit for that standalone liveness
evidence is limited to the exact passing and failing cases listed
there. The broader induction and liveness claims in LLP 0152 B12–B14,
composition with arbitrary programs, and the optional renderer
read-syntax lifts remain open. This ruling establishes no Q60 cutoff
or Q62 pass.

## R-109

Plan 9 round 3, Q67–Q69. FINITE PUBLICATION, RE-SPLIT, RETURN AND
SURPLUS CHECKS. The checked bounds are the configurations linked
below, including their full constants, configured properties and
fairness assumptions. Each configuration was rerun on Everystate
0.4.7. State counts are distinct states. The two scalar split
configurations already ruled in R-108 were also rerun and reproduced
14,933 and 13,748 states.

| Configurations | Checked properties and profile | States |
| --- | --- | ---: |
| [Hint flush](../../tree/l4/flight-wire/FlightIteratorHintsFlush.cfg), [alternate](../../tree/l4/flight-wire/FlightIteratorHintsFlush.alt.cfg) | `Refines`, `Completes`, pair atomicity and the configured hint-erasure, FIFO and close checks. Four calls and five entries under pressure, or three calls and four entries with acceptance. | 795 / 145 |
| [Generator hint gap](../../tree/l4/flight-wire/manual-configs/FlightIteratorHintsFlush.gap.cfg) | The primary hint flush profile with two generator-gap calls. The same configured invariants, `Refines` and `Completes` are checked. | 795 |
| [Hint re-split](../../tree/l4/flight-wire/FlightHintResplit.cfg) | `ResplitPartition`, `ResplitSameLog`, `ResplitMinimal`, `RowsOnce`. Three regular rows, two empty length rows and two hints, with abstract two-byte row lengths. | 5,120 |
| [Scalar writer and terminal](../../tree/l4/flight-wire/FlightIteratorReturn.cfg) | `WriterWithDone` and `WriterBeforeDone`. Six regular entries and four hint calls with one repeat under pressure. | 982 |
| [One publication block](../../tree/l4/flight-wire/FlightPublicationBlock.cfg), [alternate](../../tree/l4/flight-wire/FlightPublicationBlock.alt.cfg) | `BlockWhole`, `InteriorPressure`, `BlockNoClose`, `OwnerAfterDefs`. Block at entries 4–6 in words with six or eight regular entries. | 682 / 2,255 |
| [Multiple publication blocks](../../tree/l4/flight-wire/FlightPublicationBlocks.cfg) | `YieldRefines` and the configured block and certificate invariants. Four items with record sites 202 and 401. | 4,248 |
| [Scalar return certificate](../../tree/l4/flight-wire/FlightReturnCertificate.cfg), [demand](../../tree/l4/flight-wire/FlightReturnDemand.cfg) | `RTerminates` and the return invariants for four items with record sites 202 and 401. `RetRefines` and the configured writer and close invariants for two items, record site 101 and three calls. | 2,445 / 4,241 |
| [Record return certificate](../../tree/l4/flight-wire/FlightRecordReturnCertificate.cfg), [text alternate](../../tree/l4/flight-wire/FlightRecordReturnCertificate.alt.cfg) | `QTerminates` and the return invariants. Four items with record sites 202 and 401, and either a two-definition record return or a one-definition text return. | 3,132 / 2,765 |
| [Record return demand](../../tree/l4/flight-wire/FlightRecordReturnDemand.cfg), [text alternate](../../tree/l4/flight-wire/FlightRecordReturnDemand.alt.cfg) | `QRefines` and the configured jobs, close and readiness invariants. Two items, one record site, three calls and one return definition. | 5,744 each |
| [Record split certificate](../../tree/l4/flight-wire/FlightRecordReturnSplitCertificate.cfg), [text alternate](../../tree/l4/flight-wire/FlightRecordReturnSplitCertificate.alt.cfg) | `STerminates`, `SListenerLaw` and the configured split invariants. Four items with record sites 202 and 401 and the same return kinds as the return certificates. | 17,688 / 16,202 |
| [Record split induction](../../tree/l4/flight-wire/FlightRecordReturnSplitInduction.cfg), [text alternate](../../tree/l4/flight-wire/FlightRecordReturnSplitInduction.alt.cfg) | One-step checks for `SInd` and `SIndListenerLaw` over the finite domains for three items with record sites 101 and 302 and one return definition. | 89,266 / 88,598 |
| [Record split relation](../../tree/l4/flight-wire/FlightRecordReturnSplitRelation.cfg) | `SRel` on reachable states for two items, record site 101, three calls and a single return definition. | 18,180 |
| [Surplus induction](../../tree/l4/flight-wire/FlightSurplusNextInduction.cfg), [text alternate](../../tree/l4/flight-wire/FlightSurplusNextInduction.alt.cfg) | One-step checks for `SurplusInd` and `SafetyLaws`, one record item and at most three calls, with record or text writer. | 88,646 each |

The LLP derivations explain the candidate extensions to other block
lengths, words, return profiles and demand programs. Those every-size
claims stay open. This ruling gives no Q60 cutoff, no new runtime or
callback correspondence and no Q62 pass.

## R-110

Plan 9 round 3, Q69. FINITE ENTRY TRANSPORT CHECKS. Credit
`Transport` and `TransportSteps` in
[FlightEntryTransportLive.cfg](../../tree/l4/flight-wire/FlightEntryTransportLive.cfg)
and its [alternate](../../tree/l4/flight-wire/FlightEntryTransportLive.alt.cfg).
The first profile admits four hint calls and five regular entries under
pressure. The alternate uses three calls, four entries, direct rows,
an accepting writable and a generator gap of two. Everystate 0.4.7
exhausted 795 and 145 distinct states respectively.

This ruling covers the transport predicates on those live model
profiles. The general layout instance, read-order transfer to other
profiles and source correspondence remain open. LLPs 0176, 0178 and
0179 preserve historical TLAPS evidence without extending this bound.
Q62 remains unmet.

## R-111

Plan 10, Q69. FINITE FABRIC PUBLICATION AND MOUNTING. Credit the
`DraftWellFormed`, `WholePublication`, `OfferedRevision`,
`OrderedMount` and `MountedSnapshot` in [FabricSurface.cfg](../../tree/l4/fabric/FabricSurface.cfg)
and its [alternate](../../tree/l4/fabric/FabricSurface.alt.cfg). Everystate
0.4.7 exhausted 9,126 distinct states with two child identities and
three revisions, and 87 states with one identity and two revisions.
The [fixed-word caller](../../tree/l4/fabric/FabricSurfaceCaller.cfg)
exhausted six states for one publication at zero explorer budget. The isolated
controls reject duplicate or partial publication, stale offers,
out-of-order mounts and stale mount observations.

The checked profiles assume one ordinary surface with ordered
transaction application and permit delayed offers and pre-pull
coalescing. The separate Fantom trace runner covers completed pinned mounts for two
ordered children, their reversal and an empty root. Coalesced or
out-of-order offers are model coverage. No cutoff covers larger or
nested trees, independent surfaces, revision-branch overrides or
observations between individual platform mutations.

## R-112

Plan 10, Q69. FINITE FABRIC IMPERATIVE PROPS. Credit `Ownership`,
`CandidateValues` and `PublishOrDiscard` in
[FabricProp.cfg](../../tree/l4/fabric/FabricProp.cfg) and its
[alternate](../../tree/l4/fabric/FabricProp.alt.cfg). Everystate 0.4.7
exhausted 437 and 48 distinct states. Both profiles use one retained
family, one projected scalar key and one candidate. The primary checks
four writes or preparations with two ordinary values plus reset. The
alternate checks two with one ordinary value plus reset. Controls
omit ownership, ignore reset, publish on discard and drop the holder
on a non-empty patch that omits the tracked key. The
[fixed-word caller](../../tree/l4/fabric/FabricPropCaller.cfg) exhausted
six states at zero explorer write budget.

The separate Fantom replay at the pin distinguishes an imperative write, a React commit
that omits the tracked key, and a React commit with an explicit reset.

Model correction from the review of `63a66d89`. The model had treated
an unrelated patch as empty raw props. At the pin, `UIManager::cloneNode`
skips the merge only for empty raw props. An unpublished clone with a
reset updates the holder, while the mounted value remains blue. The next
React commit with a non-empty raw patch for another key mounts the
holder's reset. The replay preserves these three observations and
rejects the old blue result.
The successful-write and scalar-merge projection has no recorded
cutoff for pending multi-key clones, detached targets, native commit
retries or concurrent changes to other families.

## R-113

Plan 10, Q69. FINITE FABRIC EVENT DELIVERY AND PRIORITY. Credit
`PriorityUpdate`, `GestureScope`, `DispatchOrder` and `DispatchWindow`
in [FabricEvents.cfg](../../tree/l4/fabric/FabricEvents.cfg) and
its [alternate](../../tree/l4/fabric/FabricEvents.alt.cfg).
Everystate 0.4.7 exhausted 10,633 states for the fixed mapping with all
six categories and 4,782 for the legacy mapping with start, end,
continuous and unspecified. Both check up to two accepted events, three
payload states, a target-presence choice and either no override or an
idle override. The [lane caller](../../tree/l4/fabric/FabricEventLaneCaller.cfg)
exhausted five states. It admits a fixed pair of discrete and idle
requests at zero explorer event budget with three deferred classes.

The separate Fantom replay at the pin covers two queued targeted events and the actual
ordinary React request lanes in both policies. Controls reject
reversal, invalid gesture retention, dispatch after cancellation, a
binding priority escaping the callback, and missed or blocked lane
admission. No cutoff is recorded for arbitrary event sequences,
composition with unique-event replacement, reentrant or throwing
callbacks, or multiple listeners and plugins.

## R-114

Plan 10, Q69. FINITE FABRIC UNIQUE EVENT QUEUE. Credit
`CoalesceAtNewestTarget` and `DrainDetachedBatch` in
[FabricEventQueue.cfg](../../tree/l4/fabric/FabricEventQueue.cfg) and
its [alternate](../../tree/l4/fabric/FabricEventQueue.alt.cfg).
Everystate 0.4.7 exhausted 2,561 and 75 distinct states. The primary
has at most three input events, two targets and two kinds. The
alternate has two inputs, one target and two kinds. Each input can
be ordinary or unique. The shape controls check a same-target kind
barrier, a replacement in a detached batch and a skipped replacement.
The [fixed-word caller](../../tree/l4/fabric/FabricEventQueueCaller.cfg)
exhausted eight states with four inputs at zero explorer budget.

The separate Fantom replay at the pin distinguishes replacement across another target
from three events for one target with two kinds. The same replay
validates the callback order, including the newer event moving into
the earlier queue position. The finite model also permits arrival
while a batch is draining. That interleaving is model evidence.
No cutoff is recorded for longer queues, overlapping beats,
retention of native targets or composition with all listener routes.

## R-115

Plan 10a, Q69. FINITE DOM LISTENER INSTALLATION. Everystate 0.4.7
exhausted 32 primary states, 8 alternate states and 4 fixed caller
states for LLP 0306. The primary includes three element containers
over two documents, one distinct direct target, two delegated and
two non-delegated event kinds and five installation operations. The
alternate uses two containers sharing a document, one kind in each
class and three operations. The fixed caller performs three explicit
installations at zero explorer budget. Six isolated mutants were rejected.

The pinned development and production and packaged release
development and production replay each accepted 21 observed
registrations across a root, a portal, a root in a second document
and the portal's direct scroll target. Adding a duplicate document
registration was rejected. This bound does not establish a cutoff
for all container types, listener options or event kinds.

## R-116

Plan 10a, Q69. FINITE DOM EXTRACTION PROFILE. For LLP 0307, Everystate
0.4.7 exhausted 321 primary states and 65 alternate states. The primary
checks two deliveries over five kinds, each with capture/bubble,
button 0/2 and boolean tracked-change and listener eligibility. The
alternate checks one delivery over click and input. Four isolated
mutants were rejected. This is a checked profile without a cutoff for
other plugins or for deriving eligibility from arbitrary input histories.

Pinned and release development and production each accepted seven
observed wrapper deliveries including right-click filtering, focus
normalization, direct scroll, changed and unchanged input and emulated
change. The reversed extraction control was rejected in all four modes.

## R-117

Plan 10a, Q69. FINITE DOM WRAPPER DISPATCH. Everystate 0.4.7
exhausted 127 primary, 54 alternate and 15 caller states for LLP
0308. The primary checks five fixture routes for one event, at
most four native wrappers and at most two handlers per wrapper.
The alternate uses the ordinary and portal routes. The caller
runs the portal route with an empty explorer alphabet and checks only caller progress. Six isolated
mutants were rejected.

Fifteen per-build dispatch traces in pinned and release development
and production identify handler order, synthetic identity,
currentTarget during and after each extraction and the original
target. Native and synthetic stops at the first handler are
replayed for each route. Reversing the portal trace is rejected.
The bound covers fixture routes with one handler per logical
instance per phase, and does not give a cutoff for arbitrary
trees, nested dispatch or multiple handlers on an instance.

## R-118

Plan 10a, Q69. FINITE DOM EVENT ADMISSION AND FLUSHING. Everystate
0.4.7 exhausted 12,609 primary, 535 alternate and five fixed caller
states for LLP 0309. The primary checks up to three admitted requests,
the alternate two, with the configured event kinds and ambient
priority choices. The caller checks two requests with zero explorer
budget and checks only caller availability of the next step. Four isolated mutants were rejected. The scheduler opportunities
are explicit inputs. The bound is for one symbolic root and does not
establish a cutoff for concurrent work across arbitrary roots.

Pinned dev and prod replay ordinary click, mousemove, image load and
controlled input callbacks with observed update lanes and commit
boundaries. Release dev and prod replay public commit boundaries.
The early continuous flush control is rejected in all four builds.
An initial load fixture on an input element did not dispatch: the pin
attaches that direct listener on image elements, and the fixture now
uses an image.

## R-119

Plan 10a, Q69. FINITE DOM HYDRATION EVENT HANDOFF. Everystate 0.4.7
exhausted 886 primary, 98 alternate and five fixed caller states
for LLP 0310. The primary checks up to three events in the mouse
and click profile for one committed Suspense target and one container.
The alternate checks two events and omits mousemove. The fixed
caller uses zero event budget and checks only caller availability. The handoff uses the Plan 8 host
finish action. Five isolated mutants were rejected.

Pinned and release development and production each replay four
cases: replacing the mouse slot, clearing it, a blocked click
without deferred delivery, and synchronous capture hydration with
original-event delivery. Substituting a stale mouse replay identity
is rejected. The scope includes successful retained boundaries. It
does not establish a cutoff for multiple blockers, portal replay,
other replay families or replaced server markup.

## R-120

Plan 11, coordinator coverage ruling. Class state and lifecycle parity,
PureComponent's shallow comparison and the base class's updater behavior
remain assigned to Plan 13 under Q21. ReactBaseClasses.js defines these
surfaces. LLP 0023 B1–B5 check the error-boundary seam. That seam does
not establish general class parity.

## R-121

Plan 11, coordinator coverage ruling under Q56. The ViewTransition
component and transition type admission, gesture transitions and the
Compiler memo-cache ABI remain assigned to Plan 14. At the pin the
ViewTransition token reaches the reconciler via ReactClient.js,
gesture admission starts in ReactStartTransition.js, and
ReactCompilerRuntime.js forwards memo-cache calls to the dispatcher.
The equivalent FB aliases retain the same disposition. The ordinary
transition contract does not establish gesture or view semantics.

## R-122

Plan 11, coordinator coverage ruling under Q56. Record unmodeled runtime
families for the Plan 14 expansion. The relevant source groups are
ReactChildren.js and jsx/ReactJSXElement.js for record construction and
traversal, ReactMemo.js and ReactHooks.js for memo and event hooks,
ReactCacheClient.js and ReactCacheServer.js for cache dispatch,
ReactLedgers.js and ReactTaint.js for server experiments, and
ReactClient.js with the reconciler/Flight dispatcher for special
component tokens, IDs and optimistic keys. The inventory names each
affected export and its source availability. Generic reconciliation
or Flight delivery is insufficient to claim these API contracts.
LLP 0025 explicitly excludes fragments. At the pin,
ReactChildFiber.js handles Fragment creation, reuse and top-level
unwrapping, and ReactFiberConfigDOM.js implements Fragment instances.
Plan 14 owns those paths.

## R-123

Plan 11, coordinator coverage ruling under Q56. Preserve the bounded
nodes listed for partly covered APIs and assign their missing behavior
to Plan 14. The inventory states each missing facet. ReactHooks.js
exposes more dispatcher paths than these nodes exercise, including
server snapshots and request-scoped use. The ref node starts at
attachment, after allocation and forwarding. The suspense node starts at suspension, after a lazy resource is
selected. The render/commit node checks insertion callback phase, with
the full insertion lifecycle open. The Flight capture modules check
selected one-bit-ledger cases and leave general aggregation open. These are correspondence boundaries, not observed failures.

## R-124

Plan 11, coordinator coverage ruling. Version and private internals
are recorded as build surface entries with no library behavioral
contract. Profiler, act, captureOwnerStack and useDebugValue behavior
remain in the Plan 14 API sweep under Q56. DevTools integration is
Plan 15 under Q57. The inventory distinguishes own-property presence
from development-only observable functionality. See ReactAct.js,
ReactOwnerStack.js, ReactHooks.js and ReactVersion.js.

## R-125

Plan 11, coordinator coverage ruling. The Flow exports of the literal
index are compile-time aliases and are erased from the checked
JavaScript entry points. Record them separately from runtime behavior.
Static type checking and Flow alias consistency remain for the
Plan 14 full surface audit under Q56.

## R-126

Plan 11, coordinator Q55 coverage ruling. The DOM event map references
LLPs 0306–0310 and R-115–R-119. The Fabric event map references LLPs
0304–0305 and R-113–R-114. These are the existing checked profiles.
Broader plugin families, root topologies, blockers, platform listeners
and native event policies outside those profiles remain for the
Plan 14 full surface audit. This map makes no new cutoff claim.

## R-127

Plan 12, Q69. RECONCILER, RENDERER AND FIZZ CONFIGURED PROFILES.
The [bound audit](plan-12-bound-audit.md) and
[property table](plan-12-bound-table.tsv) give the exact configurations
and [Everystate 0.4.7 search counts](plan-12-bound-evidence.ndjson).
Credit each listed operator for the positive profiles in its row, under
their configured assumptions. This includes fixed callers with zero
exploration budget and finite exploratory configurations. It gives no
cutoff across roots, events, schedules, tree sizes or host modes.

## R-128

Plan 12, Q69. FLIGHT CONFIGURED PROFILES. Credit each operator at its
exact passing profiles in the [property table](plan-12-bound-table.tsv).
The [search record](plan-12-bound-evidence.ndjson) records distinct
states for each exhausted profile. This evidence concerns the configured
messages, words, actions, fairness, value alphabets and dependent
assumptions. It establishes no wider Flight grammar, alternate
producer-to-client correspondence, or Q62 pass. The Plan 12
[ruling review](plan-12-ruling-review.md) keeps the temporary R-103–R-107
obstructions and distinguishes Row 70's unintegrated archive from
checks in the landed tree. R-108–R-110 retain their specific profiles.
The [bound audit](plan-12-bound-audit.md) gives the separate Q60 argument
for the injective-renaming predicate alone.

## R-129

Plan 12, Q69. CONCRETE TRACE PROFILES. Credit the trace-template
operators in the [property table](plan-12-bound-table.tsv) for the finite
words supplied by their [replay runners](plan-12-bound-audit.md#trace-profiles).
The template configuration fixes the model settings, and each runner
supplies the observed words or steps. Acceptance checks that those
observations admit a model path. A deliberately false end condition
can serve as a reachability oracle, so its expected violation in that
runner establishes a witness, not an invariant. Expected negative
controls and the existing strict report allowances retain their
respective verdicts. No cutoff is claimed for longer words, unseen host
schedules or other inputs.

## R-130

Plan 13, Q69. The class queue and updater run with a three-request
primary alphabet (merge, functional append and force) and a two-request
alternate (also object and functional replacement and a nullish result). Both cover
two eligibility classes, an optional callback on each request, and
discard or publication. Everystate exhausted 313,237 primary states,
24,685 alternate states and 11 fixed-caller states. The fixed caller
uses a zero explorer budget and checks the intermediate synchronous
result before rebase. Eleven isolated model mutants were rejected.

Pinned and release class traces check the merge, functional append,
nullish result, internal replacement, force and interruption programs
with mutation and persistence hosts in development and production.
The callback replay rejects a duplicated callback history. The pinned
one-updater recursive submission fixture joins a same-lane append to
the current scan and development reports the update-function warning.
An initial
fixture used the mock scheduler's paint boundary and allowed both
commits to drain in one observation. The harness now drains synchronous
work separately from the scheduled deferred task. This was a fixture
boundary error. The exhaustive profiles use stable props, one visible
instance and simple field payloads. They give no cutoff for longer
histories, hidden callbacks or changing props across a pending rebase.

## R-131

Plan 13, Q69. FINITE CLASS PREPARATION, LIFECYCLE AND FOLLOW-UP.
The main lifecycle profile admits three attempts and the alternate
two. The configs fix the command alphabet and cover one class
lifetime, including mount, update and removal. Everystate exhausted
276 primary, 66 alternate and 13 zero-budget caller states. Nine
isolated mutants were rejected. Six lifecycle words replay on each
of the eight build, mode and host variants. The snapshot control
changes the observed snapshot and fails replay.

The initial model emitted a host publication event even for a
vetoed update whose callback ran without a host mutation. The
pinned report shows just the callback on that step, with the
updated instance state and previous host value. The model now
distinguishes logical instance publication from the host event.
The finite lifecycle check uses one admitted payload per attempt
and models a single guarded render- or callback-created request.
StrictMode replay, hidden callback deferral, and lifecycle errors
are outside these profiles. LLP 0023 retains the error-boundary seam.

## R-132

Plan 13, Q69. FINITE PURE COMPARISON. The primary checks eight
enumerable-property pairs over two comparisons; the alternate
checks four pairs over one comparison. Everystate exhausted 17
primary, five alternate and three zero-budget caller states. Four
isolated mutants were rejected. The runtime fixtures replay eight
props comparisons and eight state comparisons on every build,
mode and host variant. Treating a distinct object copy as a match
fails replay. The checked object pairs use symbolic Object.is
identity classes, including signed zero and NaN. Object enumeration
and arbitrary JS object shapes have no checked cutoff here.

## R-133

Plan 13, Q69. FINITE JOINED QUEUE AND RECONCILER PUBLICATION.
Everystate exhausted 739 primary, 97 alternate and 13 zero-budget
caller states. The primary admits two requests of either priority,
the alternate one request with a different payload alphabet. The
caller supplies an explicit deferred/synchronous word and one
discard. All eight isolated controls were rejected. The queue
runner replays the same six projected class histories against both
the queue and joined contracts in all eight variants.

During development the composition allowed a recursive submission
after its host ticket sealed. Everystate reported RepreparedFrame
on a two-request counterexample. The submission now requires the
render window before sealing. The isolated reintroduced late-write
mutant reproduces the failure. The profiles check one class lifetime,
one logical root, and the publication and layout projections used
here. They supply no cutoff for larger trees or arbitrary interleavings.

## R-134

Plan 14a, Q69. CHILDREN TRAVERSAL AND IDENTITY MAP. Everystate
exhausted 9 primary, 3 alternate and 3 zero-budget caller states.
The primary allows two observations over four fixed inputs, and the
alternate one observation over two of those inputs. The caller
supplies the nested and wrapped input in sequence. Six isolated mutants
were rejected. Four observations each replay at the pin and on
React 19.3.1 in development and production. The replay also rejects
a dropped nested path segment. This ruling credits the recorded
identity-map profiles. Arbitrary child trees, callback-supplied
replacements, lazy and iterable resolution, and string key escaping
are outside these profiles.

## R-135

Plan 14a, Q69. FRAGMENT NORMALIZATION. Everystate exhausted 11 primary,
4 alternate and 3 zero-budget caller states. The primary allows two
observations over five fixed pairs, and the alternate one observation
over three pairs. The caller supplies the transparent and nested
profiles. Five isolated mutants were rejected. Four unrefed pairs
replay at the pin and on React 19.3.1 in development and production.
The replay rejects the opposite continuity observation for each pair.
The model checks one layer of top-level normalization and feeds one
outer sibling to the existing reconciliation contract. The refed case
covers the normalization guard in the model. DOM Fragment instance
behavior and larger group topologies need separate evidence.

## R-136

Plan 14a, Q69. MEMO DECISIONS. The primary allows two comparisons
over seven fixed profiles, the alternate one comparison over four,
and the fixed caller provides two profiles with zero explorer budget.
Everystate exhausted 15, 5 and 3 distinct states. Seven isolated
mutants were rejected. The seven hook-pair and component decisions
replay at the pin and on React 19.3.1 in both modes. Each inverted
decision is rejected. The dependency lists have equal arity whenever
both are present. These ordinary render pairs do not establish
StrictMode call counts, hot reload behavior, concurrency across
pending attempts, or custom comparator side effects.

## R-137

Plan 14a, Q69. EFFECT EVENT PUBLICATION. Everystate exhausted
319 primary, 142 alternate and 9 zero-budget caller states. The primary
allows three preparations over two implementation values, and the
alternate two preparations over a second pair. The explicit caller
supplies a canceled attempt and a published one. Six isolated mutants
were rejected. A pending transition, render-time rejection, insertion
call and post-commit call replay in all eight pin/release, mode and
host variants. The replay rejects premature installation. This profile
covers one mounted hook. Multiple hooks and Activity topology require
a larger model. Two fixture issues were corrected during verification.
A scheduler yield could drain the update before the observation, so
the fixture now holds a descendant on a controlled promise. Production
throws minified error 440 where development provides the full message,
and the replay normalizes both to the same rejection.

## R-138

Plan 14a, Q56/Q72. LEGACY DOM ROOT ENTRY POINTS. The pinned
`react-dom` and `react-dom/client` entries and published React DOM
19.3.1 lack `render`, `hydrate`, `unmountComponentAtNode` and
`findDOMNode` in both development and production. At the pin
`packages/react-dom/src/client/ReactDOMRootFB.js:172–194`
retains the FB `render` and `unmountComponentAtNode` names as
throwing stubs. Its `findDOMNode` is still an FB lookup utility.
The source flag `enableLegacyFBSupport` is event compatibility
and does not restore the old root API. At the pin the persisted
reconciler root tag is always `ConcurrentRoot` in
`ReactFiberRoot.js:59`. Passing the exported legacy tag 0 to
the pinned reconciler factory's `createContainer` returned tag 1
in both modes. Concurrent scheduling is covered by LLP 0013 and
DOM publication by LLP 0073. There is no enabled legacy DOM
root lifecycle at this pin to model. Earlier React releases
with a working legacy root fall outside the pinned scope.

## R-139

Plan 14a, Q56/Q72. RENDERER EXPORT CORRESPONDENCE. The four
[export tables](renderer-api-coverage.md) make claims only for the
specified contract projections. Build markers, factory interop
markers and private internals carry no library contract. Client and
SSR entry modules reject the react-server condition at the pin.
The source and NPM wrapper names agree for each Node, browser,
edge and Bun server entry. The installed pin fixture builds the
modern Node SSR bundle. Other transports, legacy serialization
and the public SSR option surface are outside Fizz's checked stream
and hydration profiles.

DOM resource ownership does not specify each resource hint's
normalization, deduplication, or environment dispatch. Existing event
and host models cover portal routing, hydration and priorities at their
recorded bounds. The public root/container validators, portal record
construction, DOM wrapper error behavior, and imperative reset and
status APIs have additional unchecked inputs. See
`ReactDOMFloat.js`, `ReactDOMFlushSync.js`, `ReactDOMRoot.js`,
`ReactDOMFormActions.js` and `ReactDOMClientFB.js`.

The returned reconciler interface is host-config dependent.
LLPs 0013, 0040, 0060, 0073 and 0076 capture the stated
schedule, publication and hydration projections. Explicitly
open are host lookup and selector semantics, build/debug hooks,
error logger callbacks, host transition admission beyond the action
contract, and the root factory and scheduling wrapper details
listed in the table. Inspect `ReactFiberReconciler.js`,
`ReactTestSelectors.js` and `ReactFiberErrorLogger.js` at the pin.
No new cutoff or positive correspondence is claimed for those gaps.

## R-140

Plan 14a, Q69. USEID HYDRATION. Everystate exhausted 37 primary,
5 alternate and 2 zero-budget caller states. Explore up to two
distinct path/occurrence pairs per observation, drawn from three
pairs and two prefixes in the primary, or two pairs and one prefix
in the alternate. The caller independently provides one prefix and
one path with two hook occurrences. Six mutants were rejected.
Two profiles replay Fizz Node output into DOM hydration and a fresh
client root at the pin and React 19.3.1 in both modes. The initial
runtime projection held the update's mutable layout log by reference.
Later client layout callbacks then appeared in the update log.
The harness now snapshots the update before mounting the client root.
The checked equality families do not give a cutoff for IDs in
differing trees, the full path encoding, or other dispatchers.

## R-141

Plan 14a, Q69. NESTED AWAITED ACT. Everystate exhausted 54 primary,
45 alternate and 13 zero-budget caller states. The scenario budgets
are three jobs at depth two, then two jobs at depth three. The fixed
caller opens two scopes, waits for the outer result and appends work
during the drain. Five mutants were rejected. In both host modes the
development pin and release produce no observed effects before the
outer resolves, followed by effects 1, 2, 3. Production omits the
entry. The earlier caller deadlocked because the depth check was
parsed as a separate guard on exit rather than part of the drain
decision. Parenthesizing the drain condition restores nested exit.
This profile leaves overlapping scopes, rejection, diagnostic
timing and suspended continuations open.

## R-142

Plan 14a, Q69. PROFILER COMMIT. Everystate exhausted 49 primary,
13 alternate and 9 zero-budget caller states. The primary admits two
commits with profiling on or off and two bounded durations, the
alternate three profiled commits at another duration. The caller
supplies one mount and one update. Five isolated mutants were
rejected. Two commits replay in each pin/release, mode and host
variant. Development reports render, commit, passive work and
post-commit order. Ordinary production only observes the passive
work. The finite model does not establish timer attribution across
nested profilers, interrupted work, or nested-update phase labels.

## R-143

Plan 14a, Q69. COMPILER CACHE. Everystate exhausted 166 primary,
53 alternate and 8 zero-budget caller states. The primary permits
two attempts with two rows of width two and two input values under
the copy-on-write policy. The alternate uses three rows and one
input value under the source's shared-cache flag. Sharing starts only
after a mount commits, since the initial render has no published rows.
Seven mutants were rejected. The observable copy-on-write word replays in all eight
pin/release, mode and host variants through the actual
`react/compiler-runtime` dispatcher. It checks that replacing a
suspended attempt starts from committed rows. The shared flag is
source/model evidence only. The ABI assumes a constant size per
call position and compiler-provided paired writes. Dynamic sizes
and hot reload are outside these profiles.

## R-144

Plan 14a, Q69. VIEW TRANSITION CAPTURE AND GESTURE ENTRY. Everystate
exhausted 417 primary, 26 alternate and 10 zero-budget caller states.
The primary permits two commits, two types and two host contents with
gesture support. The alternate permits one commit with a different
host content and gesture support off. Six mutants were rejected.
A mock DOM host observes no capture on sync mount and two transitions
with old/new host content, type deduplication and enter/exit delivery
at the pin and release in both modes. A valid no-work gesture and
null rejection replay in both pinned modes. React 19.3.1 lacks the
gesture entry. A missing jsdom style adapter originally let the host
error path settle the update without the captured callbacks. The
fixture installs the window's computed-style implementation to
exercise the intended host path. The regular gesture-lane wait and
flush profile is still LLP 0013. Native/browser animation behavior,
nested capture, and gesture timelines with animation-driven commits
are outside these bounds.

## R-145

Plan 14a, Q69. DOM FRAGMENT LISTENERS. Everystate exhausted 224
primary, 28 alternate and 14 zero-budget caller states. The primary
admits six operations over two children and normal and once
options. The alternate admits four operations over another child
and once registration. Five mutants were rejected. The retained
Fragment ref and native listener word replay on the DOM pin and
release in both modes. The caller checks that a detached node does
not deliver and once removes the listener before a sibling dispatch.
Other Fragment instance operations have no checked bound in this slice.

## R-146

Plan 14a, Q69. CHILDREN MAPPED KEY PATHS. Everystate exhausted
9 primary, 3 alternate and 3 zero-budget caller states. The
primary admits two observations over four mapper profiles and
the alternate one observation over two profiles. The caller
provides a changed-key case and the returned-array case. Four
mutants were rejected. All four shapes replay on the pinned and
published React exports in both modes. The scope is one source
occurrence per callback word and the simple fixture key alphabet.
The remaining iterable, lazy, thenable, and general escaping cases
carry no cutoff or correspondence claim in this ruling.

## R-147

Plan 14b, Q69. ELEMENT AND JSX RECORDS. Everystate exhausted 15
primary, 4 alternate and 3 zero-budget caller states. The primary
checks two draws over seven fixed shapes, and the alternate one draw
over three. The explicit caller covers the JSX spread key and the
explicit null clone ref. Nine mutants were rejected. The pin and
React 19.3.1 pass eight development observations and seven production
observations per build, including the public `jsx`, `jsxs` and, in
development, `jsxDEV` entries. The replay projects only ordinary
key and ref inputs and a single host element. Arbitrary prop descriptors,
special keys, multiple children, invalid element diagnostics and the
server JSX dispatcher have no checked bound here.

## R-148

Plan 14b coordinator. Uncovered static-tool and compatibility surfaces
under Q56. The compiler workspace package manifests separate the plugin,
diagnostics adapter, runtime compatibility package, healthcheck CLI,
editor integration, tool server, and fixture and development utilities.
The React hook lint package has a separate Rollup entry. The compiler
fixtures exercise the transform, including skipped memo cache work.
LLP 0322 and R-143 exercise cache calls issued against the React runtime.
They provide no oracle for transformed program equivalence, diagnostic
output, or the compatibility runtime's pre-native helper behavior.
The package coverage rows record the exact affected entries.

## R-149

Plan 14b coordinator. Uncovered test and inspection helpers under Q56.
The pinned `JestReact.js` checks pending scheduler yields before matching
the renderer's visible result. `ReactSuspenseTestUtils.js` swaps a dispatcher
and retries on a thenable. The noop and test renderer implementation files
also expose standalone inspection and driver operations. LLPs 0071 and
0072 check host protocols and LLP 0320 checks its configured act scopes.
These do not exercise the helper error, lookup, projection, serialization
or mocked event behavior in the package coverage rows.

## R-150

Plan 14b coordinator. Uncovered alternate hosts and platform adapters
under Q56. The pinned ART host config issues vector drawing operations
covered by its own tests. The markup server links Flight decode to Fizz
and has explicit HTML-only rejection paths. The Facebook DOM server
provides its own stream pull and finish interface. The native and
postTask Scheduler entry points delegate to different host schedulers.
The shared helpers and environment adapters have consumer-side evidence
only. The package map records the admitted common projections and the
uncovered platform-specific behavior. React Native Paper remains excluded
under Q17 and bundler resolution remains excluded under Q18/Q73.

## R-151

Plan 14b coordinator. Uncovered element inspection, refresh and resource
cache behavior under Q56. At the pin, `ReactIs.js` branches separately
on an outer element or portal brand, a reserved symbol type, and wrapper
type markers. The package tests cover these branches. LLP 0326 checks the
public React brand projection over its fixture records. `ReactFreshRuntime.js`
compares family and hook signatures before updating or remounting a type,
with integration cases in `ReactFreshIntegration-test.js`.
`ReactCacheOld.js` uses a package-wide LRU with resource read and preload,
with eviction tests in `ReactCacheOld-test.internal.js`. These are uncovered
runtime surfaces and receive no credit through the element, reconciliation,
Suspense or server cache profiles.

## R-152

Plan 14b coordinator. Uncovered selector and compatibility shim behavior
under Q56. At the pin, `useSubscription.js` calls the shim with the provided
subscription pair. The fallback client uses its own effect checks and the
fallback server reads a snapshot directly. The selector package tracks the
last input and selection inside the memoized getter closure. It may retain
selection identity across a changed input and the first call after a
selector change. The native, shared and server tests exercise distinct
branches. LLPs 0019 and 0043 check the core hook and its render composition.
The fallback and selector branches remain uncovered.

## R-153

Plan 14b coordinator. Final Q69 disposition of the finite profiles in
R-103–R-107. The [Flight recheck](plan-14b-flight-review.md) names each
landed profile, its premise and the separate correspondence left for end
review. No claimed cutoff extends those profiles. R-104 Row 70 stays open
under R-100. The pinned public Node reader can transfer a buffer that
still has retained views, and no admitted check establishes the exclusive
storage premise and both actual default drains. Archive evidence earns
no landed Row 70 credit. Existing enrolled failures retain their rulings.

## R-154

Plan 14b coordinator. Residual core runtime coverage at the pin under
Q56. The [API table](react-api-coverage.md) distinguishes the checked
projections from the uncovered facets. `ReactCacheClient.js` and
`ReactCacheServer.js` select different dispatch behavior. The request
cache in `ReactCacheImpl.js` follows argument identities and stores
returned values or exceptions. `ReactLedgers.js` implements the distinct
aggregate domains. `ReactTaint.js` and the taint registry track references
or unique values outside the checked Flight grammar. The development
debug path uses `ReactOwnerStack.js` and the hook dispatcher. The ref and
lazy wrapper files own allocation, invocation and loader status beyond
the attachment and suspension contracts. The corresponding reconciler
Scope, SuspenseList, LegacyHidden, cache and transition-tracing paths use
forks and lifecycle state outside the configured tree. Their uncovered
facets receive no additional model credit. Code using debug labels for
inspection stays under Q57.

## R-155

Plan 14b coordinator, model and inventory corrections. The initial
element model accepted the scalar projection of the static JSX call.
The replay now supplies the original element brand and observes the
array shape in TLA. Development and production on the pin and release
return the configured singleton array. The model rejects flipping its
shape and the flattening mutant violates `Construction`. Numeric key
coercion and the enumerable key check are also inside that property.
R-147 records the corrected profile. The package inventory now accounts
for all 93 Rollup declarations and their 87 distinct names, including four
browser Flight entries whose values start on the next line. The shim and nested npm wrappers
are in the pinned source snapshot. The package map cites the renderer
dispositions directly as R-138/R-139, with the checked transition and
Fragment profiles cited separately.

## R-156

Plan 14c coordinator. Q64, Q65, R-093 and R-096 remain enrolled
for the same production main observations at the refreshed React SHA
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`.
The public Node Flight replays in `scripts/flight/pin-refresh.mjs`
retain the third-call disagreement for Q64, second-call disagreement
for Q65, and all five Blob/FormData positions for R-096. The R-096
delivery uses the same 243-byte digest previously sealed and checks the
surviving bytes and FormData order. The Q64 and Q65 observations also
replay on React 19.3.1 production, as does R-096.
The R-093 collector checks both orders for both collection kinds and
three cuts per order. It returns the same split/preserved observations
at the refreshed pin. The existing production main allowances remain
exact and keep their original governing decisions.

## R-157

Plan 14c coordinator. REACT-BUG in React 19.3.1, corrected on refreshed
main. Encoding a nested string of 1,024 ASCII units followed by
`U+D800` through a raw text row changes the last unit to `U+FFFD`.
Public Node Flight reproduces this in development and production.
At `bd1b10d8245d`, the `isWellFormedString` guard routes the same
authored string through the escaped JSON payload, preserving
`U+D800`. The short lone-surrogate and long ASCII and paired-surrogate
controls agree with their expected routes on both builds. The release
difference is asserted explicitly in `scripts/flight/pin-refresh.mjs`.

LLP 0327 checks one nested string over the four authored profiles
through two observations, the two long-text alternate cases through
one observation, and a zero-budget caller. Everystate exhaustion
reaches 9, 3, and 2 distinct states respectively. The three faults
check the lossy route, the valid text route, and caller availability.
Arbitrary string lengths, arbitrary malformed inputs, and debug-side
emission are outside this finite checked bound.

## R-158

Plan 14c coordinator. REACT-BUG in React 19.3.1, corrected on refreshed
main. A render that applies only identity updates, and changes no state,
now removes those updates from the current base queue before the render
can be discarded. React 19.3.1 keeps the identity. After the interrupted
render, the same final value is published once more. On the refreshed pin
the extra publication is absent. The generated queue comparison records
382 such runs in each release mode and host configuration. Each release
publication list is the pinned main list plus one trailing copy of its
last value. The refreshed main traces match the updated queue model, with
zero generated mismatches. The refreshed exhaustion in the Plan 14c
ledger replaces the Plan 12 counts for these three configurations:
`UpdateQueue.cfg` and `UpdateQueueRefinement.cfg` reach 6,995,688
generated states and 2,282,298 distinct states, and
`UpdateQueueThreeClass.cfg` reaches 4,855,016 generated states and
943,180 distinct states. The identity no-op stays finished: it is not
queued again. A commit records a render-phase adjustment in the request
history only when that base queue is empty and every earlier request is
already acknowledged or included. When retiring that identity leaves the
queue empty, the screen can still show a render-phase adjustment that
is absent from the submission history. The history folds to the base,
and folding those adjustments after the history produces the screen.
The call bound remains four.

## R-159

Plan 15, Q69. The DevTools hook primary profile permits two renderer
IDs, two payload tokens and four receives. Everystate exhausted 547
distinct states. The alternate permits one renderer, three tokens and
three receives and exhausted 123. The zero-budget caller checks the
enabled registration and mount through three states. The four model
controls reject clearing the unsupported flag, retaining an unmounted
root, dispatching before membership updates, and requiring exploration
budget of a caller. The replay invariant additionally checks the full
16-notification word in each configured mode and host. Two word controls
reject a missing dispatch and a disabled registration. These profiles
provide finite credit for LLP 0328. They establish no cutoff over
renderer counts, root counts or callback histories.

## R-160

Plan 15, MODEL-ERROR in the initial replay expectation. The single-host
child at root a mounted with a commit alone. Removing it produced
unmount, commit and post-commit in both pinned modes and host
configurations, even without a user passive effect. The same sequence
occurred at root c with an attached backend. The reconciler includes
ChildDeletion in PassiveMask (ReactFiberFlags.js:122), and calls
onPostCommitRootDevTools at the end of the passive flush
(ReactFiberWorkLoop.js:4874). Both roots retain the corrected replay
expectation. The hook transition still accepts the callback schedule as
input.

## R-161

Plan 16, MODEL-ERROR in the first caller embedding. An integer selector
result sent directly to `ExternalStoreContract!Request` reaches the
comparison to its string `Unreadable` sentinel. Everystate 0.4.7 rejected
the first notification with “Attempted to check equality of integer 0
with non-integer”. Map the two numeric values to `off` and `on` at the
contract boundary. The mapping preserves equality and avoids the reserved
sentinel. At the pin, numeric selectors work in both build and host modes.
Writing settings 1 after 0 changes only the first selected field. The
published pair is [1, 0], so the identical-value predicate of the L1
same-snapshot composition cannot describe two different selectors.
LLP 0329 uses the leaf read and notification relations and checks their
result against the library's own two-field projection. The wrapped
selector package remains outside this profile under R-152.

## R-162

Plan 16, MODEL-ERROR in the first cache-router pending invariant. After
the first route is visible, record navigation to another route before
any React work publishes. The initial invariant mistook the current
request and the last published frame for a single new observation and
demanded a pending indicator immediately. At the pin in both build and
host modes, the visible frame stays on the initial page with pending
false before the first drain. It shows pending true at the subsequent
waiting publication. LLP 0330 and the TLA predicate now attach the
pending requirement to a waiting publication. The pre-drain peek stays
in the replay. The weakened-pending contract control fails the corrected
property.

## R-163

Plan 16, Q69. Everystate 0.4.7 exhausted 110 and 24 distinct states for
the selector store, and 465 and 27 for the cache router. The first
store profile uses four settings values and five actions. The alternate
uses three values and three actions. The router profiles use three
routes and eight actions, and two routes and five actions. The
zero-exploration callers exhaust three and six distinct states. Their
fixed operations must be enabled. Eleven model or public-contract faults
fail their named properties, including changing retained data in an
incomplete router publication. The pinned replay credits four 17-event
selector words and eight 18-event router words and rejects the four
altered traces. The alternate and zero-budget checks exercise changes
to the finite profile. They do not establish a cutoff for arbitrary
sequences, reader counts or route counts.


## R-164

Plan 16, MODEL-ERROR in the initial router environment. The standalone
candidate could navigate to route 2 before publishing any page, receive
that result, and reveal route 2 as its first frame. In the pinned replay
the app first reveals cached route 1 and exposes navigation during
layout. The model now admits navigation after that first content
publication. The negative word navigates to route 2, settles it and
reveals route 2 as the first frame. It is rejected with the guard and
accepted by a scratch mutant removing only that guard.

## R-165

Plan 16, MODEL-ERROR in the initial selector matcher. After writing
settings 1, a forged repeat of the initial [0, 0] host frame could be
classified as stutter, even if the legitimate [1, 0] frame followed.
The committed pinned replay observes [1, 0] at that publication.
Every captured frame now applies the same read guard when a request is
owed. An identical frame without an owed request must still match the
selected pair. The altered word inserts the stale frame between the
same pinned write and publication and is rejected by ReplaySelectors.

## Phil’s Q4 review sign-off, 13 Dec 2026

- [R-039](#r-039) remains REACT-BUG. Phil confirmed the classification.
- [R-158](#r-158) remains REACT-BUG. Phil signed off the React 19.3.1
  publication difference as previously a bug and unintended. The exact
  release allowance still applies.
- [Row 70 under R-104](#r-104) is accepted for end review under Q70.
  Phil accepted it as a reasonable boundary and an assumption of data
  ownership in JavaScript state. The historical correspondence evidence
  retains its recorded scope.

See the [end-review evidence digest](plan-17-rulings-digest.md#end-review-evidence)
for the cross-checks and broader-check follow-up.

## Pairing review rulings

These P1–P11 dispositions assess the pairing reports and their LLP
proof limits at repo commit `361399f5e431bc7790d75fc1aec8342e40932244`
and the current [React pin](../../react.sha). Historical checks retain
their recorded React revisions and profiles. The [LLP index](../../README.md#llp-index)
locates numbered documents. The [bound table](plan-12-bound-table.tsv)
and [R-127–R-129](#r-127) identify configured properties, fixtures
and exact checked bounds.

- **Existing ruling** applies a decision within its existing scope.
- **Open limit** records a missing proof or observation at the named
  boundary. The associated model or replay retains its finite credit.
- **Mismatch** records an evidenced disagreement, its Q4 classification
  and any correction.
- **Deferred change** gives an acceptance or scope proposal and the
  evidence needed for a separate decision.

Check library state safety against caller premises, action enablement
and publication at the stated bounds. For React bug detection, compare
pinned observations with the contract and classify disagreements under
[Q4](../../llp/0003-sources-and-rulings.explainer.md#q4). Edge cases retain their exact build, host, program
and witness conditions. Rewrite equivalence needs matching admitted
inputs, mapped observations and service in both implementations. Library
verification needs a stepwise correspondence for its calls and state
and a justified bound or explicit checked-bound ruling under Q60 and Q69.

Rows group related cases with the same disposition. Inherited obligations
retain their earlier disposition. A source-only argument, an injected
negative control and a pinned React observation carry distinct evidence.

- [P1 core and host contracts](#p1--core-and-host-contracts)
- [P2–P4 Flight wire, transport, producers and service](#p2p4--flight-wire-transport-producers-and-service)
- [P5–P6 return, rendering, framing, streams and replies](#p5p6--return-rendering-framing-streams-and-replies)
- [P7 host platforms, React APIs and library contracts](#p7--host-platforms-react-apis-and-library-contracts)
- [P8–P10 Flight capture, streams and mixed roots](#p8p10--flight-capture-streams-and-mixed-roots)
- [P11 final-tree lift](#p11--final-tree-lift-s38)

### P1 · Core and host contracts

Pinned source, upstream test locations and historical documentation are indexed in the [source index](../../conformance/source-index.md), [test index](../../conformance/test-index.md) and [docs index](../../conformance/docs-index.md).

#### S01 · Foundations

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.01 · LLP 0000 B3, importable contracts | Existing ruling | [`llp/0000-boundaries.explainer.md`](../../llp/0000-boundaries.explainer.md), [`llp/0005-composition-contracts.explainer.md`](../../llp/0005-composition-contracts.explainer.md) B1–B2, [Decisions](../../llp/0003-sources-and-rulings.explainer.md#decisions) Q48/Q69. [`tree/l5/library-contracts/SelectorStore.tla`](../../tree/l5/library-contracts/SelectorStore.tla) and the library contracts listed by LLPs 0329/0330 show the independent consumer pattern. Each consumer owns its inputs, state and scheduling premises. |
| P1.02 · LLPs 0001/0003/0004, grading and provenance | Existing ruling | [`scripts/check-suite.mjs`](../../scripts/check-suite.mjs), [`kit/report.mjs`](../../kit/report.mjs), [`kit/changed.mjs`](../../kit/changed.mjs), [`conformance/allowed.json`](../../conformance/allowed.json), [`docs/support/rulings.md`](../../docs/support/rulings.md) R-156/R-158. The P1 integrated strict gate (`pnpm check gate --mode both --host both`) ran on the tree at `8ea491de9c5a29fe1048d12b95fd3ca589eed553` and recorded 10,629 rows (8,492 PASS, 2,120 SKIP, 17 FAIL), with zero unexpected failures, unused allowances or report drift. The S01 child's initial Noop parser misses were an artifact-copy dependency failure, resolved in its rerun. Per-change evidence covers the selected affected leaves. A release root-gesture capability skip consumes no allowance. |
| P1.03 · LLP 0002, guarded evidence and Q69 | Existing ruling | [`llp/0002-using-llp-in-react-tla.guide.md`](../../llp/0002-using-llp-in-react-tla.guide.md), [`docs/support/plan-12-bound-audit.md`](../../docs/support/plan-12-bound-audit.md), [`docs/support/plan-12-bound-table.tsv`](../../docs/support/plan-12-bound-table.tsv) and R-127/R-129 provide exact-profile evidence. Pairing and reference validation check structure. A consumer needing reachability must exercise the antecedent, and one needing a cutoff must justify the lift. |
| P1.04 · LLP 0005 B3, queue prefix and acknowledged IDs | Existing ruling | [`tree/l0/update-queue/QueueClassRefinement.tla`](../../tree/l0/update-queue/QueueClassRefinement.tla) `#ClassInclusionMatches` checks resulting IDs after enabled publication. The configured wrapper permits three IDs over sync/d1/d2 and uses full prefix and empty adjustments. Scratch baseline passed at 416 distinct states. The existing skip-selected-class mutant is caught. |
| P1.05 · LLP 0005 B3, queue publication enablement | Deferred change | Removing the already-acknowledged branch in [`tree/l0/update-queue/UpdateQueueContract.tla`](../../tree/l0/update-queue/UpdateQueueContract.tla) `#Publish` leaves the `acknowledged ⊆ chosen` guard intact. Submit d1, publish d1, then offer sync-only. The fault disables the last publication and `ClassInclusionMatches` still passes at 365 distinct states. Scratch `∀ included ∈ SUBSET Classes: ENABLED Publish(included)` passes the baseline and catches the fault at 10 distinct states. Preserve the existing postcondition and add a separate guard-specific obligation with the same fault if approved. This probe covers full boundaries and empty adjustments. Partial prefixes, nonempty adjustments, explicit no-op acknowledgements, and result values require their own premises/checks. S02 consumers cannot derive action availability from this invariant. |
| P1.06 · LLP 0005 B4, root selection | Existing ruling | [`tree/l0/lanes/LaneSelection.tla`](../../tree/l0/lanes/LaneSelection.tla), `LaneSelection.cfg` and `LaneSelection.alt.cfg` check requests and unentangled enabledness, including all eligible roots in the alternate. The caller supplies entanglement. The states reached under R-127 establish availability at those bounds. Selection progress needs fairness. |
| P1.07 · LLP 0005 B5, Scheduler dependency | Existing ruling | [`tree/l0/scheduler/ScheduleBoundary.tla`](../../tree/l0/scheduler/ScheduleBoundary.tla) and `ScheduleBoundary.cfg` check the sync gate, minimum expiration, yielding and retention on continuation for two ready tasks, immediate/normal and clock 0–3. The `Continue` step can return control even after expiration. The S03 package and root seams carry the extra ready/delayed, FIFO and host-flush obligations. |
| P1.08 · LLP 0005 B2/B5, two-way composition | Open limit | [`tree/l0/root-schedule/RootScheduleContract.tla`](../../tree/l0/root-schedule/RootScheduleContract.tla) abstracts queue and clock. [`tree/l0/scheduler/ScheduleBoundary.tla`](../../tree/l0/scheduler/ScheduleBoundary.tla) has no root Scheduler-window simulation. Compose with the specified direction of assumptions. Rewrite equivalence needs matching public actions in both directions, including idle and callback windows if callers observe them. |

#### S02 · Queues, lanes and concurrent updates

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.09 · LLP 0010 B2–B3/B6, queue publication API | Existing ruling | [`tree/l0/update-queue/UpdateQueueContract.tla`](../../tree/l0/update-queue/UpdateQueueContract.tla) lines 38–75 gives calculation inventory, exclusive prefix, acknowledgement coverage, adjustment order and retention. `UpdateQueueRefinement.tla` checks the hook projection. Pinned `packages/react-reconciler/src/ReactFiberHooks.js#updateReducerImpl` and `packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js:555` support ordered rebase. Q11 resolves priority upstream. Consumers choose a cut covering already acknowledged IDs, including finished no-ops. |
| P1.10 · LLP 0010 B5/B6, runtime identity publication | Existing ruling | Existing React release bug R-158, corrected at the refreshed pin. The generated word-position matrix records 382 one-extra-trailing-publication cases per release mode/host. See [`docs/support/plan-14c-pin-refresh.md`](../../docs/support/plan-14c-pin-refresh.md), [`docs/support/plan-14c-bound-evidence.ndjson`](../../docs/support/plan-14c-bound-evidence.ndjson), [`conformance/allowed.json`](../../conformance/allowed.json), [`llp/0010-update-queue.explainer.md`](../../llp/0010-update-queue.explainer.md). R-002 separately permits its exact render-phase adjustment ordering finding. Consumers comparing release publication counts must retain these exact qualifications. |
| P1.11 · LLP 0010, trace and refinement range | Open limit | [`tree/l0/update-queue/TraceUpdateQueue.tla`](../../tree/l0/update-queue/TraceUpdateQueue.tla) and [`tree/l0/update-queue/TraceUpdateQueue.trace.cfg`](../../tree/l0/update-queue/TraceUpdateQueue.trace.cfg) require a full-reaching witness. The generated N=5 budget and script alphabet, fixture values, and two-/three-class configs constrain evidence. S02 child ran 12 profiles and 39 mutants, with the 382 release witnesses per variant. The child did not rerun the entire generated matrix. R-158 replaces named Plan 12 counts and proves no arbitrary queue/adjustment or reverse-availability cutoff. |
| P1.12 · LLP 0011 B3–B4, fresh work versus pinged work | Open limit | Modeled projection difference. In [`tree/l0/lanes/lanes.ts`](../../tree/l0/lanes/lanes.ts) an unsuspended or pinged symbolic lane competes in the same eligibility set. Pinned `packages/react-reconciler/src/ReactFiberLane.js:243` checks fresh non-idle work before pinged work. For higher pinged with lower fresh, priorities can differ; the one-ping fixture does not distinguish them. This is a known abstraction seam, without a new React-bug ruling. Keep Q33 suspended sync out of this leaf, and use a discriminating pinned word and separate refinement if a consumer needs the precise tie. |
| P1.13 · LLP 0011 B8–B9, transition-lane projection | Existing ruling | [`tree/l0/lanes/LanesRefinement.tla`](../../tree/l0/lanes/LanesRefinement.tla), [`tree/l0/lanes/LaneSelection.tla`](../../tree/l0/lanes/LaneSelection.tla) and [`tree/l0/lanes/checks.mjs`](../../tree/l0/lanes/checks.mjs). R-011/R-012 distinguish genuine stutter, counter wrap and pre-render evidence for entanglement from disappearing-lane inference. Main current-pin lane reports contain passing generated rows. Four claims and two modeled transitions support the projection. Consumers retain independent deferred work absent supplied entanglement. |
| P1.14 · LLP 0011, exact runtime lane reach | Open limit | [`llp/0011-lanes.explainer.md`](../../llp/0011-lanes.explainer.md) B2/B8 describes out-of-bound third simultaneous transition, supported in-bound stutters and ten-bit runtime wrap controls. The runtime walk samples reachable observations rather than proving all lanes/masks, deadline schedules or the converse of `LanesRefinement`. |
| P1.15 · LLP 0041 B4–B7, fixed-input resume comparison | Existing ruling | [`tree/l1/concurrent-updates/ConcurrentUpdates.tla`](../../tree/l1/concurrent-updates/ConcurrentUpdates.tla) `#ResumeEquivalent`, `ConcurrentUpdatesContract.tla#Publication`, and `TraceUpdates.tla#NeverAccepted` in the same directory. The ledger fold compares the same hook cut, included classes and earlier receipts, and the observed resumed/uninterrupted witness records `[1]`. The restart witness publishes `[3]`, then `[1,2,3]`. R-074 records historical windows and stamped current reports have the named fixtures independently. |
| P1.16 · LLP 0041, scheduling under rewrite | Open limit | [`tree/l1/concurrent-updates/ConcurrentUpdates.cfg`](../../tree/l1/concurrent-updates/ConcurrentUpdates.cfg) and its alternate check the bounded one-root chain and projected steps. A rewrite altering selections, receipt eligibility, hook cut or intermediate publish opportunities needs its own comparison; another forward simulation into the same contract leaves those choices open. |

#### S03 · Scheduler, root schedule and progress

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.17 · LLP 0012 B7, final Scheduler log | Deferred change | The P12 [`tree/l0/scheduler/TraceScheduler.tla`](../../tree/l0/scheduler/TraceScheduler.tla) `#LogPrefix` checks prefixes and enforces equality on intermediate fixture resets only. In scratch the final `schedule-during-callback` fixture without the second callback completed at 70 distinct states; child `73264ea46f6123486c738c46120b8edd1e30db6b` rejects it at `LogPrefix` and both pass the 72-state clean script. Preserve the checked name and deadlock check; consider adding final-cursor equality and the negative. The runtime [`tree/l0/scheduler/drive.mjs`](../../tree/l0/scheduler/drive.mjs) and generated `generated.mjs#LogsMatch` evidence already checks exact published-mock logs, including the final drain in generated words. |
| P1.18 · LLP 0013 B6, alphabet independent of replay | Deferred change | [`tree/l0/root-schedule/TraceRootSchedule.tla`](../../tree/l0/root-schedule/TraceRootSchedule.tla) `:253` uses `ok => …`; its cfg also checks `ScheduleTraceAccepted` and initializes `ok = TRUE`. Both versions catch the scratch unknown operation at stock-style initialization. A separate settled synthetic init with `ok = FALSE` and only `WellTyped` shows vacuity in base and rejection by child `6edddc5130595a2a6b99ff88546cac516b2c0b68`. Both pass the 135-state scripted run. Make `WellTyped` unconditional if intended as a standalone check. This adds no observed invalid acceptance in the shipped two-invariant profile. |
| P1.19 · LLP 0013 B6, generated input exclusions | Existing ruling | [`tree/l0/root-schedule/GeneratedScheduleInput.tla`](../../tree/l0/root-schedule/GeneratedScheduleInput.tla), [`kit/word-guards.mjs`](../../kit/word-guards.mjs), [`kit/word-guards.test.mjs`](../../kit/word-guards.test.mjs), [`kit/leaves.mjs`](../../kit/leaves.mjs) and [`tree/l0/root-schedule/root-schedule.test.mjs`](../../tree/l0/root-schedule/root-schedule.test.mjs). The generated grammar independently checks disabled words and the four enabled words with the `transition/flush/continue` prefix described in LLP 0013. Alphabet typing, generator grammar and observed legality are distinct checks. The mixed two-root authored fixture flushes one sync root and schedules one concurrent root. |
| P1.20 · LLP 0012 B1–B8, library Scheduler versus package | Existing ruling | [`tree/l0/scheduler/SchedulerContractRefinement.tla`](../../tree/l0/scheduler/SchedulerContractRefinement.tla), `SchedulerLibrary.tla`, `SchedulerGeneratedCases.tla` and `generated.mjs`. Forward projection maps nulled tasks to free slots, plus independent caller delay and expired-start checks. R-021–R-023 retain exact existing controls. Pinned `packages/scheduler/src/forks/SchedulerMock.js:193` and `packages/scheduler/src/SchedulerMinHeap.js#compare` corroborate continuation/yield and tie by ID. The primary package model checks its two-task clock domain; generated mock logs check user-blocking work across 781 words, 451 valid and 330 independently excluded per shown row. |
| P1.21 · LLP 0012, hosts and timeout scaling | Open limit | The model tick priorities preserve same-start expiration order. Different start times need mock evidence at concrete timeouts; native/postTask host entry points and production host-time scheduling remain outside the mock comparison (R-150). Consumers invoking external timing or fairness need the host premises. |
| P1.22 · LLP 0013 B7–B8, gesture cutoff and callbacks | Existing ruling | Q50 and R-031–R-040/R-043 constrain [`tree/l0/root-schedule/RootScheduleContract.tla`](../../tree/l0/root-schedule/RootScheduleContract.tla) and `HostSchedule.tla`. Current pinned reports exercise the gesture-capable build and release rows account for no gesture export. Detailed stepped RR histories in LLP 0013 retain the f732f2ad70f3 stamp. `ReactFiberRootScheduler.js:229,483` at the current pin supplies the local walk and callback-identity context. A detached task and a tracked node are distinct, including when another task runs before the detached callback. |
| P1.23 · LLP 0013, projected root scheduling | Open limit | [`tree/l0/root-schedule/RootScheduleRefinement.tla`](../../tree/l0/root-schedule/RootScheduleRefinement.tla) and the separate `HostSchedule.tla` window checks do not supply reverse inclusion or arbitrary host words. One- and two-root fixtures, detached task witnesses, and bounded generated words preserve the stated event-window premises. Uses outside the current ordinary vs experimental cutoff domains would require a new decision. |
| P1.24 · LLP 0046, starvation liveness | Existing ruling | [`tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.cfg`](../../tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.cfg) and alternate, R-075, `TraceStarvation.tla`. Primary and alternate sample one Scheduler task, zero delay, respectively two/three offers and two/four age ticks. Finite receipt witnesses use the full-word `NeverAccepted` marker. Liveness relies on finite arrivals, weak service fairness, advancing expiry and continuously runnable/completable work. Idle has the additional yield-quiet premise. |
| P1.25 · LLP 0046, extended liveness schedules | Open limit | [`tree/l1/lanes-scheduler-work-loop/StarvationContract.tla`](../../tree/l1/lanes-scheduler-work-loop/StarvationContract.tla), the two configured profiles and R-075 leave indefinitely suspended work, permanent yield, unbounded traffic and arbitrary task delays outside the conclusion. Forty fixture witnesses from the child confirm sampled observations, not those liveness scenarios. |

#### S04 · Render, commit and reconciler

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.26 · LLP 0014 B7–B9, caller and attempt cap | Existing ruling | [`tree/l0/render-phase/RenderPhaseContract.tla`](../../tree/l0/render-phase/RenderPhaseContract.tla) specifies `Start`/`Restart` sizes/classes and Boolean yield. `RenderPhaseContractChecked.tla#AttemptBoundIsExact` checks existential attempt enablement below the cap and closure at it, including actual successor increment. `TraceRenderPhase.tla` checks flag and deadlock through a finite script. The pinned work-loop source has the separate sync/concurrent walk paths. |
| P1.27 · LLP 0014 B9, every caller choice | Open limit | [`tree/l0/render-phase/RenderPhaseContractChecked.tla`](../../tree/l0/render-phase/RenderPhaseContractChecked.tla) existential checks allow losing one choice while another remains enabled. A client that requires all class×size alternatives needs a per-input check. B8 replay sizes and attempt exclusions stay within their templates. |
| P1.28 · LLP 0015 B6–B7, commit availability and endpoint | Existing ruling | [`tree/l0/commit-phase/CommitPhaseContractChecked.tla`](../../tree/l0/commit-phase/CommitPhaseContractChecked.tla) `#CommitBoundRespected`, `CommitPhaseContractCaller.tla`, `TraceCommitPhase.tla`. Direct begin receives distinct ordered IDs and passive Boolean; the wrapper restricts new begins but allows owed settlement at the cap. The scripted check requires fairness, final cursor and exact observations. R-051 retains the mutation/passive boundary. |
| P1.29 · LLP 0015/0040, callback order and completion | Open limit | [`tree/l1/render-commit/RenderCommit.tla`](../../tree/l1/render-commit/RenderCommit.tla) `#RefinesPublicCycle` and its trace provide forward action and sampled publication/effect/paint evidence. Caller supplies callback identities, coverage and dirty decisions. Passive progress needs a drain/service premise. The full insertion lifecycle, view-transition animation and wider cross-root effect scheduling have no coverage here (R-123). |
| P1.30 · LLP 0040 B3/B4, atomicity during cleanup | Existing ruling | [`tree/l1/render-commit/RenderCommit.tla`](../../tree/l1/render-commit/RenderCommit.tla) `#AtomicAtPublication`, R-003/R-071–R-073. Observe whole settled publication and layout; mutation cleanup can see an intermediate raw view. A library claiming atomic reads must use the settled view or account for the mutation-window exception. |
| P1.31 · LLP 0060 B1/B4/B11, joint observations | Existing ruling | [`tree/l2/reconciler/ReconcilerContract.tla`](../../tree/l2/reconciler/ReconcilerContract.tla), `ReconcilerCaller.tla`, `Reconciler.tla`, `TraceReconciler.tla`. Fixed zero-budget caller uses five children and checks rejection of retired tokens. The sealed-ticket comparison uses the same prefix/class, prior visible tree and admitted context/current store. Runtime replay compares intermediate publications and callback groups through completion. Four fixtures per host and mode are stamped in the local reports. |
| P1.32 · LLP 0060 B8, idle antecedent | Open limit | [`tree/l2/reconciler/Reconciler.cfg`](../../tree/l2/reconciler/Reconciler.cfg) has sync/transition input samples; `Reconciler.alt.cfg` adds idle. Only alternate can produce an idle receipt obligation. The temporal premise also needs finitely many arrivals, eventual stable store/readiness and no continuing idle yield, with the stated service/expiry fairness. Do not use the primary as idle progress evidence. |
| P1.33 · LLP 0060 B1/B3/B6, reusable root guarantees | Open limit | [`tree/l2/reconciler/RootTreeBoundary.tla`](../../tree/l2/reconciler/RootTreeBoundary.tla) and `Reconciler.tla#RefinesPublic` support bounded next-step projection and separately check sampled offers outside sealed mutation. Receipt eligibility, completed frame construction and callback obligations are caller inputs. Broader tree topology, multi-root schedules, INV-HOST and INV-WIRE need other models. |

#### S05 · Effects, refs and context

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.34 · LLP 0016, dependency/cleanup semantics | Existing ruling | [`tree/l0/effects/EffectsContract.tla`](../../tree/l0/effects/EffectsContract.tla), `EffectsRefinement.tla`, `TraceEffects.trace.cfg` and `checks.mjs`. Q43/Q45 and R-061 distinguish omitted deps and require closing passive through `Passive` even with no passive events. Forward refinement covers three slots and deps 0–2, with a separately explored alternate contract. Direct callers supply placement kinds and dependency vectors. |
| P1.35 · LLP 0017, ref lifetimes | Existing ruling | [`tree/l0/refs/RefsContract.tla`](../../tree/l0/refs/RefsContract.tla), `RefsRefinement.tla`, `TraceRefs.trace.cfg`; `packages/react-reconciler/src/ReactFiberCommitEffects.js#safelyDetachRef` at pin. Consumer reserves `clear`, supplies disjoint identity and handle domains, starts with `InitialHandle` in the handle set and checks actual mode transitions. An attached host lifetime can carry no ref value. R-072 qualifies mutation cleanup observation. |
| P1.36 · LLP 0017, all ref schedules and modes | Open limit | The concrete algorithm projection limits registrations to three, with one host attachment and no retarget into imperative mode. Longer public words remain possible; they need a consumer proof. Generated outside-word/self-test evidence does not establish reverse availability or arbitrary callback cleanup behavior. |
| P1.37 · LLP 0018, nearest provider and joint publish | Existing ruling | [`tree/l0/context/ContextContract.tla`](../../tree/l0/context/ContextContract.tla), `ContextRefinement.tla`, `TraceContext.trace.cfg`, `packages/react-reconciler/src/ReactFiberNewContext.js#readContextForConsumer` at pin. Supply lower-parent IDs and per-ID role/context and value vectors. Project offer-only changes as stutter and commit as joint nearest-provider publish. Store tear and progress belong to other nodes. |
| P1.38 · LLPs 0016–0018, replay and replacement equivalence | Open limit | The three `*Refinement.tla` relations above are one-way at configured bounds. `checks.mjs` per leaf stages finite witnesses with `WellTyped` and `NeverAccepted`. Child focus reports 16 ordinary profiles, 57 mutants and 136 release checks. Current-pin committed rows are independent evidence; the child did not rerun main. A rewrite must demonstrate matching caller-directed work and observed callbacks if those are contractual. |
| P1.39 · LLP 0042, mutation/layout/passive observation | Existing ruling | [`tree/l1/effects-refs/EffectsRefs.tla`](../../tree/l1/effects-refs/EffectsRefs.tla) `#EffectReader`, its primary/alternate configs, `TraceEffectsRefs.trace.cfg`. The model checks window/order and projected handoff, while replay checks actual callback values. Both profiles use one layout and one passive effect with a shared dependency. Layout-settled can coexist with owed passive; consumers promising post-passive views supply a drain. |
| P1.40 · LLP 0045, frozen context capture | Existing ruling | [`tree/l1/context-propagation/ContextPropagation.tla`](../../tree/l1/context-propagation/ContextPropagation.tla) checks `CapturedPrefix`, `FrozenPrefix`, `ContextHandoff`, `ChildAgreement`, `Atomic`, `RefinesPublic`; trace template even at zero offer budget uses explicit host steps. Library-facing consistency and next commit ID do not derive queue order or topology. Prove those on the producing side. |
| P1.41 · LLPs 0042, 0045 and 0060, report attribution | Mismatch · documentation | Documentation provenance mismatch corrected by `37979c74`. Historical `conformance/reports/grey-box-f732f2ad70f3-{development,production}.json` and refreshed `conformance/reports/grey-box-bd1b10d8245d-{development,production}.json` each carry eight PASS rows per mode for each of effects-refs, context-propagation and reconciler, four per host. Release reports give their own source. The source anchors retain their original revision. Neither a link to the current pin nor a child passing result establishes a row without its report stamp. |

#### S06 · External stores, Suspense, transitions and Activity

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.42 · LLP 0019, store read/compare boundary | Existing ruling | [`tree/l0/external-store/ExternalStoreContract.tla`](../../tree/l0/external-store/ExternalStoreContract.tla), `ExternalStore.tla`, `packages/react-reconciler/src/ReactFiberHooks.js#pushStoreConsistencyCheck`, `ReactFiberWorkLoop.js:1703` at pin, and the indexed `useSyncExternalStore#caveats` docs establish the observation inputs. `throws` is a comparison result, not a successful read. R-001 classifies silent-store tear as UNDOCUMENTED. Caller provides registered reads, notifications and retry scheduling. |
| P1.43 · LLP 0043, frozen receipt cut | Existing ruling | Landed factual correction in [`llp/0043-external-stores.explainer.md`](../../llp/0043-external-stores.explainer.md) B4. [`tree/l1/external-stores/ExternalStores.tla`](../../tree/l1/external-stores/ExternalStores.tla) allows a deferred submission after admission; mutation acknowledges only the frozen cut and the late request remains pending. Replay staged at `TraceExternalStores.trace.cfg` uses explicit actions and can exceed explorer counters. R-001 continues to qualify cross-read agreement. |
| P1.44 · LLP 0043, broader store agreement | Open limit | [`tree/l1/external-stores/ExternalStores.cfg`](../../tree/l1/external-stores/ExternalStores.cfg), alternate, and `ExternalStoresContract.tla` cover a same-root subscriber pair and supplied notification, consistency samples and sync handoff. Child verified that an appended disabled action fails replay. The resulting coherent publication predicate supplies neither cross-root atomicity nor perpetual screen freshness. |
| P1.45 · LLP 0020, unknown Suspense tag | Deferred change | [`tree/l0/suspense/SuspenseContract.tla`](../../tree/l0/suspense/SuspenseContract.tla) `:16–28` is a conjunction of implications, so an unknown kind makes all clauses true and `Offer` can record it; `Next` enumerates five legal tags. The landed LLP expressly obligates callers to validate tags and supply readiness. If contract ownership of tag validity is approved, add a shared tag domain guard and a negative direct-caller check, preserving the current legal event domain and initial internal idle record. |
| P1.46 · LLP 0020, suspension scope and time | Open limit | [`tree/l0/suspense/Suspense.cfg`](../../tree/l0/suspense/Suspense.cfg) and `SuspenseContract.alt.cfg` plus current stamped host reports support bounded identity and visible fallback/content observations. `ReactFiberBeginWork.js:2434` at pin and the indexed Suspense caveats give the runtime seam. A caller supplies blocker identity, retries, readiness and release timing. No general reveal, fairness or arbitrary suspension graph follows. |
| P1.47 · LLP 0021, deferred/optimistic/Action inputs | Existing ruling | [`tree/l0/transitions/TransitionsContract.tla`](../../tree/l0/transitions/TransitionsContract.tla) and primary/alternate cfgs, `packages/react-reconciler/src/ReactFiberAsyncAction.js#entangleAsyncAction`, `ReactAsyncActions-test.js:129,216` at pin. The caller supplies optimistic integer additions, classifies initial/urgent/other deferred input and owns Action history and membership. Folds leaving sample values are outside exploration and legal imported folds still need consumer evidence. |
| P1.48 · LLP 0022, Activity paired observations | Existing ruling | [`tree/l0/activity/ActivityContract.tla`](../../tree/l0/activity/ActivityContract.tla) and cfgs, `ReactFiberBeginWork.js:672`, `packages/react-reconciler/src/__tests__/ActivityStrictMode-test.js:35,59` at pin. Caller supplies prior effective visibility, lifecycle lists, same-child ordered foreground updates and coordinated paired update timing. Offscreen is selectable, while dispatch/completion use foreground tokens. The paired observation supplies no standalone scheduler or general tear-freedom proof. |
| P1.49 · LLP 0044, completion and progress provenance | Open limit | [`tree/l1/suspense-transitions/SuspenseTransitions.tla`](../../tree/l1/suspense-transitions/SuspenseTransitions.tla) gates readiness and derives completion at mutation from the result ticket. The broader `SuspenseTransitionsContract.tla` consumes caller-provided work and completion provenance. Its two explorers sample fixed base/preview/delta and blocker cohorts; R-129 and current reports cover selected quiet checkpoints and full witness words, without forcing the next publication or broader rewrite equivalence. |

#### S07 · Error boundaries, Strict Mode and keyed reconciliation

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.50 · LLP 0023, per-window offers and input ownership | Existing ruling | [`tree/l0/error-boundaries/conformance.mjs`](../../tree/l0/error-boundaries/conformance.mjs) and `conformance.test.mjs` now check every scoped fault/recovery/reset with zero explorer depth and complete fixture windows. Landed `a2491062` covers impossible offers and stray observations. Caller supplies nearest-first path, report, expected healthy value and key-reset premise. `ErrorBoundaries.tla` explores two ancestors and a retry. |
| P1.51 · LLP 0024, complete Strict windows | Existing ruling | [`tree/l0/strict-mode/conformance.mjs`](../../tree/l0/strict-mode/conformance.mjs) and `conformance.test.mjs`, landed `ab9c8daa`. Replay checks order and complete operation windows at zero exploration, using caller-supplied ordinary layout/passive lists and strict/development flags. Q15 still limits scope. `StrictModeContract.tla` examines the dev replay projection. |
| P1.52 · LLP 0025, retired lifetimes across requests | Existing ruling | [`tree/l0/child-reconcile/conformance.mjs`](../../tree/l0/child-reconcile/conformance.mjs) and `conformance.test.mjs`, landed `4083eb41`. Tracks earlier retirement and rejects a token resurfacing after intermediate removal, plus out-of-window observations. `ChildReconcile.tla` models one mutation transaction and `ChildReconcileContract.tla#Allows` admits a single projected observation. A library sequences earlier frames and lifetime history; persistence comes from completed host projections. |
| P1.53 · LLPs 0023–0025, coverage outside finite scopes | Open limit | Primary/alternate configs and 104 historically equivalent reports support the existing fixture matrix. Nine exact-base focused unit tests passed during P12. Arbitrary nested error retries, broader replay semantics and arbitrary child reorder/lifetime histories require a new argument. No S07 allowance was introduced. |

#### S08 · Host configuration and consumers

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.54 · LLP 0070, host settled versus raw view | Existing ruling | [`llp/0070-host-config-contracts.explainer.md`](../../llp/0070-host-config-contracts.explainer.md) B1/B5 and R-072 tie the shared noop state to reset/settled publication and preserve partial raw reads during mutation cleanup. Test renderer and DOM each have their own mutation grammar. Future calls can distinguish same end tree with different allocation, retirement, order or proposed child sets. |
| P1.55 · LLP 0071, Noop replay endpoint | Open limit | [`tree/l3/noop/TraceNoop.tla`](../../tree/l3/noop/TraceNoop.tla) `#NeverAccepted` accepts a nonempty, fully consumed closed construction-only word. [`tree/l3/noop/conformance.mjs`](../../tree/l3/noop/conformance.mjs) grades observed prepare/reset against commits separately. R-127 credits mode-specific explorer and 11/32-call direct words. A caller needing proof of a specific commit must supply/verify that commit; requiring a reset in the generic replay would change its admitted construction-only domain. |
| P1.56 · LLP 0072 B5, duplicate Test Renderer frame identities | Deferred change | [`tree/l3/test/TraceTestHost.tla`](../../tree/l3/test/TraceTestHost.tla) compares sets of IDs and each referenced node. The same ID and record can appear twice. Scratch Activity development and production accepted both good and duplicated frames at base, and `ebcd268e019c25de67f0e8ab7b7fd627d860c041` with `Unique(e.ids)` preserves good acceptance (33 states to marker) and rejects duplicate (one state). Add that guard and child negative control if complete frame identity is required. P12 documentation removes the blanket corrupted-word rejection claim. Release public JSON never exercises private identity frames. |
| P1.57 · LLP 0073, ordinary DOM mutation | Existing ruling | [`tree/l3/dom/DOMHostContract.tla`](../../tree/l3/dom/DOMHostContract.tla), `DOMHostCaller.tla`, `self-test.mjs`, and pinned `ReactFiberConfigDOM.js:420,453,530` in `packages/react-dom-bindings/src/client/`. Primary/alternate enumerate narrower values than the 20-call caller's attribute/display restoration; the Activity observation independently exercises trimmed display. Host uses mutation; resources, singleton, hydration, portals and optional animation/gesture stay with their own entry points. |
| P1.58 · LLPs 0070–0073, rewrite coverage | Open limit | R-127 credits nine focused configured profiles and R-129 finite host words; S08 child reported 27 named mutants and 56 fixtures. Public release wrappers embed their reconcilers. Exact host replacement requires per-call simulation with consistent identity history and the same callback/commit windows. A matching end tree cannot establish it. |

#### S09 · Resources, singletons, hydration and Fizz

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.59 · LLP 0074, resource metadata and observation | Existing ruling | [`tree/l3/dom/DOMResourcesContract.tla`](../../tree/l3/dom/DOMResourcesContract.tla), `DOMResourcesCaller.tla`, `resources-self-test.mjs`, `packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js#getResource` at pin and R-076. Read `state.published` for settlement while `Snapshot(state)` can expose live writes. The zero-budget caller checks each enabled step of its 24-call word. Public head markup cannot detect ownership-count divergence, demonstrated by the pinned drop-acquire-count negative. |
| P1.60 · LLP 0074, resource scope | Open limit | The supplied document/cache identity and serialized attempt delimit the resource contract. Multiple concurrent pending roots, adoption, CSS execution/effects and broader metadata ordering need their own correspondence. R-076 only qualifies raw vs settled head observations. |
| P1.61 · LLP 0075 B5, singleton binding completeness | Deferred change | [`tree/l3/dom/TraceDOMSingletons.tla`](../../tree/l3/dom/TraceDOMSingletons.tla) `:9–11` tests true binding membership against `host'.acquired`. Scratch stamped owner-document traces in both modes accept the original, a removed false html entry, and an extra false div entry, all reaching the 23-state witness at base. Child `69564caf28e0a015f1d32a77026f913f3076b61f` adds `DOMAIN f.bound = DOMAIN host'.nodes`; only the original reaches the marker. Adopt the exact domain and both controls if consumer contract requires complete observations. R-077 authorizes Activity release/reacquire and a raw read qualification, not sparse binding evidence. |
| P1.62 · LLP 0075, singleton ownership | Existing ruling | [`tree/l3/dom/DOMSingletonsContract.tla`](../../tree/l3/dom/DOMSingletonsContract.tla), `DOMSingletonsCaller.tla`, `singletons-conformance.mjs`, pinned `ReactFiberConfigDOM.js:4942,5000,5051` in `packages/react-dom-bindings/src/client/`, and `packages/react-dom/src/__tests__/ReactDOMSingletonComponents-test.js`. Fixed three document nodes, head-only scoped insertion, layout acquisition and distinct live/settled snapshots. Release checks public DOM without private binding calls. |
| P1.63 · LLP 0076, hydration receipt and recovery | Existing ruling | [`tree/l0/hydration/HydrationContract.tla`](../../tree/l0/hydration/HydrationContract.tla) / [`tree/l0/hydration/HydrationCaller.tla`](../../tree/l0/hydration/HydrationCaller.tla), [`llp/0076-hydration.explainer.md`](../../llp/0076-hydration.explainer.md) B4–B6, pinned `packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4074` and R-078. Caller owns match/disposition classification, readiness and selected order. Pinned replay checks original node identity, mutation/recovery and evidence of settlement before delivery. Callback timing alone supplies no settled-witness criterion. |
| P1.64 · LLP 0076, replacement hydration correspondence | Open limit | Eight fixture words and the configured size/order bounds do not cover arbitrary traversal, mismatches, browser navigation or interactions. A replacement must map initial DOM identities and map every internal step to an admitted projected step or stutter, with availability evidence where required. |
| P1.65 · LLP 0077, Fizz order/control and transport | Existing ruling | [`tree/l4/fizz/FizzStreamContract.tla`](../../tree/l4/fizz/FizzStreamContract.tla), `FizzStreamCaller.tla`, `self-test.mjs`; `packages/react-server/src/ReactFizzServer.js:6343,6731` and boundary writers `packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js:4722,5039,5251` at pin. Separate chunk and external-action budgets, terminal end versus opening failure, and addressed continuations are verified within configured words. No release-private writer comparison. |
| P1.66 · LLP 0077, Fizz rewrite and availability | Open limit | [`llp/0077-fizz-streaming.explainer.md`](../../llp/0077-fizz-streaming.explainer.md) B8 leaves tree correspondence at resume, postponed openings, abort racing delivery, resource order and general eventual output open. One-way append/order simulation leaves readiness and admitted input availability beyond the credited words. Client receipt belongs to LLP 0080. |
| P1.67 · LLP 0080, composed receipt and settlement | Existing ruling | [`tree/l4/fizz-hydration/FizzHydrationContract.tla`](../../tree/l4/fizz-hydration/FizzHydrationContract.tla) and its primary/alt/caller configs. Independent server projection, stable ordered receipt prefix, disposition and caller mismatch set govern consumer `Offer`. The single-region alternate reaches at most two chunks despite configured MaxChunks 4. The explorers omit client pause and cap deliveries per region. Public actions allow pause/repeat where enabled. R-127 credits 36,856 / 946 / 20 distinct states; R-129 credits the 16 pin/release fixture rows. |
| P1.68 · LLP 0080, reverse step availability and interaction scope | Open limit | [`llp/0080-fizz-hydration.explainer.md`](../../llp/0080-fizz-hydration.explainer.md) B8 and [`tree/l4/fizz-hydration/FizzHydrationContract.tla`](../../tree/l4/fizz-hydration/FizzHydrationContract.tla) leave arbitrary browser schedules, client event policies, navigation/early updates and EOF/service liveness outside. To establish replacement equivalence show that each required public action can reach a matching projected successor under the same premises, allowing internal steps. S09 child highlighted this boundary independently. |

### P2–P4 · Flight wire, transport, producers and service

Current React `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. Historical React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. Source files were read from verified local React Git revisions. The package documentation describes experimental bindings; it supplies no wire, scheduler or arrival-order guarantees. Webpack package README (`packages/react-server-dom-webpack/README.md@bd1b10d8245d`) · React client README (`packages/react-client/README.md@bd1b10d8245d`).

- **Producer and capacity.** The source allocates and emits the repeatable or self iterator start, follows the progress and error routes, and visits queues during a flush. The Node writer separates sampled write results from final buffer submission. A Node drain reattaches main flow. Historical iterator producer (`packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`) · Current flush queue traversal (`packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`) · Current writer and final staging (`packages/react-server/src/ReactServerStreamConfigNode.js:203@bd1b10d8245d`) · Node drain handler (`packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@bd1b10d8245d`).
- **Decoder and observation.** The parser runs inside a chunk callback. The length branch needs a loop iteration beyond parsing the empty header; the byte-stream branch can apply partial bytes. EOF calls close separately. Iterator readers have local cursors and common stored cells; E fixes the existing suffix before the late done fast path. Check direct, native and reentrant registration claims against the actual resolve path. Current byte parser (`packages/react-client/src/ReactFlightClient.js:6189@bd1b10d8245d`) · Current close (`packages/react-client/src/ReactFlightClient.js:6570@bd1b10d8245d`) · Current iterator controller (`packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`) · Historical callback implementation (`packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`) · Node client read adapter (`packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@bd1b10d8245d`).
- **Constructors and pin changes.** The Map/Set and FormData constructors consume defined input values. Their source alone does not establish which author path was registered. The new well-formedness guard changes the ordinary long-string path and corresponding debug routes. The DEV error decoder changed the ordering of cause/aggregate handling, which is outside the fixed benign explicit-rejection projection. Current constructors (`packages/react-client/src/ReactFlightClient.js:2891@bd1b10d8245d`) · Historical DEV error decoder (`packages/react-client/src/ReactFlightClient.js:4276@f732f2ad70f3`) · Current DEV error decoder (`packages/react-client/src/ReactFlightClient.js:4276@bd1b10d8245d`) · Current long-string decision (`packages/react-server/src/ReactFlightServer.js:5306@bd1b10d8245d`).
- **Upstream tests and their limits.** The tests exercise async iterable lookahead, async abort, halt, hint deduplication, native typed arrays and lone-surrogate strings. The models and captures carry the specific partial orders and enrolled comparisons in the rows below. Iterator lookahead (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMEdge-test.js:1114@bd1b10d8245d`) · Async abort (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOM-test.js:2405@bd1b10d8245d`) · Halt (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOM-test.js:3184@bd1b10d8245d`) · Hints (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOM-test.js:2076@bd1b10d8245d`) · Typed arrays (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMEdge-test.js:949@bd1b10d8245d`) · Lone surrogates (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOM-test.js:3630@bd1b10d8245d`).

#### Dispositions

| Item | Slice and LLP | Disposition | Finding and evidence |
| --- | --- | --- | --- |
| F01 | S10 · [0090](../../llp/0090-flight.explainer.md), [0093](../../llp/0093-flight-wire.explainer.md) | Mismatch · documentation | Q70 satisfies Round 3 landing at the Q69 bounds with the admitted Q64/Q65 failures. General decoded arrival-order equality remains open. Updated the overview to say both. [Q70](../../llp/0003-sources-and-rulings.explainer.md#q70-plan-9-landing) · [flight-wire-all-orders.md](flight-wire-all-orders.md). |
| F02 | S10 · [0091](../../llp/0091-flight-server.explainer.md) | Open limit | One request/root and the configured reservation, retry, logical preparation and append-only delivery profiles. Nested ownership and payload reference correspondence, callback projection, drain liveness and a slots/events/attempts reduction need separate witnesses. Binary, hints, ledgers, module loading and nested call boundaries lie beyond the leaf. [flight-server-round-1.md](flight-server-round-1.md) · [FlightServer.tla](../../tree/l4/flight-server/FlightServer.tla). |
| F03 | S10 · [0092](../../llp/0092-flight-client.explainer.md) | Open limit | Replay distinguishes no row, buffered fragment, dispatched uninitialized model, initialized handle and late missing slot. It exercises retained ordinary errors and readable EOF at finite bounds. DEV idle initialization, other raw protocol families, broad lifecycle/stream semantics and action correspondence require their own checks. [flight-client-round-2.md](flight-client-round-2.md) · [flight-client-round-2-audit-fixes.md](flight-client-round-2-audit-fixes.md) · [FlightClient.tla](../../tree/l4/flight-client/FlightClient.tla). |
| F04 | S10 · [0093](../../llp/0093-flight-wire.explainer.md) | Existing scope | Fix author, external outcomes and source schedule before projecting. The two live settlement orders have captured producer traces. The early-child replay and the ordered decoder fixture redistribute captured rows for client evidence. Preserve same-ID ordinal and metadata, channel FIFO, atomic write pair and actual drain/pipe; a replay permutation does not establish producer realizability. [flight-wire-producer.md](flight-wire-producer.md) · [flight-wire-decoder.md](flight-wire-decoder.md) · [flight-wire-round-3.md](flight-wire-round-3.md). |
| F05 | S10 · [0093](../../llp/0093-flight-wire.explainer.md) | Open limit | A producer-decoder refinement for each legal completing pair needs the same authored instance and all selected observations. Different words can change outlines and IDs, so ID renaming alone is insufficient. Finish the transfer for committed own paths, pending and migrating waits, transferred/cyclic selection, cut-time identity and off-root blockers beyond the bounded graph, cycle, multi-petal and deferred-path models. [flight-wire-cycle.md](flight-wire-cycle.md) · [flight-wire-multicycle.md](flight-wire-multicycle.md) · [flight-wire-all-orders.md](flight-wire-all-orders.md) · [FlightWireDecoder.tla](../../tree/l4/flight-wire/FlightWireDecoder.tla). |
| F06 | S10 · [0090](../../llp/0090-flight.explainer.md), [0093](../../llp/0093-flight-wire.explainer.md) | Deferred change | General final-tree correspondence, bundler/module calls and additional read syntax are separate contracts. Existing history-sensitive negative controls and fixed-input final-tree evidence preserve Q61/R-088; R-095 gives exact later serviced immutable list programs. Keep optional LLP 0162 B30–B46 frozen. [Q70](../../llp/0003-sources-and-rulings.explainer.md#q70-plan-9-landing) · [rulings.md § r-088](#r-088) · [rulings.md § r-095](#r-095) · [flight-plan-9-post-completion.md](flight-plan-9-post-completion.md). |
| F07 | S11 · [0094](../../llp/0094-flight-ordered-terminal.explainer.md) | Open limit | Ordered object-stream delivery and failure, single-shot ordinal outcomes, local cancellation and byte/BYOB progress have distinct projections. Preserve served prefixes, unread successors, concrete offsets, reader-supplied view shape, detachment/copy semantics and selected terminal. Settlement chronology cannot supply the iterator prefix. Scope broader cuts and mixed channels separately. [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md) · [plan-14b-flight-review.md](plan-14b-flight-review.md). |
| F08 | S11 · [0099](../../llp/0099-flight-wire-value-eof.explainer.md), [0100](../../llp/0100-flight-row-completion.explainer.md) | Open limit | The normal EOF and complete-row checks exercise fixed value leaves, split UTF-8, text and empty-row successors. Separate framing residue from writer debt and service. A weak or retained recipe needs demand and cleanup evidence. Extending to arbitrary grammar, cross-channel byte prefixes, truncation, cancellation or competing terminals needs a distinct projection. [flight-wire-all-orders.md](flight-wire-all-orders.md) · [flight-lifecycle-mutant-and-replay-coverage.md](flight-lifecycle-mutant-and-replay-coverage.md). |
| F09 | S11 · [0101](../../llp/0101-flight-ordered-completion.explainer.md) | Open limit | Finite ordered completion distinguishes a deferred recipe, an initialized writer, stream FIFO and iterator per-ordinal service. General multi-model sequences, independent prerequisites, terminal inputs, reader cuts and byte delivery require an occurrence-to-owner refinement. Terminal grant alone cannot initialize an earlier result or establish all calls settled. [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md). |
| F10 | S11 · [0102](../../llp/0102-ordered-sequence-composition.explainer.md), [0105](../../llp/0105-schedule-reduction.explainer.md) | Open limit | Fixed acyclic instance and certified rank/owner maps motivate a normal form and commuting local forks. Preserve enabledness and observations in context, including empty successors, ordered effects, keys and aliases, and matched certificates across producer words. Longer graph depth and arbitrary schedules, cyclic dependencies, indexed out-of-order settlement and drain beyond the finite profiles need their own checks. [flight-wire-all-orders.md § q60-reduction-test](flight-wire-all-orders.md#q60-reduction-test). |
| F11 | S11 · [0108](../../llp/0108-flight-lifecycle.explainer.md), [0262](../../llp/0262-flight-transport-envelope.explainer.md), [0290](../../llp/0290-flight-ordinary-transport-observation.explainer.md) | Open limit | Mixed interruption is abstract: one ordinary slot and two opaque stream units preserve distinct receipt, grant, application, consumed cut and close transitions. Row 74 separately witnesses supplied ordinary success, transmitted E and missing-slot EOF, including inline production path-D service. It does not establish actual unreceived producer outcomes, mixed ordinary/stream traces, BYOB offsets, DEV wrapper jobs or production callback action boundaries across an arbitrary turn. [FlightTransportEnvelope.tla](../../tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md) · [flight-plan-9-post-completion.md](flight-plan-9-post-completion.md). |
| F12 | S12 · [0096](../../llp/0096-flight-wire-collections.explainer.md), [0243](../../llp/0243-flight-addressable-collection-bound.explainer.md) | Existing scope | Ruling credits the fixed registered addressable Map/Set shapes and positive binary leaves at 312 schedules. Ordered list identity, keys, members and values use the checked roles. Wider nesting, alias and writer choices, other positive view sizes/kinds, zero-width definitions, cyclic or open-outline reads remain outside that bound. [flight-addressable-collection-row.md](flight-addressable-collection-row.md) · [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md). |
| F13 | S12 · [0097](../../llp/0097-flight-wire-binary.explainer.md), [0177](../../llp/0177-flight-definition-publication.explainer.md), [0293](../../llp/0293-flight-binary-retained-path.explainer.md) | Open limit | Native kind, visible window, installed object and backing identity are separate. Reuse LLP 0177 only at its fresh own-slot profile, with actual naming inventory and transport prerequisites. The single 93-byte retained-model-path replay does not cover cross-recipe carriers, retries, weak/lazy/status and ancillary pre-install routes. Establish install-before-read or handle actual replacement of a pending native map entry. [flight-q69-producer-dispositions.md](flight-q69-producer-dispositions.md) · [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md). |
| F14 | S12 · [0098](../../llp/0098-flight-wire-constructors.explainer.md), [0285](../../llp/0285-flight-fresh-file-metadata.explainer.md) | Existing scope | Fresh Blob/FormData content fits two exact authors; raw receive-generated File metadata has two authored inputs and two clock samples. Keep the R-096 completed null-versus-alias discrepancy and R-097 metadata classification. Broader part service and alias constructors, partitions, File roles, consumers, clocks or mixed lifecycles remain open. [flight-q69-producer-dispositions.md](flight-q69-producer-dispositions.md) · [rulings.md § r-096](#r-096) · [rulings.md § r-097](#r-097). |
| F15 | S12 · [0247](../../llp/0247-flight-mixed-collection-row-bound.explainer.md) | Existing scope | Positive evidence covers nine registered-home products, two writer orders and 54 replays, with Promise keys/members and distinct equal-result handles. The bare-first Map/Set aliases contradict broader written admission under R-093. Preserve both FAILs. Other constructor aliases, open ancestors, writer homes and demand schedules need a matching registration simulation. [flight-mixed-collection-row.md](flight-mixed-collection-row.md) · [flight-collection-row-boundary.md](flight-collection-row-boundary.md) · [rulings.md § r-093](#r-093). |
| F16 | S12 · [0133](../../llp/0133-flight-date-symbol.explainer.md) | Open limit | Date/symbol evidence fixes valid native Date placements, registry keys or sentinel roles and the checked owner/import histories. Broader visitation schedules, invalid or authored alias Dates and other symbol roles need their own projection. R-092 does not erase arrival-order identity. [flight-date-symbol-row.md](flight-date-symbol-row.md) · [flight-ordinary-date-symbol-bound.md](flight-ordinary-date-symbol-bound.md) · [flight-date-roundtrip.md](flight-date-roundtrip.md). |
| F17 | S12 · [0180](../../llp/0180-flight-empty-placement.explainer.md) | Open limit | Keep empty-placement safety and owner/successor reduction scoped to the stated alphabet and matching proof. Check actual successor receipt and transport service separately. Normal EOF with a comma-only final residual is not an empty occurrence grant; do not generalize fixed placement to every producer, stream or sole/final row. [flight-wire-all-orders.md](flight-wire-all-orders.md) · [0100-flight-row-completion.explainer.md](../../llp/0100-flight-row-completion.explainer.md). |
| F18 | S13 · [0095](../../llp/0095-flight-debug-sideband.explainer.md), [0109](../../llp/0109-flight-development-resources.explainer.md) | Open limit | Split clean-end counts and diagnostic resource/accounting checks cover fixed endpoint roles, initialization and readiness. ID, recursion, deferred work and size reserves, per-destination placement, ledger/tee/bidirectional paths and preservation of producer resources through the client need separate source correspondence. [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md). |
| F19 | S13 · [0113](../../llp/0113-flight-ordinary-development.explainer.md), [0114](../../llp/0114-flight-ordinary-profiling.explainer.md) | Open limit | Main-only ordinary diagnostics and timing can be erased only with the checked reader, ledger and replay guards; keep DEV schedules and IDs separate. The non-null forwarded async-sequence diagnostic profile gives a fixed admitted graph, not existence of such graphs for all Node workloads or broad forwarded-graph service. [flight-wire-all-orders.md](flight-wire-all-orders.md) · [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md). |
| F20 | S13 · [0115](../../llp/0115-flight-ordinary-warning-replay.explainer.md), [0116](../../llp/0116-flight-ordinary-replay-profiling.explainer.md), [0118](../../llp/0118-flight-ordinary-async-diagnostic.explainer.md) | Open limit | Warning/replay, combined profiling and forwarded async diagnostic cases use their own fixed graph, clock and ready prerequisites. Other arguments and wrapper/cause graphs, time ordering, reentrancy, error/abort, ledgers, split routes and completed render/source correspondence stay open. [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md). |
| F21 | S13 · [0119](../../llp/0119-flight-split-greeting.explainer.md), [0120](../../llp/0120-flight-split-writable.explainer.md), [0121](../../llp/0121-flight-split-late-debug.explainer.md) | Open limit | Fixed greeting and late debug tests distinguish publication, reader timing, replay and end. Abstract sampled capacity is not arbitrary writable/reader scheduling. Additional promise, timing, ledger, deferred, value-before-replay and cross-endpoint schedules remain open. [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md) · [flight-split-halt-pressure.md](flight-split-halt-pressure.md). |
| F22 | S13 · [0122](../../llp/0122-flight-split-debug-halt.explainer.md), [0123](../../llp/0123-flight-split-halt-detachment.explainer.md), [0124](../../llp/0124-flight-split-halt-pressure.explainer.md) | Open limit | Sampled halt is conditional source derivation. Escaped inline M and a completed outlined pair produce different debt at detachment; a trailing unsampled false is a control. Check healthy write completions, real drain vs scheduled flush, marker dispatch and both reader EOFs together for runtime transfer. React's halt test exercises an incomplete async iterable, not those split-writable cuts. [flight-split-halt-pressure.md](flight-split-halt-pressure.md) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md). |
| F23 | S13 · [0167](../../llp/0167-flight-dev-production-noninterference.explainer.md) | Open limit | Matched ready/callback logs and free completed outcomes are finite abstract checks. Retaining affected + witness slot needs a violation-preserving restriction of readiness edges, keys, ID renaming, diagnostic allocations/metadata and the ordered logs/queues. IndInit and OneStep check the stated finite configurations. Check Implied beyond them separately. Reentrant DEV Promise reactions versus production synchronous fulfillment callbacks rule out generic callback-order transfer. [FlightDevProdNoninterferenceInduction.tla](../../tree/l4/flight-wire/FlightDevProdNoninterferenceInduction.tla) · [FlightDevProdNoninterferenceInduction.cfg](../../tree/l4/flight-wire/FlightDevProdNoninterferenceInduction.cfg). |
| F24 | S13 · [0239](../../llp/0239-flight-complete-endpoints.explainer.md), [0244](../../llp/0244-flight-split-joint-service.explainer.md) | Open limit | Complete endpoint and joint-service evidence is fixed to its captured author, per-endpoint delivery and designated ledger/role programs, including only the recorded build modes. Wider reader absence or interruption, late or interleaved publication, diagnostics, pressure, endpoint responsibilities and arbitrary joint service need separate transfer. [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md) · [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md). |
| F25 | S14 · [0112](../../llp/0112-flight-ordinary-end-to-end.explainer.md), [0134](../../llp/0134-flight-producer-word-certificate.explainer.md) | Open limit | The preselected producer certificate checks admission, ownership, accounting, atomic pairs, ordered grant and complete outcomes only in finite profiles. General ordinary and mixed comparison needs a pre-schedule author-to-word relation, including actual registered homes, DEV diagnostic renaming, non-accepting/pressure writer, every drain/pipe cut, nested dependencies and the complete designated call program. [flight-q69-producer-dispositions.md](flight-q69-producer-dispositions.md) · [flight-wire-all-orders.md](flight-wire-all-orders.md) · [FlightWordCertificate.tla](../../tree/l4/flight-wire/FlightWordCertificate.tla). |
| F26 | S14 · [0117](../../llp/0117-flight-mixed-collections.explainer.md) | Existing scope | Two fixed successful mixed-collection words and the later LLP 0247 product give scoped credit. R-093 admissible bare-first cases witness identity loss despite preserved iteration. Changing the author's admission by excluding them is a ruling decision. [flight-closed-outline-bound.md](flight-closed-outline-bound.md) · [flight-q69-producer-dispositions.md](flight-q69-producer-dispositions.md) · [rulings.md § r-093](#r-093). |
| F27 | S14 · [0189](../../llp/0189-flight-inline-tokens.explainer.md), [0199](../../llp/0199-flight-plain-text-bound.explainer.md) | Open limit | Inline tokens and two accepting-writer text schedules support exact row, owner and late service projections. Outlined text is a scalar definition, not the result owner. Additional roles, token placements, text lengths or grammar and non-accepting producers need matching author and byte/service evidence. [flight-ordinary-profiles.md](flight-ordinary-profiles.md) · [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md). |
| F28 | S14 · [0264](../../llp/0264-flight-ordinary-terminal-evidence.explainer.md) | Mismatch · documentation | Terminal antecedent witnesses: the replay deliberately withholds the final newline and demonstrates subscription service on complete E, then drains callbacks before normal EOF, then subscribes late. The model separately admits a pending registration crossing Close. Changed the verification text to distinguish these witnesses. If that concrete transfer is needed, add an isolated cross-close match with source-legal callback placement; DEV and production can have different cuts. [replay.mjs](flight-promise-rejection/replay.mjs) · [FlightPromiseRejection.tla](../../tree/l4/flight-wire/FlightPromiseRejection.tla). |
| F29 | S14 · [0264](../../llp/0264-flight-ordinary-terminal-evidence.explainer.md) | Open limit | Accepted abort has one prepared/published scalar sibling and two users of the shared revived error in the concrete profile. The queued/unwritten pressure cut belongs to LLP 0108 B9. Explicit rejection has two independent fixed error/digest sites. Broader abort partitions, scalar definitions, received versus outstanding error classes, error identity/stack/cause, larger or coupled siblings, diagnostics and arbitrary partitions require new matched evidence. [replay.mjs](flight-promise-rejection/replay.mjs) · [FlightAcceptedAbort.tla](../../tree/l4/flight-wire/FlightAcceptedAbort.tla). |
| F30 | S14 · [0327](../../llp/0327-flight-lone-surrogate.explainer.md) | Existing scope | R-157 and the public replay cover nested short/long lone, paired and ASCII strings and the projected caller action. Current server checks well-formedness before the ordinary nested-string text outline; debug sites have separate gates. Arbitrary malformed UTF-16 and debug roles do not acquire full correspondence from the finite check. [plan-14c-pin-refresh.md](plan-14c-pin-refresh.md) · [rulings.md § r-157](#r-157) · [pin-refresh.mjs](../../scripts/flight/pin-refresh.mjs). |
| F31 | S10–S18 · [0090](../../llp/0090-flight.explainer.md), [0093](../../llp/0093-flight-wire.explainer.md), [0327](../../llp/0327-flight-lone-surrogate.explainer.md) | Open limit | Old pin evidence transfer: R-156 reruns exact enrolled findings, R-157 supplies the narrow string discrepancy and controls. Archived generators, case policies and host/build provenance must travel with individual historical claims. Current source byte framing and iterator branches corroborate their local logic, but error constructor ordering and long string routes changed across the pins. No blanket replay or evidence migration. [plan-14c-pin-refresh.md](plan-14c-pin-refresh.md) · [rulings.md § r-156](#r-156) · [rulings.md § r-157](#r-157). |
| F32 | S15 · [0110](../../llp/0110-flight-iterator-service.explainer.md), [0126](../../llp/0126-flight-iterator-producer.explainer.md) | Open limit | Successful single-shot iterator refinement needs actual writer, slot recipe, writer release, close, reservation and demanded result service premises before indexed comparison. Archived wrappers/ledgers, DEV profile alternatives, deferred storage/forwarding, nested registration and callback windows are finite and profile-specific. Broad service and reentrant input, array returns, other roots, splits, hints and renditions outside named profiles require their own mapping. [flight-single-shot-bound.md](flight-single-shot-bound.md) · [flight-iterator-callback-evidence.md](flight-iterator-callback-evidence.md) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md). |
| F33 | S15 · [0130](../../llp/0130-flight-repeatable-iterator.explainer.md) | Open limit | Repeatable X generalizes only after independent reader cursor, shared retained cells and all served sites are projected. General successful/rejecting forms, authored Date alias and DEV extensions, other writers and read programs remain open. Q64 observes a surplus reject/done difference even with identical bytes. [react-bug-q64-draft.md](react-bug-q64-draft.md) · [rulings.md § r-105](#r-105) · [FlightRejectingX.tla](../../tree/l4/flight-wire/FlightRejectingX.tla). |
| F34 | S15 · [0130](../../llp/0130-flight-repeatable-iterator.explainer.md) | Deferred change | Fixed-ordinal defense B11 is a different proposed machine with canonical surplus cells and one rejecting ordinal. No checked replay of that proposal was found. The B8 archive and B10 model intentionally witness the incumbent receipt-time behavior. Clarified this in B11. A model/replay of a candidate can be separate; pin, comparison or repair acceptance belongs to the owner. [flight-wire-coverage-matrix.md § q63-rejecting-repeatable-iterable](flight-wire-coverage-matrix.md#q63-rejecting-repeatable-iterable) · [react-bug-q64-draft.md](react-bug-q64-draft.md) · [FlightRejectingX.tla](../../tree/l4/flight-wire/FlightRejectingX.tla). |
| F35 | S15 · [0131](../../llp/0131-flight-sync-self-iterator.explainer.md) | Open limit | Synchronous self and distinct iterable captures prove the stated two producer forms under immediate/deferred pipe and one bounded local service program. Wider sync branches, producer schedules, model/wire and rendering transfer outside the documented bound are open. [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md) · [0132-flight-sync-distinct-iterable.explainer.md](../../llp/0132-flight-sync-distinct-iterable.explainer.md). |
| F36 | S15 · [0141](../../llp/0141-flight-observation-service.explainer.md) | Open limit | One-cell observation service separates demand, registration, J1 adoption and J2 continuation. NativeContinuation detects inline J2 within its configured FIFO. Additional registrations, real checkpoints and cross-cell E loop, broader assimilation and reentrancy and every-size progress need a concrete correspondence or separate bound. [flight-plan-9-post-completion.md](flight-plan-9-post-completion.md) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md) · [rulings.md § r-108](#r-108). |
| F37 | S16 · [0135](../../llp/0135-flight-flush-cut.explainer.md), [0136](../../llp/0136-flight-rejecting-x-flush.explainer.md), [0137](../../llp/0137-flight-sampled-capacity.explainer.md) | Open limit | Flush-cut and sampled-capacity states characterize stop placement and per-cut length inequalities. They require concrete first/succeeding queue choices, outstanding length, host write service and reattachment. Whole-run realizability, general flush interleaving, other writables/ledgers/splits and capacity-stopped Rejecting X beyond Q65 need separate evidence. [flight-sampled-capacity.md](flight-sampled-capacity.md) · [react-bug-q65-draft.md](react-bug-q65-draft.md) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md). |
| F38 | S16 · [0138](../../llp/0138-flight-late-pipe-owed-item.explainer.md), [0272](../../llp/0272-flight-rejecting-x-owed.explainer.md) | Existing scope | Q65 prompt and late words put the nonempty null respectively before and after E. The three designated post-EOF calls show the counted difference. The abstract late-pipe scripts and owed-site checks are separate finite evidence. Other owed counts, alternate producers and failure/close families are excluded. [react-bug-q65-draft.md](react-bug-q65-draft.md) · [Decisions](../../llp/0003-sources-and-rulings.explainer.md#q65) · [FlightLatePipeWitness.tla](../../tree/l4/flight-wire/FlightLatePipeWitness.tla) · [FlightRejectingXOwed.tla](../../tree/l4/flight-wire/FlightRejectingXOwed.tla). |
| F39 | S16 · [0136](../../llp/0136-flight-rejecting-x-flush.explainer.md), [0138](../../llp/0138-flight-late-pipe-owed-item.explainer.md), [0139](../../llp/0139-flight-rejecting-x-induction.explainer.md), [0140](../../llp/0140-flight-rejecting-x-receipt.explainer.md), [0272](../../llp/0272-flight-rejecting-x-owed.explainer.md), [0277](../../llp/0277-flight-rejecting-x-framing.explainer.md) | Open limit | Final-empty concrete producer: the checked EOF residual is an abstract control. The parser can stop past the comma with no row dispatch and E can already have discharged the selected demands. Need an actual author/cut leaving a final empty owed item, its publisher/writer and, for full dispatch, real successor input or a verified different dispatch path. Ordinary EOF and service do not supply one. [flight-q69-producer-dispositions.md](flight-q69-producer-dispositions.md) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md) · [FlightRejectingXOwed.tla](../../tree/l4/flight-wire/FlightRejectingXOwed.tla). |
| F40 | S16 · [0139](../../llp/0139-flight-rejecting-x-induction.explainer.md), [0140](../../llp/0140-flight-rejecting-x-receipt.explainer.md) | Open limit | Every-size receipt and settlement: source cases explain dense cells during E, partial delivery and late reads; finite configs cover only their owed cuts and schedules. Need certificate-backed publication/receipt, fairness for the actual host, complete-row dispatch, suffix/work termination, grants and all issued registrations. Q64 and Q65 rule out using this per-run result as pair equality. [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md) · [react-bug-q64-draft.md](react-bug-q64-draft.md) · [react-bug-q65-draft.md](react-bug-q65-draft.md). |
| F41 | S16 · [0277](../../llp/0277-flight-rejecting-x-framing.explainer.md) | Existing scope | Arbitrary positive byte partitions are covered at the offset quotient for the three exact complete archived words. Keep singleton entry ends, within-interior stutters, finite consumption and archival offsets. Stopped/final-empty and general words, arbitrary producer grouping and host observations require different lifts. [FlightRejectingXFraming.tla](../../tree/l4/flight-wire/FlightRejectingXFraming.tla) · [react-bug-q64-draft.md](react-bug-q64-draft.md) · [react-bug-q65-draft.md](react-bug-q65-draft.md). |
| F42 | S16 · [0278](../../llp/0278-flight-rejecting-x-callbacks.explainer.md), [0288](../../llp/0288-flight-rejecting-x-two-calls.explainer.md) | Open limit | Passive checkpoints: four archived demand schedules with two registrations, then a separate fixed two-calls-per-reader model with atomic offers and two registrations. Native runs queue J1/J2 and preserve designated FIFO; actual Node turn and checkpoint placement, exact generator-to-published prefix, intervening jobs, arbitrary registrations and reentrant E remain open. A mixed job witness or two-native same-offer witness gives abstract reachability only. [FlightRejectingXTwoCalls.tla](../../tree/l4/flight-wire/FlightRejectingXTwoCalls.tla) · [flight-plan-9-post-completion.md](flight-plan-9-post-completion.md) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md). |
| F43 | S17 · [0142](../../llp/0142-flight-ordinary-hints.explainer.md) | Open limit | Fixed ordinary hint flush and erasure profiles retain the order only under stated priority/acceptance and bounded size; establish no-hint author admissibility, actual regular word and both host executions, especially repeated capacity cuts, before generalized erasure. Dedup, late hints, additional shapes and new hint effects need separate coverage. [rulings.md § r-109](#r-109) · [flight-hint-demand-bound.md](flight-hint-demand-bound.md). |
| F44 | S17 · [0143](../../llp/0143-flight-iterator-hints.explainer.md) | Open limit | Iterator hint erasure/re-split uses disjoint row namespaces, a positive byte partition and checked empty successor. Broad source transfer needs exact hint dispatch/dedup, regular re-split at matching schedule boundaries, demand and retention, full normal close and certified no-hint author. Other word families, arbitrary callbacks and final-empty dispatch are excluded. [rulings.md § r-109](#r-109) · [flight-hint-demand-bound.md](flight-hint-demand-bound.md) · [flight-plan-9-post-completion.md](flight-plan-9-post-completion.md). |
| F45 | S17 · [0144](../../llp/0144-flight-generator-hints.explainer.md) | Open limit | Later hint admission needs request context of every resumed job (request-owned unit representation where enabled), pending-task test, dedup and close accounting. The afteryield control reaches a later job after flush and refutes a global hints-first extrapolation even at the byte bound. First-entry admission and Gap=2 evidence do not supply later context or dispatch. [rulings.md § r-109](#r-109) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md). |
| F46 | S17 · [0144](../../llp/0144-flight-generator-hints.explainer.md) | Deferred change | Whether INV-WIRE retains hint dispatch timing is explicitly undecided. With later request-context admission and close unestablished, preserve the current projection and leave timing acceptance open. [0144-flight-generator-hints.explainer.md](../../llp/0144-flight-generator-hints.explainer.md) · [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md). |
| F47 | S17 · [0145](../../llp/0145-flight-iterator-scalar-return.explainer.md), [0146](../../llp/0146-flight-publication-block.explainer.md) | Open limit | Scalar return, terminal service and minimal publication-block checks use exact writer/terminal pair shapes and flush boundaries. Extend only with proven full prefix admission, accepted writes, service and no stranded debt, including multi-block fragmentation and empty successors. Terminal-ready and surplus-ready remain separate. [rulings.md § r-109](#r-109) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md). |
| F48 | S17 · [0147](../../llp/0147-flight-iterator-record-return.explainer.md), [0148](../../llp/0148-flight-iterator-long-text-return.explainer.md) | Open limit | Record and outlined text return checks retain their own writer closure, split layouts, arrival and demand bounds; leaf identities and return wrappers are owner-specific. Arbitrary record layout, text lengths and cuts, non-accepting pressure and same-author hint-erased whole-run realization are not implied by local split steps. [rulings.md § r-109](#r-109) · [flight-return-callback-evidence.md](flight-return-callback-evidence.md) · [flight-owed-returns-bound.md](flight-owed-returns-bound.md). |
| F49 | S18 · [0149](../../llp/0149-flight-iterator-record-long-fields.explainer.md), [0150](../../llp/0150-flight-iterator-record-yield.explainer.md), [0151](../../llp/0151-flight-iterator-record-yields.explainer.md) | Open limit | Long fields and one/multiple record yields share publication-block and callback machinery only where exact writer and regular occurrence roles match. Arbitrary fields/ordinals, writer ordering, aliases, multi-block cuts, varied registration sets and callbacks, close and every-size delivery require matching source cases and checker bounds. [rulings.md § r-109](#r-109) · [flight-long-fields-callback-evidence.md](flight-long-fields-callback-evidence.md) · [flight-record-yield-callback-evidence.md](flight-record-yield-callback-evidence.md) · [flight-wire-round-3-evidence.md](flight-wire-round-3-evidence.md). |
| F50 | S18 · [0254](../../llp/0254-flight-demand-render.explainer.md), [0267](../../llp/0267-flight-record-yield-render.explainer.md), [0269](../../llp/0269-flight-text-yield-return-render.explainer.md) | Open limit | Demand/render transfer is at actual Flight callbacks and later serviced submission of the same frozen list to React. Retain submission order, selected renderer registrations, reserve/fast forms, pending terminal and EOF. The recorded 108 direct-text/72 record-yield runs and seven graphs are bounded. Arbitrary bytes, additional registrations, staging, reentrancy, render schedules and generalized Q61 need direct correspondence. [README.md](flight-demand-render/README.md) · [replay.mjs](flight-demand-render/replay.mjs) · [rulings.md § r-095](#r-095). |
| F51 | S10–S18 · [0090](../../llp/0090-flight.explainer.md), [0105](../../llp/0105-schedule-reduction.explainer.md), [0167](../../llp/0167-flight-dev-production-noninterference.explainer.md) | Deferred change | Q60 needs a violation-preserving map from all legal completing pairs for safety, or a separate preservation argument for fair noncompletion. Finite exhausting, passing larger examples, source prose, and reaching a guard do not provide that map. Q69 allows explicit checked-bound rulings; Q70 preserves their recorded bounds and the existing failure categories. Do not spend bounded credit on general equality. [Q69](../../llp/0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) · [Q70](../../llp/0003-sources-and-rulings.explainer.md#q70-plan-9-landing) · [flight-wire-all-orders.md § q60-reduction-test](flight-wire-all-orders.md#q60-reduction-test) · [plan-12-bound-audit.md](plan-12-bound-audit.md). |
| F52 | S10 · [0093](../../llp/0093-flight-wire.explainer.md) | Open limit | Fixed-graph and cyclic checks do not cover all legal decoder frame shapes. Reuse the branch-local source projection only with a matched owning writer and ordered prefix. New multi-cycle/cut cases need the actual wait migration, detach/rebind, handler ownership, external witness and closing observation, not just the final graph. [flight-wire-multicycle.md](flight-wire-multicycle.md) · [flight-wire-all-orders.md](flight-wire-all-orders.md). |
| F53 | S12 · [0096](../../llp/0096-flight-wire-collections.explainer.md), [0247](../../llp/0247-flight-mixed-collection-row-bound.explainer.md) | Deferred change | The proposed registered-home admission would exclude the same shared constructor when first published bare. That would change the allowed author domain. R-093 covers the two currently admitted pairs and cannot be replaced by the positive registered-home product. [flight-collection-row-boundary.md](flight-collection-row-boundary.md) · [rulings.md § r-093](#r-093). |
| F54 | S15 · [0130](../../llp/0130-flight-repeatable-iterator.explainer.md), [0141](../../llp/0141-flight-observation-service.explainer.md) | Deferred change | Q63 retains every serviced call in the designated program. Dropping surplus/late calls, comparing only the common fulfilled prefix or treating status, notification order or allocation as automatically erased would change the selected contract. Preserve the exact current R-105 dispositions while broader behavior is checked. [Decisions](../../llp/0003-sources-and-rulings.explainer.md#q63) · [rulings.md § r-105](#r-105). |
| F55 | S16 · [0278](../../llp/0278-flight-rejecting-x-callbacks.explainer.md), [0288](../../llp/0288-flight-rejecting-x-two-calls.explainer.md) | Open limit | For a future checked host lift, pair atomic byte offers with Node's actual checkpoint schedule, including externally queued jobs. Introduce explicit host-turn transitions in an isolated model only with source-backed placement. The present abstraction permits extra checkpoints and only logs the selected two observers, so its FIFO safety cannot prove host reachability. [FlightRejectingXTwoCalls.tla](../../tree/l4/flight-wire/FlightRejectingXTwoCalls.tla) · [flight-plan-9-post-completion.md](flight-plan-9-post-completion.md). |
| F56 | S18 · [0254](../../llp/0254-flight-demand-render.explainer.md), [0267](../../llp/0267-flight-record-yield-render.explainer.md), [0269](../../llp/0269-flight-text-yield-return-render.explainer.md) | Deferred change | Any move from exact serviced frozen-list replay to additional Q61 renderer read programs or a generic equivalence across pending or rejected submissions changes the claimed domain. Keep the existing R-095 admission and existing read syntax. Record missed registrations or submit-order faults as check requirements when a new program is proposed. [rulings.md § r-095](#r-095) · [README.md](flight-demand-render/README.md). |
| F57 | S10 · [0093](../../llp/0093-flight-wire.explainer.md#model) | Deferred change | Bind each wire observation word to its expected fixture and schedule before projection. The launcher passes the schedule to the producer process, then uses the returned word name to choose initial publications. It starts a `live-*` word with no publications and other words with slots 0, 1 and 2 published. It inserts a publication on the first fragment for an unpublished slot. An explicit word-to-fixture binding and a swapped-word negative control would change which inputs the launcher admits. Preserve the existing replay and evaluate that strengthening separately. [Wire launcher](../../scripts/flight/wire.mjs) · [Wire observer](../../harness/flight-wire.mjs). |
| F58 | S14–S15 · [0117](../../llp/0117-flight-mixed-collections.explainer.md), [0126](../../llp/0126-flight-iterator-producer.explainer.md) | Mismatch · documentation | The named historical replays use the `f732f2ad70f3` source and artifact stamps from `d5a96215^`. The current dispatcher runs in the refreshed repository and its loader checks that tree's pin. Corrected the three support reproduction blocks to use the archived direct launchers for that evidence, retaining current commands for model checks. [Closed outline](flight-closed-outline-bound.md#reproduction) · [Single shot](flight-single-shot-bound.md#reproduction) · [Iterator callbacks](flight-iterator-callback-evidence.md#reproduction-and-results). |

### P5–P6 · Return, rendering, framing, streams and replies

In this section, **old** refers to historical React
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and **current** refers to
the [React pin](../../react.sha). **Client** and **Server** are the
React Flight client and server source files under the corresponding
`packages/react-client/src` and `packages/react-server/src` paths.
**NodeClient** and **NodeServer** are the webpack Node Flight bindings.
**NodeStream** is `packages/react-server/src/ReactServerStreamConfigNode.js`.

#### S19 · return certificates

01. **Open limit — scalar return family outside the fixed profiles.** LLP 0152 B1–B10 separates reservation/debit, submission, destination close, FIFO receipt and dispatch. `FlightIteratorReturn` `WriterWithDone`/`WriterBeforeDone` and `FlightReturnCertificate`/`FlightReturnDemand` `RTerminates`/`RetRefines` are the 982/2,445/4,241-state R-109 checks. The source outline/serialization and flush branches are Server:2049, 3468, 3504, 4732, 8148, 8211, 8261, 8357@old. Preserve the admitted scalar and ledger/hint restrictions. A generalized row-to-cell result needs a composed producer/transport/decoder check including submission and receipt as different events.
02. **Open limit — scalar split induction, image and liveness.** LLP 0152 B11–B14, `FlightReturnSplit{Certificate,Induction,Relation,Demand}` check `SReservation`, `SListenerLaw`, `SInd`, `SIndListenerLaw`, `SRel`, `RSRefines` and the configured RSM invariants in the R-108 profiles. Standalone `SFairSpec`/`SServiceSpec` variants have the exact high/low demand and omitted fairness controls in B14. Client:325, 785, 2664, 4096–4210@old distinguish first state-changing attachment, pending resolve listener and initialization via the writer. An every-size extension needs action/image preservation with that attachment distinction and service at the mapped guards.
03. **Open limit — record return split and authored graph scope.** LLP 0153 B10–B14, `FlightRecordReturn{Certificate,Demand,SplitCertificate,SplitInduction,SplitDemand,SplitRelation}`. R-109 records 3,132/5,744 certificate/demand states, 17,688 split certificate states, 89,266 step states and 18,180 relation states for the record profiles. B14’s standalone concrete record fairness profiles cover the stated demand and service. Server:4216–4226, 5038, 5250 and Client:2664, 4207@old bind definitions to the writer and writer to the terminal. Extend only after checking prefix registration, definition-before-use and source/attachment/service mapping. The admitted fresh flat record does not cover repeated, aliased, nested or cyclic values, general holders or delivery of callbacks.
04. **Open limit — concrete long-text split completion.** LLP 0154 B10–B11, `FlightRecordReturnSplitDemand` `QSMTerminates`, `QSMFair`, `QSMDrained`, `QSMTransport` have no `RetText` concrete temporal profile. R-109’s alternate split certificate (16,202 states) and induction (88,598 states), the alternate demand refinement and `record-return` text `STerminates`/`SDrained`/`text-split-relation` are the actual evidence. The script generates the concrete temporal cases from the record split at lines 525–538 and the text cases at lines 641–652. Server:4332, 6214, 7813 and Client:325, 3763, 4207@old give the text-definition and lazy terminal path. Proposed extension needs text concrete service/demand profiles and omitted-attachment/service controls, followed by an every-size argument only if sought.
05. **Existing ruling — long-text domain at the refreshed pin.** R-157, LLP 0327 and `scripts/flight/pin-refresh.mjs` record escaped JSON preservation for the long unpaired-surrogate author at current versus lossy raw-text emission in release 19.3.1. Server:4593 and :5306@current add the well-formed guard. Server:4332 and :5250@old describe the historical text route. Preserve LLP 0154’s long-text authored domain and this existing pin/release distinction. Any larger malformed-string domain needs its own checked semantics.

#### S20 · surplus, layout and live transfer

06. **Open limit — every-size surplus safety and reentrant callback service.** LLP 0155 B2–B10/B13, `FlightSurplusNext` and `FlightSurplusNextInduction` `SurplusInd`/`SafetyLaws`. R-109 gives 88,646 states each for one record item and up to three calls with record or text writer. Client:723, 785, 4096, 4176, 4207@old separates synchronous list wake, reserved extra loop and already closed fast path. Verify program-order availability, buffer roles, identity and returning reentrancy under P1–P6 before projecting to arbitrary programs, listener counts or attachment schedules.
07. **Open limit — composed surplus completion and split projections.** LLP 0155 B11–B18, `FlightSurplus{Yield,Return,RecordReturn,TextReturn}` and split/owed modules from P0. B12–B17 propose safety, split-image completion and fairness maps for plain/record/text/yield. B18 checks `ReturnOwnership`, `CompletedProgram`, `ExcludeMixedCompletion` for one item plus four owed calls with scalar, inline record, one-definition record and text return. The archived 95849cd9 replay in the owed-return runbook observes controller cases, while Client:4096–4230@old supplies source ordering. Preserve the fixed mixed-route witness. The larger result needs producer, controller and caller service maps that preserve owed sites jointly with transport drain.
08. **Open limit — latch-time wake witness for surplus.** LLP 0155 B7/B18. The mixed-route control exercises a pre-attached reserved surplus and a fourth call after the close loop. It does not place a new call inside that cell’s wake. Client:4143–4183, 4207@old writes the latch before wake and increments the close-loop write cursor before resolving the extra. For a concrete reentrant claim, add an observation of a call within the terminal or reserved-extra wake with its own fast-path result and subsequent loop completion. This is distinct from the Node import latch in item 23.
09. **Open limit — every-size live client refinement.** LLP 0176 B2–B5/B8/B11–B12. Historical client simulation uses the dispatched-word premise. Finite `FlightEntryTransportLive` `Transport`/`TransportSteps` exhaust 795/145 states (R-110). Keep the archived text-prefix and plain-return producer evidence separate from client simulation, reachability and liveness. Client:5859, 6188, 4096–4230@old supplies dispatch/controller boundaries. An extension needs a live-step checker over the actual client image with read-order, word/index and demand guards.
10. **Open limit — every-size producer-word/layout and transport relations.** LLP 0176 B6–B10, LLP 0178 B2/B4–B7, LLP 0179 B2–B6. Historical `PInv`/layout derivations and checked instances cover partition/owner/ID and prefix predicates at fixed widths. R-109 and R-110 do not generalize `LiveWord`, submitted row IDs, decoded rows, column width/`DefId` or live-count entry transport. Server:2049, 3468, 4216, 4332, 8001@old supplies item, writer and flush steps. A smaller witness must preserve submitted-ID order, each producer registration and the exact placement of the return definitions. Use separate counterexamples for zero-width record and the text definition path.
11. **Open limit — pinned actual producer/source transfer and byte slicing.** LLP 0155 B19 `FlightRecordYieldSlices` `SlicePrefix`/`ExcludeSliceWitness`; LLP 0176 B5/B8, LLP 0178 B7, LLP 0179 B6. The recorded byte slicing keeps the four B18 producer words and selected landmarks, including a 2,732-byte partial return body. Server:8001–8357, Client:6188–6339 and NodeClient:72–91@old distinguish submission, writable result, slices, dispatch and EOF. Transfer requires a producer/transport projection preserving word identity and independently sourced closure, read and dispatch histories. Fixed byte windows do not settle producer publication, all schedules, callback delivery or liveness.
12. **Deferred change — every-arrival-order credit.** R-108–R-110 retain exact Q69 checked profiles. LLP 0152–0155 and 0176–0179 all retain a Q62 limitation. The R-109 split/induction profiles and R-110 transport checks do not provide a Q60 bound. Keep the present acceptance requirement and treat any proposal to accept broader Round 3 credit from finite checks alone as a coordinator decision under Q62/Q66/Q69. The current pin’s parser text comparison in item 25 does not supply that credit.

#### S21 · callbacks and renderer composition

13. **Existing ruling — quiescent renderer domain and continued service.** LLP 0111 B1–B5, `FlightQuiescentRender` `Observations` and `OwedRender`; Q54 archive at `de1068dc`, older abstract fixture at `3667f2af`. R-088 limits the render domain to fixed render inputs without history retention. ReactFiberThenable.js:122, ReactFiberThrow.js:257, ReactFiberWorkLoop.js:4916/5145 and ReactFiberCommitWork.js:1909@old ground use/retry/commit. Preserve Q61 and exact Q64 outcomes. The conditional renderer result leaves general producer/decoder schedule coverage and stream/error/cancellation/module/sideband composition open under LLP 0093/0162.
14. **Open limit — arbitrary evaluated-host composition.** LLP 0237 `FlightEvaluatedHost` is a two-call, three-element, 141-byte word (306 states each safety/liveness, 852 mounts). LLP 0248 `FlightPictureLazy` and `FlightEvaluatedHostBridge` add fixed lazy formats and 12 successful authors, with 24 public mounts and 24 matched probed traces on bridge provenance `94582d7c` (1,321 states each config). Server:2398, 4226, 4621, 7741; Client:1014, 1337, 2664, 3045@old. Model arbitrary nesting, multiple suspended targets/retries, key/slot and format contexts before crediting them. Client reads, broader host props/namespaces, active ledger and additional renderer inputs need distinct premises.
15. **Open limit — mixed-pair callback fixture bounds.** LLP 0253 `FlightMixedSitePairs` and `Selection`, `Order`, `Delivery`, `Complete`, `JobState` and the site-pair oracle exercise the exact two-site orders with registered peers and distinguish live callback sequence from appended native jobs. R-095/R-105 and LLP 0156/0157 record the successful programs. Client:325, 723, 785, 4176, 4207@old provide the registration/wake boundary. A violation-preserving reduction for longer observer lists and composed registration/adoption is still required.
16. **Open limit — fixed immutable-list and serviced callback regimes.** LLP 0270 `FlightServicedList`, 0275 `FlightServicedAlternate`, 0279 `FlightServicedMain` and LLPs 0160/0161. The archived production relay preserves explicit receipt, service and frame sampling for four exact list programs (31 positive runs), the two alternate schedules (216 distinct states each) and the main covered order/adoption schedules (14 single-shot plus 20 repeatable runs). Client:4199/4207/4176 and ReactFiberThenable.js:122@old. Broader callback interleavings, observer-list length, native adoption outside the prescribed registrations and other transport schedules require the original thenables, actual registration boundaries and service of jobs in the same run.
17. **Open limit — Blob/render stepwise conformance.** LLP 0271 B1–B4 `FlightBlobRender` and R-095 certify fixed successful serviced full-list profiles. The 54 production replays exercise the same captured families with pending and completed observations. Source boundaries include Server:4496 and Client:1014, 1337, 2664, 4176, 4207@old. A complete concrete step relation across registrations, Blob wait/wake, row receipt, C, EOF, native reactions and renderer retries remains open. Preserve values and allocations while mapping guarded steps and allowing hidden service only where justified.
18. **Open limit — joint demand/render/callback stepwise conformance.** LLP 0289 `FlightDemandCallbacks` zero/mixed configs (9,336/22,194 states) and 36 archived production replays at `04437cff` exercise joint completion for six cut witnesses. Client:325, 785, 1337, 4176, 4207 and ReactFiberThenable.js:122@old give attachment, settlement and renderer reads. Combined stepwise correspondence for broader writer/producer words, other demand/receipt schedules, registration interleavings, stopped consumption and original rejecting programs remains open. A successful relay or a check of the abstract conjunction does not bridge those programs.
19. **Existing ruling — retained rejecting renderer discrepancies.** Q64/Q65, R-088, R-095 and R-156 record the exact enrolled observation disagreements and successful conditional renderer correspondence. LLP 0111 B5, LLP 0166 Rulings, LLP 0289 Rulings and the original rejecting controls in the mixed-program evidence refer to them. The refreshed `scripts/flight/pin-refresh.mjs` preserves the selected disagreements on Node production. Preserve the existing allow-list scope. Any independent bridge needs pinned original submission, registration, read and primary commit for the rejecting programs.

#### S22 · scalar, Date–Blob and framing

20. **Open limit — scalar content reduction.** LLP 0165 B4/B6–B7 and LLP 0173 B10, `FlightScalarIndependence`/`FlightScalarIndependenceStep`, including configured wide/collapse controls. Preserve scalar equality/encoding classes and distinct symbol keys before removing contents, with completed agreement and family shape accounted for separately. Server:3454, 3572, 4732 and Client:3045, 3738@old give the relevant encoding/lookup cases. The finite step universe and fixed profiles do not yet discharge the wider source transfer or every-shape completion.
21. **Open limit — scalar caller, reserve, schedule, decoder and release reductions.** LLP 0169 B4–B5 `FlightScalarCallerCompose#CallerRefines`; LLP 0168 `FlightSymbolReserveRefine`, 0170 `FlightRefRelease`, 0171 `FlightScalarSchedule`, 0172 `FlightScalarDecodeCompose`. The local universes leave P1–P5, C1/C2/C4–C6, D1/P7/P8 and exact schedule embedding at `NF=1, NP=2` open where LLP 0173 B10 imports them. Server:951, 3454–3504, 3572, 4636, 5000–5031, 7733; Client:1337/2221/2357/2664/3738@old locate modeled statements. Establish preserving embeddings for live IDs, symbol equality, outstanding waits and queue/debt, then attach transport and source steps.
22. **Open limit — joined scalar F/G/H and four-field reduction.** LLP 0173 B4–B8/B10–B11, `FlightScalarRunJoin` and `FlightScalarRunWake`. The configured F/G joins cover fixed root/symbol/Promise shapes and distinct fairness groups. H at NF=4 and three keys exhausts all 81 inputs and checks `WaitCovered`, `WakeExact`, `ReleaseExact`, `RunAgrees` with the stated finite observations. Client:2221/2372/3738 and Server:7901/8001/8050/8148@old. A reduction must preserve Quiet/Done and supply forward padding to exactly four fields, with matching ID domain. The two-field join/schedule refinements and `EventuallyServed` do not extend to four fields from these checks.
23. **Open limit — concrete Node capacity-latch wake witness.** LLP 0173 B9. `FlightScalarRunWake.cfg` checks `NodeCapacity`/`WakeWitness` at NF=2, with exclusion control reaching import 1 backpressure, R reading skipped import 2, blocked root demand and drain wake. NodeStream:56, 67, 100, 195, 203, 211 and Server:8050/8148@old explain a directly written key longer than 1,365 UTF-16 units and the later buffered root. The model has neither byte lengths nor actual Writable results. A pinned concrete witness needs those inputs, pressure/drain, root pending subscription and final wake in one trace.
24. **Open limit — Date–Blob reductions and full pinned history.** LLP 0166 B2–B8, `FlightInlineDate{Compose,Step,Observe,Delivery}`. Checked delivery sizes are (1,2,2) and (2,1,2). B7 deletes unrelated work for a local completed-cell candidate, which can alter FIFO/accounting, and the B3 larger step embedding remains a candidate. At `e0dcdbed`, `check-flight-inline-date-source.mjs` executes supplied item/cell interfaces and `check-flight-inline-date-delivery.mjs` replays one item with two slots and controlled positive reads on old. Server:1993, :4496 and Client:1014, :1337 supply the charge/read/parse boundaries. Whole histories need an embedding preserving IDs, multi-slot multi-item interaction, debt and terminal demand; an item’s Blob may remain blocked after terminal settlement. Current launcher pin is different from those archives.
25. **Open limit — current pin/JavaScript framer relation.** LLP 0175 B1/B5 and `FlightLengthFrameStep#StepSquare`. Local `git show` comparison of the complete `processBinaryChunk` function through the next exported function boundary (excluding its declaration) yielded identical text SHA-256 `0ddff9c1dce09dc87a0b7075e402887c2df2b36d6c8440f6423c8fc41dce7973` at Client:6188@old and :6189@current, each using NodeClient:72–91. This verifies the loop text, not the outer dispatch helpers or a JavaScript-to-`Iter` refinement. An executable projection should compare saved ID/tag/length/state, buffered windows, consumed byte, and emitted dispatch at each pass, including a zero-length flush that reprocesses the successor byte.
26. **Open limit — general length-row step and run transfer.** LLP 0175 B2–B5, `StepSquare`/10 direct controls and `FlightLengthFrame` `RunFramed`/`RunComplete` for four two-row words with slices of 1–3 bytes. Client:6206–6339, 5461, 5992@old implement nibble folding, slice retention and buffer/dispatch. The affine/locality argument needs an explicit violation-preserving reduction under Q60, plus run composition including pending final empty rows. Definition-before-use, FIFO/stable slices/normal end, decode/revival and unrelated row kinds retain independent obligations under LLPs 0097, 0099 and 0100.

#### S23 · object streams, slots and cancellation

27. **Open limit — ordinary ready successors and development envelope.** LLP 0163 B6–B8, 0252 and 0263. `FlightObjectStream` (14 captures/56 replays), `FlightObjectStreamModels` (3,304 model states; 12 captures/48 replays) and `FlightObjectStreamDevelopment` (eight captures/48 replays per build) give the stated exact placements and production or B7 authors. Client:3980–4095@old distinguishes pending controller chain from wrapped DEV jobs and C registration from actual close. Larger owner trees/head positions, an arbitrary number of successors, DEV ready-model successors and exact internal debug/debt step correspondence remain open. LLP 0263’s hidden job conformance is public projection evidence.
28. **Open limit — same-holder and root-first Promise alias transfer.** LLP 0164 B2–B13 has no configured paired module. `MRQ/MRQD/MRQX/MRQXD/MRQXDE` evidence and source readings hold at their stated fixed captures, flags and partitions. Server:1699, 4732, 4997 and Client:1966, 2664, 3045@old ground dedupe and ID lookup. Check one task/ID/unit for each shared Promise, usable earlier registration, ledger unit and reference-set projection, full alias partition, all byte cuts and delivery/service before extending. Borrowed renderer work belongs to item 13/Q61 coordinator tracking.
29. **Open limit — empty direct text residual.** LLP 0291 `FlightObjectStreamEmptyText`, 24 captures and 96 replays including timing-on development, witnesses successor-first-byte dispatch for two suffixes and two Blob placements. Client:6272–6339 and 3980–4095@old. Retain the immediate/deferred read checkpoints. Other owners, including a production ready-model tail and the wider B7 contexts listed in LLP 0263, need a retained text item and correct service through terminal. Final empty at physical EOF is a separate framing case.
30. **Open limit — empty Uint8Array cuts and owned views.** LLP 0292 `FlightObjectStreamEmptyUint8` (221 states plus four completed-cut witnesses), archive `139ec0ce8` (24 successful C-followed replays). Client:5877–5886, 6272–6339@old. Archived live checkpoints observe the head read at comma/C, not an already pending second read. Nonfinal successor, earlier/later wakes, the second pending read and ready prefix/successor owned-view definitions from LLP 0263 need independent concrete traces. For owned definitions check initialization before model dispatch, correct definition identity and no additional stream effect.
31. **Open limit — partial slot and admitted Node prelude.** LLP 0273 `FlightPartialSlot` and R-103 preserve conditional receipt/EOF properties. NodeServer:438, Server:7991/8408/8472, Client:1539/6569@old give prelude/halt/EOF candidates. Supply an admitted exact author, which row gets fully written, an omitted reservation, prelude pull, normal EOF and both demand timings. A resumable interpretation also needs a continuation entry point and preservation of the original handles.
32. **Open limit — outcome/admission slot authors.** LLP 0282 `FlightOutcomeSlot` (3,330 distinct states and four exclusions), R-103. Server:1120–1127, 1699, 4621, 4997, 7741; Client:1966, 3045, 6569@old ground gate, reservations and retries. Weak accept/drop, ordinary/custom thenable outcomes, supplied-prefix EOF, multi-site alias classes and repeated contextual retries need authored occurrence-to-ID and runtime schedule evidence. LLP 0248’s successful lazy role contributes only its own already matched cases.
33. **Open limit — public reservation reachability.** LLP 0283 `FlightReservationService` (3,962 states; 13 controls), R-103 row 59. LLP 0093 B13 supplies the motivating same-array certificate and the captured definition-first word versus abstract reverse. Server:4226, 4621, 7741 and Client:2664@old are the reservation/retry/lookup boundary. Find a supported public author whose original reservation, winning address and successful retry actually realize the full certificate. Distinguish waiting for physical receipt from waiting for initialization.
34. **Existing ruling — consumed-prefix error vectors.** LLP 0281 `FlightObjectError`, archived `1898f5c1` driver in `dd0c8a86`, and R-094/R-104 compare the two completed serial programs. The early second read gets the ready second item while the late second read rejects after E clears the queue. Client:3980, 4259, 1539, 6569@old supplies error/closed guarding. Node v24.22.3 `internal/webstreams/readablestream` stores the error reference; repeated post-EOF rejection identity follows from native storage, with the archived predicate checking type/digest/message. Preserve the exact dispositions and evidence level.
35. **Open limit — general iterator application-error framing/service.** LLP 0284 `FlightIteratorApplicationError` reserved/unreserved profiles (19/15 states) and the `9e739783` fixture. Client:4096–4260 and :6569@old, LLP 0094 B2/B3. Other writers/frontiers/demand and every arrival-order comparison need complete producer words or a source-based framing argument with explicit bound. Keep reserved and unreserved vectors distinct.
36. **Open limit — exact cancel fulfillment result.** LLP 0286 `FlightObjectCancel#LocalDiscard` and `CompletedProgram` include undefined. The archived `3f7c2576` ordinary driver awaits cancel (tracked harness:155) and checks subsequent done without observing the returned value. Client:3980–4095@old creates the object ReadableStream without an underlying cancel callback. Local Node v24.22.3 `internal/webstreams/readablestream` :2328, :2491, :2837 supply close, queue reset and undefined. Existing model/source evidence supports the value; record it explicitly in a future replay if native-result conformance is sought.
37. **Open limit — effect-relative close cut for cancel.** LLP 0286 `FlightObjectCancel#TailAndEOF`/`ExcludeWitness`, 16 states and both modeled cut exclusions. Client:3980–4095 and NodeClient:79–91@old distinguish dispatch, local close and EOF. The archive sends tail release after submitting the preceding producer steps without an acknowledgement at the client effect, so it does not witness both effect-relative cuts. For matched runtime evidence log the actual close effect relative to the command and retain tail, EOF, cancel and final read.

#### S24 · client replies, invocation, form state and action results

38. **Existing ruling — finite ordinary, multipart and value-domain replies.** R-107, LLP 0294 `FlightOrdinaryReply` (20 states; four strings/eight decodes), LLP 0296 `FlightOrdinaryMultipart` (four states; one 19.3.1 production complete FormData record), LLP 0298 `FlightReplyValues` (21 states; 20 round trips across four builds). `ReactFlightReplyClient.js:201` and NodeServer:675@old give the complete-body API, separately from NodeServer:540/700 streaming ingestion. Pin replay provenance is `9f29778a`. Other argument domains, mixed constructor profiles, alternate bodies, partial/streamed arrivals and completion schedules require new evidence, with no transfer from these fixed bounds.
39. **Open limit — public webpack Node invocation and settlement correlation.** LLP 0295 `FlightServerActions` (1,183 states, five faults) issues three abstract slots with trusted resolved handlers and modeled effects/settlement. At both pins `ReactFlightActionServer.js:107–162` parses action selection and appends submitted FormData after bound args, and NodeServer exports this path alongside direct `decodeReply`. LLP 0300 replay invokes a selected local callable independently. Witness selection, request-to-slot and invocation-to-result association for actual overlapping equal requests, with permissions and normal delivery; extend to failures/cancel/retry only with a separate model/decision.
40. **Open limit — public Node result leg tied to the designated invocation.** LLP 0300 `FlightActionResult` `Receipt`/`CompletionAfterEOF`/`CompletedProjection`/`EventuallyObserved`/`OneByteSteps`, 344 states/seven controls. The Round 4 action-result runner at `9f29778a` gives eight captures/16 replays and starts after selection with empty manifests. NodeClient:72–94 and NodeServer:166@old (`renderToPipeableStream`) are the public result path. Join this leg to the original Node invocation and retain request/result identity before crediting invocation-to-result behavior. R-107 already covers the standalone bounded result projection.
41. **Mismatch · documentation — fixed abstract lengths versus fresh pinned development result words.** LLP 0300, `tree/l4/flight-action-result/FlightActionResult.tla` :18–21 fixes 73/67 for pin-dev pear/ready. The recorded archive reruns at unchanged bundle hashes report 72 or 73 and 68 or 69, respectively. `scripts/flight/action-result.mjs` :54–57 logs fresh byte counts and digests. Client:6188 & NodeClient:79@old consume actual bytes, while DEV timing emission is serialized by Server:7498@old. LLP 0300 now calls the fixed lengths historical profile inputs. R-107 already limits credit to ordered result observations. Preserve the model and its independent passing projection. A proposed acceptance extension needs a length-indexed model and map from observed slices/EOF, or a Q60 violation-preserving cutoff that credits every admitted length, including the interior pear UTF-8 cuts.
42. **Open limit — pre-hydration public forms and destination state.** LLP 0297 `FormProgressiveEnhancement` (3,600 states, 12 faults) covers two distinct keys, one success per form, two user-data choices and four destination variants, assuming a resolved action. ReactFizzHooks.js:670/689 and ReactFlightActionServer.js:107/163@old/current supply key/signature and postback decode. The local React `ReactFlightDOMForm-test.js` at :146, :453, :673, :766, :871@old/current witnesses plain action before hydration, state reuse, signature mismatch and permalink/navigation in Browser/Edge. The repo indexes `Docs useActionState#useactionstate` and the historical fixtures in [form evidence](../../conformance/docs-index.md#form-progressive-enhancement-evidence). The open runtime bridge is a real React-produced Q18-compatible form submission before hydration, selection of its action, and an observation of the destination render and independent form.
43. **Deferred change — bundler-specific form manifest resolution.** Q18/Q73 and R-107 bound the Node correspondence target. LLP 0295/0297 and the cross-binding React form tests do not authorize widening it. A trusted resolved callable is sufficient for the current finite abstract checks and does not manifest-resolve a public form. Keep binding-specific integration outside the existing contract and bring any explicit expansion to the coordinator.

### P7 · Host platforms, React APIs and library contracts

React source evidence here uses `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
unless a historical revision is named. Bare reconciler filenames are
under `packages/react-reconciler/src/`. DOM event files are under
`packages/react-dom-bindings/src/events/`. React Native source refers to
`f10676275fa7b6e0c56632e6b0fe6742b1887c09`. **G** refers to the checked-in
fixtures and reports validated by the P7 gate at `9adfb216`.

| ID / LLP | Obligation | Disposition | Pinned source, model, replay or ruling evidence | Outstanding proposal or evidence needed |
| --- | --- | --- | --- | --- |
| S25-01 / 0301 B1–B3 | Persistence draft to immutable revision and publication | Open limit | RN `uimanager/UIManager.cpp:195–222` and `mounting/ShadowTree.cpp:337–491` under `ReactCommon/react/renderer`; React `react-native-renderer/src/ReactFiberConfigFabric.js` child set and `completeRoot`; `FabricSurface` draft and whole-publication predicates; R-111. Fantom sees finished two-child, reversal, empty snapshots. | Relate discarded, interrupted and retrying mixed React/native drafts and hidden/nested descendants to sealed revisions. Observe both sides of the handoff and prepublication snapshot identity. |
| S25-02 / 0302 B1–B3 | Coalesced offers, obsolete offers and pulled-but-unapplied transactions | Open limit | RN `MountingCoordinator.cpp:39–101,185–196`; `OfferedRevision`, `OrderedMount`, caller and R-111. Fantom scripts and LLP 0302 supply one offer/pull/mount per committed observation; 20 identical cases across React pins and 24 positive/24 negative checks per pin. | Instrument offer, pull, base, pending and application independently. Drive reordered and coalesced offers and delay application under ordered-host premise. |
| S25-03 / 0302 B2–B3 | Native diff correctness and intermediate mounting | Open limit | RN `Differentiator.cpp:1617`, `MountingCoordinator.cpp:94`, `RCTMountingManager.mm:266` and Android `FabricUIManagerBinding.cpp:674,737–761`; `FabricSurface!MountedSnapshot` assigns the target projection; R-111. | Relate per-platform mutations, flattening, layout and intermediate views to the ordered transaction; use nested trees and retained identities. |
| S25-04 / 0301–0302 | Larger and independent surfaces, revision-branch and override paths | Deferred change | RN `ShadowTree.cpp:337–491`, `MountingCoordinator.cpp:78–196` and `ReactNativeFeatureFlagsDefaults.h:116–122`; R-111 limits one ordinary surface and no override. | Additional surfaces, revision-branch and override evidence, or a reduction preserving observations; no cutoff inferred from named profiles. |
| S25-05 / 0303 B2–B3 | Unpublished reset feeds a later nonempty patch omitting the key | Existing ruling | RN `UIManager.cpp:124–179`, `DynamicPropsUtilities.cpp:12–37`; `FabricProp!CandidateValues`, `PublishOrDiscard`; R-112 corrects empty-vs-nonempty raw patch. Fantom sees mounted blue during abandoned reset then the reset after an unrelated nonempty patch. | Preserve the three-way holder/candidate/committed distinction; the holder is inferred from later effects. |
| S25-06 / 0303 B1–B3 | Empty patch, write during candidate, multi-key and native failures | Open limit | RN `UIManager.cpp:124–179,462–511` patches holder and conditionally clones/commits; `FabricProp` has one scalar and one candidate; R-112. | Observe holder and candidate independently for empty versus unrelated patch, interleaved imperative writes, detached/stale nodes, native commit retry/failure and multiple keys/families with defaults. |
| S25-07 / 0304 B1–B3 | Native category priority escape and actual React lane | Existing ruling | Isolated runtime fault in `ReactFiberConfigFabric.js` `resolveUpdatePriority` at current pin changes continuous to default. `4c925173` records Fantom rejecting second fixed-policy lane in both modes, with legacy pair and other fixtures passing. `FabricEvents!PriorityUpdate` and `FabricEventLaneCaller!RequestAdmission`; R-113. The injected fault confirms sensitivity of the exact fixture. | Preserve observable per-callback lane and ambient priority; promotion to a real React issue requires an unmodified reproduction. |
| S25-08 / 0304–0305 B1–B2 | Event input eligibility and composition into broader scheduling | Open limit | RN `EventQueueProcessor.cpp:29–125`, `UIManagerBinding.cpp:127–182`; React `ReactFabricEventEmitter.js:18–61`, `ReactFiberWorkLoop.js` `requestUpdateLane`; R-113 and `FabricEvents` fixed/legacy cases. | Observe lost targets, missing and canceled payloads, ambient overrides, throwing or reentrant handlers, unmodeled legacy categories, additional listeners/plugins and transition/render-phase/out-of-callback lane paths separately. Prove ordinary/unique queue handoff to lane selection. |
| S25-09 / 0305 B3–B4 | Detached drain and service under arrivals | Open limit | RN `EventQueue.cpp:59–105` detaches the queue and orders state flush before events; `FabricEventQueue!DrainDetachedBatch` and zero-budget caller; R-114. Fantom observes unique replacement and kind barrier, while arrival during drainage is model-only. | Observe batch extraction, during-callback enqueue and following beat; cover longer words, overlapping beats, cancellation or exceptions during a detached drain, state pipe and accepted-event delivery under justified service assumptions. |
| S25-10 / 0304–0305 and coverage | Renderer event systems and credited extent | Existing ruling | Q17/Q55 and R-126 credit Fabric R-113/114 and DOM R-115–119. `docs/support/react-api-coverage.md` renderer mappings. | Keep broader event paths outside that credit pending their own replay and source relationship. |
| S26-01 / 0306 B1–B4 | Listener registration topology and source-derived eligibility | Open limit | `DOMPluginEventSystem.js:346–460` guarded attachment; root/portal entry points in the DOM event source index; `DOMListeners`, R-115; 21 projected registrations and duplicate-document control in G. | Derive direct-target eligibility by element/kind; observe duplicate same-target invocation, document/container variants, unmount, listener order/identity/options and full kind matrix. |
| S26-02 / 0307 B1–B2 | Tracked input histories and Change extraction | Open limit | `DOMPluginEventSystem.js:102–175`, `plugins/ChangeEventPlugin.js:271–333`, `client/inputValueTracking.js`; `DOMPlugins!ChangeOnBubble`, R-116; seven-delivery fixture checks synthetic capture on native bubble. | Derive tracker flags from concrete edits and listener state, cover control types, fallback and emulated changes. Preserve typed order and both managed phases in a larger trace. |
| S26-03 / 0307 | Selection, before-input/composition, enter/leave, form action and simple-event breadth | Deferred change | `DOMPluginEventSystem.js:102–175` polyfill gates and `plugins/{SimpleEventPlugin,SelectEventPlugin,BeforeInputEventPlugin,EnterLeaveEventPlugin,FormActionEventPlugin}.js`; R-116, R-126. | Each plugin needs its own inputs, extraction/ordering oracle and pinned witnesses. |
| S26-04 / 0308 B1–B2 | General physical/logical routing and cross-root dispatch | Open limit | `DOMPluginEventSystem.js:589` container match, portal suppression and bridge; `DOMDispatchContract` uses supplied paths; R-117 and 15 G traces for plain/portal/nested/sibling/direct, three stop modes. `9f6079bb` uses configured sibling label. | Derive route from real Fiber/native paths, including trees beyond the fixture, different documents and portal nesting. Carry wrapper entry and empty-queue cases through to final delivery. |
| S26-05 / 0308 B2–B3 | Same-instance stop, handler failure and reentrant dispatch | Open limit | `DOMPluginEventSystem.js:266` checks logical-instance boundary before inspecting the stop bit; `SyntheticEvent.js:31–140`; `Stops`, `PhaseOrder` and `EventLifetime`; R-117. `ae9c56ea` checks original target by DOM object identity and currentTarget cleared. | Model multiple handlers per logical instance, native immediate stop and interleaved extractions; capture thrown handlers, error reporting and retained event identity. |
| S26-06 / 0309 B1 | Priority tables, wrapper restoration and override | Open limit | `ReactDOMEventListener.js:94–235,312–433`, `client/ReactDOMUpdatePriority.js:35`, `ReactFiberWorkLoop.js` lane selection; `DOMEventPriority` admitted alphabets; R-118. | Verify other kinds, nested wrappers, ambient priority restoration after throwing/reentrant calls and explicit/transition scopes. |
| S26-07 / 0309 B2–B3 | Cross-root flush and complete scheduler/restore correspondence | Open limit | `ReactDOMUpdateBatching.js:27–64`, `ReactFiberRootScheduler.js:165,310,620`; explicit modeled checkpoints, controlled exit and deferred selection; R-118 and G. Pinned replay has lane probe; release observes commit order. | Obtain roots/lanes and restore timing at each real opportunity, then prove scheduled flushes implement the model and justify eventual service. |
| S26-08 / 0310 B1–B3 | Hydration commitment-to-notification interval and replay service | Open limit | `ReactDOMEventReplaying.js:386–515,572–599`, `ReactFiberConfigDOM.js` hydration completion hooks; `DOMHydrationEvents` separates `Hydrate`, `Notify`, `Replay`; R-119. `46614d77` adds same-Scheduler callback before teardown of blocked cases. | Probe real commit and notification independently; test an input between them and prove actual rescheduling and delivery or stutter. A Scheduler turn is an opportunity, not a direct observation of Notify. |
| S26-09 / 0310 | Extra blockers, roots/containers and event replay families | Open limit | `ReactDOMEventListener.js` blocked dispatch, `ReactDOMEventReplaying.js:228,386,572`; R-119 gives one retained Suspense target, one container, click/mouse with fresh event identities. | Cover summed container lists, repeated native identities, blocked portal or replaced markup, second blocker, explicit hydration targets, focus/pointer/form queues. |
| S26-10 / renderer API map | Portal constructor validation and FB imperative event APIs | Deferred change | `docs/support/renderer-api-coverage.md` and R-139; DOM `ReactDOMRoot.js`, `ReactDOMClientFB.js`, event handle/priority entries. | Separate API contracts for createPortal/container validation, explicit FB priority and event handle registration/disposal. |
| S27-01 / 0311 B1–B2/B6 | General queue scan, changing props and rebase domain | Open limit | `ReactFiberClassUpdateQueue.js:487–688`, `ReactIncrementalUpdates-test.js` class rebase; `ClassQueue` fixed-props merge/replace/append/force/capture projection; R-130. | Prove prefix/suffix and replay fold across general payloads, actual props histories and recursive scheduling, or introduce broader bounds. Validate force reapplication after skip and absent-callback histories. |
| S27-02 / 0311 B3, 0314 B4 | Callback ID order through publication/layout | Deferred change · model coverage gap | `ReactFiberClassUpdateQueue.js:755` clears pending then iterates in array order. LLP 0314 B4 records a publish reversal passing `ClassQueue.alt`, `ClassQueueCaller`, `ClassReconciler`. `CallbackPlan` is upstream of the mutation, `CallbackDelivery` compares sets, `ClassLayout` logs positions. Exact queue/composition replay has multi-callback words. | Carry an independent expected ID word from selection through delivery; add ordered multi-ID caller and reversal control at commit, retain exact observed callback order. |
| S27-03 / 0311 B3/B5 | Hidden callbacks and eventual publication/layout | Open limit | `ReactFiberClassUpdateQueue.js:739,755`, `ReactFiberCommitEffects.js:517–584`; R-130; blocking publication with retained suffix passes alternate safety but fails caller enabledness, per LLP 0311. | Model hide/reveal deferral and callback ownership; prove eligible work gets commit and layout service with a separate scheduler premise. |
| S27-04 / 0312 B1–B2 | Lifecycle input/authorship and mixed queue composition | Open limit | `ReactFiberClassComponent.js:839,915,1063` preparation and veto; `ClassLifecycle` one payload per attempt; R-131 and six G lifecycle words. | Relate prep/derived state and should-update decisions to real props/context/queue inputs under mixed replicas and priority, with actual callback invocation traces. |
| S27-05 / 0312 B2/B4 | Veto preserves visible host while updating instance and servicing callback | Existing ruling | `ReactFiberClassComponent.js` update-path field publication and `ReactFiberCommitEffects.js:517`; R-131 records the wrong modeled host-publication event and correction. Fixture sees updated instance with prior host on callback. | Keep logical instance and host events distinct when generalizing. |
| S27-06 / 0312 B6 | Required legacy update occurrence | Deferred change · model coverage gap | `ReactFiberClassComponent.js` legacy receive/update gates and modern lifecycle suppression; `ClassLifecycle!LegacyCallbacks` permits absent update events. LLP 0312 B6 and isolated removal of both events preserved primary and caller invariants. | Specify per-branch required occurrence, order and suppression including first mount versus update, state vs props/context changes, and React feature lanes. |
| S27-07 / 0312 B3 | Snapshot provenance and required phase events | Deferred change · model coverage gap | `ReactFiberCommitEffects.js:634` calls snapshot with previous props/state and later supplies stored result; `EffectOrder` checks equal recorded payload and order conditional on occurrence. Constant snapshot passed primary and caller; altered runtime snapshot rejected in six-word replay (R-131 and LLP 0312 B3). | Freeze independent old publication, validate user snapshot data projection and mandatory snapshot/didUpdate under trigger guards; keep pre-mutation host and callback-after-lifecycle distinct. |
| S27-08 / 0312 B5–B7 | Follow-up service and additional lifecycle topologies | Open limit | `ReactCompositeComponent-test.js` render-phase setState warning, `ReactIncrementalUpdates-test.js` callbacks enqueued by callback wait until later commit; `FollowUp` and named caller; R-131. | Relate admission/priority/service and commit order for several follow-ups and prove request provenance; add StrictMode, hidden lifecycles and throwing phases with error-boundary premise (LLP 0023). |
| S27-09 / 0313 | Nonenumerable own-key comparison asymmetry | Open limit · observed edge | `shared/shallowEqual.js:18–48` compares enumerable key-list lengths then `hasOwnProperty` and values on right. LLP 0313 B1 reports no render for `{x:1}` to object with enumerable `y` and hidden `x`, render in reverse, pin/release both modes and hosts. `ClassShallow` projected key sets omit the distinction; R-132. LLP 0313 limits its model to the projected enumerable record domain. | Extend asymmetric observation or explicitly constrain each proof to stable data records with all own string props enumerable. Add permanent regression fixture and independently test getters/proxy/identity/type gates when claimed. |
| S27-10 / 0314 B1–B3 | Joined class/root publication and independent acknowledgment | Open limit | `ClassReconciler!AcknowledgedFrame,RepreparedFrame,WholeFrame`; G all-callback fixture derives applied IDs from callbacks; internal root acknowledgments and normalized layout logs lack independent React probe. R-133 records separate historical guard correction. | Map actual instance state, host mutation, current root and callback-free ID selection independently; extend to mount/unmount, other children, commits across roots and passive work. |
| S27-11 / 0314 B2/B5 | Recursive submission allowed after seal in historical model | Existing ruling | R-133 records two-request `RepreparedFrame` failure and phase-guard fix, with reintroduced late-write mutant. React class source `ReactFiberClassUpdateQueue.js:487–688` describes same-scan append. | Preserve the cutoff relation and caller interruption; an equivalence proof still owes handling arbitrary interleavings. |
| S28-01 / 0315 B1–B3 | Arbitrary array traversal and public Children inputs | Open limit | `react/src/ReactChildren.js:155–360` `mapIntoArray`, count/forEach/toArray/only; `ChildrenTraversal` and R-134. `9adfb216` restores `empty` as configured name; fixture is top-level null. | Prove ordered recursion over all admitted finite arrays and special empty values; add direct undefined, Fragment to only, iterable/lazy/thenable completion and rejection branches. |
| S28-02 / 0315, 0325 | Faithful generated keys and path identity | Open limit | `ReactChildren.js` `escape`, `escapeUserProvidedKey`, `getElementKey`, `cloneAndReplaceKey`; `ChildrenContract`, `ChildrenMapping`; R-134/R-146. Replay grammar is only simple lowercase explicit keys and single-digit indexes; key-path negative control removes a nested segment. | Represent explicit empty key separately from absence, encode escaping for delimiters and base-36 indices, prove disjointness and round-trip validity; distinguish runtime element keys from abstract visit/non-element paths. |
| S28-03 / 0325 B1–B4 | Mapper replacement and multiple occurrences | Open limit | `ReactChildren.js:195–258` composes original and callback-result paths and recurses returned arrays; R-146 four replay shapes, four mutants, one callback occurrence per word. | Prove ordered flattening and no path collisions across several source occurrences, nested returned arrays and key changes. Record element ref/identity and state continuity separately. |
| S28-04 / 0316 B1–B3 | Refed grouping and absent vs explicit empty key | Open limit | `ReactChildFiber.js:1851–1859`; `FragmentNormalization`, R-135 and four unrefed runtime pairs. Refed branch, including defined null ref, currently reaches the model only; the key sentinel is empty string. | Exercise defined and null ref and explicit empty key with retained-instance/descendant probes; preserve the guard and identity mapping. |
| S28-05 / 0316 B2, 0315/0325 | Rewriting wrappers without changing descendant lifetime | Open limit | `ReactChildFiber.js` top-level unwrap and keyed sibling reconciliation; LLP 0025 `ChildReconcileContract` consumes one outer descriptor in `FragmentNormalization`; R-135. | Map retained outer identities to descendant state both directions, covering mixed sibling order, type/key changes, nested group depths and render/discard history. |
| S28-06 / 0324 B1–B3 | Active Fragment listener cleanup on full unmount | Open limit | `ReactFiberFragmentInstance.js:62`, DOM host `ReactFiberConfigDOM.js:3924–3938`; `FragmentListeners!LiveAttachment` models unmount, caller unmounts after once consumption (R-145). The isolated JSDOM observation below uses a live normal registration and two retained nodes. Both pinned and release dev/prod clear the ref and retain only the pre-unmount call. | Promote the scratch evidence to a permanent caller/replay with an explicit late-dispatch control. Preserve separate observations for live child deletion, explicit removal and whole Fragment unmount. [LLP 0324](../../llp/0324-dom-fragment-listeners.explainer.md#rulings) records the targeted result. |
| S28-07 / 0324 B1–B2 | Props/options, multiple listeners and Fragment host topology | Open limit | `ReactFiberConfigDOM.js:3046,3894–3960`, `ReactDOMFragmentRefs-test.js` “adds an event listener to a newly added child”; single normal/once listener and direct dispatch in R-145. | Validate multiple callbacks/type/capture combinations, abort registration, nested host targets, native/reentrant propagation and once cleanup under those cases. |
| S28-08 / 0324 and renderer map | Other Fragment operations | Deferred change | `ReactFiberConfigDOM.js` `FragmentInstance` implementations and intersection cleanup; R-145 credits ref and listener word. | Add independent cases and contracts for focus, visibility, measurement, observer and portal behaviors if these operations enter scope. |
| S28-09 / 0317 B1 | Memo dependency arity/presence and hook cache lifetime | Open limit | `ReactFiberHooks.js:455` `areHookInputsEqual` (dev length diagnostic, compared prefix), updateMemo/updateCallback; R-136 equal arity when both lists are present. | Cover invalid changing arity/presence separately from ordinary omission; observe StrictMode invocation counts, hot reload and discarded/suspended cache lifetime. |
| S28-10 / 0317 B2–B3 | Memo component work source and comparator effects | Open limit | `ReactFiberBeginWork.js:478` scheduled work/context, ref and compare gates; `Memoization!ComponentDecision` and R-136. Fixture's work case combines dispatch and root update with no independent work-lane observation. | Separate local work, context, ref and parent props; capture comparator invocation order/side effects and retention across overlapping attempts. Require functional equivalence independently of optimization. |
| S28-11 / 0326 B1 | Static JSX singleton array projection | Existing ruling | `react/src/jsx/ReactJSXElement.js` static JSX path; R-155 corrects earlier flattened observation and adds brand and array shape to replay and invariant. R-147 bounds fields and cases. | Preserve same observation in historical archive and current-pinned builds; arity beyond singleton remains open. |
| S28-12 / 0326 B1–B3 | Constructor rewrite and brand/JS inputs | Open limit | `ReactJSXElement.js:291,610,770,897`; `ElementRecord` R-147/R-155. Public client replay covers ordinary fields, brand, one child and dev diagnostics for spread fixture. | Derive equivalence across JSX/create/clone inputs with override and spread order, coercion, defaults, special keys, descriptors, multiple children, server dispatcher, invalid-elements and warning/identity observations. Brand equality alone cannot establish authenticity. |
| S29-01 / 0318 B1/B4 | Effect Event cancel-to-publication correspondence and eventual service | Open limit | `ReactFiberHooks.js:2809–2843`, `ReactFiberCommitWork.js` event update in commit; `EffectEventCaller` cancels one attempt; R-137 replay holds a descendant and completes that update, observing body from insertion onward. | Add live discarded candidate branch with both retained wrappers, then prove publication progress only under explicit render/commit service assumptions. |
| S29-02 / 0318 B2–B3 | Multiple Effect Events, Activity and escaped references | Open limit | Same hook source plus reconciler commit and Activity; `4ef5bb8b` checks every render-call rejection in the word; R-137 one mounted hook, new wrapper token and shared implementation. | Prove ownership per hook/lifetime, invocation context, stable function-body mapping and boundaries through hide/reveal and unmount. |
| S29-03 / 0319 B1–B4 | Full ID correspondence and uniqueness domain | Open limit | `ReactFiberHooks.js:3584–3624`, `react-server/src/ReactFizzHooks.js:803`, tree-context/ID helpers; `UseId` tuple equality and R-140 two fixture shapes. | Map real server/client tree paths and occurrence/index counters, long encodings, hydration mismatches and other dispatchers; state the namespace/prefix and root-identity premise before claiming uniqueness. |
| S29-04 / 0320 B1–B3 | Outer act scope availability versus asynchronous drain progress | Open limit | `react/src/ReactAct.js:29,269`; `ActQueue` no fairness and `ActQueueCaller` fixed nested awaited scope; R-141 replay three effects in dev. | Map callbacks, continuations and resumed work to abstract jobs. Derive fairness/service with task and microtask boundaries, and a settlement premise for awaited scope. |
| S29-05 / 0320 B1–B2 | act overlaps, rejection, diagnostics and suspended continuations | Open limit | `ReactAct.js` scope depth checks, error aggregation and suspension-aware flush; R-141 leaves these open, production omits entry. | Add separate failure/return/continuation traces including queue recovery and duplicate calls, without changing the successful-job abstraction. |
| S29-06 / 0321 B1–B3 | Profiler timing attribution and callback service | Open limit | `ReactFiberCommitEffects.js:933–1020` and `ReactProfilerTimer.js`; R-142 and `21977929` actual published callback check. Two ordinary commits; production only passive work. | Observe nested timers, interrupted attempts, nested-update phase, optional callback fields and service ordering with independent time bases. Commit availability alone cannot guarantee callback delivery. |
| S29-07 / 0322 B1–B4 | Shared compiler cache and authored pairing premises | Open limit | `ReactFiberHooks.js:1210` copy/sharing policy; `CompilerCache` mounted shared alternate uses partial visits; R-143 replay covers only actual copy-on-write dispatcher. | Pin an actual sharing-enabled build and compare pre-mount versus mounted suspension. Derive fixed call order, arity, dependency completeness and paired writes from generated code before inferring equivalence. Dynamic size/hot reload need separate cases. |
| S29-08 / 0322 and package map | Compiler transform, diagnostics, compatibility and tooling | Deferred change | R-121/R-148; compiler workspace/package entries and source fixtures versus `react/compiler-runtime` useMemoCache model. | Independent observables for compiled program equivalence, diagnostic output, pre-native helper and tooling scope. |
| S29-09 / 0323 B2 | Old capture exactness | Deferred change · model coverage gap | DOM host `ReactFiberConfigDOM.js:2181` view-transition update boundary; `PublishedCapture` checks destination/types but never exact `before`; `CallbackPhase` uses emptiness. A scratch primary control substitutes a wrong nonempty prior value yet passes primary, alternate and caller. Runtime `observe.mjs` and matcher sample and check exact before/after. R-144. | Retain a separate sealed pre-mutation host field and compare exact old capture; add old-value negative replay and a nonempty-to-different-nonempty case. |
| S29-10 / 0323 B3 | Enter/exit occurrence, host timing and scheduler progress | Open limit | `ReactFiberCommitViewTransitions.js`, host transition lifecycle, `CallbackPhase` constrains only reported callback; R-144 mocked host work resolves, replay waits for both callbacks. | Check required callback occurrence under explicit successful transition premise, suppression/skip/error cases, nested capture, CSS/animation and overlap; model delivery service separately. |
| S29-11 / 0323 B4–B5 | Valid no-work gesture and strength of standalone property | Deferred change · model coverage gap | `react/src/ReactStartTransition.js:120–185`; current fixture observes one scope call and no new capture for `{currentTime:0}`; R-144. Scratch control rejects valid supported gestures but satisfies primary/alternate; caller rejects it on `CallerOutcome`. The caller and replay already cover one word. | Tie the action's validity input to the exact output if standalone credit is desired; preserve distinct scope-entry guard and returned cancellation observation. |
| S29-12 / 0323 B4 and LLP 0013 | Workful gesture timeline and animation-driven cancellation | Open limit | `ReactStartTransition.js:120–185`, DOM host `ReactFiberConfigDOM.js:2614`; R-127/LLP 0013 check a separate gesture lane admission profile, R-144 no-work entry. | Relate timeline state and scheduled lane to commits, animation, cleanup and cancel ordering under a real host. The no-work provider does not exercise timeline progression. |
| S30-01 / 0328 B1–B3 | Hook ownership, registration/event ordering and root provenance | Open limit | `react-devtools-shared/src/hook.js:208–319` publishes mutable registries, accepts arbitrary keys via `getFiberRoots`; `DevToolsHook` assumes admitted registered IDs and projects completed operations; R-159. | Establish ownership across extension and consumers, root/fiber token provenance, behavior at synchronous registration listeners, exception and reentrant handler boundaries. Compare relevant React outputs with and without instrumentation if claiming transparency. |
| S30-02 / 0328 B2–B5 | Reconciler callback schedule, priorities and complete invocation | Open limit | `ReactFiberDevToolsHook.js` and `ReactFiberWorkLoop.js` passive completion; `DevToolsHookTrace` accepts four supplied 16-row fixture words, with mode-specific assertions outside TLA. See P7 DevTools log. R-159; R-129 gives finite-word credit. | General oracle for interleaved roots, priority/capture, eligibility and effect/deletion scheduling; derive callback availability and service independently of the hook's receive steps. |
| S30-03 / 0328 B2–B5 | Post-commit after host-child deletion without passive user effect | Existing ruling | R-160 MODEL-ERROR in initial expected word. `ReactFiberFlags.js:122` includes ChildDeletion; `ReactFiberWorkLoop.js:4874` notifies after passive flush. P7 isolated deletion control rejects loss; actual a/c sequence includes unmount, commit and post-commit. | Preserve both attached and unattached cases and destination preservation; broaden passive schedules under a separate correspondence. |
| S30-04 / 0328 plus scope note | Real backends and frontend/transport | Deferred change | Q57 optional add-on; `react-devtools-shared/src/attachRenderer.js:29`, `src/backend/index.js`, backend Fiber/Flight/legacy branches; R-159 injects recording attachment. Plan 15 has no core dependency. | Separate late backend connection/initial operations, supported-version routing, real Fiber/Flight/legacy diffing, profiler data, console/settings/listener/bridge/front-end behavior and deployments. |
| S30-05 / 0328 B4–B5 | Rewrite correspondence and unbounded verification | Open limit | `DevToolsHookCaller!CallerAvailability`, `DevToolsHookTrace!Replay` compare delivered calls and projection; `hook.js:208–319` exposes registry point-in-time changes; R-159 finite only. | Provide stable identity mapping and match every observable point including reentry if admitted; supply library call specification and parameterized induction for renderer/root/token counts and histories. |
| S31-01 / 0329 B1–B2 | Equality adapter and coherence across different selectors | Existing ruling | R-161 MODEL-ERROR compares integer to reserved string sentinel in `ExternalStoreContract`; now injectively maps bits to off/on. `ReactFiberHooks.js:1945–1977` compares live getter to saved value and requests SyncLane; replay emits [1,0]. | Use leaf snapshot/read/request relations, not the equal-readers composition when functions select different fields. More selected values need a preserving domain map. |
| S31-02 / 0329 B1–B2 | Selector write/notification and publish correspondence | Open limit | `ReactFiberHooks.js:1945–1977`; `SelectorStore!Write,Present` and `ExternalStoreContract`; R-163 pinned batched words. Actual notifications, snapshot version and owed token retirement are assumptions/projection. | Prove each concrete step maps to write, publication or stutter. Preserve Object.is and read versions, justify atomic notification and frame projection, or model interleaving/stale-read retries. |
| S31-03 / 0329 B4 | Stale repeated frames and replay input completeness | Existing ruling | R-165 MODEL-ERROR corrected: `SelectorStoreTrace!Receive` always checks frame, while `drained` verifies observation and leaves `owed`. `replay.mjs` and P7 library logs reject forged repeat and altered drain. | Keep full frame capture/prefix coverage as fixture premise; passing enables supplied rows and cannot assert all owed tokens have drained. |
| S31-04 / 0329 plus LLP 0019 | Selector domain, subscriptions and wrapped implementation | Deferred change | R-001 silent-write boundary and R-152 wrapped shim; `use-sync-external-store/src/useSyncExternalStoreWithSelector.js` stores per-getter selection, `ReactFiberHooks.js:1945` is native reader. R-163 two mounted scalar subscribers. | Extend own case for cached objects and memoized identity, changing getter/subscription, silent writes, server snapshot/hydration, several roots and actual shim/selector package if in scope. |
| S31-05 / 0329 B3–B4 | Coalescing, revert and selector service | Open limit | `SelectorStore!ChangedReadersOwed` retains earlier tokens after revert; P7 reachability log witnesses both explorer profiles and valid trace prefix. `SelectorStoreCaller` availability and R-163 are finite facts. | Prove sampled notification/commit service and warranted coalescing with an explicit scheduler/fairness premise, including cases where selected values revert and no visible frame changes. |
| S31-06 / 0330 B4 | Pending guard attached to a publication | Existing ruling | R-162 MODEL-ERROR corrected using pre-drain peek from pinned replay; `CacheRouter!PendingUntilReveal` attaches to the incomplete publication, and ready-but-unrevealed pending frame is reachable in both profiles (P7 reachability log). React `ReactFiberHooks.js` useTransition and Suspense render hook. | Preserve consecutive peek and drain and do not turn the named drain condition into an invariant between settlements or publications. |
| S31-07 / 0330 B2/B6 | Navigate before first mounted content | Existing ruling | R-164 MODEL-ERROR corrected by guard. `CacheRouter!Navigate`, `CacheRouterTrace!Receive`, `replay.mjs` attaches router control in layout, and negative pre-mount word passes only with guard removed. Settlement before mount is separately possible in exploration. | Preserve distinct prerequisites for navigation and settlement. More root/router initialization strategies require own domain and fixtures. |
| S31-08 / 0330 B1–B4 | Update/settle/publish step correspondence and boundary identity | Open limit | `ReactFiberHooks.js` transition setter, `ReactFiberBeginWork.js` Suspense fallback/reveal; `CacheRouter!Present` plus `SuspenseContract`, `SuspenseTransitionsContract`, `TransitionsContract`; R-163 eight traces. Completion and work classes are inferred; replay derives boundary identity from fixture topology. | Project actual effective navigation and keyed promise readiness/settlement inputs, relate host frames and stutters at each step, independently justify completion, lane, started/unfinished sets and stable boundary identity. |
| S31-09 / 0330 B1/B3 | Router cache and request domain | Open limit | `CacheRouter!Settle,Present`, R-163 one monotone successful value per key. `replay.mjs` uses stable per-route promise and one Suspense boundary; latest-/obsolete-first settlement permutations and cache revisit. | Add generations to exclude stale overwrite or reveal, and check invalidation, retries/rejection, urgent navigation, replacement/nested boundaries, initial fallbacks and more route/state/schedule counts or reduction. |
| S31-10 / 0330 B5–B6 | Router eventual reveal, resource and retry service | Open limit | `CacheRouterCaller!CallerCanNavigate` checks enabled five steps; `CacheRouterTrace!ReplayRouter` checks legal prefixes and authored drains; R-163 and P7 prefix control. React Suspense path requires a ping and scheduler service after resource readiness. | Prove settlement, ping/retry and transition service separately, with assumptions for superseding intent and work admitted after readiness. A finite matching drain does not supply eventual reveal. |
| S31-11 / 0329–0330 and Plan 16 | General consumer verification and exact finite credit | Deferred change | Q69/R-163 and `tree/l5/library-contracts/public-contracts.mjs` check import paths and lexical boundary, never a semantic implementation refinement; [Plan 16 scope](plan-16-library-contracts-scope.md) inventories public assumptions. | Require each new consumer to specify captures, observations and action simulation, prove preservation of domain assumptions, and justify finite bounds or reduction and service. Plan 16 grants no extra Flight credit. |

#### Targeted evidence for the platform dispositions

The Fragment probe used JSDOM, a fragment ref, and two button nodes.
It registered a normal native click listener through the ref, dispatched
once to the first button, unmounted with the registration live, then
dispatched to both retained DOM nodes. The listener log was `["a"]`
and the ref was cleared in development and production on both the
pinned DOM build and React 19.3.1. The model and gate keep their
existing fixture word.

The following controls used Everystate 0.4.7 on scratch copies of the
P11 model files with their existing configs. A passing altered model
identifies a gap in the named check rather than a React runtime failure.

| Item | Scratch edit | Result |
| --- | --- | --- |
| S27-02 | In `ClassQueue!Publish`, reverse `candidate.result.callbacks` when assigning `layout'`. | `ClassQueue.alt`, `ClassQueueCaller` and `ClassReconciler` pass at 25,117, 11 and 739 distinct states. |
| S27-06 | In `ClassLifecycle!RenderEvents`, remove the `will-receive` and `will-update` event branches. | Primary and caller pass at 276 and 13 distinct states. |
| S27-07 | In `ClassLifecycle!Seal`, supply `<<0>>` in place of the old props, state and host view when snapshot is due. | Primary and caller pass at 276 and 13 distinct states. |
| S29-09 | In `ViewTransitionCommit`, substitute `"wrong-old"` for each nonempty old capture while keeping empty capture unchanged. | Primary, alternate and caller pass at 417, 26 and 10 distinct states. |
| S29-11 | In `GestureNoWork`, yield `"reject"` whenever gesture support is on. | Primary and alternate pass at 278 and 26 distinct states. Caller rejects with `CallerOutcome` at position 9. |

### P8–P10 · Flight capture, streams and mixed roots

In this section, **H** names React `f732f2ad70f3334c7631b4cf7da413b0471521ea`
and **C** names the current [React pin](../../react.sha). **Server** and **Client**
refer to `packages/react-server/src/ReactFlightServer.js` and
`packages/react-client/src/ReactFlightClient.js`. **NodeClient** refers to
`packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js`.
The browser, Node and DOM tests are `ReactFlightDOMBrowser-test.js`,
`ReactFlightDOMNode-test.js` and `ReactFlightDOM-test.js` under
`packages/react-server-dom-webpack/src/__tests__`. Models are under
[tree/l4/flight-wire](../../tree/l4/flight-wire) unless another path is given.

#### S32 · Pressure projection, collections, same-cut callbacks and metadata

1. **Capture-role pressure projection (0192, 0193, 0241) — retain open.** Server H:8001 onward flushes imports/hints/regular rows and detaches on capacity; retry may insert a ledger row before the queued model suffix. `FlightCaptureRootPressure` checks 72 layout/write-vector/focal choices; `FlightCapturePressureRoles` checks 104 projected selections and the transport, client, no-post-close and service properties. The archive at `d5a96215^` and `capture-pressure-source` sample actual views in six schedules, including the root stop, late retry and last payment. Q48 conserves its modeled accounting, and Q69 credit uses the sampled roles. Prove a view-to-row map for all supported crossings, preserving accepted bytes, queue priority, retirement and drain, and couple that map to the full workload before broadening credit.
2. **Joint pressure and first-result/second-result ordering (0249 B5, 0276) — retain open.** Server H:8001 and Client H:1014, 2664 give flush order and lazy result dependencies. `FlightJointProduction#PressureReadiness` covers the four matched root-field-home words and permits the state with the first result owed and the second granted. `joint-production-source` samples the count after an event-loop turn at the short-definition cut; both archived positive writers and accepting controls complete (R-106 Row 81). Keep the exact cut as replay evidence and prove the transfer for additional field homes, release orders, sequence roles, partitions and pressure schedules with per-site dependency and callback logs.
3. **Bare-first shared Map and Set (0249, related 0238/0210 identity assumptions) — retain existing failures.** Server H:4346, 4371 and Client H:2891–2900 separate a bare constructor marker from an existing registered field path. BrowserTest H:1757, 2725 provides adjacent outline and Map cases. The tested bare-first and field-first orders converge on contents and differ in identity; the former can pass the written closed-outline admission test. R-093 and R-106 Rows 54/81 plus `docs/support/flight-q69-producer-dispositions.md` give the concrete outcomes; R-156 replays the enrolled failures at C. Keep the registered-home model credit, prove the actual registration precondition or revise admission under a separate decision, and carry both Map and Set directions in any proof.
4. **Same-cut callback order (0238) — retain open.** Client H:723, 785 and 1014 give listener wake/ready paths; NodeClient H:72–91 gives the byte callback. `FlightJointRoot` checks three words, FIFO, projection and six grants under fairness. The archived Joint Root source launcher and current `joint-root-source` check indexed values and counts at each cut, then sort indices for the exactly-once check. Preserve the Q69 bounds and add a time-ordered, registration-tagged log if comparing order within a cut.
5. **Concurrent distinct metadata-alias registrations (0251) — retain open.** Client H:723, 2664, 5200 and 5327 are relevant to shared listener identity, owner resolution, debug and console replay. NodeTest H:1201 and 1295 exercise separate debug transport. `FlightMetadataLedgerBound` and `metadata-ledger-source` cover eight words, the two replay settings, endpoint readiness, and designated early/late demand with one projected Promise service role. The restored historical development launcher is `check-flight-metadata-ledger-source.mjs` in `d5a96215^`. Keep Q69's ancillary-role credit and test simultaneous registrations through both aliases, host readiness, shared result identity and one service event per registration through the main-end/late-total cut.
6. **Metadata host variants (0251) — retain open.** NodeClient H:111 passes an undefined temporary reference set while the Node server exposes the option at H:157 and 195 in `packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js`. The same ledger model and replay use ordinary outline lookups, the patched eight-word development family and no component-performance timing pair. Establish distinct writer and service correspondence for other ledger types, flags, producer orders and projections. A temporary-reference claim requires a separately admitted client boundary under Q18.
7. **Capture/addressable family generalization and renderer consumers (0188, 0192, 0193, 0210) — retain open.** Server H:1699 and Client H:1014, 1337, 2664 separate publication, initialization and path lookup. `FlightDensePromise`, `FlightCaptureFamily`, `FlightCaptureRootPressure` and `FlightAddressableDAG` plus the archived `d5a96215^` launchers give fixed alias, registry, close and service bounds, including rooted/floating first publication and delayed demand. R-088's renderer result is separate. Preserve the obligations for repeated subscriptions, other strings and larger arrays, distinct tasks, other graph shapes/homes and producer/ledger families, changed configurations and hosts, forwarding and active ledger use, reentry, wider byte partitions, abnormal or partial end and renderer demand. Prove each writer and owner/service projection and qualify actual renderer submissions before making a lift.
8. **Successful joint-production families beyond registration fragment (0249) — retain open.** Server H:1699, 1993, 4346 and 4371, Client H:2664 and 4096, and BrowserTest H:2183 provide the relevant Promise, outline and iterator source. The 52 ordinary table words and configured extra words, `FlightJointProduction` and matching `joint-production-source` supply finite coverage (R-106, R-153), with the symbol first in the ordinary words. Further DAG and outline orders, first-discovered nested Promises, Date/symbol positions and identities, long-text and binary reservations, return trees, sequence lengths, reader counts and call timing need compatible producer, retained service and (for rejection) E publication evidence. Match actual retained homes and admitted call vectors before increasing the family.

#### S33 · Native byte, sync and async sequences, and paired buffers

9. **Byte E at a fulfilled offset (0211, 0257) — retain open.** Server H:1872 onward and Client H:880, 3980–4070 route byte work and local error. BrowserTest H:2013 and NodeTest H:488 illustrate adjacent stream behavior. `FlightNativeByteProducer` and `native-byte-producer-source` check four successful authors, 177,159 default/minimum-one BYOB schedules and 457 controls on C, with the original H audit in `flight-wire-round-3-evidence.md`. R-094/R-102/R-104 and R-153 retain the error gap despite local E and interrupted EOF controls. Compare two concrete runs of the same reader program through E at the same fulfilled-byte offset, retaining all bytes, settled read shapes, errors and capability.
10. **Native byte cancellation and sibling effects (0257) — retain open.** Server H:1872–1992 and NodeTest H:488, 553 cover producer and transported cancellation paths. The successful native-byte model/replay owe a drain through C. The object-local cancellation model `tree/l4/flight-object-cancel/FlightObjectCancel.tla` and its historical Row 66 evidence cover a distinct post-close discard case (R-104). Establish the byte-specific cancel program, pending and later read settlements, producer propagation and sibling effects across normal and abnormal completion.
11. **Pending empty BYOB at C (0211, 0257) — retain open.** Client H/C:3980–4070 creates the byte controller and closes it; the H Node stream tests at 234 and 1392 cover different host paths. `FlightNativeByteProducer` permits BYOB call with remaining/queued bytes or after C, and the C replay's empty-pending pre-C read is default mode. R-104 explicitly retains the empty BYOB case. Establish native settlement after C and EOF for an admitted minimum-one empty pending read, then define the state and service behavior before considering other minima, capacities, views or live header/cross-row cuts.
12. **Joint async sequence trace (0250) — retain open.** Server H:1993 and Client H:4096, 6188 connect iterator writers, cell selection and concrete dispatch. BrowserTest H:2183 checks a narrower public stream. `FlightRecordYieldSlices`, `FlightMixedOwedMain`/ `FlightMixedIteratorSlices`, the B35/B37 Blob programs and their source cases at repository `746fe5b` and on C give separate exact framing and owed-call projections. R-105 and R-153 retain wider successful and rejecting correspondence. Capture a common native run with synchronized writer/block availability, parser cuts, calls, initialization, callbacks and EOF, and preserve per-reader and shared-cell service when broadening. Keep the Q64/Q65 counted failures.
13. **Sync iterative producer and identity extension (0240) — retain open.** Server H:4425 and 5167 and Client H:2664, 3045 anchor the iterator, outline and decode paths. The standalone `sync-iterable-bound` and `sync-iterable-source --row-bound` cover 28 initial profiles in the self and distinct recipes, including a retained cursor and the ordinary alias. LLP 0131 and the R-088 boundary preserve the wider premise separately. Require new writer/identity evidence for other graphs, reference placements, shapes, pressure and build configurations.
14. **Paired stream buffer isolation (0259) — retain blocked under R-100.** NodeClient H:72–91 forwards delivery views; Client H:3789, 3980 and 6188 process a binary view and enqueue it; NodeTest H:1392 covers a different Web Streams buffer-pool regression. The snapshot `cda79ba`, audit `7ad0398` and unintegrated `fa03a8e2` preserve two words, a 105-order abstract product, 243,750 states, ten faults and six witnesses, conditional on isolation. Copying one callback prefix once still leaves subviews sharing an allocation, so enqueue may detach retained sibling views. R-100/R-104 Row 70/R-153 preserve the runtime stop. The Q70 end review accepted the data-ownership assumption as a boundary, with no landed checker or runtime credit. Require an admitted B1 lifetime/exclusive-storage contract or proof and a completed same-program trace of both native default drains, before varying authors, pressure or service. No landed Row 70 checker.

#### S34–S35 · Mixed roots and repeatable readers

15. **Renderer and per-site grants at EOF-first (0156 B47, 0157 B29) — retain open beyond the exact relay.** Client H:4096–4255 provides the iterator controller and BrowserTest H:2183, 1206 and 1236 illustrate iterator and Promise consumers. The locally indexed React `Docs Suspense#caveats` gives adjacent rendering context. `FlightServicedAlternate` and its alternate, `docs/support/flight-demand-render/serviced-list.mjs` in `9637fcccd3b7` with `alternate-callbacks`, and R-105/R-088 cover selected submission/callback/commit programs and timings. Both exact alternate variants admit EOF before first demand. At that cut LLP 0162 B1's root-only capture contributes zero iterator positions. Require a separately serviced complete-list submission and per-site grant/registration-to-read/commit mapping for the requested causal cut. Preserve rejecting, other reader-program and host-effect exclusions.
16. **Hint execution context, order and erasure (0156 B12–B26) — retain source-only.** Server H:1129 resolves the request; H:6203, 4103 and 8050 give symbol allocation/import priority; `packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js` H:41 is the hint entry. DOMTest H:1958, 2076 and BrowserTest H:1803, 1867 demonstrate narrower contexts. `FlightIteratorHintsFlush` (including gap) and `FlightHintResplit` under R-109 check fixed cases. The B13/B14 mixed proposals have no corresponding runtime probe. Establish P-ALS for post-suspension/off-root sites, KH ordering for root-method or alongside-`h` sites, malformed/leading-dollar dispatch semantics where admitted, and an actual writer/re-split and per-site observation map for the wider MH/MXH/MBH and ordinary/Blob/long-text/undefined/number/BigInt/Date/shared-Promise extensions. No host-effect lift.
17. **Default development null lookup and separate debug service (0156 B27–B36, 0157 B13–B19) — retain source-only.** Server H:7431 is the Promise reaction lookup, H:8239–8245 separates main and debug shutdown; NodeTest H:1201 and 1295 shows actual debug channel use, not the NL premise of this author. LLP 0114 B1/B4 gives a sufficient host setup and the open non-null branch. Mixed archives at `9637fcccd3b7` exercise fixed production author/reader programs (R-128/R-129), while the metadata model samples another patched development author. Demonstrate actual NL and DI for the named unpatched default profile, or prove the non-null/debug reaction and service cases; preserve independent counters and readiness for both endpoints.
18. **Mixed-root producer and ledger correspondence (0156 B2–B12 and B27–B39) — retain source-only transfer.** Server H:1390, 1446, 1471, 1993, 3433, 4496 and Client H:1337, 4096 expose shared state, tasks and read ownership. `FlightMultiHandle` and `mixed-iterators-source` check fixed main/alternate/zero producer and site facts; `9637fcccd3b7` retains the replay (R-105/R-128/R-129). Prove per-handle projection and positional ID/accounting where identical row records can recur, job isolation, and ledger flag J1–J6 with the same rows and waits. Treat authored ledger/cache effects, first-seen yield aliases, Date value/identity, mixed development metadata/Promise/Blob classes, live pressure, rejection/abort, and excluded endpoint/module/taint lanes as additional premises. Keep B27–B39 as class-specific proposals, including whole-return, shared and invalid Date boundaries.
19. **Reentrant fill and close loop (0156 B6, 0157 B4–B7) — retain open.** Client H:723, 1002, 1014 and 4096–4255 show synchronous wake before the writer advances, latch/terminal write, reserved suffix and fast paths. The B42/B44/B45 callback checks and `FlightRepeatableReaders` B9 cover fixed direct/assimilation programs or dispatch-boundary states; archive `9637fcccd3b7`, R-128/R-129. Relate every nested same- or sibling-handle call to the interrupted state, preserving the written cell, frozen length, independent cursors, served identities, later callbacks and restoration after wake. Non-returning or throwing callbacks need their own contract.
20. **Mixed iterator writer, framing and ledger projection (0156 B3–B5/B43, 0157 B3/B8/B25) — retain open.** Server H:1993 and 8001 produce and flush per-handle blocks; Client H:6188 parses byte slices, including an empty length row needing a successor byte. `FlightMultiHandle` counts whole rows, `FlightMixedIteratorSlices` checks the captured main words and `mixed-iterator-slices-source`/the archive exercise real cuts (R-109/R-128/R-129). Prove that concrete jobs, counters, physical views, pending units, drain and byte dispatch lower to per-handle whole-row projections with each definition installed before use. Include empty pairs, duplicate-record occurrences, UTF-8 splits, cross-row batches and relevant production/development writer variants.
21. **Initialization and callback service (0156 B7/B41–B46, 0157 B6/B23–B28) — retain open outside fixed programs.** Client H:723, 785, 1014, 1337, 4096 and BrowserTest H:2183 cover lazy recipe and stream behavior. `FlightMultiHandle` and `FlightRepeatableReaders` completion tag predicates omit full EOF/writable/init service. `FlightMixedOwed`/`FlightMixedOwedMain` add exact all-initialized obligations, with main recording served registration IDs and alternate folding passive service into dispatch/attach. `FlightMixedCallbacks`, `FlightMixedCallbackPair` and the site-pair launchers in `9637fcccd3b7` add selected log and native jobs (R-128/R-129). Prove actual service for each admitted call, direct registration and native job, including shared cells, delayed attachments, fast extras and EOF; require exact ordering independently where part of the observation.
22. **0157 B13, development MXD/MXD-P — retain source-only.** Server H:1993, 8001, 8239–8245 and Client H:4096 give start/ownership, flush, endpoints and cursor paths. B9 and archive `9637fcccd3b7` plus R-128/R-129 support fixed production bounds. Prove B2–B7 transfer under DX and each development flag/host/service profile, including late grants. The conditional and unpatched profiles have separate premises.
23. **0157 B14, arbitrary positive reader counts — retain source-only.** Client H:4096–4255 and BrowserTest H:2183 are the source anchors. B9 and B23–B29 replay fixed reader counts in `9637fcccd3b7` under R-105/R-128/R-129. Prove a reader-local cursor/alias and reentrant storage invariant plus owed service independent of count, including late readers.
24. **0157 B15, several development fields — retain source-only.** Server H:1993, 8001 and Client H:4096 route private controllers over shared allocation and queues. The fixed whole-row `FlightMultiHandle` and fixed repeatable archive programs (R-128/R-129) supply a comparison target. Prove a per-handle noninterference and shared-writer/endpoint invariant for k fields with positive counts.
25. **0157 B16, zero-reader development fields — retain source-only.** Server H:1993, Client H:4096 and 1563 separate continuing producer work, optional local demand and EOF. `FlightRepeatableReaders.zero.cfg` at the fixed B9 bound and archive cases leave development transfer open (R-128/R-129). Prove uncalled handles still drain and close under the same service assumptions without inventing a call or initialization debt.
26. **0157 B17, development root Blob/Date/symbol families — retain source-only.** Server H:4496 and 7431, Client H:2664, 2902, 3045 and NodeTest H:1201 supply host and metadata paths. `FlightRootBlobOwed` and the H root-Blob archive `bfff9d49` are fixed production evidence (R-105/R-128/R-129). Prove SB/MS, NL where applicable, Date-text/epoch and registry symbol observations, owner routing and cross-endpoint service before composition with the reader contracts.
27. **0157 B18, valid outcome Dates with repeatable readers — retain source-only.** Client H:3248's Date deserialization and H:4096 cell sharing ground the site-value and instance distinction. LLP 0126 B10 and `FlightRepeatableReaders` plus `9637fcccd3b7` bound the imported date/source and reader arguments under R-128/R-129. Prove freshness across distinct sites and sharing within the same handle/ordinal/path across readers, with host/date byte premises and completed-schedule preservation.
28. **0157 B19, outcome Dates with development root families — retain source-only.** Client H:2664, 3045, 4096 and Server H:4496, 7431 are the combined routing/lookup anchors. The H B17 source inventory and fixed production `FlightRootBlobOwed` / `FlightRepeatableReaders` profiles (R-105/R-128) bound the component evidence. Compose B17's root/host/endpoint proof with B18's outcome-slot Date relation and service, preserving the root and outcome alias partitions.
29. **0157 B20, production MXET/MXRET — retain source-only.** Server H:1993, 4496 and Client H:2902, 3045, 4096 give producer, constructor and reader boundaries. Root-Blob B37 and the `bfff9d49` H archive (R-105/R-128/R-129) check one fixed reader and no new per-slot Date alias law. Prove the B7 completed identity comparison and B6/B8 liveness for both production bases and the admitted root Blob debts.
30. **0157 B21, one X plus ordinary and outcome Date parts — retain source-only.** Server H:1993 and Client H:3045, 4096 give the same Date/cell routes. LLP 0156 B38 and the B9 zero/positive configurations and `9637fcccd3b7` archive (R-128/R-129) provide only the associated source cases and finite bounds. Map ordinary Date aliases and outcome-slot identity independently, then prove joint agreement and service for MXE1T and MXE1T0.
31. **0157 B22, one X plus root Blob and outcome Dates — retain source-only.** Server H:4496 and Client H:2664, 2902, 3045 and 4096 give the owner and cursor paths. LLP 0156 B39 and LLP 0159 B37, with `FlightRootBlobOwed` and `bfff9d49` (R-105/R-128/R-129), cover separate prose/finite components. Prove order/close and completed outcomes for MXRE1T/MXRE1T0/MX1RT/MX1RT0, including the zero-reader branch and host contingencies. The wider MX1 statement mentioned in B20 is unproved.

#### S36 · Iterator-site Blob outcomes

32. **Stable bytes and owner-local Blob construction/alias (0158 B1–B11) — retain open.** Server H/C:4496–4564 acquires the reader, accumulates windows and later retries the model. Client H/C:2664, 2902 and 4096 connect outlined dependencies, native construction and cells. `FlightOutcomeBlobOwed` B35 and historical `3b052d83` sample one whole yield plus a distinct whole return, each with one or two positive windows; the B35 replay has 48 runs, 24 fragmented projections (R-105/R-128/R-129). Prove host byte stability/ownership up to construction, one ready owner installation and one native instance at each designated site, dependent routing confined to that owner, and same-cell sharing versus distinct authored owners. Shared Blobs across slots/handles, File/subclasses/modified built-ins, failed/canceled reads, abort and unadmitted read/window shapes need their own contracts.
33. **Broader source families and footprint (0158 B12–B34) — retain source-only.** Server H:1993, 3433, 4496 and Client H:2664, 2902, 3045 and 4096 underlie the placement and Date/symbol/Promise transfer proposals. B35–B37 finite modules and archives `3b052d83`, `be844e8e`, `e370a16f` do not span the families enumerated in the LLP Model section. Keep the obligations for one or multiple Blob leaves, record returns, multiple/repeatable/zero-reader fields, mixed ordinary parts, Promise result leaves or whole results, Date identity across completed schedules, registry-symbol identity, and their stated compatible unions. B33 is an index of proposed footprints, and B34 still requires checked formal evidence and mutants under Q67. Prove the writer/host and owner/slot case once per constructor or interaction before computing family-level consequences.
34. **Common-run framing, callbacks and owed completion (0158 B35–B37) — retain open.** Client H:6188 and C:6189 mark the parser; H/C:723, 1014, 1337, 2902 and 4096 mark actual delivery and storage boundaries. `FlightOutcomeBlobOwed`, `FlightBlobOutcomeCallbacks` and `FlightOutcomeBlobSlices` model different event boundaries. The archived H source reports give 24 fragmented projected owed traces, 60 callback traces, and six landmark words respectively. The corrected slicing archive is `e370a16f`; `8e488018` has a fixture export/import mismatch. R-128/R-129 credit the stated predicates/traces. Build one correlated native trace across writer progress, owner IDs, framed byte availability, parser dispatch, calls, lazy initialization, listeners/native jobs and finish/EOF, with actual renderer submission where claimed. LLP 0271's archive `7f3295c9` supplies a separate selected render run. Preserve actual service and the same transport cuts in any rewrite comparison.

#### S37 · Root Blob fields and Promise results

35. **Root Blob writer, decoder, readiness and recursion (0159 B1–B19) — retain open.** Server H/C:1699, 4496 and H:8001 / C:8051 handle Promise, Blob and flush jobs. Client H/C:1337, 2328, 2664, 2891–2903 and 3045 implement initialization, reference waits, constructors and routing. `FlightRootBlobOwed` B37 and the H archive `bfff9d49` show direct-owner root grant versus independent Promise-result readiness, with C before root grant or Promise completion later (R-105/R-128/R-129). Prove pending-unit/flush and parser refinement, stable byte ownership, definition and owner installation, and the holder/list release induction under fulfillment and retry service. Keep every-word realizability open, as well as wider collection/holder placements, shared Blob/Promise constructors and host/failure/hint variants. Extend framing to long type text, empty windows, live pressure and other endpoints only with corresponding evidence.
36. **Root Blob leaf observation and authored Date identity (0159 B20–B28) — retain source-only.** Server H:4061 and 4332, C:4593 and 5306, plus Client H/C:3045 locate scalar tokens, text outline and the refreshed well-formedness guard. Use R-087 for record-only deletion and R-092 for its existing invalid-Date scope. The `FlightRootBlobSlices` B39 short-inline-type profiles and `9dd81ad6` H archive offer no nested leaf coverage. Prove long-text pair/placeholder and pending-charge rules at C, container-specific undefined behavior, numeric/key membership and BigInt rules, valid/invalid Date host and positional observations, and authored Date alias preservation. Keep nested invalid-Date authored round trip open separately.
37. **First-home and cross-holder aliasing (0159 B29–B36) — retain source-only.** Server H:1699, 4346 and 4371 select Promise tasks and collection lists; Client H:1337, 2328 and 2664 implement release and path lookup; BrowserTest H:2675, 2701 and 2725 exercise adjacent alias/collection behavior. The B37–B39 finite profiles, R-093/R-096 and R-106/R-156 are anchors, with failure classifications unchanged. A row-0 receipt alone does not establish initialized root, and receipt of a list alone does not establish readiness at its marker. Prove same-holder patch order, cross-holder first-home/path-read timing, ready one-time lists and shared Promise credit under actual byte cuts, batches and read orders. Preserve the input alias partition while keeping observed Date value rules separate.
38. **One root-Blob run refining B37–B39 and library/rewrite claims (0159 B37–B39) — retain open.** Client H:2664, 2902, 4096 and 6188 give owner dependencies, sequence driver and actual framing. `FlightRootBlobOwed` projects the grant into `FlightSurplusClient`; `FlightRootBlobCallbacks` observes second-yield demand and attachments; `FlightRootBlobSlices` has no application steps. Historical archives `bfff9d49`, `83e78e1c` and `9dd81ad6` preserve respectively owed, callback and framed-byte evidence. B38 checks six callback traces; B39 checks six normalized source words, 12,492 landmark edges and 12 projected traces. Under R-128/R-129 retain those scopes. Share a correspondence across concrete writer, parser, owner, demand, retained/fast ordinals, done/value presence, identity, service and EOF. Relate both implementations under the same admitted cuts and caller service for rewrite equivalence and preserve progress for each caller. Q60 wider justification and Q62 remain open.

### P11 · Final-tree lift (S38)

| Item | Disposition | Evidence and recorded scope | Applied change |
| --- | --- | --- | --- |
| P11.1 · History-free renderer domain and history-retaining counterexample | Existing ruling | [Q61](../../llp/0003-sources-and-rulings.explainer.md#q61) and [R-088](#r-088). The sealed opposite-order pair agrees on completed values and the history-free DOM. A layout-effect renderer records reveal order, giving `1,2` and `2,1`. The fixture and domain distinction are in [LLP 0111 B5](../../llp/0111-flight-quiescent-render.explainer.md) and [LLP 0162 B1, B8](../../llp/0162-flight-final-tree-lift.explainer.md). | None |
| P11.2 · L1, completed equality over all legal schedules of the fixed program | Open limit | [LLP 0162 B8–B10](../../llp/0162-flight-final-tree-lift.explainer.md#b9-the-reusable-rule) requires each call, complete decoded projection and observation under extra inert registrations. [R-128](#r-128) credits exact profiles only. The [paired replay](flight-demand-render/README.md) checks selected policies and byte cuts. Preserve the obligation for any library or rewrite that moves demand or submission. | None |
| P11.3 · L2/RJ, React work outside a Flight client step | Open limit | At React `bd1b10d8245d`, `ReactFiberWorkLoop.js`'s `attachContextPreservingListener` schedules the callback via a native Promise and settles without forwarding the wakeable value. It also has an explicit synchronous fallback without native promises or under the development act condition. The [paired replay](flight-demand-render/README.md) checks container writes during synchronous input, while [LLP 0162 B3](../../llp/0162-flight-final-tree-lift.explainer.md#b3-react-reads-a-chunk-and-registers-on-it) requires the property at every admitted React work boundary. | None |
| P11.4 · L1/L2 EX, all actual React registrations and deliveries | Open limit | [LLP 0162 B3](../../llp/0162-flight-final-tree-lift.explainer.md#b3-react-reads-a-chunk-and-registers-on-it) distinguishes extra registrations from actual renderer work. `ReactFiberWorkLoop.js`'s `attachPingListener` and `attachContextPreservingListener` distinguish internal listener handling from the witness callbacks in [the paired replay](flight-demand-render/README.md). Construct the registration and delivery correspondence before claiming callback coverage for an arbitrary schedule. | None |
| P11.5 · L3/RW/WS, stable fulfillment and non-mutating render reads | Open limit | Pinned `ReactFiberThenable.js` `trackUsedThenable` branches on status and returns the fulfilled value. [LLP 0162 B3–B4](../../llp/0162-flight-final-tree-lift.explainer.md#b4-settled-values-do-not-change) separately requires renderer writes and settlement stability to be accounted for. The pinned `ReactUse-test.js` basic Promise and multiple-component cases exercise those reads without establishing stability under every registration and transport step. | None |
| P11.6 · L4, declared observation congruence and own-key exceptions | Open limit | [LLP 0162 B5](../../llp/0162-flight-final-tree-lift.explainer.md#b5-congruence-of-the-declared-reads) and B45 distinguish an own dense index from `length` and prototype lookup. [R-087](#r-087) applies to plain-record fields and leaves array positions observable. Valid Date observation assumptions and native identity relations are separate premises. Preserve per-read preconditions before composing a library observation. | None |
| P11.7 · L5, finite renderer derivation | Open limit | [LLP 0162 B6](../../llp/0162-flight-final-tree-lift.explainer.md#b6-the-finite-derivation) requires a finite derivation over admitted reads. A finite set of component definitions can recurse. The fixed ordinal lists in [LLP 0254](../../llp/0254-flight-demand-render.explainer.md) and the `FlightDemandRender` profiles establish only their recorded derivations. | None |
| P11.8 · L6, concrete DOM commit realizes the derived tree | Open limit | `getHostSibling` and `commitPlacement` in pinned `ReactFiberCommitHostEffects.js` determine insertion relative to committed siblings and host parent. [LLP 0111 B5](../../llp/0111-flight-quiescent-render.explainer.md) has a two-sibling observation. [LLP 0162 B7](../../llp/0162-flight-final-tree-lift.explainer.md#b7-commit-correspondence-for-several-boundaries) retains a separate commit relation for each other admitted renderer shape. | None |
| P11.9 · Staggered/listener-issued and path-N demand, loop induction | Open limit | [LLP 0162 B16–B18](../../llp/0162-flight-final-tree-lift.explainer.md#b16-staggered-and-listener-issued-demand) states the one-registration induction over the next ordinal before assuming equality of final counts. [R-095](#r-095) covers only its serviced immutable-list programs. General later submission and outcome-dependent program comparison need their own proofs. | None |
| P11.10 · Immutable later submission in the checked programs | Existing ruling | [R-095](#r-095) and [LLP 0269](../../llp/0269-flight-text-yield-return-render.explainer.md). The observed fixed program retains the actual reserved and fresh surplus chunks through one complete-list submission and primary commit. Post-submission author writes fall outside [LLP 0162 B8](../../llp/0162-flight-final-tree-lift.explainer.md#b8-equal-final-trees). | None |
| P11.11 · Erasure/re-split for hinted joint, mixed and leaf-bearing words | Open limit | [LLP 0162 B20–B29, B31–B32 and B47–B49](../../llp/0162-flight-final-tree-lift.explainer.md#b20-joint-roots-with-hints-before-the-first-suspension) requires inert host behavior, regular grants and actual callback delivery preserved under changed byte cuts. The [paired replay](flight-demand-render/README.md) has only selected hint placements and endpoint policies. Preserve the job boundary and successor-byte obligation within the checked profiles. | None |
| P11.12 · Scope of host hint effects in Q61/INV-WIRE | Deferred change | [LLP 0162 B21](../../llp/0162-flight-final-tree-lift.explainer.md) compares containers under HD, HN, CD, HL, HE and SIR and withholds a host-effects observation rule. [Q61](../../llp/0003-sources-and-rulings.explainer.md#q61) and [R-088](#r-088) settle the completed history-free tree comparison. Retain that observation scope pending a separate decision before adding host hints to equivalence. | None |
| P11.13 · Fresh-tree membership for `MRL`, `MRU`, `MRS`, `MRK`, `MRI`, `MRG` and Date variants `MRD`, `MRDN`, `MRDS` | Open limit | [LLP 0162 B26–B29, B31–B32, B47–B49](../../llp/0162-flight-final-tree-lift.explainer.md) gives candidate memberships, leaf-specific domains and distinct host and alias premises. [R-087](#r-087), [R-105](#r-105) and [R-128](#r-128) preserve their own exact observations. These candidate claims have no configured S38 property. | None |
| P11.14 · Optional renderer reads B30–B46 | Existing ruling | [Q66](../../llp/0003-sources-and-rulings.explainer.md#q66) and [LLP 0162 Rulings](../../llp/0162-flight-final-tree-lift.explainer.md#rulings) freeze this syntax, including optional lookups, coercions, reflection and computed indexing. Corrections in those source arguments do not enroll the reads in the checked domain. | None |
| P11.15 · Transfer of historical production source argument to current pin, development or release | Open limit | [LLP 0162 Intent and status, B10 and Checks](../../llp/0162-flight-final-tree-lift.explainer.md) separates `f732f2ad70f3` source from the 357 bounded production replays at `bd1b10d8245d`. Compare pinned `ReactFiberWorkLoop.js` listener branches and `ReactFiberThenable.js` development instrumentation before extending source correspondence. [R-129](#r-129) gives finite-word credit. | None |
| P11.16 · Earlier abstract Q61 manifest and its matching digest | Open limit | [LLP 0162 Verification](../../llp/0162-flight-final-tree-lift.explainer.md#verification-and-completion) records the missing `dc4022560ea60bd19bacce76db6eaf2ae65bd0b0836ba198986d86bfc8463138` manifest. The recovered Q54 digest `bf379d2c…` (146 verified entries) and iterator digest `4d7a9b31…` (46 verified entries) are distinct. [Q54 replay](flight-wire-round-3.md#q54-replay) and the historical `de1068dc` R-088 launcher substantiate the two saved production traces, not the earlier Q61 abstract run. | None |
| P11.17 · General Q62 pass and Q60 cutoff for the lift | Existing ruling | [Q60, Q62, Q69, Q70](../../llp/0003-sources-and-rulings.explainer.md#decisions) and [R-128](#r-128). The Plan 9 landing uses the recorded bounds and enrolled Q64/Q65 cases. General arrival-order equivalence remains open. The Q60 injective-renaming justification in the [bound audit](plan-12-bound-audit.md) does not cover this lift. | Clarified the distinction between Round 3 landing and the general claim in [LLP 0162 Rulings](../../llp/0162-flight-final-tree-lift.explainer.md#rulings). |
| P11.18 · Authored round trip and exact Q64/Q65 failures | Existing ruling | [LLP 0090](../../llp/0090-flight.explainer.md) distinguishes authored round trip, completed equality and final-tree projection. [Q64](react-bug-q64-draft.md) and [Q65](react-bug-q65-draft.md) remain the exact counted failures. [R-088](#r-088) does not waive the wire obligations. | None |
