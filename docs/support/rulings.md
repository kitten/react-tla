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
The `NeverAccepted` witness checks the complete match.

## R-005

Lane, 2026-12-01 (Q4). MODEL-ERROR.

In `eager-without-yield`, cancel the transition adjustment prop before
the first render, after submitting the sync append. All four builds
publish empty then `2`; both pinned probes show `[2,2,true,"2"]`.
The original matcher expected fixture label `2` to be the second setter
call even though it is the first. `eager-before-first-render` omits the
cancellation. All four builds publish empty, `2`, `21`; the adjustment
labeled `1` is invoked after the setter labeled `2`. The matcher now
assigns model IDs in observed setter-call order. The `NeverAccepted`
witness checks the complete match.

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
Affected rule and check are LLP 0013 B7 and `HostSchedule.NeverAccepted`.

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
Affected rule and check are LLP 0013 B7 and `HostSchedule.NeverAccepted`.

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
under Q4 by the Plan 3 coordinator. Affected rule and check are LLP 0013
B7 and `HostSchedule.NeverAccepted`. The expected suspension boundary
is COMMENTED. The scheduler replay and callback observations are OBSERVED.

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
Affected rule and check are LLP 0013 B7 and `HostSchedule.NeverAccepted`.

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
identity-only guidance in [Q53](../decisions.md). No gate allowance or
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

The [pairing review rulings](pairing-review-rulings.md) record the
dispositions and evidence for the open items reported across P1–P11.
