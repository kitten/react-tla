# Root scheduling

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, root schedule

## Intent and status

An update ensures a scheduling walk. A host microtask drain can run
several walks, including a follow-up after a sync commit. The event's
transition-lane claim controls which work the pinned experimental
build flushes on the first walk. The same contract models both channels
with the experimental cutoff set by build differences. The public contract models the schedule
without fiber fields or a second task heap.

## Behaviour

<a id="b1"></a>
### B1: One microtask for the schedule

An update puts the root on the schedule list and ensures one microtask.
A later update, before that microtask runs, does not schedule another.
Only the scheduling microtask walks the list. A sync commit or gesture
render can arrange a follow-up walk even without a new external update.

TLA tree/l0/root-schedule/RootSchedule.tla#OnePendingMicrotask

<a id="b2"></a>
### B2: Sync work flushes inside the microtask

The microtask flushes sync lanes. That sync work does not become a
scheduler task. One microtask flushes every sync root on the list. The
flush runs only while no scheduler callback is in progress. Highest-priority
selection combines sync, continuous and default lanes on the same root.
If an earlier drain installed an ordinary task, the sync flush clears that
root callback node even if the mock still has a host callback queued. A
root that also has a transition ordinarily keeps that transition's one
task after the sync flush. A gesture render suspends the commit and
clears the root's tracked task even if that transition lane is still
pending. A claimed ordinary flush can leave a runnable callback no
longer tracked by the root (B7). A gesture update's own microtask does not flush the gesture: the
event claimed a transition lane, so the microtask sets the sync transition
lanes to the default lane and the gesture branch is not reached. After
that microtask the gesture lane is still pending, one task is installed,
the gesture text is not rendered, and the host gesture callback is not
called. React 19.3.1 exports no gesture entry.

TLA tree/l0/root-schedule/RootSchedule.tla#SyncFlushLeavesNoTask
TLA tree/l0/root-schedule/RootSchedule.tla#IdleScheduleHasNoSyncWork

<a id="b3"></a>
### B3: One task for other work

Eligible work that is not a sync flush schedules one tracked callback
for that root. A concurrent root keeps that one tracked task, except
during a suspended commit. A gesture root keeps its task while the gesture
remains eligible and has not suspended its commit. The next lane class is an input. This
leaf does not choose lanes and does not keep a transition counter. A root
that already has a task at that same class keeps the task.

A root that flushes in a drain does not keep its task. A walk that
selects sync lanes cancels the task. A claimed ordinary commit unlinks
the task that its walk scheduled. The follow-up walk schedules a new
task for the lanes that remain. That task is younger than the tasks
that other roots already have.

TLA tree/l0/root-schedule/RootSchedule.tla#OneConcurrentTask
TLA tree/l0/root-schedule/RootScheduleContract.tla#FlushReplacesTask

<a id="b4"></a>
### B4: A continuation requires the same task

The scheduler callback returns a continuation only when the task node is
unchanged. If the node changes, the callback returns no continuation. The
scheduling path installs the new task instead. Expiration of a continuation
is assumed from the scheduler boundary, not re-proved here.

TLA tree/l0/root-schedule/RootSchedule.tla#ContinuationOnlyForSameNode

<a id="b5"></a>
### B5: The public contract is the schedule

`RootScheduleContract` is the importable schedule: a microtask, a sync
flush, one task per root, a gesture task that the gesture's own microtask
does not flush, the unclaimed walk that renders that gesture, and a sync update
together with a transition on one root. It restates the scheduler
assumptions in @ref LLP 0005#b5 and does not contain a heap, a clock, or
an expiration. The algorithm refines that contract. Discharge is one way.
The scheduler leaf has already checked its boundary. This leaf assumes
those guarantees. With explicit bounds, `Roots` is a constant set of root identities.
The standalone check takes its depth from `MaxSteps`. The imported
behavior has no step limit. The alternate config checks that the depth
guard remains open below its seven-step budget. A separate witness reaches
step seven through the actual action and cannot do so with the guard
hardcoded to six.

TLA tree/l0/root-schedule/RootScheduleRefinement.tla#RefinesScheduleContract
TLA tree/l0/root-schedule/RootScheduleContract.tla#ConfiguredStepBudget

<a id="b6"></a>
### B6: Fixtures replay the schedule

The trace replays the schedule from a fresh root: a sync update leaves no
scheduler task; a concurrent root leaves one; a shared microtask flushes
the sync root and schedules the concurrent root. A yielded callback
continues only when the task node is the same. A sync update and a
transition on one root flush the sync update and leave the transition's
task. While the acceptance flag is true, `WellTyped` checks every
script operation against the trace alphabet. `ScheduleTraceAccepted`
separately requires the acceptance flag to stay true. Gesture fixtures
observe the render walk and each root's callback node. The pin runs these fixtures
in development and production. React 19.3.1 has no gesture entry.

TLA tree/l0/root-schedule/TraceRootSchedule.tla#WellTyped
TLA tree/l0/root-schedule/TraceRootSchedule.tla#ScheduleTraceAccepted

<a id="b7"></a>
### B7: A scheduling walk flushes a gesture only when it selects the gesture lane

The claim is an input to the schedule, not inferred from the pending
lane class or from which root is updated. The first walk consumes it.
Under build differences, `ExperimentalCutoff` is a boolean contract constant reflecting
`enableDefaultTransitionIndicator`, which is `__EXPERIMENTAL__` in
`ReactFeatureFlags.js:121@f732f2ad70f3`. With the eager-transition probe
off, the pinned experimental build uses TRUE because
`ReactFiberRootScheduler.js:247-253@f732f2ad70f3` sets the claimed
cutoff to DefaultLane. React 19.3.1 uses FALSE because it does not use
that cutoff. Both values are checked and the replay uses this same
contract for both sources.

Under gesture cutoff the FALSE domain excludes both gesture updates and callback
outcomes that introduce a gesture update. React 19.3.1 has no gesture
entry, and no graded build supports gestures without the cutoff. The
pin, with TRUE, admits both actions. The contract checks the domain
and reachability for both constant values. A release gesture replay
is a declared capability skip, not evidence for a gesture rule under
FALSE. Gesture admission names the two capabilities separately. `GestureTransitions`
guards gesture inputs and callbacks. `FlushOrdinaryOnClaim` controls
the claimed ordinary flush. Both are derived operators equal to the one
channel constant, not independently configurable inputs.

A walk with the cutoff bypasses the gesture branch and flushes unblocked
work at or above DefaultLane priority, including default and continuous
updates. This does not force a transition lane to render. A sync commit,
including one caused by that cutoff, queues another walk. A walk that
uses the gesture branch can flush only a root whose selected lane is
exactly the gesture lane. An ordinary lane still pending on that root
blocks the gesture. A sync commit on a different root does not make
the blocked gesture eligible. A gesture render waits to commit until
the gesture completes. Cleanup clears the root callback node even when
another lane on that root is pending, without flushing the mock
scheduler. A later update on the same root restarts the suspended
commit and can render that still-active gesture again. Rendering is
not completion and does not consume its lane.

There are two scheduler-flush paths while the gesture stays active.
Its own tracked task can render the gesture, suspend its commit, and
clear the task while the gesture lane stays pending. A claimed ordinary
flush on the gesture root, with no sync lane, first schedules an
ordinary callback. Its commit clears the root's reference without
canceling that callback. Detachment does not require a gesture or
transition on that root during the ordinary flush. The callback can
remain runnable across earlier microtask drains, then render a
transition that is pending when the gesture suspends. It schedules
a task to render the gesture again in the same scheduler flush.
If its scheduler turn finds no eligible lane, it exits without
rendering. A discrete flush creates no detached callback.

Only a turn of a detached callback consumes that callback. A partial
scheduler slice can run a different, higher-priority task and leave
the detached callback queued. A paint can instead run the detached
callback, commit the transition, and detach the previously tracked
node in its place. Separate ordinary commits can detach two callbacks.
After a later transition makes a gesture eligible again, the first
detached callback can render the gesture and the second can render
the transition and restart the gesture. One detached callback cannot
provide both turns.

TLA tree/l0/root-schedule/RootSchedule.tla#RenderedGestureClearsTask
TLA tree/l0/root-schedule/RootScheduleContract.tla#RenderedGestureLeavesNoTask
TLA tree/l0/root-schedule/RootScheduleContract.tla#ClaimedWalkRespectsCutoff
TLA tree/l0/root-schedule/RootScheduleContract.tla#GestureDomainMatchesChannel
TLA tree/l0/root-schedule/RootScheduleContract.tla#GestureCallbackRequiresTask

<a id="b8"></a>
### B8: A Scheduler window runs callbacks in queue order

One Scheduler run, as one host macrotask, runs queued callbacks back to
back with no microtask checkpoint between them. The queue orders
callbacks by priority, then age. A root's tracked task, a detached
callback and a passive-effects callback are all callbacks in that
queue. A callback that the root scheduler cancelled stays queued until
the run reaches it and drops it. A finished callback also stays queued
if it scheduled a callback that sorts before it: the Scheduler pops a
finished task only while that task is first in the queue.

Each callback first flushes pending passive effects. It then selects
the root's lanes again and does the root's work. Default and continuous
work renders without yielding and commits. A gesture renders and
suspends its commit. A transition render can yield after its first
unit of work. That render stays in progress. A later default update
does not interrupt it, but continuous, discrete and gesture work does.
A render on another root discards it. When the render resumes, it
commits without rendering the component again. The resumed render
commits only the lanes it started with. A transition that arrives on
that root after the render started has a later lane. It stays pending
after the resumed commit, and the root gets a new task for it. If the
render is discarded instead, the next render takes all the transition
lanes together. A fresh render on a root whose gesture commit is
suspended cancels that commit, but the gesture lane stays blocked
until the next commit or update. An update on a root whose gesture
commit is suspended resets the work in progress. That discards a
render in progress on any root, and that root renders again from the
start.

Every commit, and every flush of passive effects, ends with a sync
pass over the scheduled roots. That pass renders any root whose
highest unblocked lane is the gesture lane. It does not cancel or
unlink that root's task. If the run reaches that task, the task renders
the pending transition, which restarts the suspended gesture commit.
The task's own commit then renders the gesture again. A commit also
clears its root's callback node without cancelling it. A transition
commit queues a passive-effects callback. At the end of a callback,
only its own root is scheduled again. A callback that finds no lane
exits without scheduling.

A one-yield run stops at the first yield point after it logs. A run to
the next paint stops after the callback that committed. A full run
stops when the queue is empty. After any of these runs, the driver
drains the microtask that the run ensured. That walk cancels a task
left by a sync pass and can render a gesture that is now eligible.

The root schedule is a list. An update appends its root. A callback
that did work appends its root if a walk removed it before. A walk
visits the roots in list order and removes a root that has no lanes
to schedule. The tasks that one walk schedules therefore have the
list order as their age, not a fixed root order. A walk keeps a
root's task only while the highest lane is unchanged. A transition
render in progress stays selected ahead of default work, so a default
update keeps that task. The walk's flush also runs in list order and
repeats while a root did work. If passive effects are pending, the
first root to work only flushes them and renders one pass later. A
task left by a sync pass has the gesture's lane. A render that cancels
the suspended commit selects the transition lanes, so the walk at the
end of that callback replaces the task with a younger one.

A render that starts after a log in a one-yield run yields before its
first unit of work. That render is in progress with no work done. When
it resumes, it renders the component, with the lanes it started with.

A commit can re-queue a lane on its root. React drops an update that
repeats the current state while the fiber has no pending lanes, but the
update stays in the hook queue with its lane. The next commit on that
root that does not include the lane skips the update and makes the
lane pending, with no update call. A re-queued sync lane renders again
in the sync pass of that commit, together with any ordinary work. That
sync pass visits the roots in list order, so a gesture on the other
root can render before or after it. Re-queued ordinary work stays
pending and gets a task at its own priority. A flush in a walk always
includes the sync lane, so it re-queues only ordinary work. A claimed
walk flushes that work again in the same walk. An unclaimed walk
leaves it pending, and it blocks the gesture like other ordinary work.

`RootScheduleContract` checks the six properties below at its step
bound. `HostSchedule` replays every Scheduler window through the
contract window actions. The replay checks the cursor from zero through
the entire script. Internal window turns may keep the same cursor. The queue order, the root list and task age
are host rules. They are OBSERVED through that replay and have no TLC
property. The two-slot algorithm takes no window turns, and the
refinement maps `slicing`, `passive`, `wip`, `later` and `unbegun` to
constants. `RefinesScheduleContract` therefore gives no coverage of
this rule.

TLA tree/l0/root-schedule/RootScheduleContract.tla#RenderInProgressOwnsLaterTransition
TLA tree/l0/root-schedule/RootScheduleContract.tla#ResumedCommitKeepsLaterTransition
TLA tree/l0/root-schedule/RootScheduleContract.tla#SuspendedCommitUpdateDiscardsRender
TLA tree/l0/root-schedule/RootScheduleContract.tla#TurnRenderDiscardsOtherRender
TLA tree/l0/root-schedule/RootScheduleContract.tla#WindowStateIsSettled
TLA tree/l0/root-schedule/RootScheduleContract.tla#RequeuedOrdinaryWorkKeepsTask

<a id="b9"></a>
### B9: Upward RootSchedule composition with LaneSelection, SchedulerContract, and ReconcilerContract

`RootScheduleWorkLoopComposition.tla` composes `RootScheduleContract` upward
with `LaneSelection`, `SchedulerContract`, `ConcurrentUpdatesContract`,
`StarvationContract`, and `ReconcilerContract` on one root without modifying
`LaneSelection.tla`, `ConcurrentUpdates.tla`, or the class-selection refinement class-selection
modules ([LLP 0010 B9](0010-update-queue.explainer.md#b9)). Updates enter
`RootScheduleContract`, `LaneSelection`, `ConcurrentUpdatesContract`,
`StarvationContract`, and `ReconcilerContract` together; a pending microtask
blocks `BeginCallback`, flushes sync work (and claimed ordinary work when
`ExperimentalCutoff = TRUE`), cancels any live root task, and preempts any
in-flight yielded transition render before scheduling a fresh task for remaining
deferred work; a yielded callback preserves both its root task node and its
`SchedulerContract` expiration.

The composition distinguishes default (`"ordinary"`) and continuous
(`"continuous"`) inputs in the lane and receipt ledgers. Both map to
the root schedule's ordinary bit. Before a transition starts, either
input takes precedence. Once a transition yields, default work waits
for that transition to commit. Continuous work still interrupts it.
When a callback selects both ordinary classes, it publishes both.
These choices apply after the microtask's sync and claimed flushes.
`Source packages/react-reconciler/src/ReactFiberLane.js:344@f732f2ad70f3`
`Source packages/react-reconciler/src/ReactFiberLane.js:177@f732f2ad70f3`

At yield the driver freezes the first request ID outside the render.
A resumed transition acknowledges only transition requests below that
cut. A fresh transition render takes all pending transition requests
in this single-queue profile. A sync or claimed flush and a continuous
interruption discard the cut. The queue keeps one transition kind.
`LaneSelection` uses the individual transition request IDs as classes
and joins the selected batch. These keys distinguish work submitted
after yield without modeling physical lane allocation or wraparound.
The reconciler frame's applied IDs must agree with the receipts.

The L0 callback interface takes the outcome as an input. After a
resumed transition, `ordinary-left` keeps default work, `fresh` keeps
a later transition and `both-left` keeps both. Each installs a fresh
root node. When ordinary work goes first, `fresh` keeps the transitions.
The B8 host windows separately exercise `c+1 d+F`, `c d+1` and `c+1 b+1`.

For example, on the B8 host `c+1 c+P +F` commits the first transition
at paint with lane 512 still pending. The full flush commits the second.
Without the yield, `c c+P +F` commits both at paint. With three offers,
`c+1 c d+P +P +P` leaves lanes 544, 512 and then 0 across the paints.
Replacing the default update with a continuous or sync update interrupts
the first render and the next transition render takes both transitions.

A priority change cancels the live Scheduler task and requires another
installation. A walk that neither flushes nor changes the selected class
keeps the live task and its deadline, even before its first start.
Continuous work uses user-blocking priority. Default and
transition tasks use normal priority, but changing the selected lane
still replaces the task. The root node in this projection identifies
the scheduled slot across a non-flushing walk. It can keep its number
while the Scheduler task changes. The cancellation, installation and
`installedClass` distinguish these tasks. The full host queue and
physical callback identities are outside this composition.
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:433@f732f2ad70f3`

TLA tree/l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.tla#CallbackPriority

One control cancels an unstarted task even when a new update leaves
the selected class unchanged. A second control lets a resumed
transition yield again when its cut is unchanged. That extra turn can
repeat forever without adding a distinct state. The one-yield limit
belongs to this driver. React can yield more than once.

Two `RootScheduleContract` features remain in `RootScheduleContract` alone
because linking them upward would require changing the checked behaviour of
existing contracts: gesture suspended commits (`"gesture"` has no lane or
suspended-commit state in `LaneSelection`, `ConcurrentUpdatesContract`,
`LanesSchedulerWorkLoop`, or `ReconcilerContract`) and multi-root inter-root
ordering (`LanesSchedulerWorkLoop` and `ReconcilerContract` are single-root).

Checked profiles:
- `RootScheduleWorkLoopComposition.cfg` (`MaxOffers = 2`, `ExperimentalCutoff = FALSE`): 3,559 generated, 2,534 distinct states.
- `RootScheduleWorkLoopComposition.alt.cfg` (`MaxOffers = 2`, `ExperimentalCutoff = TRUE`): 6,660 generated, 3,596 distinct states.

The composition bridge tests also exhaust both profiles at `MaxOffers = 3`
to check a later transition together with another update. The FALSE
profile reaches 61,950 distinct states and TRUE reaches 116,968.

TLA tree/l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.tla#SyncPreemptsBeforeCallback

Each allowed lane and transition claim can submit an update while the
root is available and below its offer limit. A scheduled node with no
pending microtask can install its task or begin its callback. The driver
permits a running concurrent callback to yield once before its task
expires when no ordinary work is pending and no selected transition
lane has been marked expired. At the task deadline the root
must render synchronously in this profile. The Scheduler still accepts
continuations from other clients. The root passes the timeout to
`performWorkOnRoot` as `forceSync`, which disables time slicing here.
The separate lane progress proof in @ref LLP 0046#b2 deliberately
omits this route to completion so it cannot rely on a task timeout.
`Source packages/shared/ReactFeatureFlags.js:35@bd1b10d8245d`
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:559@bd1b10d8245d`
`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1141@bd1b10d8245d`

The driver uses `StarvationBoundary.Scan` from @ref LLP 0046#b2 on
each scheduling walk and when a callback yields or commits. Each
transition key receives a deadline three ticks after its first scan.
This is the normal task timeout on the model clock. A replacement
task gets a new timeout, while each pending key keeps its deadline.
A scan marks a key expired at or after that deadline. Publishing the
key clears its age. With a live task the clock can advance until the
last of the task and pending transition deadlines. Ticking alone does
not mark a lane expired. A fresh render takes every pending transition
key, so one expired key suffices to prevent yielding. A resumed render
has already used its one yield.
`Source packages/shared/ReactFeatureFlags.js:160@bd1b10d8245d`
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:367@bd1b10d8245d`
`Source packages/react-reconciler/src/ReactFiberLane.js:563@bd1b10d8245d`
`Source packages/react-reconciler/src/ReactFiberLane.js:921@bd1b10d8245d`

The work-loop regression offers a transition, advances the mock clock
and interrupts it with a continuous update. After that update paints,
the first slice of the replacement task yields at 4,999 ms and commits
at 5,000 ms. On the pin, `forceSync` is false in both runs and only the
5,000 ms run marks the transition expired. Separate controls
permit a yield at the task deadline and on a fresh task with an expired
lane. Both violate `PublicationEnabled`. Restarting the lane deadline
on a sync flush violates `CallbackPriority`.

A running callback can commit, a ready microtask can run and publish
when a flush is due, and layout can settle. The check establishes
enabledness. Eventual service requires a scheduling premise.

TLA tree/l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.tla#TaskAlignedWithSchedule
Every admitted update must reach the submitted ledger with the
requested class. Installation must create a ready task for the root
node, callback start must run it and yield must return it to ready.

TLA tree/l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.tla#PublicationEnabled
TLA tree/l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.tla#SyncPreemptsInFlightYield
TLA tree/l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.tla#RefinesRootScheduleAndWorkLoop

## Sources

- B1, B2, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:304@f732f2ad70f3`
  flushes sync work at the end of the scheduling microtask.
- B2, B3, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:412@f732f2ad70f3`
  does not schedule a scheduler task for sync work.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:204@f732f2ad70f3`
  is the gesture branch of that flush. On this pin the gesture update's
  own microtask does not reach it, because the event claimed a transition
  lane and the flush stops at the default lane. A later microtask can
  reach the gesture branch if the root selects that lane alone.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:427@f732f2ad70f3`
  schedules the task when the lanes are not sync, and
  `Source packages/react-reconciler/src/ReactFiberLane.js:609@f732f2ad70f3`
  does not treat a gesture lane as sync.
- B2, DERIVED. `Source packages/react-reconciler/src/ReactFiberLane.js:177@f732f2ad70f3`
  selects the sync, continuous and default lanes together, as defined by
  `SyncUpdateLanes`. Ordinary work left after a sync flush was a model error.
- B4, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:483@f732f2ad70f3`
  is the scheduler callback for a root, and
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:570@f732f2ad70f3`
  returns a continuation only when the callback node is unchanged.
- B5, DERIVED. @ref LLP 0005#b5. The scheduler boundary is assumed.
- B6, DERIVED. The fixture trace is the schedule above.
- B7, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:247@f732f2ad70f3`
  sets the DefaultLane cutoff when `enableDefaultTransitionIndicator` is on
  and the event claimed a transition lane. The flag is `__EXPERIMENTAL__`
  in `Source packages/shared/ReactFeatureFlags.js:121@f732f2ad70f3`.
  The local build script sets `RELEASE_CHANNEL=experimental` for both Node
  bundles. The cutoff selects equal-or-higher-priority unblocked lanes
  in `getNextLanesToFlushSync` in `ReactFiberLane.js`.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:197@f732f2ad70f3`
  selects the next lanes for the gesture branch, and
  `Source packages/react-reconciler/src/ReactFiberLane.js:712@f732f2ad70f3`
  requires exactly GestureLane. The same flush and task lines above
  describe gesture cleanup. The walk
  reads and resets `currentEventTransitionLane` in
  `processRootScheduleInMicrotask`. The original two-drain observation is
  in `tree/l0/root-schedule/gesture-replay.mjs`. The expanded stepped
  observations are in `tree/l0/root-schedule/drive.mjs`.
- B7, DERIVED for the public contract invariant
  `RenderedGestureLeavesNoTask`. It checks the root's resulting task
  state, not the source comment about the claimed-walk cutoff.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3635@f732f2ad70f3`
  defers the gesture commit and
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:399@f732f2ad70f3`
  blocks task scheduling during that suspended commit. An update on the
  same root restarts the suspended commit per
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:981@f732f2ad70f3`.
  `Source packages/react-reconciler/src/ReactFiberGestureScheduler.js:195@f732f2ad70f3`
  removes the lane only when no pending gesture remains.
- B8, COMMENTED. `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:516@f732f2ad70f3`
  flushes pending passive effects at the start of a Scheduler task, and
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:578@f732f2ad70f3`
  does the same before a sync render.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1273@f732f2ad70f3`
  ensures a walk when a render returns.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:204@f732f2ad70f3`
  treats a gesture render as sync work in the pass after a commit.
  `Source packages/react-reconciler/src/ReactFiberLane.js:344@f732f2ad70f3`
  keeps a render in progress ahead of default work.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3756@f732f2ad70f3`
  queues the passive-effects callback. The ordering is
  @ref LLP 0005#b5. The other rules are OBSERVED in
  `tree/l0/root-schedule/rr8-neighbourhood.mjs`.
- B8, COMMENTED for the later transition.
  `Source packages/react-reconciler/src/ReactFiberLane.js:344@f732f2ad70f3`
  returns the lanes of the render in progress when the next lanes do
  not have a higher priority, so the resumed render does not include a
  transition lane that arrived later.
- B8, COMMENTED for the discarded render.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:981@f732f2ad70f3`
  prepares a fresh stack with no lanes when an update arrives on a root
  with a pending commit. The work in progress is one global, so this
  also ends a render in progress on another root.
- B3 and B8, COMMENTED for the root list and task age.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:123@f732f2ad70f3`
  appends a root to the schedule list, and
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:260@f732f2ad70f3`
  walks that list. A root is removed only there.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:424@f732f2ad70f3`
  cancels the root's task when the walk selects sync lanes, and
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:433@f732f2ad70f3`
  keeps a task only when the highest lane is unchanged.
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:581@f732f2ad70f3`
  makes a sync render return after it flushed passive effects, so the
  flush loop reaches that root again one pass later. The orders are
  OBSERVED in `tree/l0/root-schedule/rr9-neighbourhood.mjs`.
- B8, DERIVED for `RenderInProgressOwnsLaterTransition` and
  `WindowStateIsSettled`, which state facts about the contract's own
  variables. `ResumedCommitKeepsLaterTransition`,
  `SuspendedCommitUpdateDiscardsRender`,
  `TurnRenderDiscardsOtherRender` and `RequeuedOrdinaryWorkKeepsTask`
  restate the COMMENTED rules above and below as properties of the
  contract actions. No Scheduler order runs a gesture
  callback while another root's render is in progress, so
  `TurnRenderDiscardsOtherRender` has a model-check mutant and no fixture.
- B8, COMMENTED for the dropped update and the re-queued lane.
  `Source packages/react-reconciler/src/ReactFiberHooks.js:3738@f732f2ad70f3`
  drops an update that repeats the current state, and
  `Source packages/react-reconciler/src/ReactFiberConcurrentUpdates.js:108@f732f2ad70f3`
  marks the fiber's lanes at once for an update it keeps.
  `Source packages/react-reconciler/src/ReactFiberHooks.js:1380@f732f2ad70f3`
  skips a queued update whose lane a render does not include. The
  render marks the fiber with the skipped lane, and the commit leaves
  that lane pending on the root. The orders are OBSERVED in the
  `n3-requeue` fixtures of `tree/l0/root-schedule/rr9-neighbourhood.mjs`.
- B8, COMMENTED for the finished callback.
  `Source packages/scheduler/src/forks/SchedulerMock.js:252@f732f2ad70f3`
  pops the finished task only if it is still first in the queue.
- B3, COMMENTED for `FlushReplacesTask`. The sync branch at
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:424@f732f2ad70f3`
  cancels the task. The claimed ordinary commit unlinks it at
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3775@f732f2ad70f3`.
- B7, DERIVED for the transition from a tracked to a detached callback.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3775@f732f2ad70f3`
  clears the root reference in a commit with no passive effects without
  canceling the callback. The scheduler task entry at
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:483@f732f2ad70f3`
  recomputes lanes before rendering and does not require the callback
  it entered through to remain the root's tracked callback.

## Boundary contract

| Field group | Owner | Reader | Writer or clearer | Window | Invariant |
|---|---|---|---|---|---|
| Schedule list | Root scheduling | The microtask | Update adds a root. The microtask removes a root whose work is finished or whose gesture commit is suspended | Update, and the microtask between callbacks | A root with remaining eligible work stays on the list |
| Microtask | Root scheduling | The scheduler waits for it | Update ensures one. The microtask clears it | After an update, before the next callback | At most one microtask is pending |
| Sync flush | Root scheduling | The scheduler, as the sync flag it already assumes | The microtask flushes sync work. A co-pending transition keeps its task unless a gesture commit suspends | Only while no callback is running | Flushed sync work is not a scheduler task |
| Gesture and event claim | Root scheduling reads the claim from its input | Scheduling walk | An update can set the claim. The first walk clears it. An unclaimed walk renders an eligible gesture and cleanup clears its callback | From the event through the host drain | The experimental claimed cutoff bypasses the gesture branch |
| Task | Root scheduling names it. The scheduler owns the heap | The callback | The microtask and the end of a callback | One task per root | A continuation is returned only for the same task |

## Invariants

INV-STARVE is scheduler integration and is prose-only here. INV-ATOMIC is render and commit and is prose-only here.

## Model

The implementation has two roots and a six-action bound. It tracks
sync and transition work as `sync`, `concurrent` or `both`. The additional
`ordinary` input represents default or continuous work independently of
sync, transition and gesture on the same root. `Update(root, lane, claimsTransition)`
supplies the claim explicitly. The host adapter maps transition and
gesture updates to a claim, and discrete, default and continuous
updates to no claim. A drain consumes the ordinary bit on a sync root
or when the experimental cutoff is active. An unflushed ordinary bit
prevents gesture selection on that root. The model abstracts default
and continuous into a single bit. It does not choose actual lane
numbers or model eager transitions or indicator UI.

`RunMicrotask` represents a **drain**, not a single host callback. It
records whether a gesture rendered on the initial walk or on the
unclaimed follow-up after a sync commit. It folds gesture cleanup into
the final state. The observable task bit in this rule is the root's
callback node, not the mock scheduler's global pending bit. A gesture
drain can observe either pending bit. It can enqueue then cancel a task
in one drain without dequeuing the mock's host callback, or it can
flush only discrete work with no callback queued at all. The host
check keeps the task and pending observations separate.

In the contract, `gesture` tracks the active lane and `rendered` marks
an active gesture whose lane is blocked. Its commit is suspended, or
`restarted` records that a later render cancelled that commit. After
a walk, a root in the suspended state is not on the root schedule and
has no tracked callback, even with a co-pending transition. Inside a
Scheduler window, a sync pass can render the gesture and leave the
root's task. The next walk cancels it. `RenderedGestureLeavesNoTask`
states both cases. The `detached` count records callback
multiplicity when the claimed cutoff flushes ordinary work without
a sync lane. It does not depend on what other lane is currently
pending and survives later updates and microtask drains. It models
the detached turns relevant to these lane windows, not a second
task heap with separate clocks or task identities.

No callback outcome ends a gesture. `YieldCallback` without a retained
task and the `idle` outcome of `FinishCallback` finish the root's other
work. The gesture then renders and its commit is suspended, so they
set `rendered` to `gesture` and leave no task. The `fresh` outcome
keeps the gesture state it found. The `sync` and `gesture` outcomes
are updates and clear `rendered` as `Update` does. Before this change
these actions cleared `gesture` and left `rendered`, so
`RenderedGestureLeavesNoTask` failed nine steps from the initial
state. The six-step bound of that config did not reach it.

B8 is in the contract as window actions. `OpenWindow` and
`CloseWindow` bracket one Scheduler run. `RunTurn(root, kind, cut,
preempt, same, requeue)` runs one callback of kind `tracked`, `detached` or
`passive`, with the result given by `TurnResult`. `cut` stops a fresh
transition render at its first yield. After a log in the same cut run,
a concurrent render stops before its first unit, with no log and no
progress, but it has already cancelled a suspended gesture commit.
`preempt` says that continuous work, not default work, is pending
ahead of a render in progress, because the contract merges the two in
`ordinary`. The contract does not track values. `same` says that a
transition render only repeats the committed state, because a later
higher-priority update on that root already committed the final value.
That render bails out at the component, has no yield point after its
log, and its commit queues no passive-effects callback. The window
variables are `slicing`, `passive` (passive effects not yet flushed)
and `wip` (the root whose transition render is in progress). The
root field `later` marks a transition that arrived on the `wip` root
after that render started. A resumed commit keeps it pending. Every
action that discards the render in progress clears `later`, because
the next render takes all transition lanes together. `Update` discards
the render in progress when its root has a suspended gesture commit.
The root field `unbegun` marks a render in progress that yielded
before its first unit of work. Its next turn logs the root. The
parameter `same` applies only when no ordinary work is pending on the
root, because pending work has not committed its value.
The contract has no queue: turns are enabled in any order. A detached
turn that finds no lane consumes its callback in any run, partial or
full. A commit by a callback other than the root's tracked task adds
the unlinked task to `detached`.

`HostSchedule` keeps the Scheduler queue for the observation. It
holds one ticket per queued callback with its priority and age,
including cancelled callbacks that the mock has not popped. It runs
each one-yield, until-paint or full observation as `OpenWindow`, one
turn per callback in queue order, `CloseWindow`, and the driver's
drain. The ticket priority uses the fixture's update lane, so
continuous work sorts first. A walk keeps a root's task only while
its highest lane priority is unchanged, as React compares lanes and not
Scheduler priorities. A replaced task is cancelled but stays queued.
The host sets `same` when the root's last non-gesture update is not a
transition. The step's `root` field selects nothing.
At each observation the host also checks that its live detached
tickets match the contract's `detached` count. The mock pending bit
is a non-empty queue.

The host also keeps the root list `rl` and, per root, the lane priority
`cbp` at which React scheduled its task. The contract folds one drain
into `RunMicrotask`. The host unfolds the queue effects of that drain
from the contract's states before and after it. Walk 1 schedules by
the lanes pending at the event, in list order. Its flush commits sync
work and claimed ordinary work, and a claimed ordinary commit unlinks
the task that walk 1 scheduled. Walk 2 schedules what remains. A
gesture that renders after the flush has its task from walk 2, and
walk 3 cancels it. The lane class comes from the contract operator
`LaneClass`, which the host refines with its continuous bit and the
render in progress. After a callback, the host schedules the root by
the same rule. It also requires that the queue and the contract agree
on whether the callback continues. All turns use `RunTurn`
with the host inputs (`cut`, `preempt`, `same` and `requeue`).
When a wrapped transition lane outranks the active lanes and no ordinary
work is pending, the host selects `preempt` from the recorded lane ranks,
not the render log. The public turn discards the active render, merges
its later lanes, and selects work afresh within that turn. The replay
checks that this restart projects to `ContractNext`.

The driver records an update that React drops as a no-op. A kept
update marks the fiber's lanes at once, so the driver reads those
lanes after each update call. The projection turns a dropped update
into a `drop` step. If React dropped every update of an event, no walk
runs, and the replay checks that the schedule is unchanged.

The contract does not model the hook queue. Each commit takes the
lanes it re-queues as an input: `RunTurn` has the parameter `requeue`,
and `RunMicrotaskWith(requeue)` says for each flushing root whether
its commit re-queues ordinary work. `RunMicrotask` is the case with no
re-queued work, which is all that the two-slot algorithm takes. The
host keeps `lat`, the lanes of the dropped updates of each root. A
`drop` step sets a lane, and the replay requires that the root has no
pending work then. A kept update on the same lane clears it, because
the two updates then render together. The next commit on the root
re-queues every lane that is left and clears `lat`. Re-queued
continuous work has the continuous priority.

To check the rendered state value of every microtask walk and Scheduler
window render without loosening the projection to accept arbitrary past
transitions, `HostSchedule` also tracks each root's `useState` hook
queue (`hq`), base state (`bs`), and committed value (`comm`). Each
non-gesture update appends its lane and replacement value; transitions
arriving while that root's render is in progress take the `"later"`
lane, which merges back into `"tr"` when that render commits or is
discarded. The host assigns a rank from the ten-lane ring to each
transition-claiming event, shared across both roots. The active
transition keeps its lanes unless a higher-priority lane is selected.
A wrap can select a lower-numbered lane and restart the render, taking
all the pending transition lanes entangled by the hook. Pending default
work still keeps the active transition selected. Callback replacement
compares the selected transition rank, even though both callbacks have
Normal Scheduler priority.
`Source packages/react-reconciler/src/ReactFiberLane.js:720@f732f2ad70f3`
`Source packages/react-reconciler/src/ReactFiberLane.js:344@f732f2ad70f3`
`Source packages/react-reconciler/src/ReactFiberHooks.js:3900@f732f2ad70f3`

Every `drop` step requires the dropped value to match `comm`.
Each walk and window turn evaluates or commits the selected lanes against
`hq` and checks the resulting sequence of rendered values (`vals`)
against the observed log, including resumed unbegun renders, silent
resumed commits followed by a gesture render, and re-queued sync or
ordinary renders.

`RunGestureCallback`, `RunTrackedSlice` and `ConsumeIdleDetachedTask`
remain as folded public contract actions that the two-slot algorithm
implements and the refinement checks. The host replay does not use
them, and the algorithm takes no window turns. An update on a gesture
root clears `rendered` and schedules the root without clearing
`gesture`, so a later drain can render it again; completion or
cancellation of a gesture is outside the host window.

`BeginCallback` and `FinishCallback` retain the split callback model.
`YieldCallback` returns to the host after one slice and leaves no
active callback, either retaining the same task or completing the
remaining work. The bounded generated fixture uses `YieldCallback` for
`continue` when a task is installed, and `continuation-same-node` uses
`BeginCallback` and `FinishCallback`. Either callback path requires
the scheduling drain to finish before starting work.

The primary contract config checks two root model values and ten steps
with the cutoff TRUE. Ten steps reach a second Scheduler window after
an update, a drain and a first window, which the window rules need.
The shortest violation of `RenderedGestureLeavesNoTask` before the
correction above had nine steps. The alternate checks three roots and
seven steps with the cutoff FALSE. The contract keeps
per-root state keyed by root and chooses a sweep order at initialization.
Renaming roots in both the state and that order preserves sweep
positions and numeric task allocation, so the standalone checks can
use root symmetry. The two-slot refinement fixes the sweep order to
match the algorithm and does not use symmetry.

The four scheduler guarantees named in @ref LLP 0005#b5 are assumptions.
Use `Init /\ [][ContractNext]_vars` to compose the contract with a
library. The refinement writes out that formula with the instance's
operators and state tuple so Java TLC checks it directly.

## Rulings

R-031 records the original gesture observations. R-032 rejected the
sync-only rule and R-033 superseded the explanation based on a pure sync
update on the other root. R-034 records the experimental cutoff correction
for claimed ordinary work. R-035 records B2's combined sync selection.
R-036 records same-root ordinary work blocking gesture selection in B7.
R-043 records errors in the window model and the host queue.
R-037 records the suspended gesture commit suppressing the task for
co-pending lanes. R-038 records the same-root update that restarts the
suspended gesture render. R-039 records the escaped callback that
can render a transition despite a null root task, and the tracked task
that a sync pass in another callback leaves to restart the gesture. R-040 records the
former model's omission of the scheduler-flush paths. B7 states
the forward gesture rules.
Gesture observation is closed by the first gesture observation.
The ruling process is in @ref LLP 0486#rulings.

## Verification and completion

Check `RootSchedule`, `RootScheduleContract` with both configs,
`RootScheduleRefinement`, and `TraceRootSchedule` from
`tree/l0/root-schedule`. Use `react-tla check --only l0/root-schedule/TraceRootSchedule.cfg`
for the standalone trace model profile. The source checkout runs the host regressions with
`pnpm exec vitest run tree/l0/root-schedule/root-schedule.test.mjs`.
Each behaviour property has a mutant. The sync,
concurrent, two-root, continuation, and sync-plus-transition fixtures are
host-visible through the scheduler mock's log and pending bit, on the
pinned build and on React 19.3.1, in development and production, on both
hosts. The gesture fixtures run on the gesture host through `drive.mjs`,
on the pinned build, in development and production. Release 19.3.1 has
no gesture entry: those checks are skipped with that reason, not passed.
A gesture-host fixture with no gesture update, such as
`sweep-tracked-*`, is not marked `gesture` and also runs on 19.3.1
with `ExperimentalCutoff = FALSE`.
Setting the eager-transition probe makes the gesture microtask hang, so
the replay and the driver leave it off. The host does not define
`startViewTransition`.

The stepped gesture evidence below was recorded at
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. New replay uses
the revision in [react.sha](../react.sha). The recorded runs use the
experimental build with no eager-transition probe and no view-transition host hook. The
scheduler-flush witnesses probe the scheduler after a modeled drain:

| Fixture | Gesture render walk of final drain | Callback nodes after final drain |
|---|---|---|
| A, gesture r1 and discrete r2 in one event | 2, after the discrete commit on walk 1 | Neither. Walk 3 clears r1 |
| B, after gesture drain, discrete and transition on r2 | 2, after the discrete commit on walk 1 | Only r2, transition |
| C, after gesture drain, default or continuous on r2 | 1, without a discrete commit | Only r2, lane 32 or 8 |
| D, after gesture drain, discrete on r1 | 1, including the separate ordinary state hook | Neither |
| Control, after gesture drain, transition alone on r2 | None | Both |
| Claimed default, gesture r1 and default r2 in one event | 2, after r2 default commits on walk 1 | Neither. Walk 3 clears r1 |
| After gesture drain, default or continuous on r1, with or without discrete on r2 | None | Only r1. Lane masks 96 or 72 |
| Gesture and default or continuous on r1 in one event | 2, after the ordinary commit on walk 1 | Neither. The gesture observes the ordinary value |
| Gesture, discrete and transition on r1 in any of the six orders in one event | 2, after the discrete commit on walk 1 | Neither. Lane mask 320 remains. A scheduler flush and microtask drain leave it unchanged |
| Gesture, default or continuous, and transition on r1 in any of the six orders in one event | 2, after the ordinary commit on walk 1 | Neither after the first drain, at mask 320. The detached callback later renders the transition and gesture, leaving mask 64 |
| Gesture on r1, drain, then flush the scheduler | None in the initial drain | Only r1 at the first drain, mask 64. Running its task renders the gesture and leaves mask 64 with neither callback. A later r1 discrete update renders the gesture again |
| Default or continuous plus transition on r1, drain, then gesture plus discrete on r1 | 2 in the second drain | Neither after the second drain, at mask 320. The detached callback from the first drain renders the transition and gesture during the scheduler flush, leaving mask 64 |
| Gesture plus default or continuous on r1, drain, then discrete plus transition on r1 | 2 in each drain | Neither after the second drain, at mask 576. The detached callback predates that transition but can render it and the gesture, leaving mask 64 |
| Gesture plus default on r1, drain, scheduler flush, then discrete plus transition on r1 | 2 in each drain | The intervening scheduler flush is empty at mask 64 and uses up the detached task. The final scheduler flush is also empty and leaves mask 576 |
| Gesture on r1 and discrete on r2, drain, then discrete on r1 | 1, after the discrete commit on r1 | Neither. The host gesture callback ran in both drains |
| Discrete on r1, drain, then gesture on r1 | None | Only r1 at the second drain. The mock pending bit is 0 at the first drain and 1 at the second |

The detached-callback flush logs both the ordinary view of r1 and the
gesture view. They have the transition's value if its update came after
the ordinary update and the ordinary value otherwise. HostSchedule checks
the observed render and gesture events, the full projected lane categories,
the root task bits, and the mock pending bit. A distinct scheduler
log and gesture-start marker verify that neither witness delays the
gesture until the following host microtask drain. A control that
moves the tracked callback's gesture to that later drain fails.
A forged empty flush after either two-drain witness passes projection
but fails the model.

The [neighborhood sweep](../tree/l0/root-schedule/neighbourhood.mjs) covers 29 words across both pinned modes
and hosts. It varies same-root and cross-root origin, a discrete
control, one yield versus paint versus full flush, and one versus
two prior claimed ordinary commits. The 116 replays include these
contrasts:

| Scheduler observation | What the following flush distinguishes |
|---|---|
| One continuous slice after a claimed default flush | Earlier detached work survives when the slice replaces the tracked r1 node for a pending transition, or finishes r1 while r2 still has a tracked task. The later r1 gesture drains at 320 or 576, then its detached flush reaches 64. In the cross-root case the same flush also runs the r2 transition |
| One transition yield versus the next paint | The yield can render without committing, leaving lane 256 and the same root task. The paint clears the tracked node but can leave a different detached callback. Either can leave a callback for the later transition2/gesture flush. A full intervening flush leaves no such callback |
| One versus two detached callbacks before the transition drain | One scheduler flush logs a single gesture and leaves mask 576. Two detached turns yield `r1:gesture:default|r1:mounted:transition|r1:gesture:transition`, two gesture starts and mask 64 |
| A root with only a tracked default, continuous or transition update | Default and continuous finish in the scheduler slice. Transition can remain pending after one yield and finishes at paint or full flush. These scheduler renders do not require a gesture |

The tracked/paint witnesses preserve exact phase logs, lane masks,
task presence and replacement, and mock pending status. The
two-callback witness also grades event order and the observed number
of gesture starts, so a forged one-gesture ending fails after valid
projection. A checked contract mutant that admits a gesture
callback based on the pending gesture lane alone fails
`GestureCallbackRequiresTask`. The flush guards also have isolated
negative controls, each removing one guard and showing it would
otherwise accept the corresponding bad observation, including an empty flush with a runnable root task.

The RR8 sweep observed 270
[root-schedule words](../tree/l0/root-schedule/fixture-words.mjs) across all
four pinned variants, twice, with no difference between variants or runs.
It covers a window on a gesture root, an event after a paint stop,
equal-priority tasks on both roots in both age orders, tracked ordinary
work on a gesture root, idle and empty windows, and a transition
render in progress. The model at 7a16f99 accepted 68 of them. The
other 202 are committed as fixtures in
`tree/l0/root-schedule/rr8-neighbourhood.mjs`, with 6 more named
witnesses and controls, so 208 in all. All 270 replay through the
window actions. The 25 fixtures with no gesture update also run on
React 19.3.1 under `ExperimentalCutoff = FALSE`. The named witnesses
have forged negatives that pass projection: one gesture start with the
transition pending after `C gc+F` or `c+P gc+F`, a surviving idle
detached callback, a missing task after the one-yield run on a
suspended gesture root, default work preempting a render in progress,
and a default commit whose sync pass renders no gesture.
Five React plants change the pinned bundle at these rules: the sync
pass cancels the task of the gesture it renders, an idle stale
callback reschedules itself, a stale callback continues after its root
got a new task, default work interrupts a render in progress, and a
callback that is not the root's live task exits. HostSchedule rejects
each planted trace in development and production.

The RR9 sweep observed 919 words in all four pinned variants, with no
difference between variants. Its families are a second transition
during a transition render in progress, an update on a root with a
suspended gesture commit while r2 renders, an r2 update before an r1
update in one event, a sync flush on a root that has a task, an
update during a render in progress on either root, a claimed ordinary
flush on a root with a tracked transition task, a gesture walk on a
root that already has a task, an update after a render that yielded
before its first unit of work, and a commit after an update that
React dropped. The model at 9152db3 rejected 541 of them.

`rr9-neighbourhood.mjs` commits 574 fixtures: 60 named
witnesses, 493 more family words that the model at 9152db3 rejected,
and 21 minimal forms of rejected random words.
The 411 fixtures with no gesture update also run on React 19.3.1
under `ExperimentalCutoff = FALSE`. `rr9-n2-cutoff-paint` and
`rr9-n2-cutoff-flush` separate the two values: each build's trace
fails under the other value.

The named witnesses have forged negatives
that pass projection: a resumed commit that also takes the later
transition, a render in progress that survives the update on the
suspended gesture root, r1 scheduled before r2, a task that keeps its
age across a sync flush, a task replaced by a default update, an extra
cancelled callback, a dropped update that schedules its lane, a walk
after an event of dropped updates, a commit that re-queues nothing, a
claimed walk that re-queues a sync lane, and a re-queued lane on the
wrong side of a gesture. `replay-mutants.mjs` lists 67 single changes to
the window rules of the contract and to the queue and hook-queue value
rules of `HostSchedule`. Each one rejects the replay of a named
fixture.

Three React plants are replayed against RR9 witnesses: an
update that ignores a suspended commit, default work that interrupts
a render in progress, and a root list that grows at its head.
HostSchedule rejects each planted trace in development and production.

The RR10 sweep widens around the host-trace projection and the
later-transition value check across 643 family words: two or three
transitions on either root with intervening stops and updates, silent
resumed commits followed by a gesture in a window or walk, unbegun
renders on either root followed by later transitions or ordinary work,
and dropped updates interacting with later transitions. All 643 words
replay on the pin and all 240 non-gesture words replay on React 19.3.1
with exact hook-queue value checking in `HostSchedule`.
`rr10-neighbourhood.mjs` commits 85 fixtures: 27 named witnesses
(including `c c+F`, `C C+F`, `c+F c+F`, multi-transition batching and
discard, `main` versus `release` cutoff value differences, unbegun `r2`
renders where an older transition renders after a later transition is
issued, and silent resumed commits followed by a gesture) and the 58
other family words where real React renders a value that a naive
`started.get(root)` tightening rejects. Forged lost-later-transition
traces for `c c+F`, `C C+F`, `c+1 c+F`, `C+1 C+1`, `c+F c+F` and
related value forgeries pass projection syntax and are rejected by
`HostSchedule` across all four pinned variants (and all four React
19.3.1 variants for non-gesture words), with an isolated flush-guard
control proving `step.vals = vals` alone rejects a stale transition
value.

The non-gesture witnesses run on the pin and React 19.3.1 in development
and production on both hosts. Default or continuous plus discrete on
r1 flushes the combined lanes, leaving mask 0 and no root callback. With
a drain between the updates, the mock still reports pending on the
final drain, but the prior r1 callback has been cancelled. HostSchedule
checks the observed root callback nodes separately from mock pending.
Check that each projected lane mask fits React’s 31 lanes before using
bitwise operations. Higher bits would disappear during conversion.

When r1 gets default or continuous and a transition in one event, the
pin logs `r1:parent|r1:default` or `r1:parent|r1:blocking` in the drain and
leaves only transition lane 256. Release logs nothing in that drain and
leaves lane mask 288 or 264. With the transition on r2 instead, its mask
is 256 on both sources. The pin clears r1; release keeps r1's task and
ordinary lane (32 or 8). The same difference holds for default work on
r1 installed in a drain before the transition on r2.

`checkScheduleTrace(fixture, trace, source)` grades all these cases through
HostSchedule and the same RootScheduleContract, with the build differences value for
that source. Replaying either channel with the other value fails. The
gesture counterpart is skipped on release only because the gesture entry
is absent.

Generated words retain the alphabet `schedule`, `transition`,
`flush`, `continue` and the length-four bound. The four words starting
`transition / flush / continue` and ending in any alphabet symbol
complete on the pin. The first `continue` yields with a task, but
does not leave a callback on the stack. The host can then schedule an
update, drain an empty microtask queue without running that task, or
run the next slice. On both pinned builds the first slice logs
`r1:parent`, the second logs `r1:r1`, and the intervening empty drain
logs nothing. The task remains pending throughout these observations.
The checker compares both ordinary render bits on each drain and checks the exact
first and resumed slice signatures and pending bits in the generated
prefix. Two other generated cases are distinct. Repeating an already
committed sync value can bail out without queuing a drain, and a transition
writing the same value that the sync render just committed can complete
its slice with no new logged value or pending task.

The generator tracks a yielded slice without leaving a callback active.
An idle `flush` after a yielded slice is admitted. Of 341 words, 81 run
and 260 are disabled by the bounded TLA input protocol. These protocol
exclusions do not describe all calls a React host can make.

<!-- Ruling records -->

## R-031

UNDOCUMENTED.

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

MODEL-CORRECTION.

The general rule "the microtask flushes sync work only, and a gesture
lane keeps one task" is too wide. After the gesture microtask, a discrete
update on a second root renders the gesture state inside the next
microtask and does not leave the task. The observation in R-031 stays
UNDOCUMENTED. Gesture coverage withdraws this rule. The contract now states the
forward rule: the gesture's own microtask leaves the task, and the next
microtask from a discrete update on the other root renders it. R-033
supersedes that explanation of the trigger.

## R-033

MODEL-CORRECTION.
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

MODEL-CORRECTION.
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
entry on 19.3.1. Build differences grades both channels through `RootScheduleContract` with
`ExperimentalCutoff` TRUE on the pin and FALSE on 19.3.1.

## R-035

MODEL-CORRECTION.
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

MODEL-CORRECTION.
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

MODEL-CORRECTION.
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

MODEL-CORRECTION.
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

REACT-BUG on the experimental pin only. This affects LLP 0013 B7 and the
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
gesture entry. ReactFiberRootScheduler.js:393–408 cancels the tracked
callback on a suspended commit. The nearby suspended-image controls
in ReactSuspenseyCommitPhase-test.js:585 and 649 introduce a new update.
They do not specify this idle gesture restart. No corresponding public
scheduling guarantee was found. The experimental finding rests on
the cancellation branch and the observed four host/mode replays.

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
tracked task. The forward contract models the observed behavior.

## R-040

MODEL-CORRECTION.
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
witnesses. The Scheduler-window actions of LLP 0013 B8
consume one callback per detached turn.

## R-043

MODEL-CORRECTION.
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
